import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

function sanitizeNextPath(rawNext: string | null): string {
  if (!rawNext) return "/practice";
  const trimmed = rawNext.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\")
  ) {
    return "/practice";
  }
  return trimmed;
}

function resolveOrigin(request: NextRequest, requestUrl: URL): string {
  const forwardedHost = request.headers.get("x-forwarded-host");
  if (forwardedHost && process.env.NODE_ENV !== "development") {
    const forwardedProto =
      request.headers.get("x-forwarded-proto") ?? "https";
    return `${forwardedProto}://${forwardedHost}`;
  }
  return requestUrl.origin;
}

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const oauthError = requestUrl.searchParams.get("error");
  const nextPath = sanitizeNextPath(requestUrl.searchParams.get("next"));
  const origin = resolveOrigin(request, requestUrl);

  if (!isSupabaseConfigured()) {
    return NextResponse.redirect(`${origin}${nextPath}`);
  }

  if (code) {
    const supabase = await createClient();
    if (supabase) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        return NextResponse.redirect(`${origin}${nextPath}`);
      }
    }
  }

  const reason =
    oauthError === "access_denied" ? "auth_cancelled" : "auth_callback_failed";
  return NextResponse.redirect(`${origin}/signin?error=${reason}`);
}
