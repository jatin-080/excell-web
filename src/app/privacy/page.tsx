import type { Metadata } from "next";
import StaticInfoPage from "@/components/StaticInfoPage";

export const metadata: Metadata = {
  title: "Privacy Policy | EXCELL",
  description: "Privacy-first principles and minimal data collection standards on EXCELL.",
};

export default function PrivacyPage() {
  return (
    <StaticInfoPage
      eyebrow="Legal & Privacy"
      title="Privacy Policy"
      lead="EXCELL follows a privacy-first approach: browse study notes, PYQs, and all interactive grade calculators locally in your browser without tracking cookies or mandatory sign-ups."
      sections={[
        {
          heading: "Minimal Data Collection",
          body: "Currently, grade calculations, CGPA plans, and quiz transcript previews run locally in your browser session and are not transmitted to external servers.",
        },
        {
          heading: "Future Account Data Protection",
          body: "When optional accounts launch in Phase 2, data handling will adhere strictly to applicable Indian IT Act and DPDP Act data-minimization standards.",
        },
      ]}
    />
  );
}
