import type { Metadata } from "next";
import StaticInfoPage from "@/components/StaticInfoPage";

export const metadata: Metadata = {
  title: "Contact | EXCELL",
  description: "Reach out regarding content corrections, feedback, or academic resource contributions.",
};

export default function ContactPage() {
  return (
    <StaticInfoPage
      eyebrow="Contact"
      title="Feedback & Content Contributions"
      lead="Spotted an equation typo or want to suggest a subject module? Community submissions will be supported through the moderated contributor workflow in Phase 2."
      sections={[
        {
          heading: "Content Quality & Moderation",
          body: "Every user-submitted note or practice paper enters a moderation queue before public approval to keep study material reliable.",
        },
        {
          heading: "General Inquiries",
          body: "Contact channels and contributor guidelines are being finalized alongside our Phase 2 database and storage rollout.",
        },
      ]}
    />
  );
}
