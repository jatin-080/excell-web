import type { Metadata } from "next";
import QuizEvaluatorClient from "@/components/QuizEvaluatorClient";

export const metadata: Metadata = {
  title: "Quiz Evaluator — Transcript & Response Sheet Scorer | EXCELL",
  description:
    "Paste or upload a .txt, .csv, or .html response sheet to calculate scores, negative marks, accuracy, and section breakdowns locally.",
};

export default function QuizEvaluatorPage() {
  return <QuizEvaluatorClient />;
}
