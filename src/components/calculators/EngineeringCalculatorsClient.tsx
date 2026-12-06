"use client";

import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useReducedMotion,
} from "framer-motion";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { EXEC_EASE, EXEC_SPRING } from "@/components/MotionPrimitives";
const AcPhasorCalculator = dynamic(() => import("@/components/calculators/AcPhasorCalculator"), { loading: () => <p role="status" className="p-6 text-sm">Opening calculator…</p> });
const BooleanTruthTableCalculator = dynamic(() => import("@/components/calculators/BooleanTruthTableCalculator"), { loading: () => <p role="status" className="p-6 text-sm">Opening calculator…</p> });
const KMapSimplifierCalculator = dynamic(() => import("@/components/calculators/KMapSimplifierCalculator"), { loading: () => <p role="status" className="p-6 text-sm">Opening calculator…</p> });
const NumberSystemCalculator = dynamic(() => import("@/components/calculators/NumberSystemCalculator"), { loading: () => <p role="status" className="p-6 text-sm">Opening calculator…</p> });
const OpAmpGainCalculator = dynamic(() => import("@/components/calculators/OpAmpGainCalculator"), { loading: () => <p role="status" className="p-6 text-sm">Opening calculator…</p> });
const ResistorRcRlCalculator = dynamic(() => import("@/components/calculators/ResistorRcRlCalculator"), { loading: () => <p role="status" className="p-6 text-sm">Opening calculator…</p> });
const SecondOrderResponseCalculator = dynamic(() => import("@/components/calculators/SecondOrderResponseCalculator"), { loading: () => <p role="status" className="p-6 text-sm">Opening calculator…</p> });
const Timer555ResistorCalculator = dynamic(() => import("@/components/calculators/Timer555ResistorCalculator"), { loading: () => <p role="status" className="p-6 text-sm">Opening calculator…</p> });

type UtilityTab =
  | "number-system"
  | "kmap"
  | "resistor-rc-rl"
  | "opamp"
  | "ac-phasor"
  | "second-order"
  | "timer-e12"
  | "boolean-truth";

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
  {
    id: "ac-phasor",
    label: "AC Phasor & Impedance",
    subtitle: "R + jX ↔ Polar, RLC Resonance & PF Cap",
  },
  {
    id: "second-order",
    label: "2nd-Order Response",
    subtitle: "Damping Regime, Overshoot Mp, tp & ts",
  },
  {
    id: "timer-e12",
    label: "555 Timer & E12/E24",
    subtitle: "Astable Duty/Freq & Standard Resistor Pairs",
  },
  {
    id: "boolean-truth",
    label: "Boolean → Truth Table",
    subtitle: "Expression Parser, Truth Table, Σm & ΠM",
  },
];

function EngineeringCalculatorsInner({
  initialTab,
}: {
  initialTab: UtilityTab;
}) {
  const shouldReduce = useReducedMotion();
  const [activeTab, setActiveTab] = useState<UtilityTab>(initialTab);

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
            Eight client-side engineering utilities for radix conversion,
            Karnaugh maps, Boolean truth tables, resistor codes, op-amp stages,
            AC phasors, 2nd-order control responses, and 555/E12 bench math.
          </p>
        </div>

        <div className="shrink-0 self-start rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--color-text-secondary)] shadow-[var(--shadow-card)] sm:self-auto">
          100% Client-Side · Live Equations
        </div>
      </div>

      {/* Sub-Switcher with shared layoutId indicator — horizontal swipe strip on mobile */}
      <LayoutGroup id="calc-utility-tabs">
        <div
          role="tablist"
          aria-label="Select engineering utility"
          className="mb-6 flex flex-nowrap items-stretch gap-2.5 overflow-x-auto pb-1.5 sm:grid sm:grid-cols-2 sm:overflow-visible sm:pb-0 lg:grid-cols-4"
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
                className={`relative min-w-[210px] shrink-0 cursor-pointer rounded-xl border p-3.5 text-left transition-colors duration-150 sm:min-w-0 ${
                  isActive
                    ? "border-[var(--color-accent)] shadow-[var(--shadow-card)]"
                    : "border-[var(--color-border)] bg-[var(--color-bg-surface)] hover:border-[var(--color-accent)]/40"
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="calc-subtab-pill"
                    transition={shouldReduce ? { duration: 0 } : EXEC_SPRING}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-[11px] bg-[var(--color-accent-light)]/75"
                  />
                )}
                <div
                  className={`relative z-10 text-sm font-semibold ${
                    isActive
                      ? "text-[var(--color-accent)]"
                      : "text-[var(--color-text-primary)]"
                  }`}
                >
                  {tab.label}
                </div>
                <div className="relative z-10 mt-0.5 text-xs text-[var(--color-text-secondary)]">
                  {tab.subtitle}
                </div>
              </button>
            );
          })}
        </div>
      </LayoutGroup>

      {/* Active Utility Panel */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={activeTab}
          initial={shouldReduce ? { opacity: 1 } : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={shouldReduce ? { opacity: 0 } : { opacity: 0, y: -4 }}
          transition={
            shouldReduce
              ? { duration: 0 }
              : { duration: 0.18, ease: EXEC_EASE }
          }
        >
          {activeTab === "number-system" && <NumberSystemCalculator />}
          {activeTab === "kmap" && <KMapSimplifierCalculator />}
          {activeTab === "resistor-rc-rl" && <ResistorRcRlCalculator />}
          {activeTab === "opamp" && <OpAmpGainCalculator />}
          {activeTab === "ac-phasor" && <AcPhasorCalculator />}
          {activeTab === "second-order" && <SecondOrderResponseCalculator />}
          {activeTab === "timer-e12" && <Timer555ResistorCalculator />}
          {activeTab === "boolean-truth" && <BooleanTruthTableCalculator />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function resolveInitialTab(raw: string | null): UtilityTab {
  if (!raw) return "number-system";
  const matched = UTILITY_TABS.find((t) => t.id === raw.trim());
  return matched ? matched.id : "number-system";
}

function EngineeringCalculatorsWithParams() {
  const searchParams = useSearchParams();
  const initialTab = resolveInitialTab(searchParams.get("tab"));
  return (
    <EngineeringCalculatorsInner key={initialTab} initialTab={initialTab} />
  );
}

export default function EngineeringCalculatorsClient() {
  return (
    <Suspense
      fallback={<EngineeringCalculatorsInner initialTab="number-system" />}
    >
      <EngineeringCalculatorsWithParams />
    </Suspense>
  );
}
