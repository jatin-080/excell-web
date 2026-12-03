import type { Metadata } from "next";
import StaticInfoPage from "@/components/StaticInfoPage";
import { buildPageMetadata } from "@/lib/siteConfig";

export const metadata: Metadata = buildPageMetadata({
  title: "Privacy Policy | EXCELL",
  description:
    "Privacy-first data practices, local browser storage usage, optional sign-in, and advertising disclosures on EXCELL.",
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <StaticInfoPage
      eyebrow="Legal & Privacy"
      title="Privacy Policy"
      lead="EXCELL operates on a privacy-first, data-minimal model. You can read study notes, solve original practice problems, and use all engineering calculators in guest mode without creating an account."
      lastUpdated="December 2026"
      sections={[
        {
          heading: "1. Local Browser Storage (Guest Mode)",
          body: "Practice attempt summaries, question bookmarks, mistake notebook entries, flashcard mastery states, UI preferences, and locally submitted feedback reports are stored exclusively in your browser's localStorage. Clearing your browser site data removes these records immediately.",
        },
        {
          heading: "2. Optional Account Synchronization",
          body: "If you voluntarily sign in to sync quiz attempts or study progress across devices, authentication is processed securely via Supabase Auth using only the minimum profile metadata (such as your email address and display name) required to maintain your session.",
        },
        {
          heading: "3. Advertising & Third-Party Cookies",
          body: "EXCELL reserves fixed-dimension, non-intrusive display slots to support free educational access. If third-party advertising services such as Google AdSense are enabled, Google and its partners may use cookies or local identifiers to serve contextual or personalized ads based on your prior visits. You may manage or opt out of personalized advertising through Google Ads Settings or your browser cookie controls.",
        },
        {
          heading: "4. Data Security & Statutory Compliance",
          body: "EXCELL does not sell personal student data to third parties. Data collection and retention practices are structured to align with applicable Indian Information Technology Act rules and the Digital Personal Data Protection (DPDP) Act principles of purpose limitation and minimal collection.",
        },
        {
          heading: "5. Policy Updates & Contact",
          body: "We may update this Privacy Policy as new study features or sync capabilities are introduced. Questions or data requests may be logged via the Contact page.",
        },
      ]}
      ctaHref="/contact"
      ctaLabel="Visit Contact Page"
    />
  );
}
