import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Supabase configuration is missing. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your environment.'
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    // "Remember me" off keeps the session only until the tab is closed
    storage: {
      getItem: (k: string) => sessionStorage.getItem(k) ?? localStorage.getItem(k),
      setItem: (k: string, v: string) => {
        const temporary = localStorage.getItem('sp-remember') === '0';
        (temporary ? sessionStorage : localStorage).setItem(k, v);
        (temporary ? localStorage : sessionStorage).removeItem(k);
      },
      removeItem: (k: string) => { sessionStorage.removeItem(k); localStorage.removeItem(k); },
    },
  },
});
