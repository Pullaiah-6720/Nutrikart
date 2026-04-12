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
            .eq('restaurant_id', restaurant_id)
            .eq('is_available', true);

        if (error) throw error;

        const formattedMenu = (data || []).map(d => ({
            ...d,
            non_veg: d.nutrients?.non_veg !== undefined ? d.nutrients.non_veg : 1,
            tags: d.nutrients?.non_veg === 0 ? ['Vegetarian'] : ['Non-Veg']
        }));

        res.status(200).json(formattedMenu);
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
                restaurant:restaurants(name, restaurant_logo, address)
            `)
            .eq('is_available', true)
            .ilike('name', `%${query}%`)
            .limit(10);

        if (dishesError) throw dishesError;

        const { data: restaurants, error: restError } = await supabase
            .from('restaurants')
            .select('*')
            .eq('status', 'approved')
            .ilike('name', `%${query}%`)
            .limit(5);

        if (restError) throw restError;

        // Map dishes to format expected by UI if needed
        const formattedDishes = (dishes || []).map(d => ({
            ...d,
            image_url: d.nutrients?.image_url || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500',
            restaurantName: d.restaurant?.name || 'Unknown Restaurant',
            restaurantAddress: d.restaurant?.address || 'Hyderabad',
            non_veg: d.nutrients?.non_veg !== undefined ? d.nutrients.non_veg : 1,
            tags: d.nutrients?.non_veg === 0 ? ['Vegetarian'] : ['Non-Veg'],
            type: "dish",
            restaurant_id: d.restaurant_id // Explicitly ensuring it is available
        }));

        const formattedRestaurants = (restaurants || []).map(r => ({
            ...r,
            restaurant_img_url: r.restaurant_logo || 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=500',
            type: "restaurant"
        }));

        res.status(200).json({
            dishes: formattedDishes,
            restaurants: formattedRestaurants
        });

    } catch (error) {
        console.error('Search error:', error);
        res.status(500).json({ error: 'Global search failed.' });
    }
};

// The canonical list of popular dish names (ordered by popularity rank)
const POPULAR_DISH_NAMES = [
    'Hyderabadi Chicken Dum Biryani',
    'Chicken 65 Biryani',
    'Mutton Dum Biryani',
    'Chicken Boneless Biryani',
    'Chicken 65',
    'Chicken Majestic',
    'Chicken Tandoori',
    'Chilli Chicken',
    'Paneer Butter Masala',
    'Double Ka Meetha'
];

exports.getPopularDishes = async (req, res) => {
    try {
        // For each popular dish, get one representative record (from a random restaurant)
        // Fetch all matching available food_items for these names
        const { data: allItems, error } = await supabase
            .from('food_items')
            .select(`
                *,
                restaurant:restaurants(id, name, restaurant_logo, address)
            `)
            .in('name', POPULAR_DISH_NAMES)
            .eq('is_available', true);

        if (error) throw error;

        // Group by dish name, then pick one random restaurant per dish
        const grouped = {};
        for (const item of (allItems || [])) {
            if (!grouped[item.name]) grouped[item.name] = [];
            grouped[item.name].push(item);
        }

        // Return dishes in the canonical popularity order, one per dish (random restaurant)
        const popularDishes = POPULAR_DISH_NAMES
            .filter(name => grouped[name]?.length > 0)
            .map(name => {
                const candidates = grouped[name];
                // Pick a random one
                const picked = candidates[Math.floor(Math.random() * candidates.length)];
                return {
                    ...picked,
                    image_url: picked.nutrients?.image_url || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500',
                    restaurantName: picked.restaurant?.name || 'Unknown Restaurant',
                    restaurantAddress: picked.restaurant?.address || 'Hyderabad',
                    // Extract non_veg flag from nutrients JSONB
                    non_veg: picked.nutrients?.non_veg !== undefined ? picked.nutrients.non_veg : 1,
                    tags: picked.nutrients?.non_veg === 0 ? ['Vegetarian'] : ['Non-Veg'],
                    // How many restaurants serve this dish
                    restaurant_count: candidates.length,
                    type: "dish"
                };
            });

        res.status(200).json(popularDishes);
    } catch (error) {
        console.error('Popular dishes error:', error);
        res.status(500).json({ error: 'Failed to fetch popular dishes.' });
    }
};
exports.getFoodItemById = async (req, res) => {
    try {
        const { id } = req.params;

        const { data, error } = await supabase
            .from('food_items')
            .select(`
                *,
                restaurant:restaurants(name, restaurant_logo)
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

exports.getBestOptions = async (req, res) => {
    try {
        const CURATED_NAMES = [
            'Mutton Biryani',
            'Chicken Biryani',
            'Chilli Chicken',
            'Chicken Tandoori',
            'Paneer Butter Masala'
        ];

        const { data, error } = await supabase
            .from('food_items')
            .select(`
                *,
                restaurant:restaurants(name, address)
            `)
            .in('name', CURATED_NAMES)
            .eq('is_available', true);

        if (error) throw error;

        // Group by name to handle multiple restaurants serving same dish name
        const grouped = (data || []).reduce((acc, item) => {
            if (!acc[item.name]) acc[item.name] = item;
            return acc;
        }, {});

        // Return exactly in the order requested
        const formatted = CURATED_NAMES
            .filter(name => grouped[name])
            .map(name => {
                const item = grouped[name];
                return {
                    ...item,
                    image_url: item.image_url || item.nutrients?.image_url || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500',
                    restaurantName: item.restaurant?.name || 'Unknown Restaurant',
                    restaurantAddress: item.restaurant?.address || 'Hyderabad',
                    non_veg: item.nutrients?.non_veg !== undefined ? item.nutrients.non_veg : 1,
                    type: "dish"
                };
            });

        res.status(200).json(formatted);
    } catch (error) {
        console.error('Best options error:', error);
        res.status(500).json({ error: 'Failed to fetch best food options.' });
    }
};

exports.getTopRated = async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('restaurants')
            .select('*')
            .eq('status', 'approved')
            .order('rating', { ascending: false })
            .limit(6);

        if (error) throw error;

        const formatted = (data || []).map(r => ({
            ...r,
            restaurant_img_url: r.restaurant_logo || 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=500',
            type: "restaurant"
        }));

        res.status(200).json(formatted);
    } catch (error) {
        console.error('Top rated error:', error);
        res.status(500).json({ error: 'Failed to fetch top rated restaurants.' });
    }
};
