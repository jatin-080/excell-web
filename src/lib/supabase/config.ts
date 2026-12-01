/**
 * Runtime-safe environment variable inspection for Supabase and Cloudflare R2.
 * Never throws at build time when `.env.local` is not configured yet.
 */

export interface SupabasePublicConfig {
  url: string | null;
  anonKey: string | null;
  isConfigured: boolean;
}

export interface SupabaseServerConfig extends SupabasePublicConfig {
  hasServiceRoleKey: boolean;
}

export interface R2StorageConfigStatus {
  bucketName: string;
  publicUrl: string | null;
  isConfigured: boolean;
}

const PLACEHOLDER_TOKENS = [
  "your-project-ref",
  "your-supabase-anon-key",
  "your-supabase-service-role-key",
  "your-cloudflare-account-id",
  "your-r2-access-key-id",
  "your-r2-secret-access-key",
  "your-r2-public-url",
];

function cleanEnvValue(value: string | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  if (PLACEHOLDER_TOKENS.some((token) => lower.includes(token))) {
    return null;
  }
  return trimmed;
}

function isValidHttpUrl(value: string | null): value is string {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function getSupabasePublicConfig(): SupabasePublicConfig {
  const rawUrl = cleanEnvValue(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const url = isValidHttpUrl(rawUrl) ? rawUrl.replace(/\/+$/, "") : null;
  const anonKey = cleanEnvValue(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

  return {
    url,
    anonKey,
    isConfigured: Boolean(url && anonKey),
  };
}

export function isSupabaseConfigured(): boolean {
  return getSupabasePublicConfig().isConfigured;
}

export function getSupabaseServerConfig(): SupabaseServerConfig {
  const pub = getSupabasePublicConfig();
  const serviceKey =
    typeof window === "undefined"
      ? cleanEnvValue(process.env.SUPABASE_SERVICE_ROLE_KEY)
      : null;

  return {
    ...pub,
    hasServiceRoleKey: Boolean(pub.url && serviceKey),
  };
}

export function getR2ConfigStatus(): R2StorageConfigStatus {
  const bucketName =
    cleanEnvValue(process.env.R2_BUCKET_NAME) ?? "excell-resources";
  const publicUrl = cleanEnvValue(process.env.R2_PUBLIC_URL);
  const accountId =
    typeof window === "undefined"
      ? cleanEnvValue(process.env.R2_ACCOUNT_ID)
      : null;
  const accessKey =
    typeof window === "undefined"
      ? cleanEnvValue(process.env.R2_ACCESS_KEY_ID)
      : null;
  const secretKey =
    typeof window === "undefined"
      ? cleanEnvValue(process.env.R2_SECRET_ACCESS_KEY)
      : null;

  return {
    bucketName,
    publicUrl: isValidHttpUrl(publicUrl) ? publicUrl.replace(/\/+$/, "") : null,
    isConfigured: Boolean(accountId && accessKey && secretKey),
  };
}
