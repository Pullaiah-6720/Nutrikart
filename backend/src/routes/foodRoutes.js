const express = require('express');
const router = express.Router();
const supabase = require('../config/db');
const foodController = require('../controllers/foodController');
const { authenticateToken } = require('../middleware/authMiddleware');
const { authorizeRole } = require('../middleware/roleMiddleware');

// Public: view menu
router.get('/restaurants/:restaurant_id/menu', foodController.getFoodItemsByRestaurant);

// Public: view all approved restaurants
router.get('/restaurants', async (req, res) => {
    try {
        const { data, error } = await supabase.from('restaurants').select('*').eq('status', 'approved');
        if (error) throw error;
        const formatted = (data || []).map(r => ({ ...r, restaurant_img_url: r.restaurant_logo || 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=500' }));
        res.status(200).json({ restaurants: formatted });
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch restaurants.' });
    }
});

// Public: popular dishes
router.get('/popular', foodController.getPopularDishes);

// Public: best options (Biryani, Dosa, Idli)
router.get('/best-options', foodController.getBestOptions);

// Public: top rated restaurants
router.get('/top-rated', foodController.getTopRated);

// Public: global search
router.get('/search', foodController.globalSearch);

// Vendor: add food item
router.post('/vendor', authenticateToken, authorizeRole('vendor'), foodController.addFoodItem);

// Vendor: toggle availability of a food item
router.patch('/:id/availability', authenticateToken, authorizeRole('vendor'), async (req, res) => {
    try {
        const { id } = req.params;
        const { is_available } = req.body; // boolean

        // verify item belongs to vendor's restaurant
        const { data: item, error: fetchErr } = await supabase
            .from('food_items')
            .select('id, restaurant_id, restaurants!restaurant_id(vendor_id)')
            .eq('id', id)
            .single();

        if (fetchErr || !item) return res.status(404).json({ error: 'Item not found.' });
        if (item.restaurants?.vendor_id !== req.user.id) return res.status(403).json({ error: 'Forbidden.' });

        const { data, error } = await supabase
            .from('food_items')
            .update({ is_available, updated_at: new Date().toISOString() })
            .eq('id', id)
            .select();

        if (error) throw error;
        res.status(200).json({ message: 'Availability updated.', item: data[0] });
    } catch (err) {
        console.error('Availability Error:', err.message);
        res.status(500).json({ error: 'Failed to update availability.' });
    }
});

// Vendor: get order count per food item
router.get('/:id/order-count', authenticateToken, authorizeRole('vendor'), async (req, res) => {
    try {
        const { id } = req.params;
        const { count, error } = await supabase
            .from('order_items')
            .select('id', { count: 'exact', head: true })
            .eq('food_item_id', id);

        if (error) throw error;
        res.status(200).json({ food_item_id: id, order_count: count || 0 });
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch order count.' });
    }
});

// Public: specific food item details
router.get('/:id', foodController.getFoodItemById);

module.exports = router;
