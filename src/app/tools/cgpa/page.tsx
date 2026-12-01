import type { Metadata } from "next";
import CgpaPlanner from "@/components/CgpaPlanner";

export const metadata: Metadata = {
  title: "CGPA & Grade Point Planner | EXCELL",
  description:
    "Credit-weighted SGPA and CGPA simulator using the S=10, A=9, B=8, C=7, D=6, E=4, U=0 grade point scale.",
};

export default function CgpaPlannerPage() {
  return <CgpaPlanner />;
}
