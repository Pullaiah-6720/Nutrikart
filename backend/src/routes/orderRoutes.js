const express = require('express');
const router = express.Router();
const supabase = require('../config/db');
const { authenticateToken } = require('../middleware/authMiddleware');
const { authorizeRole } = require('../middleware/roleMiddleware');

// ── Shared: Get Available Delivery Partners ──────────────────────────────────
router.get('/available-riders', authenticateToken, async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('users')
            .select('id, full_name, phone_number')
            .eq('role', 'delivery');

        if (error) throw error;
        res.status(200).json(data);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch delivery partners.' });
    }
});

// ── Customer: Place COD Order ──────────────────────────────────────────────────
router.post('/place', authenticateToken, authorizeRole('customer'), async (req, res) => {
    try {
        const customer_id = req.user.id;
        const { restaurant_id, items, total_amount, delivery_address } = req.body;

        if (!delivery_address || !delivery_address.trim()) {
            return res.status(400).json({ error: 'Delivery address is required.' });
        }

        console.log('ORDER ATTEMPT:', { customer_id, restaurant_id, total_amount, delivery_address, items });
        const { data: order, error: orderError } = await supabase
            .from('orders')
            .insert([{ customer_id, restaurant_id, total_amount, payment_type: 'COD', status: 'placed', delivery_address: delivery_address.trim() }])
            .select();

        if (orderError) {
            console.error('Order Insert Error details:', orderError);
            throw orderError;
        }

        const orderId = order[0].id;

        const orderItemsPayload = items.map(item => ({
            order_id: orderId,
            food_item_id: item.food_item_id,
            quantity: item.quantity,
            price: item.price
        }));

        const { error: itemsError } = await supabase.from('order_items').insert(orderItemsPayload);
        if (itemsError) {
            console.error('Order Items Insert Error details:', itemsError);
            throw itemsError;
        }

        res.status(201).json({ message: 'Order placed successfully.', order_id: orderId, status: 'placed' });
    } catch (error) {
        console.error('Order Placement Exception:', error);
        res.status(500).json({ error: error.message || 'Failed to place order.' });
    }
});

// ── Customer: Get ALL my orders WITH nutrients (for Nutrition Tracker) ──────────
router.get('/my', authenticateToken, authorizeRole('customer'), async (req, res) => {
    try {
        const customer_id = req.user.id;
        const { data, error } = await supabase
            .from('orders')
            .select(`
                id, total_amount, status, created_at,
                restaurants!restaurant_id(name),
                order_items(
                    id, quantity, price,
                    food_items(id, name, nutrients)
                )
            `)
            .eq('customer_id', customer_id)
            .order('created_at', { ascending: false });

        if (error) throw error;

        const formatted = (data || []).map(order => ({
            id: order.id,
            status: order.status,
            date: order.created_at,
            restaurantName: order.restaurants?.name || 'Restaurant',
            total_amount: order.total_amount,
            items: (order.order_items || []).map(item => {
                // nutrients is a JSONB column e.g. { calories: 800, protein: 45, carbs: 75, fat: 35 }
                const n = item.food_items?.nutrients || {};
                const qty = item.quantity || 1;
                return {
                    name: item.food_items?.name || 'Item',
                    quantity: qty,
                    price: item.price,
                    nutrients: {
                        calories: (n.calories || 0) * qty,
                        protein:  (n.protein  || 0) * qty,
                        carbs:    (n.carbs    || 0) * qty,
                        fat:      (n.fat      || 0) * qty,
                    }
                };
            })
        }));

        res.status(200).json(formatted);
    } catch (err) {
        console.error('[ORDERS/MY]', err.message);
        res.status(500).json({ error: 'Failed to fetch your orders.' });
    }
});

// ── Delivery: Update Order Status  ────────────────────────────────────────────
router.patch('/:id/status', authenticateToken, authorizeRole('delivery'), async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        const { data, error } = await supabase
            .from('orders')
            .update({ status, updated_at: new Date().toISOString() })
            .eq('id', id)
            .select();

        if (error) throw error;
        res.status(200).json({ message: 'Order status updated.', order_id: data[0].id, new_status: data[0].status });
    } catch (err) {
        res.status(500).json({ error: 'Failed to update order status.' });
    }
});

