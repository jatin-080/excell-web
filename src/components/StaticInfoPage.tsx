import Link from "next/link";
import type { ReactNode } from "react";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";

export interface StaticInfoSection {
  heading: string;
  body: string;
}

export interface StaticInfoPageProps {
  eyebrow: string;
  title: string;
  lead: string;
  lastUpdated?: string;
  sections: StaticInfoSection[];
  extraContent?: ReactNode;
  ctaHref?: string;
  ctaLabel?: string;
}

export default function StaticInfoPage({
  eyebrow,
  title,
  lead,
  lastUpdated,
  sections,
  extraContent,
  ctaHref = "/streams",
  ctaLabel = "Browse Engineering Streams",
}: StaticInfoPageProps) {
  return (
    <>
      <Navbar />
      <main id="main-content" className="flex-1">
        <div className="mx-auto w-full max-w-[1800px] px-4 py-10 sm:px-6 sm:py-12 lg:px-10 xl:px-12">
          <div className="mx-auto max-w-4xl">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="m-0 text-xs font-semibold tracking-widest text-[var(--color-accent)] uppercase">
                {eyebrow}
              </p>
              {lastUpdated && (
                <span className="rounded-full border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-2.5 py-0.5 text-xs font-medium text-[var(--color-text-muted)]">
                  Updated {lastUpdated}
                </span>
              )}
            </div>

            <h1 className="mt-0 mb-3 text-2xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-3xl">
              {title}
            </h1>
            <p className="mt-0 mb-8 text-base leading-relaxed text-[var(--color-text-secondary)]">
              {lead}
            </p>

            <div className="space-y-4">
              {sections.map((section) => (
                <section
                  key={section.heading}
                  className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-5 shadow-[var(--shadow-card)] sm:p-6"
                >
                  <h2 className="mt-0 mb-2 text-base font-semibold text-[var(--color-text-primary)]">
                    {section.heading}
                  </h2>
                  <p className="m-0 text-sm leading-relaxed text-[var(--color-text-secondary)]">
                    {section.body}
                  </p>
                </section>
              ))}
            </div>

            {extraContent && <div className="mt-6">{extraContent}</div>}

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href={ctaHref}
                className="inline-flex items-center rounded-lg bg-[var(--color-accent)] px-4 py-2.5 text-sm font-semibold text-white no-underline hover:bg-[var(--color-accent-hover)]"
              >
                {ctaLabel}
              </Link>
              <Link
                href="/"
                className="inline-flex items-center rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-4 py-2.5 text-sm font-semibold text-[var(--color-text-primary)] no-underline hover:border-[var(--color-accent)]"
              >
                Return Home
              </Link>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
