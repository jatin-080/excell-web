import type { Metadata } from "next";
import CgpaPlanner from "@/components/CgpaPlanner";
import { buildPageMetadata } from "@/lib/siteConfig";

export const metadata: Metadata = buildPageMetadata({
  title: "CGPA & Grade Point Planner | EXCELL",
  description:
    "Credit-weighted SGPA and CGPA simulator using the S=10, A=9, B=8, C=7, D=6, E=4, U=0 grade point scale.",
  path: "/tools/cgpa",
});

export default function CgpaPlannerPage() {
  return <CgpaPlanner />;
}
