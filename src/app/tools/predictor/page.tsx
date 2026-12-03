import type { Metadata } from "next";
import GradePredictor from "@/components/GradePredictor";
import { buildPageMetadata } from "@/lib/siteConfig";

export const metadata: Metadata = buildPageMetadata({
  title: "Grade Predictor — Target Score & End-Term Projection | EXCELL",
  description:
    "Project required End Term and remaining assessment scores to achieve your target letter grade in engineering courses.",
  path: "/tools/predictor",
});

export default function GradePredictorPage() {
  return <GradePredictor />;
}
