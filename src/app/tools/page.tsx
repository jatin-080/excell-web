import type { Metadata } from "next";
import GradingCalculator from "@/components/GradingCalculator";
import { buildPageMetadata } from "@/lib/siteConfig";

export const metadata: Metadata = buildPageMetadata({
  title: "Tools — Course Grade Calculator | EXCELL",
  description:
    "Interactive course grade calculator and end-term target planner for Electronics and Electrical Engineering courses.",
  path: "/tools",
});

export default function ToolsPage() {
  return <GradingCalculator />;
}
