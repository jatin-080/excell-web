import { getSupabasePublicConfig, getSupabaseServerConfig } from "./config";
import { createRestClient, type SupabaseRestClient } from "./rest";

/**
 * Server-side public (anon) Supabase client subject to RLS policies.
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
