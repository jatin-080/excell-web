import type { Metadata } from "next";
import StaticInfoPage from "@/components/StaticInfoPage";

export const metadata: Metadata = {
  title: "Terms of Use | EXCELL",
  description: "Educational usage guidelines and original content terms for EXCELL.",
};

export default function TermsPage() {
  return (
    <StaticInfoPage
      eyebrow="Legal"
      title="Terms of Use"
      lead="EXCELL resources and calculators are provided strictly for personal educational study and academic planning."
      sections={[
        {
          heading: "Educational Use Only",
          body: "Grade predictions and CGPA simulations are planning aids based on standard evaluation formulas. Always verify final grading rules with your official course syllabus.",
        },
        {
          heading: "Original Practice Material",
          body: "Practice questions and topic summaries are original study aids and must not be redistributed commercially without permission.",
        },
      ]}
    />
  );
}
