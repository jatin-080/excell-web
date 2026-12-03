"use client";

import { useMemo, useState } from "react";
import MathText from "@/components/MathText";
import { calculateSecondOrderResponse } from "@/lib/engineeringCalculators";

export default function SecondOrderResponseCalculator() {
  const [inputMode, setInputMode] = useState<"wn-zeta" | "poly">("wn-zeta");
  const [omegaN, setOmegaN] = useState("10");
  const [zeta, setZeta] = useState("0.4");
  const [coeffA, setCoeffA] = useState("8");
  const [coeffB, setCoeffB] = useState("100");

  const result = useMemo(
    () =>
      calculateSecondOrderResponse({
        inputMode,
        omegaN: Number(omegaN),
        zeta: Number(zeta),
        coeffA: Number(coeffA),
        coeffB: Number(coeffB),
      }),
    [inputMode, omegaN, zeta, coeffA, coeffB]
  );

  const regimeBadge =
    result.regime === "Underdamped"
      ? "bg-amber-100 text-amber-900 border-amber-300"
      : result.regime === "Critically Damped"
      ? "bg-emerald-100 text-emerald-900 border-emerald-300"
      : result.regime === "Overdamped"
      ? "bg-[var(--color-accent-light)] text-[var(--color-accent)] border-[var(--color-accent)]/40"
      : "bg-rose-100 text-rose-900 border-rose-300";

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
      {/* Left: Model Parameters */}
      <section
        aria-label="Second-order system parameters"
        className="space-y-5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-6 lg:col-span-6"
      >
        <div className="border-b border-[var(--color-border)] pb-3">
          <h2 className="m-0 text-lg font-semibold text-[var(--color-text-primary)]">
            2nd-Order Control &amp; RLC Transient Response
          </h2>
          <p className="mt-0.5 mb-0 text-xs text-[var(--color-text-secondary)]">
            Analyze damping regime, poles, overshoot, peak time, and settling
            times from standard form or polynomial coefficients.
          </p>
        </div>

        {/* Input Mode Switcher */}
        <div
          role="group"
          aria-label="Input representation"
          className="grid grid-cols-2 gap-2"
        >
          <button
            type="button"
            onClick={() => setInputMode("wn-zeta")}
            className={`cursor-pointer rounded-lg border px-3 py-2 text-xs font-semibold transition-colors sm:text-sm ${
              inputMode === "wn-zeta"
                ? "border-[var(--color-accent)] bg-[var(--color-accent)] text-white"
                : "border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
            }`}
          >
            Standard Form (ωₙ, ζ)
          </button>
          <button
            type="button"
            onClick={() => setInputMode("poly")}
            className={`cursor-pointer rounded-lg border px-3 py-2 text-xs font-semibold transition-colors sm:text-sm ${
              inputMode === "poly"
                ? "border-[var(--color-accent)] bg-[var(--color-accent)] text-white"
                : "border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
            }`}
          >
            Polynomial (s² + as + b)
          </button>
        </div>

        {inputMode === "wn-zeta" ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="so-wn"
                className="mb-1 block text-xs font-semibold text-[var(--color-text-secondary)] uppercase"
              >
                Natural Frequency ωₙ (rad/s)
              </label>
              <input
                id="so-wn"
                type="number"
                min={0.01}
                step="any"
                value={omegaN}
                onChange={(e) => setOmegaN(e.target.value)}
                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-2 font-mono text-sm font-semibold text-[var(--color-text-primary)] focus:border-[var(--color-border-focus)] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="so-zeta"
                className="mb-1 block text-xs font-semibold text-[var(--color-text-secondary)] uppercase"
              >
                Damping Ratio ζ
              </label>
              <input
                id="so-zeta"
                type="number"
                min={0}
                step={0.05}
                value={zeta}
                onChange={(e) => setZeta(e.target.value)}
                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-2 font-mono text-sm font-semibold text-[var(--color-text-primary)] focus:border-[var(--color-border-focus)] focus:outline-none"
              />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="so-a"
                className="mb-1 block text-xs font-semibold text-[var(--color-text-secondary)] uppercase"
              >
                Coefficient a (in s² + as + b)
              </label>
              <input
                id="so-a"
                type="number"
                min={0}
                step="any"
                value={coeffA}
                onChange={(e) => setCoeffA(e.target.value)}
                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-2 font-mono text-sm font-semibold text-[var(--color-text-primary)] focus:border-[var(--color-border-focus)] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="so-b"
                className="mb-1 block text-xs font-semibold text-[var(--color-text-secondary)] uppercase"
              >
                Constant b (= ωₙ²)
              </label>
              <input
                id="so-b"
                type="number"
                min={0.01}
                step="any"
                value={coeffB}
                onChange={(e) => setCoeffB(e.target.value)}
                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-2 font-mono text-sm font-semibold text-[var(--color-text-primary)] focus:border-[var(--color-border-focus)] focus:outline-none"
              />
            </div>
          </div>
        )}

        <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3.5 text-xs text-[var(--color-text-secondary)]">
          <div className="mb-1.5 font-semibold text-[var(--color-text-primary)]">
            Prototype Transfer Function
          </div>
          <MathText
            text="$$H(s) = \frac{\omega_n^2}{s^2 + 2\zeta\omega_n s + \omega_n^2}, \qquad M_p = 100\,e^{-\pi\zeta/\sqrt{1-\zeta^2}}\%$$"
          />
        </div>
      </section>

      {/* Right: Step Response Metrics */}
      <section
        aria-label="Step response characteristics"
        className="space-y-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-6 lg:col-span-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="m-0 text-base font-semibold text-[var(--color-text-primary)]">
            Dynamic Response Metrics
          </h3>
          {result.valid && (
            <span
              className={`rounded-full border px-3 py-0.5 text-xs font-semibold ${regimeBadge}`}
            >
              {result.regime}
            </span>
          )}
        </div>

        {!result.valid && result.error ? (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            {result.error}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3">
              <div className="text-[0.68rem] font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">
                Natural ωₙ / ζ
              </div>
              <div className="mt-1 font-mono text-sm font-bold text-[var(--color-text-primary)]">
                {result.omegaN.toFixed(3)} rad/s
              </div>
              <div className="mt-0.5 font-mono text-xs text-[var(--color-text-secondary)]">
                ζ = {result.zeta.toFixed(4)}
              </div>
            </div>

            <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3">
              <div className="text-[0.68rem] font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">
                Overshoot (% Mₚ)
              </div>
              <div className="mt-1 font-mono text-base font-bold text-[var(--color-accent)]">
                {result.overshootPct.toFixed(2)}%
              </div>
            </div>

            <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3">
              <div className="text-[0.68rem] font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">
                Peak Time (tₚ)
              </div>
              <div className="mt-1 font-mono text-base font-bold text-[var(--color-text-primary)]">
                {result.peakTimeSec !== null
                  ? `${result.peakTimeSec.toFixed(3)} s`
                  : "None (∞)"}
              </div>
            </div>

            <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3">
              <div className="text-[0.68rem] font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">
                Settling tₛ (2%)
              </div>
              <div className="mt-1 font-mono text-base font-bold text-[var(--color-text-primary)]">
                {result.settlingTime2PctSec !== null
                  ? `${result.settlingTime2PctSec.toFixed(3)} s`
                  : "∞ (Sustained)"}
              </div>
            </div>

            <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3">
              <div className="text-[0.68rem] font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">
                Settling tₛ (5%)
              </div>
              <div className="mt-1 font-mono text-base font-bold text-[var(--color-text-primary)]">
                {result.settlingTime5PctSec !== null
                  ? `${result.settlingTime5PctSec.toFixed(3)} s`
                  : "∞"}
              </div>
            </div>

            <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3">
              <div className="text-[0.68rem] font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">
                Rise Time (tᵣ)
              </div>
              <div className="mt-1 font-mono text-base font-bold text-[var(--color-text-primary)]">
                {result.riseTimeSec !== null
                  ? `${result.riseTimeSec.toFixed(3)} s`
                  : "Monotonic"}
              </div>
            </div>

            <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3 col-span-2 sm:col-span-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[var(--color-text-muted)] uppercase">
                  Characteristic Roots:
                </span>
                <span className="font-mono font-bold text-[var(--color-text-primary)]">
                  s = {result.polesText}
                </span>
              </div>
              <div className="mt-1 font-mono text-[0.72rem] text-[var(--color-text-secondary)]">
                s² + {result.coeffA.toFixed(3)}s + {result.coeffB.toFixed(3)} =
                0
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
