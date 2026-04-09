const supabase = require('./src/config/db');

const sampleFoods = [
    { name: "Chicken Biryani", description: "Aromatic basmati rice with tender chicken, exotic spices, and saffron.", price: 250, weight: 450, nutrients: { calories: 600, protein: 35, fat: 20, carbs: 70 } },
    { name: "Mutton Biryani", description: "Rich and flavorful mutton biryani cooked to perfection.", price: 350, weight: 500, nutrients: { calories: 800, protein: 45, fat: 35, carbs: 75 } },
    { name: "Paneer Butter Masala", description: "Soft paneer cubes in a rich, creamy tomato gravy.", price: 220, weight: 350, nutrients: { calories: 500, protein: 18, fat: 30, carbs: 25 } },
    { name: "Chicken Tikka Masala", description: "Grilled chicken chunks in a spicy, creamy curry.", price: 280, weight: 400, nutrients: { calories: 550, protein: 38, fat: 25, carbs: 20 } },
    { name: "Veg Fried Rice", description: "Classic Indo-Chinese style wok-tossed fried rice.", price: 180, weight: 350, nutrients: { calories: 400, protein: 10, fat: 12, carbs: 65 } },
    { name: "Masala Dosa", description: "Crispy rice crepe with spiced potato filling, served with chutney and sambar.", price: 120, weight: 250, nutrients: { calories: 350, protein: 8, fat: 10, carbs: 55 } },
    { name: "Butter Naan", description: "Soft, fluffy, butter-brushed Indian flatbread.", price: 50, weight: 100, nutrients: { calories: 250, protein: 6, fat: 8, carbs: 40 } },
    { name: "Apollo Fish", description: "Spicy and tangy boneless fish fry.", price: 300, weight: 300, nutrients: { calories: 450, protein: 45, fat: 20, carbs: 15 } }
];

async function seedFoodItems() {
    try {
        console.log('Fetching restaurants...');
        
        const { data: restaurants, error: restError } = await supabase
            .from('restaurants')
            .select('id, name');

        if (restError) throw restError;

        if (restaurants.length === 0) {
            console.error('No restaurants found. Please run seed_restaurants.js first.');
            return;
        }

        console.log(`Found ${restaurants.length} restaurants. Seeding food items...`);

        const insertPayloads = [];

        restaurants.forEach(rest => {
            // Pick 4-6 random items for each restaurant
            const shuffled = [...sampleFoods].sort(() => 0.5 - Math.random());
            const selected = shuffled.slice(0, 4 + Math.floor(Math.random() * 3));

            selected.forEach(food => {
                insertPayloads.push({
                    restaurant_id: rest.id,
                    name: food.name,
                    description: food.description,
                    price: food.price,
                    weight: food.weight,
                    nutrients: food.nutrients,
                    is_available: true
                });
            });
        });

        console.log(`Inserting ${insertPayloads.length} new food items...`);
        
        const { error: insertError } = await supabase
            .from('food_items')
            .insert(insertPayloads);

        if (insertError) {
            console.error('Error inserting food items:', JSON.stringify(insertError, null, 2));
            throw insertError;
        }

        console.log('Successfully inserted all food items!');

    } catch (err) {
        console.error('Error seeding food items:', err);
    }
}

seedFoodItems();
