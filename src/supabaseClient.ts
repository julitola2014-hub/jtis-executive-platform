import { createClient } from '@supabase/supabase-js';

// Supabase is the single identity and database layer. No URL or key is hardcoded: set them in .env (see .env.example).
// The anon / publishable key is designed to be public, but it is only safe together with strict Row Level Security
// (see supabase/migrations/20261124_tighten_rls.sql).
// Vite injects import.meta.env in the browser build; the process.env fallback exists so unit tests can run under Node.
const nodeEnv: Record<string, string | undefined> = typeof process !== 'undefined' && process.env ? process.env : {};
const supabaseUrl = (import.meta.env?.VITE_SUPABASE_URL ?? nodeEnv.VITE_SUPABASE_URL) as string | undefined;
const supabaseAnonKey = (import.meta.env?.VITE_SUPABASE_ANON_KEY ?? nodeEnv.VITE_SUPABASE_ANON_KEY) as string | undefined;

if (!supabaseUrl || !supabaseAnonKey) {
  // Fail loudly instead of silently talking to somebody else's project.
  throw new Error('Supabase is not configured: set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your .env file.');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
});
