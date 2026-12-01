import type { Metadata } from "next";
import StaticInfoPage from "@/components/StaticInfoPage";

export const metadata: Metadata = {
  title: "Sign In — Account Access Coming in Phase 2 | EXCELL",
  description:
    "Authentication and personal study bookmarks are scheduled for Phase 2 via Supabase Auth.",
};

export default function SignInPage() {
  return (
    <StaticInfoPage
      eyebrow="Phase 2 Preview"
      title="Account Sign In"
      lead="All Electronics & Electrical notes, practice PYQs, and calculators are freely accessible without an account. Sign in for bookmarks and contributor uploads is planned for Phase 2."
      sections={[
        {
          heading: "Mobile-First OTP Authentication (Upcoming)",
          body: "Sign-in will use email or OTP authentication backed by Supabase Auth with strict row-level security for bookmarks and moderated submissions.",
        },
        {
          heading: "No Login Required for Study Tools",
          body: "You can already use the Grade Calculator, Grade Predictor, CGPA Planner, and Quiz Evaluator preview without creating an account.",
        },
      ]}
      ctaHref="/tools"
      ctaLabel="Open Academic Tools"
    />
  );
}
