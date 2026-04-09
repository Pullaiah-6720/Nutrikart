const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.error("CRITICAL: Missing Supabase Credentials in Backend .env File");
}

const supabase = createClient(supabaseUrl, supabaseKey);

// Phase 7 + Phase 8: Diagnostic probing to prevent unhandled crashes later
(async () => {
    try {
        console.log("----------------------------");
        console.log("PROBING SUPABASE CONNECTION");
        const { data, error } = await supabase.from("users").select("id").limit(1);
        if (error) {
           console.log("Supabase Probe Error:", error);
        } else {
           console.log("Supabase Probe Success! DB Reachable.");
        }
        console.log("----------------------------");
    } catch (err) {
        console.error("Supabase crash:", err.message);
    }
})();

module.exports = supabase;
