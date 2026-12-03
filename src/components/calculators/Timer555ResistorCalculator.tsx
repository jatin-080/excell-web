"use client";

import { useMemo, useState } from "react";
import MathText from "@/components/MathText";
import {
  calculateAstable555,
  findStandardResistors,
  formatEngineeringUnit,
  type ESeries,
} from "@/lib/engineeringCalculators";

export default function Timer555ResistorCalculator() {
  // 555 Timer inputs
  const [raKOhm, setRaKOhm] = useState("10");
  const [rbKOhm, setRbKOhm] = useState("47");
  const [cMicro, setCMicro] = useState("0.1");

  // Standard E12 / E24 Resistor Finder
  const [targetOhmsText, setTargetOhmsText] = useState("3500");
  const [series, setSeries] = useState<ESeries>("E12");

  const timerResult = useMemo(
    () =>
      calculateAstable555({
        raOhms: (Number(raKOhm) || 0) * 1e3,
        rbOhms: (Number(rbKOhm) || 0) * 1e3,
        cFarads: (Number(cMicro) || 0) * 1e-6,
      }),
    [raKOhm, rbKOhm, cMicro]
  );

  const resistorResult = useMemo(
    () => findStandardResistors(Number(targetOhmsText), series),
    [targetOhmsText, series]
  );

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
      {/* Left: 555 Astable Timer */}
      <section
        aria-label="555 astable timer calculator"
        className="space-y-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-6 lg:col-span-6"
      >
        <div className="border-b border-[var(--color-border)] pb-3">
          <h2 className="m-0 text-lg font-semibold text-[var(--color-text-primary)]">
            555 Timer Astable Oscillator
          </h2>
          <p className="mt-0.5 mb-0 text-xs text-[var(--color-text-secondary)]">
            Compute oscillation frequency, high/low pulse widths, and duty cycle
            from Rₐ, R_B, and timing capacitor C.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label
              htmlFor="timer-ra"
              className="mb-1 block text-xs font-semibold text-[var(--color-text-secondary)]"
            >
              Rₐ (kΩ)
            </label>
            <input
              id="timer-ra"
              type="number"
              min={0.01}
              step="any"
              value={raKOhm}
              onChange={(e) => setRaKOhm(e.target.value)}
              className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-2.5 py-2 font-mono text-sm font-semibold text-[var(--color-text-primary)]"
            />
          </div>
          <div>
            <label
              htmlFor="timer-rb"
              className="mb-1 block text-xs font-semibold text-[var(--color-text-secondary)]"
            >
              R_B (kΩ)
            </label>
            <input
              id="timer-rb"
              type="number"
              min={0.01}
              step="any"
              value={rbKOhm}
              onChange={(e) => setRbKOhm(e.target.value)}
              className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-2.5 py-2 font-mono text-sm font-semibold text-[var(--color-text-primary)]"
            />
          </div>
          <div>
            <label
              htmlFor="timer-c"
              className="mb-1 block text-xs font-semibold text-[var(--color-text-secondary)]"
            >
              C (µF)
            </label>
            <input
              id="timer-c"
              type="number"
              min={0.0001}
              step="any"
              value={cMicro}
              onChange={(e) => setCMicro(e.target.value)}
              className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-2.5 py-2 font-mono text-sm font-semibold text-[var(--color-text-primary)]"
            />
          </div>
        </div>

        {!timerResult.valid && timerResult.error ? (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            {timerResult.error}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3">
              <div className="text-[0.68rem] font-semibold text-[var(--color-text-muted)] uppercase">
                Frequency (f)
              </div>
              <div className="mt-1 font-mono text-base font-bold text-[var(--color-accent)]">
                {formatEngineeringUnit(timerResult.frequencyHz, "Hz")}
              </div>
            </div>

            <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3">
              <div className="text-[0.68rem] font-semibold text-[var(--color-text-muted)] uppercase">
                Duty Cycle (D)
              </div>
              <div className="mt-1 font-mono text-base font-bold text-[var(--color-text-primary)]">
                {timerResult.dutyCyclePct.toFixed(2)}%
              </div>
            </div>

            <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3">
              <div className="text-[0.68rem] font-semibold text-[var(--color-text-muted)] uppercase">
                High Time (t_H)
              </div>
              <div className="mt-1 font-mono text-sm font-bold text-[var(--color-text-primary)]">
                {formatEngineeringUnit(timerResult.tHighSec, "s")}
              </div>
            </div>

            <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3">
              <div className="text-[0.68rem] font-semibold text-[var(--color-text-muted)] uppercase">
                Low Time (t_L) / Period (T)
              </div>
              <div className="mt-1 font-mono text-xs font-bold text-[var(--color-text-primary)]">
                {formatEngineeringUnit(timerResult.tLowSec, "s")} · T ={" "}
                {formatEngineeringUnit(timerResult.periodSec, "s")}
              </div>
            </div>
          </div>
        )}

        <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-muted)]/60 p-3 text-xs text-[var(--color-text-secondary)]">
          <MathText
            text="$t_H = 0.693(R_A+R_B)C, \quad t_L = 0.693 R_B C, \quad D = \frac{R_A+R_B}{R_A+2R_B}$"
            inline
          />
        </div>
      </section>

      {/* Right: E12 / E24 Standard Resistor Finder */}
      <section
        aria-label="Standard E12 and E24 resistor finder"
        className="space-y-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-6 lg:col-span-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] pb-3">
          <div>
            <h2 className="m-0 text-lg font-semibold text-[var(--color-text-primary)]">
              E12 / E24 Standard Resistor Finder
            </h2>
            <p className="mt-0.5 mb-0 text-xs text-[var(--color-text-secondary)]">
              Find the closest stock single resistor, series sum, and parallel
              pair for any arbitrary target resistance.
            </p>
          </div>
          <div
            role="group"
            aria-label="Resistor tolerance series"
            className="flex rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-0.5 text-xs font-semibold"
          >
            {(["E12", "E24"] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSeries(s)}
                className={`cursor-pointer rounded-md px-3 py-1 ${
                  series === s
                    ? "bg-[var(--color-accent)] text-white"
                    : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label
            htmlFor="resistor-target-ohms"
            className="mb-1 block text-xs font-semibold text-[var(--color-text-secondary)] uppercase"
          >
            Target Resistance (Ω)
          </label>
          <input
            id="resistor-target-ohms"
            type="number"
            min={0.1}
            step="any"
            value={targetOhmsText}
            onChange={(e) => setTargetOhmsText(e.target.value)}
            placeholder="e.g. 3500"
            className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-2 font-mono text-sm font-semibold text-[var(--color-text-primary)]"
          />
        </div>

        {!resistorResult.valid && resistorResult.error ? (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            {resistorResult.error}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold tracking-wider text-[var(--color-text-muted)] uppercase">
                  Closest Single {resistorResult.series} Value
                </span>
                <span className="font-mono font-semibold text-[var(--color-text-secondary)]">
                  {resistorResult.singleErrorPct.toFixed(2)}% error
                </span>
              </div>
              <div className="mt-1 font-mono text-base font-bold text-[var(--color-accent)]">
                {formatEngineeringUnit(resistorResult.closestSingleOhms, "Ω")}
              </div>
            </div>

            {resistorResult.bestSeriesPair && (
              <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold tracking-wider text-[var(--color-text-muted)] uppercase">
                    Best Series Pair (R₁ + R₂)
                  </span>
                  <span className="font-mono font-semibold text-emerald-800">
                    {resistorResult.bestSeriesPair.errorPct.toFixed(3)}% error
                  </span>
                </div>
                <div className="mt-1 font-mono text-sm font-bold text-[var(--color-text-primary)]">
                  {formatEngineeringUnit(
                    resistorResult.bestSeriesPair.r1Ohms,
                    "Ω"
                  )}{" "}
                  +{" "}
                  {formatEngineeringUnit(
                    resistorResult.bestSeriesPair.r2Ohms,
                    "Ω"
                  )}{" "}
                  ={" "}
                  <span className="text-[var(--color-accent)]">
                    {formatEngineeringUnit(
                      resistorResult.bestSeriesPair.equivalentOhms,
                      "Ω"
                    )}
                  </span>
                </div>
              </div>
            )}

            {resistorResult.bestParallelPair && (
              <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold tracking-wider text-[var(--color-text-muted)] uppercase">
                    Best Parallel Pair (R₁ ∥ R₂)
                  </span>
                  <span className="font-mono font-semibold text-emerald-800">
                    {resistorResult.bestParallelPair.errorPct.toFixed(3)}% error
                  </span>
                </div>
                <div className="mt-1 font-mono text-sm font-bold text-[var(--color-text-primary)]">
                  {formatEngineeringUnit(
                    resistorResult.bestParallelPair.r1Ohms,
                    "Ω"
                  )}{" "}
                  ∥{" "}
                  {formatEngineeringUnit(
                    resistorResult.bestParallelPair.r2Ohms,
                    "Ω"
                  )}{" "}
                  ={" "}
                  <span className="text-[var(--color-accent)]">
                    {formatEngineeringUnit(
                      resistorResult.bestParallelPair.equivalentOhms,
                      "Ω"
                    )}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
