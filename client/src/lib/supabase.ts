import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
const hasValidUrl = Boolean(supabaseUrl && /^https:\/\/[^\s/]+\.supabase\.co\/?$/.test(supabaseUrl));

export const supabaseConfigured = Boolean(hasValidUrl && supabaseAnonKey);

let client: SupabaseClient | null = null;
if (supabaseConfigured) {
  try {
    client = createClient(supabaseUrl!, supabaseAnonKey!, {
      auth: {
        autoRefreshToken: true,
        detectSessionInUrl: true,
        persistSession: true,
      },
    });
  } catch (error) {
    console.error("[Supabase] Configuração inválida:", error);
  }
}

export const supabase = client;
