import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

console.log("SUPABASE URL:", import.meta.env.VITE_SUPABASE_URL);
console.log("SUPABASE KEY:", import.meta.env.VITE_SUPABASE_ANON_KEY);

if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error("Supabase environment variables missing");
}

// Phase 3: Add test request specifically to check if URL is structurally reachable natively from browser
fetch(supabaseUrl)
    .then(res => console.log("Supabase reachable"))
    .catch(err => console.error("Network error: Supabase is unreachable", err));

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export const VITE_API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
