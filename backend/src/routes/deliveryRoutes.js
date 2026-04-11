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
                id, 
                total_amount, 
                status, 
                created_at,
                customer:users!customer_id(full_name, address, phone_number),
                restaurant:restaurants(name, address),
                order_items(
                    id, quantity, price,
                    food_items(name)
                )
            `)
            .or(`delivery_boy_id.eq.${rider_id},status.eq.confirmed`) // Return assigned orders OR available for pick
            .order('created_at', { ascending: false });

        if (error) throw error;

        const formattedOrders = data.map(order => ({
            id: order.id,
            orderId: order.id.split('-')[0], // User friendly ID
            customerName: order.customer?.full_name || 'Customer',
            address: order.customer?.address || order.restaurant?.address || 'Hyderabad',
            status: order.status,
            totalAmount: order.total_amount,
            items: order.order_items.map(item => ({
                name: item.food_items?.name || 'Item',
                quantity: item.quantity
            }))
        }));

        res.status(200).json(formattedOrders);
    } catch (err) {
        console.error('Fetch Delivery Orders Error:', err.message);
        res.status(500).json({ error: 'Failed to fetch delivery orders.' });
    }
});

/**
 * Requirement 4: Order Actions - Accept
 * PUT /api/delivery/order/{id}/accept
 */
router.put('/order/:id/accept', authenticateToken, authorizeRole('delivery'), async (req, res) => {
    try {
        const { id } = req.params;
        const rider_id = req.user.id;

        const { data, error } = await supabase
            .from('orders')
            .update({ 
                status: 'accepted', 
                delivery_boy_id: rider_id,
                updated_at: new Date().toISOString() 
            })
            .eq('id', id)
            .select();

        if (error) throw error;
        res.status(200).json({ message: 'Order accepted.', order_id: id, status: 'accepted' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to accept order.' });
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
