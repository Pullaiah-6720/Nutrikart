const supabase = require('./src/config/db');

const newRestaurants = [
    { name: "Nawabi Biryani House", cuisine_types: "Hyderabadi,Biryani,North Indian,Mughlai" },
    { name: "Royal Spice Kitchen", cuisine_types: "Hyderabadi,North Indian,Chinese" },
    { name: "Deccan Delight", cuisine_types: "Hyderabadi,Biryani,Chinese,South Indian" },
    { name: "Biryani Adda", cuisine_types: "Biryani,Hyderabadi,Fast Food" },
    { name: "Spice Route Restaurant", cuisine_types: "North Indian,Chinese,Biryani" },
    { name: "Hyderabad Food Court", cuisine_types: "Hyderabadi,South Indian,Fast Food" },
    { name: "Urban Tandoor", cuisine_types: "North Indian,Tandoor,Hyderabadi" },
    { name: "Grand Nawabs", cuisine_types: "Mughlai,Hyderabadi,Biryani" },
    { name: "Foodies Hub", cuisine_types: "Fast Food,Biryani,South Indian" },
    { name: "Tasty Treats", cuisine_types: "Fast Food,South Indian,Chinese" },
    { name: "Pizza & Biryani Junction", cuisine_types: "Italian,Pizza,Biryani,Fast Food" },
    { name: "Fusion Feast", cuisine_types: "Fusion,Pizza,South Indian,Biryani" },
    { name: "Andhra Spice Villa", cuisine_types: "Andhra,South Indian,Biryani" },
    { name: "Delight Dine", cuisine_types: "North Indian,Mughlai,Chinese" },
    { name: "Star Biryani Point", cuisine_types: "Biryani,Hyderabadi,Mughlai" },
    { name: "Green Leaf Kitchen", cuisine_types: "Vegetarian,South Indian,North Indian" },
    { name: "Mughal Darbar", cuisine_types: "Mughlai,North Indian,Hyderabadi" },
    { name: "Express Eats", cuisine_types: "Fast Food,Quick Bites" },
    { name: "Spice Bowl", cuisine_types: "Multi Cuisine,North Indian,Chinese" },
    { name: "Classic Hyderabad Bites", cuisine_types: "Hyderabadi,Traditional,Biryani" }
];

async function seedRestaurants() {
    try {
        console.log('Fetching vendor accounts...');
        
        // 1. Fetch the vendors we created
        const { data: users, error: usersError } = await supabase
            .from('users')
            .select('id, email')
            .like('email', 'vender%@gmail.com');

        if (usersError) throw usersError;

        if (users.length === 0) {
            console.error('No vendor users found. Did you create them first?');
            return;
        }

        console.log(`Found ${users.length} vendor accounts.`);

        // 2. Delete all existing elements from the restaurants table.
        console.log('Deleting existing restaurants...');
        // To delete all, we can delete by a condition that is always true, like id is not null
        const { error: deleteError } = await supabase
            .from('restaurants')
            .delete()
            .neq('id', '00000000-0000-0000-0000-000000000000'); // Deletes all realistically

        if (deleteError) {
            console.error('Error deleting restaurants:', deleteError.message);
        } else {
            console.log('All existing restaurants deleted.');
        }

        // Wait a second for database to reflect deletion just in case
        await new Promise(r => setTimeout(r, 1000));

        // 3. Insert the new 20 restaurants
        const insertPayloads = [];

        // We assign vender1@gmail.com to index 0, vender2 to index 1...
        // Need to parse the number out of the email to map exactly
        // e.g. vender1@gmail.com -> 1
        users.forEach(u => {
            const match = u.email.match(/vender(\d+)@gmail.com/);
            if (match) {
                const vendId = parseInt(match[1]);
                if (vendId >= 1 && vendId <= 20) {
                    const r = newRestaurants[vendId - 1]; // index is vendId - 1
                    
                    if (r) {
                        insertPayloads.push({
                            vendor_id: u.id,
                            name: r.name,
                            cuisine_type: r.cuisine_types,
                            status: 'approved',
                            address: '123 Fake Street', // some defaults
                            city: 'Hyderabad',
                            state: 'Telangana',
                            pincode: '500001',
                            owner_phone: '9876540000',
                            owner_email: u.email,
                            owner_name: u.email.split('@')[0],
                            contact_number: '9876540000',
                            closing_time: '23:00',
                            opening_time: '10:00',
                            restaurant_type: 'Veg & Non-Veg',
                            fssai_number: '12345678901234',
                            fssai_type: 'State',
                            trade_license_number: 'TRADE12345',
                            trade_authority: 'GHMC',
                            owner_address: '123 Fake Street',
                            cooking_oil_type: 'Sunflower',
                            food_category: 'Normal',
                            aadhaar_number: '123412341234'
                        });
                    }
                }
            }
        });

        console.log(`Inserting ${insertPayloads.length} new restaurants...`);
        
        const { error: insertError } = await supabase
            .from('restaurants')
            .insert(insertPayloads);

        if (insertError) {
            console.error('Error inserting restaurants:', JSON.stringify(insertError, null, 2));
            throw insertError;
        }

        console.log('Successfully inserted all new restaurants mapped to vendors!');

    } catch (err) {
        console.error('Error seeding restaurants:', err);
    }
}

seedRestaurants();
