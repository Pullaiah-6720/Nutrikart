/**
 * Data Cleanup script to ensure user roles strictly separate Vendors and Customers.
 */
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_KEY
);

async function cleanRoles() {
    console.log('Starting User Role Cleanup...');

    try {
        // Fetch all users with their restaurants
        const { data: users, error } = await supabase
            .from('users')
            .select(`id, role, restaurants(id)`);

        if (error) {
            console.error('Failed to fetch users:', error);
            process.exit(1);
        }

        let updatedCount = 0;

        for (const user of users) {
            // Do not override admins implicitly
            if (user.role === 'admin') continue;

            const isVendor = user.restaurants && user.restaurants.length > 0;
            const correctRole = isVendor ? 'vendor' : 'customer';

            // Only update if it doesn't match the correct role (including missing or empty roles)
            if (user.role !== correctRole || !user.role) {
                console.log(`Fixing user ${user.id} -> ${correctRole}`);
                const { error: updateErr } = await supabase
                    .from('users')
                    .update({ role: correctRole })
                    .eq('id', user.id);

                if (updateErr) {
                    console.error(`Failed to update ${user.id}:`, updateErr.message);
                } else {
                    updatedCount++;
                }
            }
        }

        console.log(`Cleanup complete! Updated ${updatedCount} users.`);
    } catch (err) {
        console.error('Unexpected setup error:', err);
    }
}

cleanRoles();
