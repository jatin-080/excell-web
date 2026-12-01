import type { Metadata } from "next";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import PracticeSimulatorClient from "@/components/PracticeSimulatorClient";

export const metadata: Metadata = {
  title: "Practice & Mock Test Simulator — Quiz Prep | EXCELL",
  description:
    "Interactive 4-stage engineering CBT mock test and practice simulator with Dual UI modes, scientific calculator, and detailed performance analytics.",
};

export default function PracticePage() {
  return (
    <PracticeSimulatorClient navbar={<Navbar />} footer={<Footer />} />
  );
}
