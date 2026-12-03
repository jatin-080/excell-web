import type { Metadata } from "next";
import Link from "next/link";
import CategoryCard from "@/components/CategoryCard";
import Footer from "@/components/Footer";
import HeroSearch from "@/components/HeroSearch";
import {
  FadeInUp,
  StaggerContainer,
  StaggerItem,
  TactileCard,
} from "@/components/MotionPrimitives";
import Navbar from "@/components/Navbar";
import { CATEGORIES } from "@/data/categories";
import { TOOLS_TRAY_ITEMS } from "@/data/navigation";
import { buildPageMetadata } from "@/lib/siteConfig";

export const metadata: Metadata = buildPageMetadata({
  title: "EXCELL — Engineering Study Resources, PYQs & Tools",
  description:
    "Free structured notes, curated PYQs, formula flashcards, CBT practice tests, and engineering calculators for Electronics and Electrical students in India.",
  path: "/",
});

const PLATFORM_HIGHLIGHTS = [
  {
    id: "feature-pyqs",
    href: "/pyqs",
    title: "Previous Year Questions",
    desc: "Original practice question sets organised by subject, term, and topic with step-by-step solutions.",
  },
  {
    id: "feature-notes",
    href: "/resources",
    title: "Subject Notes & Formula Sheets",
    desc: "Concise unit-wise notes, KaTeX formula boxes, and printable quick revision sheets.",
  },
  {
    id: "feature-tools",
    href: "/tools",
    title: "Academic Planners & Calculators",
    desc: "Course grade calculator, target score predictor, CGPA simulator, and ECE/EE utilities.",
  },
  {
    id: "feature-practice",
    href: "/practice",
    title: "CBT Practice & Diagnostics",
    desc: "Timed exam simulator with scientific calculator, weakness heatmap, and topic drills.",
  },
];

export default function HomePage() {
  return (
    <>
      <Navbar />

      <main id="main-content" className="flex-1">
        {/* Hero + Search */}
        <HeroSearch />

        {/* Streams section */}
        <section
          aria-labelledby="streams-heading"
          className="mx-auto w-full max-w-[1800px] px-4 pt-10 pb-12 sm:px-6 lg:px-10 xl:px-12"
        >
          <FadeInUp className="mb-7 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2
                id="streams-heading"
                className="mt-0 mb-1 text-[1.1rem] font-semibold text-[var(--color-text-primary)]"
              >
                Browse by Stream
              </h2>
              <p className="m-0 text-sm text-[var(--color-text-secondary)]">
                Select your engineering discipline to find relevant PYQs, notes,
                and tools.
              </p>
            </div>
            <Link
              href="/streams"
              className="text-xs font-medium text-[var(--color-accent)] no-underline hover:text-[var(--color-accent-hover)]"
            >
              View all streams →
            </Link>
          </FadeInUp>

          {/* Category cards grid */}
          <StaggerContainer className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:gap-5">
            {CATEGORIES.map((category) => (
              <StaggerItem key={category.slug}>
                <CategoryCard category={category} />
              </StaggerItem>
            ))}
          </StaggerContainer>
        </section>

        {/* Academic Tools strip */}
        <section
          aria-labelledby="tools-heading"
          className="mx-auto w-full max-w-[1800px] px-4 pb-12 sm:px-6 lg:px-10 xl:px-12"
        >
          <FadeInUp className="mb-5 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2
                id="tools-heading"
                className="mt-0 mb-1 text-[1.1rem] font-semibold text-[var(--color-text-primary)]"
              >
                Academic Tools
              </h2>
              <p className="m-0 text-sm text-[var(--color-text-secondary)]">
                Interactive calculators and planning utilities ready to run in
                your browser.
              </p>
            </div>
            <Link
              href="/tools"
              className="text-xs font-medium text-[var(--color-accent)] no-underline hover:text-[var(--color-accent-hover)]"
            >
              Open Grade Calculator →
            </Link>
          </FadeInUp>

          <StaggerContainer className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {TOOLS_TRAY_ITEMS.map((tool) => (
              <StaggerItem key={tool.href} className="h-full">
                <TactileCard className="h-full">
                  <Link
                    href={tool.href}
                    className="group flex h-full flex-col justify-between rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 no-underline shadow-[var(--shadow-card)] transition-[border-color,box-shadow] duration-150 hover:border-[var(--color-accent)] hover:shadow-[var(--shadow-card-hover)]"
                  >
                    <div>
                      <div className="mb-2.5 flex items-center justify-between gap-2">
                        <span className="rounded bg-[var(--color-accent-light)] px-2 py-0.5 text-[0.7rem] font-semibold tracking-wide text-[var(--color-accent)]">
                          {tool.badge}
                        </span>
                        <span className="text-xs text-[var(--color-text-muted)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[var(--color-accent)]">
                          →
                        </span>
                      </div>
                      <h3 className="mt-0 mb-1 text-[0.95rem] font-semibold text-[var(--color-text-primary)]">
                        {tool.title}
                      </h3>
                      <p className="m-0 text-xs leading-relaxed text-[var(--color-text-secondary)]">
                        {tool.description}
                      </p>
                    </div>
                  </Link>
                </TactileCard>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </section>

        {/* What you'll find section */}
        <section
          aria-labelledby="features-heading"
          className="border-y border-[var(--color-border)] bg-[var(--color-bg-surface)] py-10"
        >
          <div className="mx-auto w-full max-w-[1800px] px-4 sm:px-6 lg:px-10 xl:px-12">
            <FadeInUp>
              <h2
                id="features-heading"
                className="mt-0 mb-6 text-[1.1rem] font-semibold text-[var(--color-text-primary)]"
              >
                What you&apos;ll find on EXCELL
              </h2>
            </FadeInUp>
            <StaggerContainer className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {PLATFORM_HIGHLIGHTS.map((feature) => (
                <StaggerItem key={feature.id} className="h-full">
                  <TactileCard className="h-full">
                    <Link
                      id={feature.id}
                      href={feature.href}
                      className="block h-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-muted)] p-4 no-underline transition-colors duration-150 hover:border-[var(--color-accent)] hover:bg-[var(--color-bg-surface)]"
                    >
                      <h3 className="mt-0 mb-1.5 text-[0.9rem] font-semibold text-[var(--color-text-primary)]">
                        {feature.title}
                      </h3>
                      <p className="m-0 text-[0.835rem] leading-relaxed text-[var(--color-text-secondary)]">
                        {feature.desc}
                      </p>
                    </Link>
                  </TactileCard>
                </StaggerItem>
              ))}
            </StaggerContainer>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
