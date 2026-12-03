import type { Metadata } from "next";
import StaticInfoPage from "@/components/StaticInfoPage";
import { buildPageMetadata } from "@/lib/siteConfig";

export const metadata: Metadata = buildPageMetadata({
  title: "Terms of Use | EXCELL",
  description:
    "Educational usage guidelines, academic planning disclaimers, and content terms for EXCELL.",
  path: "/terms",
});

export default function TermsPage() {
  return (
    <StaticInfoPage
      eyebrow="Legal"
      title="Terms of Use"
      lead="By accessing EXCELL, you agree to use its study notes, practice sets, simulators, and calculators solely for lawful, personal educational purposes."
      lastUpdated="December 2026"
      sections={[
        {
          heading: "1. Educational Use & Content Accuracy",
          body: "All unit summaries, derivations, flashcards, and sample practice questions on EXCELL are provided as educational study aids. While care is taken to verify technical derivations and KaTeX formulas, EXCELL makes no warranty of completeness and is not responsible for examination outcomes.",
        },
        {
          heading: "2. Academic Planners & Calculators Disclaimer",
          body: "Outputs from the Course Grade Calculator, Target Score Predictor, CGPA Planner, Quiz Evaluator, and Engineering Mini-Calculators are informational simulations only. Always confirm official grading weights, passing thresholds, and laboratory specifications with your official syllabus.",
        },
        {
          heading: "3. Original Material & Acceptable Use",
          body: "Original study notes, curated sample questions, and software tools published on EXCELL may be printed or saved as PDFs for individual personal study. Automated scraping, bulk mirroring, or commercial redistribution without prior written consent is prohibited.",
        },
        {
          heading: "4. Service Availability",
          body: "Features, subject catalogs, and local storage schemas may evolve over time to improve study workflows. EXCELL reserves the right to modify or discontinue tools without prior notice.",
        },
      ]}
      ctaHref="/resources"
      ctaLabel="Browse Study Notes"
    />
  );
}