// ── Vendor: Get orders for vendor's restaurant (with items) ───────────────────
router.get('/restaurant/:restaurantId', authenticateToken, authorizeRole('vendor'), async (req, res) => {
    try {
        const { restaurantId } = req.params;

        // Verify this restaurant belongs to the vendor
        const { data: rest, error: restErr } = await supabase
            .from('restaurants')
            .select('id, vendor_id')
            .eq('id', restaurantId)
            .single();

        if (restErr || !rest) return res.status(404).json({ error: 'Restaurant not found.' });
        if (rest.vendor_id !== req.user.id) return res.status(403).json({ error: 'Forbidden.' });

        const { data, error } = await supabase
            .from('orders')
            .select(`
                id, total_amount, status, payment_type, created_at, updated_at,
                customer:users!customer_id(full_name, email, phone_number),
                order_items(
                    id, quantity, price,
                    food_items(id, name, weight)
                )
            `)
            .eq('restaurant_id', restaurantId)
            .order('created_at', { ascending: false });

        if (error) throw error;
        res.status(200).json(data || []);
    } catch (err) {
        console.error('Vendor Orders Error:', err.message);
        res.status(500).json({ error: 'Failed to fetch vendor orders.' });
    }
});

// ── Vendor: Accept order (placed → confirmed) ─────────────────────────────────
router.patch('/:id/accept', authenticateToken, authorizeRole('vendor'), async (req, res) => {
    try {
        const { id } = req.params;

        // Verify order belongs to vendor's restaurant
        const { data: order, error: fetchErr } = await supabase
            .from('orders')
            .select('id, status, restaurant_id, restaurants!restaurant_id(vendor_id)')
            .eq('id', id)
            .single();

        if (fetchErr || !order) return res.status(404).json({ error: 'Order not found.' });
        if (order.restaurants?.vendor_id !== req.user.id) return res.status(403).json({ error: 'Forbidden.' });
        if (order.status !== 'placed') return res.status(400).json({ error: `Order is already ${order.status}.` });

        const { data, error } = await supabase
            .from('orders')
            .update({ status: 'confirmed', updated_at: new Date().toISOString() })
            .eq('id', id)
            .select();

        if (error) throw error;
        res.status(200).json({ message: 'Order accepted.', order_id: data[0].id, new_status: 'confirmed' });
    } catch (err) {
        console.error('Vendor Accept Error:', err.message);
        res.status(500).json({ error: 'Failed to accept order.' });
    }
});

// ── Vendor: Reject order (placed → preparing fallback: mark as custom status) ─
router.patch('/:id/reject', authenticateToken, authorizeRole('vendor'), async (req, res) => {
    try {
        const { id } = req.params;

        const { data: order, error: fetchErr } = await supabase
            .from('orders')
            .select('id, status, restaurant_id, restaurants!restaurant_id(vendor_id)')
            .eq('id', id)
            .single();

        if (fetchErr || !order) return res.status(404).json({ error: 'Order not found.' });
        if (order.restaurants?.vendor_id !== req.user.id) return res.status(403).json({ error: 'Forbidden.' });
        if (order.status !== 'placed') return res.status(400).json({ error: `Cannot reject an order that is already ${order.status}.` });

        // We store rejected as a note: set status back to 'placed' but flag it
        // Since schema only has placed/confirmed/preparing/picked/delivered,
        // we use 'preparing' as a "rejected by vendor" signal — or better: delete the order gracefully.
        // Best practice: Add a vendor_note column. For now we mark as 'preparing' with a flag approach.
        // Set status back to 'rejected' instead of deleting it, so Admin can see it
        const { error: delErr } = await supabase
            .from('orders')
            .update({ status: 'rejected', updated_at: new Date().toISOString() })
            .eq('id', id);
        if (delErr) throw delErr;

        res.status(200).json({ message: 'Order rejected.', order_id: id, new_status: 'rejected' });
    } catch (err) {
        console.error('Vendor Reject Error:', err.message);
        res.status(500).json({ error: 'Failed to reject order.' });
    }
});

// ── Vendor: Mark order as ready for pickup ────────────────────────────────────
router.patch('/:id/ready', authenticateToken, authorizeRole('vendor'), async (req, res) => {
    try {
        const { id } = req.params;

        // Verify order belongs to vendor's restaurant
        const { data: order, error: fetchErr } = await supabase
            .from('orders')
            .select('id, status, restaurant_id, restaurants!restaurant_id(vendor_id)')
            .eq('id', id)
            .single();

        if (fetchErr || !order) return res.status(404).json({ error: 'Order not found.' });
        if (order.restaurants?.vendor_id !== req.user.id) return res.status(403).json({ error: 'Permission denied.' });

        const { data, error } = await supabase
            .from('orders')
            .update({ status: 'ready_for_pickup', updated_at: new Date().toISOString() })
            .eq('id', id)
            .select();

        if (error) throw error;
        res.status(200).json({ message: 'Order ready for pickup.', new_status: 'ready_for_pickup' });
    } catch (err) {
        console.error('CRITICAL Ready Status Update Failure:', err);
        res.status(500).json({ 
            error: err.message || 'Internal server error during status update.',
            details: err.details || 'Check backend logs.'
        });
    }
});

