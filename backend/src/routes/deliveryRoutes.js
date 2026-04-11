const express = require('express');
const router = express.Router();
const supabase = require('../config/db');
const { authenticateToken } = require('../middleware/authMiddleware');
const { authorizeRole } = require('../middleware/roleMiddleware');

/**
 * Requirement 3: Fetch Delivery Orders
 * GET /api/delivery/orders
 * Returns only orders assigned to the logged-in rider
 */
router.get('/orders', authenticateToken, authorizeRole('delivery'), async (req, res) => {
    try {
        const rider_id = req.user.id;

        const { data, error } = await supabase
            .from('orders')
            .select(`
                id, total_amount, status, created_at, delivery_boy_id,
                users!customer_id(full_name, phone_number),
                restaurants!restaurant_id(name, address),
                order_items(id, quantity, price, food_items(name))
            `)
            .eq('delivery_boy_id', rider_id)
            .in('status', ['assigned_to_rider', 'picked_up', 'out_for_delivery']);

        console.log("Logged Rider ID:", rider_id);
        console.log("Orders Found Count:", data?.length || 0);

        if (error) {
            console.error('Supabase Error:', error);
            throw error;
        }

        const formattedOrders = data.map(order => {
            // Safe mapping for food name
            const getFoodName = (fi) => {
                if (!fi) return 'Item';
                if (Array.isArray(fi)) return fi[0]?.name || 'Item';
                return fi.name || 'Item';
            };

            return {
                id: order.id,
                orderId: String(order.id).toUpperCase().slice(-8), 
                customerName: order.users?.full_name || 'Customer',
                address: order.users?.address || order.restaurants?.address || 'Hyderabad',
                status: order.status,
                totalAmount: order.total_amount,
                items: (order.order_items || []).map(item => ({
                    name: getFoodName(item.food_items),
                    quantity: item.quantity
                }))
            };
        });

        res.status(200).json(formattedOrders);
    } catch (err) {
        console.error('Fetch Delivery Orders Error:', err.message);
        res.status(500).json({ error: 'Failed to fetch delivery orders.' });
    }
});

/**
 * Requirement 3: Order Actions - Accept (Transition to picked_up)
 * PUT /api/delivery/order/{id}/accept
 */
router.put('/order/:id/accept', authenticateToken, authorizeRole('delivery'), async (req, res) => {
    try {
        const { id } = req.params;
        const rider_id = req.user.id;

        const { data, error } = await supabase
            .from('orders')
            .update({ 
                status: 'picked_up', 
                updated_at: new Date().toISOString() 
            })
            .eq('id', id)
            .eq('delivery_boy_id', rider_id) // Safety check
            .select();

        if (error || !data.length) throw new Error('Order not found or not assigned to you.');
        res.status(200).json({ message: 'Order picked up.', order_id: id, status: 'picked_up' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

/**
 * Transition to out_for_delivery
 */
router.put('/order/:id/out-for-delivery', authenticateToken, authorizeRole('delivery'), async (req, res) => {
    try {
        const { id } = req.params;
        const { data, error } = await supabase
            .from('orders')
            .update({ status: 'out_for_delivery', updated_at: new Date().toISOString() })
            .eq('id', id)
            .select();

        if (error) throw error;
        res.status(200).json({ message: 'Out for delivery.', status: 'out_for_delivery' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to update status.' });
    }
});

/**
 * Requirement 4: Order Actions - Reject
 * PUT /api/delivery/order/{id}/reject
 */
router.put('/order/:id/reject', authenticateToken, authorizeRole('delivery'), async (req, res) => {
    try {
        const { id } = req.params;
        // In a real system, rejecting doesn't necessarily delete, just makes it available again
        const { data, error } = await supabase
            .from('orders')
            .update({ 
                status: 'rejected', 
                delivery_boy_id: null,
                updated_at: new Date().toISOString() 
            })
            .eq('id', id)
            .select();

        if (error) throw error;
        res.status(200).json({ message: 'Order rejected.', order_id: id, status: 'rejected' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to reject order.' });
    }
});

/**
 * Requirement 4: Order Actions - Delivered
 * PUT /api/delivery/order/{id}/delivered
 */
router.put('/order/:id/delivered', authenticateToken, authorizeRole('delivery'), async (req, res) => {
    try {
        const { id } = req.params;

        const { data, error } = await supabase
            .from('orders')
            .update({ status: 'delivered', updated_at: new Date().toISOString() })
            .eq('id', id)
            .select();

        if (error) throw error;
        res.status(200).json({ message: 'Order marked as delivered.', status: 'delivered' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to update order status.' });
    }
});

/**
 * Requirement 4: Order Actions - Undelivered
 * PUT /api/delivery/order/{id}/undelivered
 */
router.put('/order/:id/undelivered', authenticateToken, authorizeRole('delivery'), async (req, res) => {
    try {
        const { id } = req.params;

        const { data, error } = await supabase
            .from('orders')
            .update({ status: 'undelivered', updated_at: new Date().toISOString() })
            .eq('id', id)
            .select();

        if (error) throw error;
        res.status(200).json({ message: 'Order marked as undelivered.', status: 'undelivered' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to update order status.' });
    }
});

module.exports = router;
