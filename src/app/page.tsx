import type { Metadata } from "next";
import Link from "next/link";
import CategoryCard from "@/components/CategoryCard";
import ExamCountdownStrip from "@/components/ExamCountdownStrip";
import Footer from "@/components/Footer";
import HeroSearch from "@/components/HeroSearch";
import {
  FadeInUp,
  MaskedHeading,
  ScrollParallax,
  StaggerContainer,
  StaggerItem,
  TactileCard,
} from "@/components/MotionPrimitives";
import Navbar from "@/components/Navbar";
import ScrollRevealText from "@/components/ScrollRevealText";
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
    desc: "Original syllabus-aligned question sets with progressive hint, formula, and derivation steps.",
  },
  {
    id: "feature-notes",
    href: "/resources",
    title: "Subject Notes & Pinboard",
    desc: "Concise unit-wise KaTeX summaries with custom formula pinning and 2-column A4 print sheets.",
  },
  {
    id: "feature-tools",
    href: "/tools/calculators",
    title: "Engineering Solvers & Visualizers",
    desc: "Live 2nd-order step plots, 555 timing waveforms, AC phasor vectors, K-Maps, and Boolean truth tables.",
  },
  {
    id: "feature-practice",
    href: "/practice",
    title: "CBT Practice & Diagnostics",
    desc: "Timed exam simulation with scientific calculator, time-trap flags, and topic weakness heatmaps.",
  },
];

export default function HomePage() {
  return (
    <>
      <Navbar />

      <main id="main-content" className="flex-1">
        {/* Hero + 120fps Orbital Constellation */}
        <HeroSearch />

        {/* Personal Exam Countdown & Today's 20-Min Session Strip */}
        <ExamCountdownStrip />

        {/* Scroll-Scrubbed Editorial Statement Band */}
        <ScrollRevealText />

        {/* Streams section */}
        <section
          aria-labelledby="streams-heading"
          className="mx-auto w-full max-w-[1800px] px-4 pt-10 pb-12 sm:px-6 lg:px-10 xl:px-12"
        >
          <div className="mb-7 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <MaskedHeading
                id="streams-heading"
                className="mt-0 mb-1 text-[1.1rem] font-semibold text-[var(--color-text-primary)]"
              >
                Browse by Stream
              </MaskedHeading>
              <FadeInUp delay={0.08} distance={8}>
                <p className="m-0 text-sm text-[var(--color-text-secondary)]">
                  Select your engineering discipline to open syllabus subjects,
                  PYQs, and unit notes.
                </p>
              </FadeInUp>
            </div>
            <FadeInUp delay={0.12} distance={8}>
              <Link
                href="/streams"
                className="text-xs font-medium text-[var(--color-accent)] no-underline hover:text-[var(--color-accent-hover)]"
              >
                View all streams →
              </Link>
            </FadeInUp>
          </div>

          {/* Category cards grid */}
          <ScrollParallax range={[8, -8]}>
            <StaggerContainer className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:gap-5">
              {CATEGORIES.map((category) => (
                <StaggerItem key={category.slug}>
                  <CategoryCard category={category} />
                </StaggerItem>
              ))}
            </StaggerContainer>
          </ScrollParallax>
        </section>

        {/* Academic Tools strip */}
        <section
          aria-labelledby="tools-heading"
          className="mx-auto w-full max-w-[1800px] px-4 pb-12 sm:px-6 lg:px-10 xl:px-12"
        >
          <div className="mb-5 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <MaskedHeading
                id="tools-heading"
                className="mt-0 mb-1 text-[1.1rem] font-semibold text-[var(--color-text-primary)]"
              >
                Academic &amp; Engineering Tools
              </MaskedHeading>
              <FadeInUp delay={0.08} distance={8}>
                <p className="m-0 text-sm text-[var(--color-text-secondary)]">
                  Client-side grade planners and interactive ECE/EE solvers ready
                  in your browser.
                </p>
              </FadeInUp>
            </div>
            <FadeInUp delay={0.12} distance={8}>
              <Link
                href="/tools"
                className="text-xs font-medium text-[var(--color-accent)] no-underline hover:text-[var(--color-accent-hover)]"
              >
                Open Grade Calculator →
              </Link>
            </FadeInUp>
          </div>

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
            <MaskedHeading
              id="features-heading"
              className="mt-0 mb-6 text-[1.1rem] font-semibold text-[var(--color-text-primary)]"
            >
              Core Capabilities
            </MaskedHeading>
            <ScrollParallax range={[8, -8]}>
              <StaggerContainer className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {PLATFORM_HIGHLIGHTS.map((feature) => (
                  <StaggerItem key={feature.id} className="h-full">
                    <TactileCard className="h-full">
                      <Link
                        id={feature.id}
                        href={feature.href}
                        className="group block h-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-muted)] p-4 no-underline shadow-[var(--shadow-card)] transition-[border-color,background-color,box-shadow] duration-150 hover:border-[var(--color-accent)] hover:bg-[var(--color-bg-surface)] hover:shadow-[var(--shadow-card-hover)]"
                      >
                        <div className="mb-1.5 flex items-center justify-between gap-2">
                          <h3 className="m-0 text-[0.9rem] font-semibold text-[var(--color-text-primary)]">
                            {feature.title}
                          </h3>
                          <span className="text-xs text-[var(--color-text-muted)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[var(--color-accent)]">
                            →
                          </span>
                        </div>
                        <p className="m-0 text-[0.835rem] leading-relaxed text-[var(--color-text-secondary)]">
                          {feature.desc}
                        </p>
                      </Link>
                    </TactileCard>
                  </StaggerItem>
                ))}
              </StaggerContainer>
            </ScrollParallax>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
