import type { Metadata } from "next";
import QuizEvaluatorClient from "@/components/QuizEvaluatorClient";

export const metadata: Metadata = {
  title: "Quiz Evaluator — Transcript Check Preview | EXCELL",
  description:
    "Upload or paste a quiz transcript to preview upcoming automated evaluation and rubric feedback.",
};

export default function QuizEvaluatorPage() {
  return <QuizEvaluatorClient />;
}
