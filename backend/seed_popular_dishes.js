import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

// The 10 popular dishes with curated data
const POPULAR_DISHES = [
    {
        name: 'Hyderabadi Chicken Dum Biryani',
        description: 'Authentic Hyderabadi dum biryani with slow-cooked chicken, fragrant basmati rice, and saffron',
        price: 250,
        weight: 400,
        image_url: 'https://postimg.cc/64KkLZ1h',
        type: 'Biryani',
        non_veg: true,
        nutrients: { calories: 580, protein: 32, carbs: 68, fat: 18, image_url: 'https://postimg.cc/64KkLZ1h', non_veg: true }
    },
    {
        name: 'Chicken 65 Biryani',
        description: 'Spicy Chicken 65 layered with fragrant basmati rice – a fiery Hyderabadi favourite',
        price: 260,
        weight: 400,
        image_url: 'https://postimg.cc/S2ZysDK2',
        type: 'Biryani',
        non_veg: true,
        nutrients: { calories: 620, protein: 35, carbs: 65, fat: 20, image_url: 'https://postimg.cc/S2ZysDK2', non_veg: true }
    },
    {
        name: 'Mutton Dum Biryani',
        description: 'Tender mutton slow-cooked with aromatic spices and long-grain basmati in true dum style',
        price: 320,
        weight: 420,
        image_url: 'https://postimg.cc/kVsC1fWr',
        type: 'Biryani',
        non_veg: true,
        nutrients: { calories: 650, protein: 38, carbs: 62, fat: 25, image_url: 'https://postimg.cc/kVsC1fWr', non_veg: true }
    },
    {
        name: 'Chicken Boneless Biryani',
        description: 'Boneless chicken chunks with perfectly spiced basmati rice – easy to eat, hard to resist',
        price: 270,
        weight: 380,
        image_url: 'https://postimg.cc/2bdZKp2N',
        type: 'Biryani',
        non_veg: true,
        nutrients: { calories: 590, protein: 33, carbs: 67, fat: 17, image_url: 'https://postimg.cc/2bdZKp2N', non_veg: true }
    },
    {
        name: 'Chicken 65',
        description: 'Deep-fried crispy chicken marinated in red chillies and South Indian spices – a timeless starter',
        price: 180,
        weight: 200,
        image_url: 'https://postimg.cc/PPj6JhBB',
        type: 'Starter',
        non_veg: true,
        nutrients: { calories: 380, protein: 28, carbs: 22, fat: 20, image_url: 'https://postimg.cc/PPj6JhBB', non_veg: true }
    },
    {
        name: 'Chicken Majestic',
        description: 'Andhra-style dry chicken tossed with green chilli, curry leaves and crisp batter coating',
        price: 200,
        weight: 220,
        image_url: 'https://postimg.cc/crhcJ376',
        type: 'Starter',
        non_veg: true,
        nutrients: { calories: 420, protein: 30, carbs: 25, fat: 22, image_url: 'https://postimg.cc/crhcJ376', non_veg: true }
    },
    {
        name: 'Chicken Tandoori',
        description: 'Tender chicken marinated overnight in yoghurt and spices, roasted in a clay tandoor oven',
        price: 280,
        weight: 300,
        image_url: 'https://ibb.co/YFjdWSrW',
        type: 'Starter',
        non_veg: true,
        nutrients: { calories: 450, protein: 42, carbs: 8, fat: 28, image_url: 'https://ibb.co/YFjdWSrW', non_veg: true }
    },
    {
        name: 'Chilli Chicken',
        description: 'Indo-Chinese crispy chicken tossed in a tangy garlic chilli sauce with capsicum and onions',
        price: 190,
        weight: 200,
        image_url: 'https://ibb.co/xVM5TD3',
        type: 'Starter',
        non_veg: true,
        nutrients: { calories: 360, protein: 26, carbs: 30, fat: 15, image_url: 'https://ibb.co/xVM5TD3', non_veg: true }
    },
    {
        name: 'Paneer Butter Masala',
        description: 'Cottage cheese cubes simmered in a rich, creamy tomato-cashew gravy – a vegetarian classic',
        price: 220,
        weight: 300,
        image_url: 'https://ibb.co/0RpwJ4tP',
        type: 'Curry',
        non_veg: false,
        nutrients: { calories: 480, protein: 18, carbs: 28, fat: 34, image_url: 'https://ibb.co/0RpwJ4tP', non_veg: false }
    },
    {
        name: 'Double Ka Meetha',
        description: 'Traditional Hyderabadi bread pudding soaked in sugar syrup, garnished with nuts and khoya',
        price: 120,
        weight: 180,
        image_url: 'https://ibb.co/ksmLSbRq',
        type: 'Dessert',
        non_veg: false,
        nutrients: { calories: 320, protein: 6, carbs: 52, fat: 10, image_url: 'https://ibb.co/ksmLSbRq', non_veg: false }
    }
];

function shuffleArray(array) {
    const arr = [...array];
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

async function main() {
    console.log('🍽️  Fetching all approved restaurants...');
    const { data: restaurants, error: restErr } = await supabase
        .from('restaurants')
        .select('id, name')
        .eq('status', 'approved');

    if (restErr || !restaurants?.length) {
        console.error('❌ No restaurants found:', restErr?.message);
        return;
    }
    console.log(`✅ Found ${restaurants.length} restaurants.`);

    // image_url is stored inside nutrients JSONB (no schema change needed)

    // Delete previously seeded popular dishes to avoid duplicates on re-run
    console.log('🧹 Cleaning up previously seeded popular dishes...');
    for (const dish of POPULAR_DISHES) {
        const { error: delErr } = await supabase
            .from('food_items')
            .delete()
            .eq('name', dish.name)
            .eq('description', dish.description);  // match description to only delete seeded
        if (delErr) {
            console.warn(`  ⚠️  Cleanup warning for "${dish.name}": ${delErr.message}`);
        }
    }

    let totalInserted = 0;

    for (const dish of POPULAR_DISHES) {
        // Pick 10 random restaurants for this dish
        const shuffled = shuffleArray(restaurants);
        const selected = shuffled.slice(0, Math.min(10, restaurants.length));

        const records = selected.map(restaurant => ({
            restaurant_id: restaurant.id,
            name: dish.name,
            description: dish.description,
            price: dish.price,
            weight: dish.weight,
            nutrients: dish.nutrients,  // image_url & non_veg stored in nutrients JSONB
            is_available: true
        }));

        const { data: inserted, error: insertErr } = await supabase
            .from('food_items')
            .insert(records)
            .select('id');

        if (insertErr) {
            console.error(`  ❌ Failed to insert "${dish.name}": ${insertErr.message}`);
        } else {
            totalInserted += (inserted?.length || 0);
            console.log(`  ✅ "${dish.name}" seeded for ${inserted?.length || 0} restaurants`);
        }
    }

    console.log(`\n🎉 Done! Total popular dish records inserted: ${totalInserted}`);
}

main().catch(console.error);
