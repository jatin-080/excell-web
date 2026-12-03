"use client";

import { LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { useMemo, useState } from "react";
import MathText from "@/components/MathText";
import { EXEC_EASE, EXEC_SPRING } from "@/components/MotionPrimitives";
import {
  calculateOpAmp,
  type OpAmpTopology,
} from "@/lib/engineeringCalculators";

const TOPOLOGIES: Array<{ id: OpAmpTopology; label: string }> = [
  { id: "inverting", label: "Inverting" },
  { id: "non-inverting", label: "Non-Inverting" },
  { id: "differential", label: "Differential" },
];

export default function OpAmpGainCalculator() {
  const shouldReduce = useReducedMotion();
  const [topology, setTopology] = useState<OpAmpTopology>("inverting");
  const [r1KOhm, setR1KOhm] = useState<string>("2");
  const [rfKOhm, setRfKOhm] = useState<string>("10");
  const [r2KOhm, setR2KOhm] = useState<string>("2");
  const [rgKOhm, setRgKOhm] = useState<string>("10");
  const [balancedDiff, setBalancedDiff] = useState<boolean>(true);
  const [vIn1, setVIn1] = useState<string>("1.5");
  const [vIn2, setVIn2] = useState<string>("3.0");
  const [vRail, setVRail] = useState<string>("12");

  const result = useMemo(
    () =>
      calculateOpAmp({
        topology,
        r1Ohms: (Number(r1KOhm) || 0) * 1e3,
        rfOhms: (Number(rfKOhm) || 0) * 1e3,
        r2Ohms: (Number(r2KOhm) || 0) * 1e3,
        rgOhms: (Number(rgKOhm) || 0) * 1e3,
        balancedDiff,
        vIn1: Number(vIn1) || 0,
        vIn2: Number(vIn2) || 0,
        vRail: Number(vRail) || 0,
      }),
    [topology, r1KOhm, rfKOhm, r2KOhm, rgKOhm, balancedDiff, vIn1, vIn2, vRail]
  );

  const formulaText =
    topology === "inverting"
      ? "$A_v = -\\frac{R_f}{R_{in}},\\quad V_{\\text{out}} = -\\frac{R_f}{R_{in}} V_{\\text{in}}$"
      : topology === "non-inverting"
      ? "$A_v = 1 + \\frac{R_f}{R_1},\\quad V_{\\text{out}} = \\left(1 + \\frac{R_f}{R_1}\\right) V_{\\text{in}}$"
      : balancedDiff
      ? "$A_d = \\frac{R_f}{R_1},\\quad V_{\\text{out}} = \\frac{R_f}{R_1}(V_2 - V_1)$"
      : "$V_{\\text{out}} = \\left(\\frac{R_g}{R_2 + R_g}\\right)\\left(1 + \\frac{R_f}{R_1}\\right)V_2 - \\frac{R_f}{R_1}V_1$";

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
      {/* Left: Amplifier Topology & Parameters */}
      <section
        aria-label="Operational amplifier inputs"
        className="space-y-5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-6 lg:col-span-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] pb-3">
          <div>
            <h2 className="m-0 text-lg font-semibold text-[var(--color-text-primary)]">
              Op-Amp Configuration
            </h2>
            <p className="mt-0.5 mb-0 text-xs text-[var(--color-text-secondary)]">
              Ideal operational amplifier with negative feedback and rail clamping.
            </p>
          </div>
        </div>

        {/* Topology Switcher */}
        <LayoutGroup id="opamp-topology-tabs">
          <div
            role="group"
            aria-label="Select op-amp topology"
            className="grid grid-cols-3 gap-2"
          >
            {TOPOLOGIES.map((t) => {
              const active = topology === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setTopology(t.id)}
                  className={`relative cursor-pointer rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                    active
                      ? "border-[var(--color-accent)] text-white"
                      : "border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-secondary)] hover:border-[var(--color-accent)]/40 hover:text-[var(--color-text-primary)]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="opamp-topology-pill"
                      transition={shouldReduce ? { duration: 0 } : EXEC_SPRING}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-[7px] bg-[var(--color-accent)]"
                    />
                  )}
                  <span className="relative z-10">{t.label}</span>
                </button>
              );
            })}
          </div>
        </LayoutGroup>

        {/* Resistor & Voltage Inputs */}
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="opamp-r1"
              className="mb-1 block text-xs font-semibold text-[var(--color-text-secondary)]"
            >
              {topology === "inverting" ? (
                <>Input Resistor R<sub>in</sub> (kΩ)</>
              ) : (
                <>Resistor R<sub>1</sub> (kΩ)</>
              )}
            </label>
            <input
              id="opamp-r1"
              type="number"
              min="0.001"
              step="any"
              value={r1KOhm}
              onChange={(e) => setR1KOhm(e.target.value)}
              className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-2 font-mono text-sm font-semibold text-[var(--color-text-primary)]"
            />
          </div>

          <div>
            <label
              htmlFor="opamp-rf"
              className="mb-1 block text-xs font-semibold text-[var(--color-text-secondary)]"
            >
              Feedback Resistor R<sub>f</sub> (kΩ)
            </label>
            <input
              id="opamp-rf"
              type="number"
              min="0"
              step="any"
              value={rfKOhm}
              onChange={(e) => setRfKOhm(e.target.value)}
              className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-2 font-mono text-sm font-semibold text-[var(--color-text-primary)]"
            />
          </div>

          {topology === "differential" && (
            <div className="sm:col-span-2">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--color-text-secondary)]">
                <input
                  type="checkbox"
                  checked={balancedDiff}
                  onChange={(e) => setBalancedDiff(e.target.checked)}
                  className="h-4 w-4 cursor-pointer accent-[var(--color-accent)]"
                />
                <span>
                  Balanced bridge ratio (<span className="font-mono">R2 = R1, Rg = Rf</span>)
                </span>
              </label>
            </div>
          )}

          {topology === "differential" && !balancedDiff && (
            <>
              <div>
                <label
                  htmlFor="opamp-r2"
                  className="mb-1 block text-xs font-semibold text-[var(--color-text-secondary)]"
                >
                  Non-Inverting Input R<sub>2</sub> (kΩ)
                </label>
                <input
                  id="opamp-r2"
                  type="number"
                  min="0.001"
                  step="any"
                  value={r2KOhm}
                  onChange={(e) => setR2KOhm(e.target.value)}
                  className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-2 font-mono text-sm font-semibold text-[var(--color-text-primary)]"
                />
              </div>
              <div>
                <label
                  htmlFor="opamp-rg"
                  className="mb-1 block text-xs font-semibold text-[var(--color-text-secondary)]"
                >
                  Ground Resistor R<sub>g</sub> (kΩ)
                </label>
                <input
                  id="opamp-rg"
                  type="number"
                  min="0"
                  step="any"
                  value={rgKOhm}
                  onChange={(e) => setRgKOhm(e.target.value)}
                  className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-2 font-mono text-sm font-semibold text-[var(--color-text-primary)]"
                />
              </div>
            </>
          )}

          <div>
            <label
              htmlFor="opamp-vin1"
              className="mb-1 block text-xs font-semibold text-[var(--color-text-secondary)]"
            >
              {topology === "differential" ? (
                <>Inverting Input V<sub>1</sub> (V)</>
              ) : (
                <>Input Voltage V<sub>in</sub> (V)</>
              )}
            </label>
            <input
              id="opamp-vin1"
              type="number"
              step="any"
              value={vIn1}
              onChange={(e) => setVIn1(e.target.value)}
              className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-2 font-mono text-sm font-semibold text-[var(--color-text-primary)]"
            />
          </div>

          {topology === "differential" && (
            <div>
              <label
                htmlFor="opamp-vin2"
                className="mb-1 block text-xs font-semibold text-[var(--color-text-secondary)]"
              >
                Non-Inverting Input V<sub>2</sub> (V)
              </label>
              <input
                id="opamp-vin2"
                type="number"
                step="any"
                value={vIn2}
                onChange={(e) => setVIn2(e.target.value)}
                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-2 font-mono text-sm font-semibold text-[var(--color-text-primary)]"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="opamp-vrail"
              className="mb-1 block text-xs font-semibold text-[var(--color-text-secondary)]"
            >
              Symmetric Supply Rail ±V<sub>rail</sub> (V)
            </label>
            <input
              id="opamp-vrail"
              type="number"
              min="0.1"
              step="any"
              value={vRail}
              onChange={(e) => setVRail(e.target.value)}
              className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-2 font-mono text-sm font-semibold text-[var(--color-text-primary)]"
            />
          </div>
        </div>
      </section>

      {/* Right: Gain, dB, V_out, Rail Saturation Warning & Diagram */}
      <section
        aria-label="Operational amplifier calculation results"
        className="space-y-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-6 lg:col-span-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] pb-3">
          <h2 className="m-0 text-lg font-semibold text-[var(--color-text-primary)]">
            Gain &amp; Output Stage
          </h2>
          {result.valid && (
            <span
              className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                result.isSaturated
                  ? "border-rose-200 bg-rose-50 text-rose-800"
                  : "border-emerald-200 bg-emerald-50 text-emerald-800"
              }`}
            >
              {result.isSaturated ? "Rail Saturated" : "Linear Region"}
            </span>
          )}
        </div>

        {!result.valid ? (
          <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-800">
            {result.error}
          </div>
        ) : (
          <>
            {result.isSaturated && (
              <div
                role="alert"
                className="rounded-lg border border-rose-300 bg-rose-50 p-3.5 text-xs leading-relaxed text-rose-900"
              >
                <strong>Rail-Saturation Warning:</strong> Ideal{" "}
                <MathText
                  text={`$|V_{\\text{out}}| = ${Math.abs(result.vOutIdeal).toFixed(2)}\\,\\text{V}$`}
                  inline
                />{" "}
                exceeds{" "}
                <MathText
                  text={`$V_{\\text{rail}} = ${Number(vRail).toFixed(2)}\\,\\text{V}$`}
                  inline
                />
                . The amplifier clips at the{" "}
                <strong>
                  {result.saturationSide === "positive" ? "+" : "−"}
                  {Number(vRail).toFixed(2)} V
                </strong>{" "}
                supply rail.
              </div>
            )}

            <motion.div
              key={`${topology}-${result.gainAv.toFixed(4)}-${result.vOutClamped.toFixed(4)}`}
              initial={shouldReduce ? false : { opacity: 0.55, y: 2 }}
              animate={{ opacity: 1, y: 0 }}
              transition={
                shouldReduce
                  ? { duration: 0 }
                  : { duration: 0.16, ease: EXEC_EASE }
              }
              className="grid grid-cols-1 gap-3 sm:grid-cols-3"
            >
              <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3.5">
                <div className="text-[0.7rem] font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">
                  {topology === "differential" && !balancedDiff
                    ? result.dominantPath === "inverting"
                      ? "Inverting Leg Gain (A−)"
                      : "Non-Inv. Leg Gain (A+)"
                    : "Voltage Gain (Aᵥ)"}
                </div>
                <div className="mt-1 font-mono text-lg font-bold text-[var(--color-accent)]">
                  {Number(result.gainAv.toPrecision(4))} V/V
                </div>
                <div className="mt-0.5 text-[0.7rem] text-[var(--color-text-muted)]">
                  {topology === "differential"
                    ? !balancedDiff
                      ? result.dominantPath === "inverting"
                        ? `180° phase inversion (V₁ dominates; A+ = ${Number(
                            (result.nonInvGainAv ?? 0).toPrecision(3)
                          )})`
                        : `In-phase w/ V₂ (A− = ${Number(
                            (result.invGainAv ?? 0).toPrecision(3)
                          )})`
                      : result.vOutIdeal < 0
                      ? "Differential Ad (V₁ > V₂, inverted Vout)"
                      : "Differential Ad (in-phase w/ V₂ − V₁)"
                    : result.gainAv < 0
                    ? "180° phase inversion"
                    : "In-phase output"}
                </div>
              </div>

              <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3.5">
                <div className="text-[0.7rem] font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">
                  Gain in dB
                </div>
                <div className="mt-1 font-mono text-lg font-bold text-[var(--color-text-primary)]">
                  {result.gainDb !== null
                    ? `${result.gainDb.toFixed(2)} dB`
                    : "−∞ dB"}
                </div>
                <div className="mt-0.5 text-[0.7rem] text-[var(--color-text-muted)]">
                  <MathText text="$20\log_{10}|A_v|$" inline />
                </div>
              </div>

              <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3.5">
                <div className="text-[0.7rem] font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">
                  Output V<sub>out</sub>
                </div>
                <div
                  className={`mt-1 font-mono text-lg font-bold ${
                    result.isSaturated
                      ? "text-rose-700"
                      : "text-[var(--color-text-primary)]"
                  }`}
                >
                  {result.vOutClamped.toFixed(3)} V
                </div>
                <div className="mt-0.5 text-[0.7rem] text-[var(--color-text-muted)]">
                  {result.isSaturated
                    ? `Ideal: ${result.vOutIdeal.toFixed(2)} V`
                    : `Rail: ±${Number(vRail).toFixed(1)} V`}
                </div>
              </div>
            </motion.div>
          </>
        )}

        {/* Topology Schematic + Formula */}
        <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3.5">
          <svg
            viewBox="0 0 340 130"
            className="mx-auto mb-2 h-28 w-full max-w-[320px]"
            role="img"
            aria-label={`${topology} op-amp schematic`}
          >
            {/* Op-amp triangle */}
            <polygon
              points="155,35 155,105 230,70"
              fill="#ffffff"
              stroke="#4a6fa5"
              strokeWidth="2.2"
            />
            <text x="163" y="57" fontSize="13" fontWeight="bold" fill="#334155">
              −
            </text>
            <text x="163" y="92" fontSize="13" fontWeight="bold" fill="#334155">
              +
            </text>

            {/* Feedback loop */}
            <polyline
              points="120,52 120,18 248,18 248,70"
              fill="none"
              stroke="#475569"
              strokeWidth="1.6"
            />
            <rect
              x="164"
              y="10"
              width="42"
              height="16"
              rx="3"
              fill="#e8edf5"
              stroke="#4a6fa5"
              strokeWidth="1.4"
            />
            <text
              x="185"
              y="22"
              textAnchor="middle"
              fontSize="10"
              fontWeight="bold"
              fill="#1e293b"
            >
              Rf
            </text>

            {/* Inverting leg */}
            <line
              x1="45"
              y1="52"
              x2="155"
              y2="52"
              stroke="#475569"
              strokeWidth="1.6"
            />
            <rect
              x="72"
              y="44"
              width="36"
              height="16"
              rx="3"
              fill="#f1f5f9"
              stroke="#64748b"
              strokeWidth="1.4"
            />
            <text
              x="90"
              y="56"
              textAnchor="middle"
              fontSize="10"
              fontWeight="bold"
              fill="#1e293b"
            >
              {topology === "inverting" ? "Rin" : "R1"}
            </text>

            {/* Non-inverting leg */}
            <line
              x1="45"
              y1="88"
              x2="155"
              y2="88"
              stroke="#475569"
              strokeWidth="1.6"
            />
            {topology === "differential" && (
              <>
                <rect
                  x="72"
                  y="80"
                  width="36"
                  height="16"
                  rx="3"
                  fill="#f1f5f9"
                  stroke="#64748b"
                  strokeWidth="1.4"
                />
                <text
                  x="90"
                  y="92"
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="bold"
                  fill="#1e293b"
                >
                  R2
                </text>
                <line
                  x1="125"
                  y1="88"
                  x2="125"
                  y2="120"
                  stroke="#475569"
                  strokeWidth="1.6"
                />
                <rect
                  x="110"
                  y="96"
                  width="30"
                  height="15"
                  rx="3"
                  fill="#f1f5f9"
                  stroke="#64748b"
                  strokeWidth="1.3"
                />
                <text
                  x="125"
                  y="107"
                  textAnchor="middle"
                  fontSize="9"
                  fontWeight="bold"
                  fill="#1e293b"
                >
                  Rg
                </text>
              </>
            )}

            {/* Output */}
            <line
              x1="230"
              y1="70"
              x2="295"
              y2="70"
              stroke="#475569"
              strokeWidth="1.6"
            />
            <text x="300" y="74" fontSize="11" fontWeight="bold" fill="#1e293b">
              Vout
            </text>

            {/* Left labels */}
            <text x="14" y="56" fontSize="11" fontWeight="bold" fill="#334155">
              {topology === "non-inverting" ? "GND" : topology === "differential" ? "V1" : "Vin"}
            </text>
            <text x="14" y="92" fontSize="11" fontWeight="bold" fill="#334155">
              {topology === "inverting" ? "GND" : topology === "differential" ? "V2" : "Vin"}
            </text>
          </svg>

          <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-muted)]/60 p-3 text-center text-xs text-[var(--color-text-secondary)]">
            <MathText text={formulaText} />
          </div>
        </div>
      </section>
    </div>
  );
}
