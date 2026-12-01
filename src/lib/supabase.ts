import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getSupabasePublicConfig, isSupabaseConfigured } from "./supabase/config";
import type { Database } from "./supabase/types";

let browserSupabaseClient: SupabaseClient<Database> | null = null;

/**
 * Creates or returns a safe `@supabase/supabase-js` client backed by
 * `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
 *
 * Returns `null` whenever environment variables are missing, invalid, or still
 * contain `.env.example` placeholder strings so builds and guest/offline usage
 * never crash.
 */
export function getSupabaseClient(): SupabaseClient<Database> | null {
  const { url, anonKey, isConfigured } = getSupabasePublicConfig();
  if (!isConfigured || !url || !anonKey) {
    return null;
  }

  if (typeof window === "undefined") {
    return createClient<Database>(url, anonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
  }

  if (!browserSupabaseClient) {
    browserSupabaseClient = createClient<Database>(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }

  return browserSupabaseClient;
}

export function createSafeSupabaseClient(): SupabaseClient<Database> | null {
  return getSupabaseClient();
}

/**
 * Safe module-level Supabase client handle (`null` when env vars are absent).
 */
export const supabase: SupabaseClient<Database> | null = getSupabaseClient();

export { getSupabasePublicConfig, isSupabaseConfigured };
export type { Database };
export * from "./supabase/types";
