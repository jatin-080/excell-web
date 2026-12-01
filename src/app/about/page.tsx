import type { Metadata } from "next";
import StaticInfoPage from "@/components/StaticInfoPage";

export const metadata: Metadata = {
  title: "About EXCELL",
  description:
    "Clean, calm, mobile-first study resources and academic tools for Indian technical education students.",
};

export default function AboutPage() {
  return (
    <StaticInfoPage
      eyebrow="About"
      title="Built for calm, focused engineering study"
      lead="EXCELL organizes core engineering subjects, original practice question sets, unit-wise notes, and academic planning calculators into one distraction-free interface."
      sections={[
        {
          heading: "Brand-Neutral & Syllabus-Aligned",
          body: "Resources are structured around standard Electronics and Electrical Engineering concepts rather than tied to a single institution or degree title.",
        },
        {
          heading: "Original Study Material",
          body: "All practice questions and notes are curated or adapted as original educational explanations to keep study material accurate and accessible.",
        },
      ]}
    />
  );
}
