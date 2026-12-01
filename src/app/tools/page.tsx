import type { Metadata } from "next";
import GradingCalculator from "@/components/GradingCalculator";

export const metadata: Metadata = {
  title: "Tools — Course Grade Calculator | EXCELL",
  description:
    "Interactive course grade calculator and end-term target planner for Electronics and Electrical Engineering courses.",
};

export default function ToolsPage() {
  return <GradingCalculator />;
}
