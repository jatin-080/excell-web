import type { Metadata } from "next";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import PracticeSimulatorClient from "@/components/PracticeSimulatorClient";
import { buildPageMetadata } from "@/lib/siteConfig";

export const metadata: Metadata = buildPageMetadata({
  title: "Practice & Mock Test Simulator — Quiz Prep | EXCELL",
  description:
    "Interactive 4-stage engineering CBT mock test and practice simulator with Dual UI modes, scientific calculator, and detailed performance analytics.",
  path: "/practice",
});

export default function PracticePage() {
  return (
    <PracticeSimulatorClient navbar={<Navbar />} footer={<Footer />} />
  );
}
