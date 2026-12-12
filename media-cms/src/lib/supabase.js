import { createClient } from '@supabase/supabase-js';

export function getSupabaseConfig() {
  const url = import.meta.env.VITE_SUPABASE_URL?.trim() || '';
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() || '';

  const isConfigured =
    Boolean(url && anonKey) &&
    !url.includes('your-project-id') &&
    !anonKey.includes('your-anon-key');

  return { url, anonKey, isConfigured };
}

let cachedClient = null;
let cachedSignature = '';

export function getSupabaseClient() {
  const { url, anonKey, isConfigured } = getSupabaseConfig();
  if (!isConfigured) return null;

  const sig = `${url}::${anonKey}`;
  if (!cachedClient || cachedSignature !== sig) {
    cachedClient = createClient(url, anonKey);
    cachedSignature = sig;
  }
  return cachedClient;
}
