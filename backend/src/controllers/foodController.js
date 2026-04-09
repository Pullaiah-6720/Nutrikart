const supabase = require('../config/db');
const spoonacularService = require('../services/spoonacularService');

exports.addFoodItem = async (req, res) => {
    try {
        const vendor_id = req.user.id;
        const { name, description, price, weight } = req.body;

        // 1. Verify that the Vendor's restaurant is approved
        const { data: restaurant, error: restError } = await supabase
            .from('restaurants')
            .select('id, status')
            .eq('vendor_id', vendor_id)
            .single();

        if (restError || !restaurant) {
            return res.status(404).json({ error: 'Restaurant not found for this vendor.' });
        }

        if (restaurant.status !== 'approved') {
            return res.status(403).json({ error: 'You cannot add food until your restaurant is approved.' });
        }

        // 2. Query Spoonacular API for Weight-based Nutrition Calculation
        const nutrients = await spoonacularService.estimateNutrition(name, weight);

        // 3. Insert Food Item into Database
        const { data: foodItem, error: foodError } = await supabase
            .from('food_items')
            .insert([{
                restaurant_id: restaurant.id,
                name,
                description,
                price,
                weight,
                nutrients
            }])
            .select();

        if (foodError) throw foodError;

        res.status(201).json({
            message: 'Food item added successfully.',
            food_item: foodItem[0]
        });

    } catch (error) {
        console.error('Food Addition Error:', error.message);
        res.status(500).json({ error: error.message || 'Failed to add food item.' });
    }
};

exports.getFoodItemsByRestaurant = async (req, res) => {
    try {
        const { restaurant_id } = req.params;

        const { data, error } = await supabase
            .from('food_items')
            .select('*')
            .eq('restaurant_id', restaurant_id);

        if (error) throw error;

        res.status(200).json(data);
    } catch (error) {
        res.status(500).json({ error: 'Failed to retrieve food items.' });
    }
};

exports.globalSearch = async (req, res) => {
    try {
        const { query } = req.query;
        if (!query || query.length < 2) {
            return res.status(200).json({ dishes: [], restaurants: [] });
        }

        const { data: dishes, error: dishesError } = await supabase
            .from('food_items')
            .select(`
                *,
                restaurant:restaurants(name, restaurant_img_url)
            `)
            .ilike('name', `%${query}%`)
            .limit(10);

        if (dishesError) throw dishesError;

        const { data: restaurants, error: restError } = await supabase
            .from('restaurants')
            .select('*')
            .ilike('name', `%${query}%`)
            .limit(5);

        if (restError) throw restError;

        // Map dishes to format expected by UI if needed
        const formattedDishes = (dishes || []).map(d => ({
            ...d,
            image_url: d.image_url || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500',
            restaurantName: d.restaurant?.name || 'Unknown Restaurant'
        }));

        res.status(200).json({
            dishes: formattedDishes,
            restaurants: restaurants || []
        });

    } catch (error) {
        console.error('Search error:', error);
        res.status(500).json({ error: 'Global search failed.' });
    }
};

exports.getFoodItemById = async (req, res) => {
    try {
        const { id } = req.params;

        const { data, error } = await supabase
            .from('food_items')
            .select(`
                *,
                restaurant:restaurants(name, restaurant_img_url)
            `)
            .eq('id', id)
            .single();

        if (error) {
            // Check if it's a UUID error, etc.
            throw error;
        }

        if (!data) return res.status(404).json({ error: 'Food item not found' });

        let processedData = { ...data };

        // Real-time backend fallback initialization if nutrition not yet fetched
        if (!processedData.nutrients || Array.isArray(processedData.nutrients) || processedData.nutrients.name === "Notice") {
            try {
                const fetchedNutrients = await spoonacularService.estimateNutrition(processedData.name, processedData.weight || 200);
                if (fetchedNutrients) {
                    processedData.nutrients = fetchedNutrients;
                    // Persist to database to NEVER query Spoonacular again for this item
                    await supabase
                        .from('food_items')
                        .update({ nutrients: fetchedNutrients })
                        .eq('id', id);
                }
            } catch (err) {
                console.error("Silent Spoonacular fetch error:", err);
            }
        }

        res.status(200).json({
            ...processedData,
            image_url: processedData.image_url || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500',
            restaurantName: processedData.restaurant?.name || 'Unknown Restaurant'
        });
    } catch (error) {
        console.error('Fetch food item by id error:', error);
        res.status(500).json({ error: 'Failed to retrieve food item details.' });
    }
};
