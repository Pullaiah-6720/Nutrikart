const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

async function diagnose() {
    console.log("--- DIAGNOSING RIDER ASSIGNMENT ---");
    
    // 1. Check a few users who are riders
    const { data: riders, error: riderError } = await supabase
        .from('users')
        .select('id, full_name, role')
        .eq('role', 'delivery')
        .limit(3);
        
    if (riderError) return console.error("Rider Fetch Error:", riderError);
    console.log("Sample Riders in DB:", riders);

    // 2. Check orders that have a delivery_boy_id
    const { data: orders, error: orderError } = await supabase
        .from('orders')
        .select('id, status, delivery_boy_id')
        .not('delivery_boy_id', 'is', null)
        .limit(3);
        
    if (orderError) return console.error("Order Fetch Error:", orderError);
    console.log("Sample Assigned Orders:", orders);

    if (riders.length > 0 && orders.length > 0) {
        const sampleRiderId = riders[0].id;
        const sampleOrderRiderId = orders[0].delivery_boy_id;
        
        console.log(`Type of User ID: ${typeof sampleRiderId} (${sampleRiderId})`);
        console.log(`Type of Order Rider ID: ${typeof sampleOrderRiderId} (${sampleOrderRiderId})`);
        
        if (typeof sampleRiderId !== typeof sampleOrderRiderId) {
            console.log("CRITICAL MISMATCH DETECTED!");
        }
    }
}

diagnose();
