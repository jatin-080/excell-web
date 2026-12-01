import type { Metadata } from "next";
import GradePredictor from "@/components/GradePredictor";

export const metadata: Metadata = {
  title: "Grade Predictor — Target Score & End-Term Projection | EXCELL",
  description:
    "Project required End Term and remaining assessment scores to achieve your target letter grade in engineering courses.",
};

export default function GradePredictorPage() {
  return <GradePredictor />;
}
