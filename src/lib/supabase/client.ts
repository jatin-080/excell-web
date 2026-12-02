import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabasePublicConfig } from "./config";
import { createRestClient, type SupabaseRestClient } from "./rest";
import type { Database } from "./types";

let browserClient: SupabaseClient<Database> | null = null;

/**
 * Returns a cookie-backed `@supabase/ssr` browser client singleton using
 * `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
 *
 * Returns `null` when environment variables are unset or hold `.env.example`
 * placeholder values so guest/local preview mode works without errors.
 */
export function createClient(): SupabaseClient<Database> | null {
  const { url, anonKey, isConfigured } = getSupabasePublicConfig();
  if (!isConfigured || !url || !anonKey) {
    return null;
  }

  if (typeof window === "undefined") {
    return null;
  }

  if (!browserClient) {
    browserClient = createBrowserClient<Database>(url, anonKey);
  }

  return browserClient;
}

/**
 * Legacy PostgREST helper retained for backwards compatibility with existing imports.
 */
export function createBrowserSupabaseClient(): SupabaseRestClient {
  const { url, anonKey } = getSupabasePublicConfig();
  return createRestClient({ url, apiKey: anonKey });
}
