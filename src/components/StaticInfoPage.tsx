import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

interface StaticInfoSection {
  heading: string;
  body: string;
}

interface StaticInfoPageProps {
  eyebrow: string;
  title: string;
  lead: string;
  sections: StaticInfoSection[];
  ctaHref?: string;
  ctaLabel?: string;
}

export default function StaticInfoPage({
  eyebrow,
  title,
  lead,
  sections,
  ctaHref = "/streams",
  ctaLabel = "Browse Engineering Streams",
}: StaticInfoPageProps) {
  return (
    <>
      <Navbar />
      <main id="main-content" className="flex-1">
        <div className="mx-auto w-full max-w-[780px] px-4 py-10 sm:px-5 sm:py-12">
          <p className="mt-0 mb-2 text-xs font-semibold tracking-widest text-[var(--color-accent)] uppercase">
            {eyebrow}
          </p>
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
                className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-5 shadow-[var(--shadow-card)]"
              >
                <h2 className="mt-0 mb-1.5 text-base font-semibold text-[var(--color-text-primary)]">
                  {section.heading}
                </h2>
                <p className="m-0 text-sm leading-relaxed text-[var(--color-text-secondary)]">
                  {section.body}
                </p>
              </section>
            ))}
          </div>

          <div className="mt-8">
            <Link
              href={ctaHref}
              className="inline-flex items-center rounded-lg bg-[var(--color-accent)] px-4 py-2 text-sm font-semibold text-white no-underline hover:bg-[var(--color-accent-hover)]"
            >
              {ctaLabel}
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
