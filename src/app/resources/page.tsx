import type { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ResourceBrowserClient from "@/components/ResourceBrowserClient";

export const metadata: Metadata = {
  title: "Subject Notes & Study Resources | EXCELL",
  description:
    "Concise unit-wise engineering notes, key formulas, and conceptual summaries for Electronics and Electrical subjects.",
};

export default function ResourcesPage() {
  return (
    <>
      <Navbar />
      <main id="main-content" className="flex-1">
        <div className="mx-auto w-full max-w-[1800px] px-4 pt-6 sm:px-6 lg:px-10 xl:px-12">
          <div className="flex flex-col gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:justify-between">
            <div>
              <span className="text-[0.68rem] font-semibold tracking-wider text-[var(--color-accent)] uppercase">
                Quick-Recall Mode
              </span>
              <p className="mt-0.5 mb-0 text-sm text-[var(--color-text-secondary)]">
                Review 30 high-yield engineering formulas and rules with
                interactive flip-cards.
              </p>
            </div>
            <Link
              href="/flashcards"
              className="inline-flex shrink-0 items-center justify-center rounded-lg border border-[var(--color-accent)] bg-[var(--color-accent-light)] px-4 py-2 text-xs font-semibold text-[var(--color-accent)] no-underline hover:bg-[var(--color-accent)] hover:text-white"
            >
              Open Formula Flashcards →
            </Link>
          </div>
        </div>
        <ResourceBrowserClient
          mode="notes"
          title="Subject Notes & Study Summaries"
          subtitle="Concise unit-wise notes and formula sheets organized by stream and topic."
        />
      </main>
      <Footer />
    </>
  );
}
