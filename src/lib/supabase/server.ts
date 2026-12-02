import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { getSupabasePublicConfig, getSupabaseServerConfig } from "./config";
import { createRestClient, type SupabaseRestClient } from "./rest";
import type { Database } from "./types";

/**
 * Next.js 16 App Router server-side Supabase SSR client backed by async `cookies()`.
 * Returns `null` safely when Supabase env vars are missing or placeholders.
 */
export async function createClient(): Promise<SupabaseClient<Database> | null> {
  const { url, anonKey, isConfigured } = getSupabasePublicConfig();
  if (!isConfigured || !url || !anonKey) {
    return null;
  }

  const cookieStore = await cookies();

  return createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Server Components cannot mutate cookies directly; src/proxy.ts handles refresh.
        }
      },
    },
  });
}

/**
 * Server-side public (anon) PostgREST client subject to RLS policies.
 * Safe to invoke during local builds even when Supabase env vars are unset.
 */
export function createServerPublicClient(): SupabaseRestClient {
  const { url, anonKey } = getSupabasePublicConfig();
  return createRestClient({ url, apiKey: anonKey });
}

/**
 * Server-only privileged Supabase client backed by SUPABASE_SERVICE_ROLE_KEY.
 * Bypasses RLS — only invoke inside trusted Server Actions or Route Handlers
 * for moderation, admin workflows, or signed-URL generation.
 */
export function createServiceRoleClient(): SupabaseRestClient {
  if (typeof window !== "undefined") {
    throw new Error(
      "createServiceRoleClient() must only be called on the server."
    );
  }

  const serverConfig = getSupabaseServerConfig();
  const rawServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? null;

  if (!serverConfig.hasServiceRoleKey || !rawServiceKey) {
    return createRestClient({ url: null, apiKey: null });
  }

  return createRestClient({
    url: serverConfig.url,
    apiKey: rawServiceKey,
  });
}
