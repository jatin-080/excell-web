"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export interface AuthSignInCardProps {
  redirectPath?: string;
  initialError?: string | null;
  variant?: "modal" | "page";
  onClose?: () => void;
}

function getFriendlyAuthError(code: string | null | undefined): string | null {
  if (!code) return null;
  if (code === "auth_cancelled") {
    return "Google sign-in was cancelled. You can continue in local guest mode or try again.";
  }
  if (code === "auth_callback_failed") {
    return "Could not complete sign-in. Please try again or continue in local guest mode.";
  }
  return code;
}

export default function AuthSignInCard({
  redirectPath = "/practice",
  initialError = null,
  variant = "modal",
  onClose,
}: AuthSignInCardProps) {
  const configured = isSupabaseConfigured();
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(() =>
    getFriendlyAuthError(initialError)
  );

  async function handleGoogleSignIn() {
    if (!configured || isRedirecting) return;

    const supabase = createClient();
    if (!supabase) {
      setErrorMessage("Cloud sign-in is not configured in local preview mode.");
      return;
    }

    setIsRedirecting(true);
    setErrorMessage(null);

    const safeNext =
      redirectPath.startsWith("/") &&
      !redirectPath.startsWith("//") &&
      !redirectPath.includes("\\")
        ? redirectPath
        : "/practice";

    const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(
      safeNext
    )}`;

    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
        },
      });
      if (error) {
        setErrorMessage(
          error.message || "Unable to initiate Google sign-in. Please try again."
        );
        setIsRedirecting(false);
      }
    } catch {
      setErrorMessage(
        "Unable to reach authentication service. Please check your connection."
      );
      setIsRedirecting(false);
    }
  }

  return (
    <div
      className={
        variant === "modal"
          ? "w-full max-w-md rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-6 shadow-2xl"
          : "w-full max-w-md rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-6 shadow-[var(--shadow-card)] sm:p-7"
      }
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="mt-0 mb-1 text-xs font-semibold tracking-widest text-[var(--color-accent)] uppercase">
            Account &amp; Sync
          </p>
          {variant === "page" ? (
            <h1 className="m-0 text-xl font-bold tracking-tight text-[var(--color-text-primary)]">
              Sign in to EXCELL
            </h1>
          ) : (
            <h2
              id="signin-modal-title"
              className="m-0 text-xl font-bold tracking-tight text-[var(--color-text-primary)]"
            >
              Sign in to EXCELL
            </h2>
          )}
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign-in dialog"
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-transparent bg-transparent text-sm font-semibold text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-bg-muted)] hover:text-[var(--color-text-primary)]"
          >
            ✕
          </button>
        )}
      </div>

      <p className="mt-2 mb-5 text-sm leading-relaxed text-[var(--color-text-secondary)]">
        Save your mock test attempts, bookmarked questions, and mistake notebook
        across devices.
      </p>

      {!configured ? (
        <div
          role="status"
          className="rounded-xl border border-amber-200 bg-amber-50/80 p-4 text-left"
        >
          <p className="mt-0 mb-1 text-sm font-semibold text-amber-900">
            Cloud sign-in is not configured in local preview mode
          </p>
          <p className="m-0 text-xs leading-relaxed text-amber-800">
            Configure <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code>{" "}
            and <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{" "}
            in <code className="font-mono">.env.local</code> to enable Google
            sign-in. Local guest practice, bookmarks, and attempt history work
            normally in browser storage.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={isRedirecting}
            className="flex w-full cursor-pointer items-center justify-center gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-4 py-2.5 text-sm font-semibold text-[var(--color-text-primary)] shadow-xs transition-colors hover:border-[var(--color-accent)]/50 hover:bg-[var(--color-bg-base)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              aria-hidden="true"
              className="shrink-0"
            >
              <path
                fill="#4285F4"
                d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.27 14.29c-.24-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
              />
            </svg>
            <span>
              {isRedirecting ? "Redirecting to Google..." : "Continue with Google"}
            </span>
          </button>

          {errorMessage && (
            <p
              role="alert"
              className="m-0 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
            >
              {errorMessage}
            </p>
          )}
        </div>
      )}

      <p className="mt-4 mb-0 border-t border-[var(--color-border)] pt-3 text-[0.72rem] leading-relaxed text-[var(--color-text-muted)]">
        Guest practice, calculators, notes, and PYQ browsers remain accessible
        without signing in. Existing local bookmarks and mistakes merge
        automatically when you sign in.
      </p>
    </div>
  );
}
