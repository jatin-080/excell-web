import type { Metadata } from "next";
import Link from "next/link";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import NotFoundSearchButton from "@/components/NotFoundSearchButton";

export const metadata: Metadata = {
  title: "404 — Page Not Found | EXCELL",
  description:
    "The requested page could not be located on EXCELL. Return Home, browse Streams, open Practice, or search with Ctrl + K.",
};

export default function NotFound() {
  return (
    <>
      <Navbar />
      <main id="main-content" className="flex flex-1 items-center">
        <div className="mx-auto w-full max-w-[1800px] px-4 py-14 sm:px-6 sm:py-20 lg:px-10 xl:px-12">
          <div className="mx-auto max-w-2xl rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-6 text-center shadow-[var(--shadow-card)] sm:p-10">
            <div className="mx-auto mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-accent)]">
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M9.5 9.5a2.5 2.5 0 0 1 5 .5c0 1.8-2.5 2.2-2.5 4" />
                <circle cx="12" cy="17.2" r="0.6" fill="currentColor" />
              </svg>
            </div>

            <div>
              <span className="inline-flex items-center rounded-full border border-[var(--color-border)] bg-[var(--color-bg-muted)] px-3 py-1 font-mono text-xs font-bold tracking-wider text-[var(--color-accent)] uppercase">
                Error 404 · Route Not Found
              </span>
            </div>

            <h1 className="mt-4 mb-2 text-2xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-3xl">
              Page not found
            </h1>

            <p className="mx-auto mt-0 mb-6 max-w-lg text-sm leading-relaxed text-[var(--color-text-secondary)] sm:text-base">
              The subject hub, note unit, or URL you requested does not exist or
              may have moved. Jump back to Home, Streams, Practice, or search
              across the entire platform.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <Link
                href="/"
                className="inline-flex items-center rounded-lg bg-[var(--color-accent)] px-4 py-2.5 text-sm font-semibold text-white no-underline transition-colors hover:bg-[var(--color-accent-hover)]"
              >
                ← Back to Home
              </Link>
              <Link
                href="/streams"
                className="inline-flex items-center rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-4 py-2.5 text-sm font-semibold text-[var(--color-text-primary)] no-underline transition-colors hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
              >
                Browse Streams
              </Link>
              <Link
                href="/practice"
                className="inline-flex items-center rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-4 py-2.5 text-sm font-semibold text-[var(--color-text-primary)] no-underline transition-colors hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
              >
                Practice Simulator →
              </Link>
              <NotFoundSearchButton />
            </div>

            <div className="mt-8 border-t border-[var(--color-border)] pt-5">
              <p className="mt-0 mb-2.5 text-xs font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">
                Quick Study Links
              </p>
              <div className="flex flex-wrap justify-center gap-x-5 gap-y-1.5 text-xs font-medium">
                <Link
                  href="/pyqs"
                  className="text-[var(--color-accent)] no-underline hover:underline"
                >
                  PYQ Reader
                </Link>
                <Link
                  href="/resources"
                  className="text-[var(--color-accent)] no-underline hover:underline"
                >
                  Unit Notes
                </Link>
                <Link
                  href="/flashcards"
                  className="text-[var(--color-accent)] no-underline hover:underline"
                >
                  Formula Flashcards
                </Link>
                <Link
                  href="/pinboard"
                  className="text-[var(--color-accent)] no-underline hover:underline"
                >
                  Pinboard
                </Link>
                <Link
                  href="/progress"
                  className="text-[var(--color-accent)] no-underline hover:underline"
                >
                  Progress Heatmap
                </Link>
                <Link
                  href="/tools/calculators"
                  className="text-[var(--color-accent)] no-underline hover:underline"
                >
                  Engg. Calculators
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
