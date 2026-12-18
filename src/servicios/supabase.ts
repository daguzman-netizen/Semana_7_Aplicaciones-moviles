import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import 'react-native-url-polyfill/auto';

const URL_SUPABASE = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const CLAVE_PUBLICA = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';

let cliente: SupabaseClient | null = null;

export function supabaseConfigurado(): boolean {
  return URL_SUPABASE.startsWith('https://') && CLAVE_PUBLICA.length > 0;
}

export function obtenerSupabase(): SupabaseClient {
  if (!supabaseConfigurado()) {
    throw new Error('Falta configurar Supabase: revisa el archivo .env');
  }
  if (!cliente) {
    cliente = createClient(URL_SUPABASE, CLAVE_PUBLICA, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
  }
  return cliente;
}