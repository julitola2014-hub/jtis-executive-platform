import { createClient } from '@supabase/supabase-js';

const supabaseUrl =
  (import.meta.env && import.meta.env.VITE_SUPABASE_URL) ||
  'https://hstorceusyyensfhqmao.supabase.co';

const supabaseAnonKey =
  (import.meta.env && import.meta.env.VITE_SUPABASE_ANON_KEY) ||
  'sb_publishable_Ppm1MvX-W7mFMfsuEd7YiA_Hn5fgu5z';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
