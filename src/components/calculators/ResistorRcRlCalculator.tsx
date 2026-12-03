"use client";

import { LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { useMemo, useState } from "react";
import MathText from "@/components/MathText";
import { EXEC_EASE, EXEC_SPRING } from "@/components/MotionPrimitives";
import {
  RESISTOR_COLORS,
  calculateRcMetrics,
  calculateResistorValue,
  calculateRlMetrics,
  formatFrequencyHz,
  formatResistance,
  formatTimeSec,
  getResistorColor,
  type ResistorColorKey,
} from "@/lib/engineeringCalculators";

const DIGIT_COLORS = RESISTOR_COLORS.filter((c) => c.digit !== null);
const MULTIPLIER_COLORS = RESISTOR_COLORS.filter((c) => c.multiplier !== null);
const TOLERANCE_COLORS = RESISTOR_COLORS.filter((c) => c.tolerancePct !== null);

const R_UNITS = [
  { label: "Ω", mult: 1 },
  { label: "kΩ", mult: 1e3 },
  { label: "MΩ", mult: 1e6 },
] as const;

const C_UNITS = [
  { label: "pF", mult: 1e-12 },
  { label: "nF", mult: 1e-9 },
  { label: "µF", mult: 1e-6 },
  { label: "mF", mult: 1e-3 },
] as const;

const L_UNITS = [
  { label: "µH", mult: 1e-6 },
  { label: "mH", mult: 1e-3 },
  { label: "H", mult: 1 },
] as const;

export default function ResistorRcRlCalculator() {
  const shouldReduce = useReducedMotion();
  // Resistor state (default 4.7 kΩ ±5%)
  const [bandCount, setBandCount] = useState<4 | 5>(4);
  const [band1, setBand1] = useState<ResistorColorKey>("yellow");
  const [band2, setBand2] = useState<ResistorColorKey>("violet");
  const [band3, setBand3] = useState<ResistorColorKey>("black");
  const [multiplier, setMultiplier] = useState<ResistorColorKey>("red");
  const [tolerance, setTolerance] = useState<ResistorColorKey>("gold");

  // RC / RL state
  const [transientMode, setTransientMode] = useState<"RC" | "RL">("RC");
  const [rInput, setRInput] = useState<string>("4.7");
  const [rUnitMult, setRUnitMult] = useState<number>(1e3);
  const [cInput, setCInput] = useState<string>("0.1");
  const [cUnitMult, setCUnitMult] = useState<number>(1e-6);
  const [lInput, setLInput] = useState<string>("10");
  const [lUnitMult, setLUnitMult] = useState<number>(1e-3);

  const resistor = useMemo(
    () =>
      calculateResistorValue({
        bands: bandCount,
        band1,
        band2,
        band3,
        multiplier,
        tolerance,
      }),
    [bandCount, band1, band2, band3, multiplier, tolerance]
  );

  const rOhms = (Number(rInput) || 0) * rUnitMult;
  const cFarads = (Number(cInput) || 0) * cUnitMult;
  const lHenries = (Number(lInput) || 0) * lUnitMult;

  const rcMetrics = useMemo(
    () => calculateRcMetrics(rOhms, cFarads),
    [rOhms, cFarads]
  );
  const rlMetrics = useMemo(
    () => calculateRlMetrics(rOhms, lHenries),
    [rOhms, lHenries]
  );

  const activeMetrics = transientMode === "RC" ? rcMetrics : rlMetrics;

  function handleSyncResistorToTransient() {
    if (resistor.ohms >= 1e6) {
      setRInput(String(Number((resistor.ohms / 1e6).toPrecision(4))));
      setRUnitMult(1e6);
    } else if (resistor.ohms >= 1e3) {
      setRInput(String(Number((resistor.ohms / 1e3).toPrecision(4))));
      setRUnitMult(1e3);
    } else {
      setRInput(String(Number(resistor.ohms.toPrecision(4))));
      setRUnitMult(1);
    }
  }

  const bandColorsSvg =
    bandCount === 4
      ? [
          getResistorColor(band1).hex,
          getResistorColor(band2).hex,
          getResistorColor(multiplier).hex,
          getResistorColor(tolerance).hex,
        ]
      : [
          getResistorColor(band1).hex,
          getResistorColor(band2).hex,
          getResistorColor(band3).hex,
          getResistorColor(multiplier).hex,
          getResistorColor(tolerance).hex,
        ];

  const bandXPositions =
    bandCount === 4 ? [118, 152, 186, 242] : [112, 140, 168, 196, 246];

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
      {/* Left: 4/5-Band Resistor Color Code & SVG */}
      <section
        aria-label="Resistor color code calculator"
        className="space-y-5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-6 lg:col-span-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] pb-3">
          <div>
            <h2 className="m-0 text-lg font-semibold text-[var(--color-text-primary)]">
              Resistor Color Code Decoder
            </h2>
            <p className="mt-0.5 mb-0 text-xs text-[var(--color-text-secondary)]">
              Select 4-band standard or 5-band precision color rings.
            </p>
          </div>

          <LayoutGroup id="resistor-band-count">
            <div
              role="group"
              aria-label="Select resistor band count"
              className="inline-flex rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-0.5"
            >
              {([4, 5] as const).map((cnt) => {
                const active = bandCount === cnt;
                return (
                  <button
                    key={cnt}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setBandCount(cnt)}
                    className={`relative cursor-pointer rounded-md border-0 px-3 py-1 text-xs font-semibold ${
                      active
                        ? "text-white"
                        : "bg-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="resistor-band-count-pill"
                        transition={
                          shouldReduce ? { duration: 0 } : EXEC_SPRING
                        }
                        aria-hidden="true"
                        className="absolute inset-0 rounded-md bg-[var(--color-accent)]"
                      />
                    )}
                    <span className="relative z-10">{cnt}-Band</span>
                  </button>
                );
              })}
            </div>
          </LayoutGroup>
        </div>

        {/* Crisp SVG Axial Resistor Diagram */}
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-base)] p-4 text-center">
          <svg
            viewBox="0 0 360 110"
            className="mx-auto h-24 w-full max-w-[340px]"
            role="img"
            aria-label={`Resistor with value ${resistor.formatted} plus or minus ${resistor.tolerancePct} percent`}
          >
            {/* Leads */}
            <line
              x1="12"
              y1="55"
              x2="82"
              y2="55"
              stroke="#94a3b8"
              strokeWidth="6"
              strokeLinecap="round"
            />
            <line
              x1="278"
              y1="55"
              x2="348"
              y2="55"
              stroke="#94a3b8"
              strokeWidth="6"
              strokeLinecap="round"
            />
            {/* Ceramic Body with smooth color transition */}
            <motion.path
              d="M84,26 C94,20 112,20 120,26 L240,26 C248,20 266,20 276,26 C282,36 282,74 276,84 C266,90 248,90 240,84 L120,84 C112,90 94,90 84,84 C78,74 78,36 84,26 Z"
              animate={{
                fill: bandCount === 5 ? "#dbeafe" : "#f3e5c8",
                stroke: bandCount === 5 ? "#60a5fa" : "#bfa378",
              }}
              transition={
                shouldReduce
                  ? { duration: 0 }
                  : { duration: 0.22, ease: EXEC_EASE }
              }
              strokeWidth="2"
            />
            {/* Smooth Resistor Color Band Transitions */}
            {bandColorsSvg.map((hex, idx) => (
              <motion.rect
                key={`${bandCount}-${idx}`}
                x={bandXPositions[idx]}
                y="26"
                width="14"
                height="58"
                rx="2"
                animate={{ fill: hex }}
                transition={
                  shouldReduce
                    ? { duration: 0 }
                    : { duration: 0.22, ease: EXEC_EASE }
                }
                stroke="#1e293b"
                strokeOpacity="0.22"
                strokeWidth="1"
              />
            ))}
          </svg>

          <motion.div
            key={`${resistor.formatted}-${resistor.tolerancePct}`}
            initial={shouldReduce ? false : { opacity: 0.5, y: 2 }}
            animate={{ opacity: 1, y: 0 }}
            transition={
              shouldReduce
                ? { duration: 0 }
                : { duration: 0.16, ease: EXEC_EASE }
            }
            className="mt-2 flex flex-wrap items-baseline justify-center gap-2"
          >
            <span className="font-mono text-2xl font-bold text-[var(--color-text-primary)]">
              {resistor.formatted}
            </span>
            <span className="rounded bg-[var(--color-accent-light)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--color-accent)]">
              ±{resistor.tolerancePct}%
            </span>
          </motion.div>
          <p className="mt-1 mb-0 text-xs text-[var(--color-text-secondary)]">
            Tolerance range:{" "}
            <span className="font-mono font-semibold">
              {resistor.minFormatted} – {resistor.maxFormatted}
            </span>
          </p>
        </div>

        {/* Band Selectors */}
        <div
          className={`grid grid-cols-1 gap-3 ${
            bandCount === 5 ? "sm:grid-cols-3" : "sm:grid-cols-2"
          }`}
        >
          <div>
            <label
              htmlFor="res-band1"
              className="mb-1 block text-xs font-semibold text-[var(--color-text-secondary)]"
            >
              Band 1 (1st Digit)
            </label>
            <select
              id="res-band1"
              value={band1}
              onChange={(e) => setBand1(e.target.value as ResistorColorKey)}
              className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-2.5 py-2 text-xs font-semibold text-[var(--color-text-primary)]"
            >
              {DIGIT_COLORS.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.label} ({c.digit})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="res-band2"
              className="mb-1 block text-xs font-semibold text-[var(--color-text-secondary)]"
            >
              Band 2 (2nd Digit)
            </label>
            <select
              id="res-band2"
              value={band2}
              onChange={(e) => setBand2(e.target.value as ResistorColorKey)}
              className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-2.5 py-2 text-xs font-semibold text-[var(--color-text-primary)]"
            >
              {DIGIT_COLORS.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.label} ({c.digit})
                </option>
              ))}
            </select>
          </div>

          {bandCount === 5 && (
            <div>
              <label
                htmlFor="res-band3"
                className="mb-1 block text-xs font-semibold text-[var(--color-text-secondary)]"
              >
                Band 3 (3rd Digit)
              </label>
              <select
                id="res-band3"
                value={band3}
                onChange={(e) => setBand3(e.target.value as ResistorColorKey)}
                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-2.5 py-2 text-xs font-semibold text-[var(--color-text-primary)]"
              >
                {DIGIT_COLORS.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.label} ({c.digit})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label
              htmlFor="res-mult"
              className="mb-1 block text-xs font-semibold text-[var(--color-text-secondary)]"
            >
              Multiplier
            </label>
            <select
              id="res-mult"
              value={multiplier}
              onChange={(e) => setMultiplier(e.target.value as ResistorColorKey)}
              className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-2.5 py-2 text-xs font-semibold text-[var(--color-text-primary)]"
            >
              {MULTIPLIER_COLORS.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.label} ({c.multiplierLabel})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="res-tol"
              className="mb-1 block text-xs font-semibold text-[var(--color-text-secondary)]"
            >
              Tolerance
            </label>
            <select
              id="res-tol"
              value={tolerance}
              onChange={(e) => setTolerance(e.target.value as ResistorColorKey)}
              className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-2.5 py-2 text-xs font-semibold text-[var(--color-text-primary)]"
            >
              {TOLERANCE_COLORS.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.label} (±{c.tolerancePct}%)
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-muted)]/60 px-3.5 py-2.5 text-xs">
          <MathText
            text={`$R = ${resistor.significand} \\times ${resistor.multiplier}\\,\\Omega = ${resistor.formatted}$`}
            inline
            className="text-[var(--color-text-secondary)]"
          />
          <button
            type="button"
            onClick={handleSyncResistorToTransient}
            className="cursor-pointer rounded-md border border-[var(--color-accent)] bg-white px-2.5 py-1 text-xs font-semibold text-[var(--color-accent)] hover:bg-[var(--color-accent-light)]"
          >
            Use in {transientMode} Calculator →
          </button>
        </div>
      </section>

      {/* Right: RC & RL Time Constant Transient Calculator */}
      <section
        aria-label="RC and RL time constant calculator"
        className="space-y-5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-6 lg:col-span-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] pb-3">
          <div>
            <h2 className="m-0 text-lg font-semibold text-[var(--color-text-primary)]">
              RC / RL Time Constant
            </h2>
            <p className="mt-0.5 mb-0 text-xs text-[var(--color-text-secondary)]">
              First-order time constant, 3 dB cutoff frequency, and settling response.
            </p>
          </div>

          <LayoutGroup id="transient-mode-toggle">
            <div
              role="group"
              aria-label="Select RC or RL transient mode"
              className="inline-flex rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-0.5"
            >
              {(["RC", "RL"] as const).map((m) => {
                const active = transientMode === m;
                return (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setTransientMode(m)}
                    className={`relative cursor-pointer rounded-md border-0 px-3 py-1 text-xs font-semibold ${
                      active
                        ? "text-white"
                        : "bg-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="transient-mode-pill"
                        transition={
                          shouldReduce ? { duration: 0 } : EXEC_SPRING
                        }
                        aria-hidden="true"
                        className="absolute inset-0 rounded-md bg-[var(--color-accent)]"
                      />
                    )}
                    <span className="relative z-10">{m} Network</span>
                  </button>
                );
              })}
            </div>
          </LayoutGroup>
        </div>

        {/* Inputs */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="transient-r"
              className="mb-1 block text-xs font-semibold text-[var(--color-text-secondary)]"
            >
              Resistance (R)
            </label>
            <div className="flex gap-1.5">
              <input
                id="transient-r"
                type="number"
                min="0"
                step="any"
                value={rInput}
                onChange={(e) => setRInput(e.target.value)}
                className="min-w-0 flex-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-2 font-mono text-sm font-semibold text-[var(--color-text-primary)]"
              />
              <select
                aria-label="Resistance unit"
                value={rUnitMult}
                onChange={(e) => setRUnitMult(Number(e.target.value))}
                className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-2.5 py-2 text-xs font-semibold text-[var(--color-text-primary)]"
              >
                {R_UNITS.map((u) => (
                  <option key={u.label} value={u.mult}>
                    {u.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {transientMode === "RC" ? (
            <div>
              <label
                htmlFor="transient-c"
                className="mb-1 block text-xs font-semibold text-[var(--color-text-secondary)]"
              >
                Capacitance (C)
              </label>
              <div className="flex gap-1.5">
                <input
                  id="transient-c"
                  type="number"
                  min="0"
                  step="any"
                  value={cInput}
                  onChange={(e) => setCInput(e.target.value)}
                  className="min-w-0 flex-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-2 font-mono text-sm font-semibold text-[var(--color-text-primary)]"
                />
                <select
                  aria-label="Capacitance unit"
                  value={cUnitMult}
                  onChange={(e) => setCUnitMult(Number(e.target.value))}
                  className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-2.5 py-2 text-xs font-semibold text-[var(--color-text-primary)]"
                >
                  {C_UNITS.map((u) => (
                    <option key={u.label} value={u.mult}>
                      {u.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ) : (
            <div>
              <label
                htmlFor="transient-l"
                className="mb-1 block text-xs font-semibold text-[var(--color-text-secondary)]"
              >
                Inductance (L)
              </label>
              <div className="flex gap-1.5">
                <input
                  id="transient-l"
                  type="number"
                  min="0"
                  step="any"
                  value={lInput}
                  onChange={(e) => setLInput(e.target.value)}
                  className="min-w-0 flex-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-2 font-mono text-sm font-semibold text-[var(--color-text-primary)]"
                />
                <select
                  aria-label="Inductance unit"
                  value={lUnitMult}
                  onChange={(e) => setLUnitMult(Number(e.target.value))}
                  className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-2.5 py-2 text-xs font-semibold text-[var(--color-text-primary)]"
                >
                  {L_UNITS.map((u) => (
                    <option key={u.label} value={u.mult}>
                      {u.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>

        {/* Live Outputs */}
        {!activeMetrics.valid ? (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            Enter strictly positive values for R and{" "}
            {transientMode === "RC" ? "C" : "L"} to compute transient metrics.
          </div>
        ) : (
          <motion.div
            key={`${transientMode}-${activeMetrics.tauSec}-${activeMetrics.fcHz}`}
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
                Time Constant (τ)
              </div>
              <div className="mt-1 font-mono text-lg font-bold text-[var(--color-accent)]">
                {formatTimeSec(activeMetrics.tauSec)}
              </div>
              <div className="mt-0.5 text-[0.7rem] text-[var(--color-text-muted)]">
                63.2% of step reached
              </div>
            </div>

            <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3.5">
              <div className="text-[0.7rem] font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">
                Cutoff Freq (<MathText text="$f_c$" inline />)
              </div>
              <div className="mt-1 font-mono text-lg font-bold text-[var(--color-text-primary)]">
                {formatFrequencyHz(activeMetrics.fcHz)}
              </div>
              <div className="mt-0.5 text-[0.7rem] text-[var(--color-text-muted)]">
                −3 dB corner frequency
              </div>
            </div>

            <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3.5">
              <div className="text-[0.7rem] font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">
                Settling (5τ)
              </div>
              <div className="mt-1 font-mono text-lg font-bold text-[var(--color-text-primary)]">
                {formatTimeSec(activeMetrics.fiveTauSec)}
              </div>
              <div className="mt-0.5 text-[0.7rem] text-[var(--color-text-muted)]">
                99.3% steady state
              </div>
            </div>
          </motion.div>
        )}

        {/* Step Response Milestones + KaTeX */}
        <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-muted)]/60 p-3.5">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">
              Formulas &amp; Step Checkpoints
            </span>
            <span className="font-mono text-xs text-[var(--color-text-secondary)]">
              R = {formatResistance(rOhms)}
            </span>
          </div>

          <div className="space-y-1.5 text-xs text-[var(--color-text-secondary)]">
            {transientMode === "RC" ? (
              <>
                <MathText text="$\tau = RC$, $\quad f_c = \frac{1}{2\pi RC}$, $\quad v_C(t) = V_{\infty} + (V_0 - V_{\infty})e^{-t/\tau}$" />
                <p className="m-0 text-xs text-[var(--color-text-secondary)]">
                  Zero-state rise checkpoints: 1τ = 63.2%, 2τ = 86.5%, 3τ = 95.0%,
                  5τ = 99.3%.
                </p>
              </>
            ) : (
              <>
                <MathText text="$\tau = \frac{L}{R}$, $\quad f_c = \frac{R}{2\pi L}$, $\quad i_L(t) = I_{\infty} + (I_0 - I_{\infty})e^{-t/\tau}$" />
                <p className="m-0 text-xs text-[var(--color-text-secondary)]">
                  Zero-state rise checkpoints: 1τ = 63.2%, 2τ = 86.5%, 3τ = 95.0%,
                  5τ = 99.3%.
                </p>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
