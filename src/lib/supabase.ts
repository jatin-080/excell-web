import { createClient as createSupabaseJsClient, type SupabaseClient } from "@supabase/supabase-js";
import { createClient as createBrowserSsrClient } from "./supabase/client";
import { getSupabasePublicConfig, isSupabaseConfigured } from "./supabase/config";
import type { Database } from "./supabase/types";

/**
 * Creates or returns a safe Supabase client backed by
 * `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
 *
 * In the browser, delegates to `@supabase/ssr`'s `createBrowserClient` so auth
 * sessions stay synchronized with Next.js App Router HTTP cookies.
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

  if (typeof window !== "undefined") {
    return createBrowserSsrClient();
  }

  return createSupabaseJsClient<Database>(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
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
