import type { Metadata } from "next";
import StaticInfoPage from "@/components/StaticInfoPage";
import { buildPageMetadata } from "@/lib/siteConfig";

export const metadata: Metadata = buildPageMetadata({
  title: "About EXCELL — Engineering Study Platform",
  description:
    "Clean, brand-neutral, mobile-first engineering study notes, original practice questions, and interactive calculators.",
  path: "/about",
});

export default function AboutPage() {
  return (
    <StaticInfoPage
      eyebrow="About EXCELL"
      title="Built for calm, focused engineering study"
      lead="EXCELL organizes core Electronics and Electrical Engineering subjects, original practice question sets, structured unit notes, formula flashcards, and academic utilities into a distraction-free workspace."
      lastUpdated="December 2026"
      sections={[
        {
          heading: "Brand-Neutral & Syllabus-Aligned",
          body: "Resources are organized purely around foundational engineering disciplines and subject concepts rather than tied to any specific university, institution, or degree title. Content is designed to stay clear and portable across standard Indian technical education curricula.",
        },
        {
          heading: "100% Original Study Material",
          body: "All sample Previous Year Question (PYQ) practice sets, step-by-step derivations, unit study summaries, and quick formula sheets are authored originally or adapted cleanly with worked explanations so learners understand the underlying engineering principles.",
        },
        {
          heading: "Client-Side Academic Toolkit",
          body: "Interactive study tools—including the CBT Practice Simulator, Topic-Wise Weakness Heatmap, Formula Flashcards, Course Grade Calculator, CGPA Planner, and Engineering Mini-Calculators—run reliably in local guest mode right inside your browser with zero mandatory sign-up.",
        },
        {
          heading: "Accessibility & Mobile-First Ergonomics",
          body: "Layouts adapt cleanly from 360px smartphone screens to wide desktop displays, support full keyboard navigation (including Ctrl + K global search), and respect system reduced-motion preferences.",
        },
      ]}
      ctaHref="/practice"
      ctaLabel="Explore Practice Simulator →"
    />
  );
}
