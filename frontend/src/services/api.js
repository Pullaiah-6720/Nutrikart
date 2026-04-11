import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

console.log("SUPABASE URL:", import.meta.env.VITE_SUPABASE_URL);
console.log("SUPABASE KEY:", import.meta.env.VITE_SUPABASE_ANON_KEY);

if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error("Supabase environment variables missing");
}

// Supabase Client Initialization

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export const VITE_API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

/**
 * Unified helper to get the current auth token, handling Suapbase sessions, 
 * unconfirmed email bypasses, and super-admin hardcoded sessions.
 */
export const getAuthToken = async () => {
    // 1. Check for hardcoded Super Admin token
    const adminToken = localStorage.getItem('nutrikart_admin_token');
    if (adminToken) return adminToken;

    // 2. Check for Normal User Bypass token (unconfirmed email bypass)
    const bypassed = localStorage.getItem('nutrikart_bypassed_user');
    if (bypassed) {
        try {
            const parsed = JSON.parse(bypassed);
            if (parsed.token) return parsed.token;
        } catch (e) {
            console.error("Bypass token parse error", e);
        }
    }

    // 3. Official Supabase Session
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token || '';
};
