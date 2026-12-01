import { getSupabasePublicConfig } from "./config";
import { createRestClient, type SupabaseRestClient } from "./rest";

/**
 * Creates a browser-safe Supabase client using NEXT_PUBLIC_SUPABASE_URL and
 * NEXT_PUBLIC_SUPABASE_ANON_KEY. Returns an inert unconfigured client if
 * environment variables are missing or still hold `.env.example` placeholders.
 *
 * When adding live Supabase Auth cookies later, install `@supabase/ssr` and
 * swap `createRestClient(...)` for `createBrowserClient<Database>(url, anonKey)`.
 */
export function createBrowserSupabaseClient(): SupabaseRestClient {
  const { url, anonKey } = getSupabasePublicConfig();
  return createRestClient({ url, apiKey: anonKey });
}
