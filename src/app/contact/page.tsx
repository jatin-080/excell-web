import type { Metadata } from "next";
import ContactFeedbackActions from "@/components/ContactFeedbackActions";
import StaticInfoPage from "@/components/StaticInfoPage";
import { buildPageMetadata } from "@/lib/siteConfig";

export const metadata: Metadata = buildPageMetadata({
  title: "Contact & Content Feedback | EXCELL",
  description:
    "Report a question or formula correction, request a new engineering subject, or reach the EXCELL editorial team.",
  path: "/contact",
});

export default function ContactPage() {
  return (
    <StaticInfoPage
      eyebrow="Contact & Feedback"
      title="Corrections, Subject Requests & Inquiries"
      lead="Spotted a LaTeX typo, an ambiguous answer key, or want to request a new engineering module? Reach out or log a structured report directly below."
      lastUpdated="December 2026"
      sections={[
        {
          heading: "Question & Formula Corrections",
          body: "When reporting a practice problem or note formula, include the Question ID or Unit title along with the corrected derivation step so our editorial review can verify and patch it accurately.",
        },
        {
          heading: "New Subject & PYQ Requests",
          body: "Tell us which Electronics, Electrical, or foundational engineering topics, calculator utilities, or formula sheets would help your study schedule most.",
        },
        {
          heading: "Editorial & Compliance Correspondence",
          body: "For content attribution questions, privacy inquiries, or formal correspondence regarding EXCELL (excell.in), contact editorial@excell.in.",
        },
      ]}
      extraContent={<ContactFeedbackActions />}
      ctaHref="/pyqs"
      ctaLabel="Browse PYQ Reader"
    />
  );
}
