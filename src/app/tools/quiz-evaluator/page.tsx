import type { Metadata } from "next";
import QuizEvaluatorClient from "@/components/QuizEvaluatorClient";
import { buildPageMetadata } from "@/lib/siteConfig";

export const metadata: Metadata = buildPageMetadata({
  title: "Quiz Evaluator — Transcript & Response Sheet Scorer | EXCELL",
  description:
    "Paste or upload a .txt, .csv, or .html response sheet to calculate scores, negative marks, accuracy, and section breakdowns locally.",
  path: "/tools/quiz-evaluator",
});

export default function QuizEvaluatorPage() {
  return <QuizEvaluatorClient />;
}
