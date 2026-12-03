import type { Metadata } from "next";
import EngineeringCalculatorsClient from "@/components/calculators/EngineeringCalculatorsClient";
import { buildPageMetadata } from "@/lib/siteConfig";

export const metadata: Metadata = buildPageMetadata({
  title: "Engineering Mini-Calculators | EXCELL",
  description:
    "Client-side engineering utilities for number base & two's complement conversion, 2–4 variable K-Map SOP simplification, resistor color codes, RC/RL time constants, and op-amp gain.",
  path: "/tools/calculators",
});

export default function EngineeringCalculatorsPage() {
  return <EngineeringCalculatorsClient />;
}
