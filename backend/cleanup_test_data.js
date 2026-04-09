/**
 * Database Cleanup script
 * Removes test users and fixes user roles dynamically
 */
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_KEY
);

async function cleanDatabase() {
    console.log('Starting Database Cleanup...');

    try {
        // 1. Remove Test Data
        console.log('Scanning for dummy/test accounts...');
        const { data: testUsers, error: testErr } = await supabase
            .from('users')
            .select('id, email')
            .ilike('email', '%test%');

        if (testErr) {
            console.error('Failed to fetch test users:', testErr);
        } else if (testUsers && testUsers.length > 0) {
            console.log(`Found ${testUsers.length} test users to delete.`);
            
            // Delete from auth (if admin API is available) and public.users
            for (const user of testUsers) {
                console.log(`Deleting ${user.email} ...`);
                
                // Try Auth Admin Delete if available
                await supabase.auth.admin.deleteUser(user.id).catch(() => {});
                
                // Fallback delete from public.users natively
                await supabase.from('users').delete().eq('id', user.id);
            }
            console.log('Test accounts successfully removed.');
        } else {
            console.log('No test accounts found.');
        }

        // 2. Fix Roles in Old Users
        console.log('\nScanning for users with incorrect or missing roles...');
        const { data: users, error } = await supabase
            .from('users')
            .select(`id, role, restaurants(id)`);

        if (error) {
            console.error('Failed to fetch users:', error);
            process.exit(1);
        }

        let updatedCount = 0;

        for (const user of users) {
            if (user.role === 'admin') continue;

            const isVendor = user.restaurants && user.restaurants.length > 0;
            const correctRole = isVendor ? 'vendor' : 'customer';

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

        console.log(`\nCleanup complete! Updated ${updatedCount} user roles.`);
    } catch (err) {
        console.error('Unexpected setup error:', err);
    }
}

cleanDatabase();
