import type { Metadata } from "next";
import Link from "next/link";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";

export const metadata: Metadata = {
  title: "404 — Page Not Found | EXCELL",
  description:
    "The requested page could not be located on EXCELL. Return to the homepage or open the Practice Simulator.",
};

export default function NotFound() {
  return (
    <>
      <Navbar />
      <main id="main-content" className="flex flex-1 items-center">
        <div className="mx-auto w-full max-w-[1800px] px-4 py-14 sm:px-6 sm:py-20 lg:px-10 xl:px-12">
          <div className="mx-auto max-w-xl rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-6 text-center shadow-[var(--shadow-card)] sm:p-10">
            <span className="inline-flex items-center rounded-full border border-[var(--color-border)] bg-[var(--color-bg-muted)] px-3 py-1 font-mono text-xs font-bold tracking-wider text-[var(--color-accent)] uppercase">
              Error 404
            </span>

            <h1 className="mt-4 mb-2 text-2xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-3xl">
              Page not found
            </h1>

            <p className="mx-auto mt-0 mb-6 max-w-md text-sm leading-relaxed text-[var(--color-text-secondary)] sm:text-base">
              The study module, URL, or resource you requested does not exist or
              may have moved. Jump straight back to the Practice Simulator or
              return to the homepage.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/practice"
                className="inline-flex items-center rounded-lg bg-[var(--color-accent)] px-5 py-2.5 text-sm font-semibold text-white no-underline transition-colors hover:bg-[var(--color-accent-hover)]"
              >
                Go to Practice Simulator →
              </Link>
              <Link
                href="/"
                className="inline-flex items-center rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-5 py-2.5 text-sm font-semibold text-[var(--color-text-primary)] no-underline transition-colors hover:border-[var(--color-accent)]"
              >
                Return to Home
              </Link>
            </div>

            <div className="mt-7 border-t border-[var(--color-border)] pt-5">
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
