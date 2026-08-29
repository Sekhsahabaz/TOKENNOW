import { createClient } from '@supabase/supabase-js';

// Environment variables with fallback to production TokenNow Supabase project
const defaultUrl = 'https://xiefmlaqbzzjauoythto.supabase.co';
const defaultAnonKey = 'sb_publishable_D77PoVWsMQkijPCw1kTWOg_AeC1dXRT';

export const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || defaultUrl;
export const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || defaultAnonKey;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

/**
 * Timeout wrapper for Supabase Auth and Database queries to prevent infinite loading.
 * Rejects with a descriptive error if the promise does not settle within `ms` milliseconds.
 */
export async function withTimeout<T>(
  promise: Promise<T> | PromiseLike<T>,
  ms: number = 8000,
  errorMessage: string = 'Request timed out. Please check your network connection.'
): Promise<T> {
  let timer: any;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error(errorMessage));
    }, ms);
  });

  try {
    const result = await Promise.race([Promise.resolve(promise), timeoutPromise]);
    clearTimeout(timer);
    return result;
  } catch (error) {
    clearTimeout(timer);
    throw error;
  }
}