// ── Vendor: Assign to Rider ───────────────────────────────────────────────────
router.put('/:id/assign', authenticateToken, authorizeRole('vendor'), async (req, res) => {
    try {
        const { id } = req.params;
        const { riderId } = req.body;

        if (!riderId) return res.status(400).json({ error: 'Rider ID is required.' });

        console.log(`[ASSIGN] Assigning order ${id} to rider ${riderId}`);

        const { data, error } = await supabase
            .from('orders')
            .update({ 
                status: 'assigned_to_rider', 
                delivery_boy_id: riderId,
                updated_at: new Date().toISOString() 
            })
            .eq('id', id)
            .select();

        if (error) {
            // Critical: Log the full Supabase error (catches ENUM constraint failures)
            console.error('[ASSIGN] Supabase update error:', JSON.stringify(error));
            return res.status(500).json({ 
                error: `Failed to assign rider: ${error.message}`,
                details: error.details || error.hint || 'Check backend logs for Supabase error details.'
            });
        }

        if (!data || data.length === 0) {
            console.error('[ASSIGN] No rows updated — order ID may not exist:', id);
            return res.status(404).json({ error: 'Order not found or could not be updated.' });
        }

        console.log("[ASSIGN] Success! Assigned Rider:", data[0].delivery_boy_id);
        console.log("[ASSIGN] Order Status saved:", data[0].status);

        res.status(200).json({ 
            message: 'Rider assigned successfully!', 
            new_status: data[0].status,
            delivery_boy_id: data[0].delivery_boy_id
        });
    } catch (err) {
        console.error('[ASSIGN] Unexpected error:', err.message);
        res.status(500).json({ error: err.message || 'Failed to assign rider.' });
    }
});

// ── Vendor: Mark order as preparing ──────────────────────────────────────────
router.patch('/:id/preparing', authenticateToken, authorizeRole('vendor'), async (req, res) => {
    try {
        const { id } = req.params;

        const { data: order, error: fetchErr } = await supabase
            .from('orders')
            .select('id, status, restaurant_id, restaurants!restaurant_id(vendor_id)')
            .eq('id', id)
            .single();

        if (fetchErr || !order) return res.status(404).json({ error: 'Order not found.' });
        if (order.restaurants?.vendor_id !== req.user.id) return res.status(403).json({ error: 'Forbidden.' });
        if (order.status !== 'confirmed') return res.status(400).json({ error: 'Order must be confirmed first.' });

        const { data, error } = await supabase
            .from('orders')
            .update({ status: 'preparing', updated_at: new Date().toISOString() })
            .eq('id', id)
            .select();

        if (error) throw error;
        res.status(200).json({ message: 'Order marked as preparing.', new_status: 'preparing' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to update order.' });
    }
});

// ── Customer: Get My Orders ────────────────────────────────────────────────────
router.get('/user', authenticateToken, authorizeRole('customer'), async (req, res) => {
    try {
        const customer_id = req.user.id;
        const { data, error } = await supabase
            .from('orders')
            .select(`
                id, total_amount, status, payment_type, created_at, delivery_boy_id,
                restaurants(name),
                users!delivery_boy_id(full_name),
                order_items(quantity, price, food_items(name))
            `)
            .eq('customer_id', customer_id)
            .order('created_at', { ascending: false });

        if (error) throw error;

        const formattedOrders = data.map(order => ({
            id: order.id,
            total_amount: order.total_amount,
            status: order.status,
            date: order.created_at,
            restaurantName: order.restaurants?.name || 'Unknown Restaurant',
            riderName: order.users?.full_name || null,  // rider name once assigned
            items: order.order_items.map(item => ({
                name: item.food_items?.name || 'Unknown Item',
                quantity: item.quantity,
                price: item.price
            }))
        }));

        res.status(200).json(formattedOrders);
    } catch (err) {
        console.error('Fetch Orders Error:', err.message);
        res.status(500).json({ error: 'Failed to fetch orders.' });
    }
});


module.exports = router;
