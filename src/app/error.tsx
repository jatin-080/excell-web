"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export default function AppError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  const [cacheCleared, setCacheCleared] = useState(false);

  useEffect(() => {
    console.error(error);
  }, [error]);

  const errorMessage =
    error instanceof Error && error.message
      ? error.message
      : "An unexpected rendering error occurred while loading this page.";

  function handleResetLocalCache() {
    if (typeof window === "undefined") return;
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < window.localStorage.length; i++) {
        const key = window.localStorage.key(i);
        if (key && key.startsWith("excell_")) {
          keysToRemove.push(key);
        }
      }
      for (const key of keysToRemove) {
        window.localStorage.removeItem(key);
      }
      setCacheCleared(true);
    } catch {
      // Ignore storage access errors cleanly.
    }
  }

  return (
    <main
      id="main-content"
      className="mx-auto flex w-full max-w-[1800px] flex-1 items-center justify-center px-4 py-14 sm:px-6 sm:py-20 lg:px-10 xl:px-12"
    >
      <section
        role="alert"
        className="w-full max-w-lg rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-6 shadow-[var(--shadow-card)] sm:p-8"
      >
        <p className="mt-0 mb-1.5 text-xs font-semibold tracking-widest text-[var(--color-accent)] uppercase">
          Recovery
        </p>
        <h1 className="m-0 text-xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-2xl">
          Something interrupted this view
        </h1>
        <p className="mt-2.5 mb-0 text-sm leading-relaxed text-[var(--color-text-secondary)]">
          {errorMessage}
        </p>

        {cacheCleared && (
          <p className="mt-3 mb-0 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
            Cleared local EXCELL study cache. Click Retry to reload cleanly.
          </p>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => retry()}
            className="cursor-pointer rounded-lg border-0 bg-[var(--color-accent)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--color-accent-hover)]"
          >
            Retry
          </button>
          <button
            type="button"
            onClick={handleResetLocalCache}
            className="cursor-pointer rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-4 py-2 text-sm font-medium text-[var(--color-text-secondary)] hover:border-[var(--color-accent)] hover:text-[var(--color-text-primary)]"
          >
            Reset Local Cache
          </button>
          <Link
            href="/"
            className="rounded-lg border border-[var(--color-border)] bg-white px-4 py-2 text-sm font-medium text-[var(--color-text-secondary)] no-underline hover:text-[var(--color-text-primary)]"
          >
            Return Home
          </Link>
        </div>
      </section>
    </main>
  );
}
