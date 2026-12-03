"use client";

import { useState } from "react";
import KMapSimplifierCalculator from "@/components/calculators/KMapSimplifierCalculator";
import NumberSystemCalculator from "@/components/calculators/NumberSystemCalculator";
import OpAmpGainCalculator from "@/components/calculators/OpAmpGainCalculator";
import ResistorRcRlCalculator from "@/components/calculators/ResistorRcRlCalculator";

type UtilityTab = "number-system" | "kmap" | "resistor-rc-rl" | "opamp";

const UTILITY_TABS: Array<{
  id: UtilityTab;
  label: string;
  subtitle: string;
}> = [
  {
    id: "number-system",
    label: "Number System & 2's Comp",
    subtitle: "Binary, Octal, Decimal, Hex & 4/8/16-bit Signed",
  },
  {
    id: "kmap",
    label: "K-Map & Boolean SOP",
    subtitle: "2, 3 & 4-Variable Interactive Karnaugh Map",
  },
  {
    id: "resistor-rc-rl",
    label: "Resistor & RC/RL",
    subtitle: "4/5-Band Color Decoder + Time Constant",
  },
  {
    id: "opamp",
    label: "Op-Amp Gain",
    subtitle: "Inverting, Non-Inverting & Differential",
  },
];

export default function EngineeringCalculatorsClient() {
  const [activeTab, setActiveTab] = useState<UtilityTab>("number-system");

  return (
    <div className="mx-auto w-full max-w-[1800px] px-4 py-8 sm:px-6 sm:py-10 lg:px-10 xl:px-12">
      {/* Page Header */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mt-0 mb-1 text-xs font-semibold tracking-widest text-[var(--color-accent)] uppercase">
            Engineering Mini-Calculators
          </p>
          <h1 className="m-0 text-2xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-3xl">
            Electronics &amp; Digital Logic Toolkit
          </h1>
          <p className="mt-1.5 mb-0 max-w-2xl text-base text-[var(--color-text-secondary)]">
            Four client-side engineering utilities for radix conversion,
            Karnaugh map Boolean minimization, resistor color codes, RC/RL
            transients, and operational amplifier stages.
          </p>
        </div>

        <div className="shrink-0 self-start rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--color-text-secondary)] shadow-[var(--shadow-card)] sm:self-auto">
          100% Client-Side · Live Equations
        </div>
      </div>

      {/* Sub-Switcher */}
      <div
        role="tablist"
        aria-label="Select engineering utility"
        className="mb-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4"
      >
        {UTILITY_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`cursor-pointer rounded-xl border p-3.5 text-left transition-colors duration-150 ${
                isActive
                  ? "border-[var(--color-accent)] bg-[var(--color-accent-light)]/75 shadow-[var(--shadow-card)]"
                  : "border-[var(--color-border)] bg-[var(--color-bg-surface)] hover:border-[var(--color-accent)]/40"
              }`}
            >
              <div
                className={`text-sm font-semibold ${
                  isActive
                    ? "text-[var(--color-accent)]"
                    : "text-[var(--color-text-primary)]"
                }`}
              >
                {tab.label}
              </div>
              <div className="mt-0.5 text-xs text-[var(--color-text-secondary)]">
                {tab.subtitle}
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Utility Panel */}
      <div>
        {activeTab === "number-system" && <NumberSystemCalculator />}
        {activeTab === "kmap" && <KMapSimplifierCalculator />}
        {activeTab === "resistor-rc-rl" && <ResistorRcRlCalculator />}
        {activeTab === "opamp" && <OpAmpGainCalculator />}
      </div>
    </div>
  );
}
