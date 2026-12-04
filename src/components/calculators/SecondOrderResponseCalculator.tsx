"use client";

import { useMemo, useState } from "react";
import MathText from "@/components/MathText";
import { calculateSecondOrderResponse } from "@/lib/engineeringCalculators";

interface StepSample {
  t: number;
  y: number;
}

function evaluateStepResponsePoint(
  t: number,
  omegaN: number,
  zeta: number
): number {
  if (t <= 0) return 0;
  if (zeta === 0) {
    return 1 - Math.cos(omegaN * t);
  }
  if (zeta < 1 - 1e-6) {
    const sq = Math.sqrt(1 - zeta * zeta);
    const omegaD = omegaN * sq;
    const envelope = Math.exp(-zeta * omegaN * t);
    return (
      1 -
      envelope *
        (Math.cos(omegaD * t) + (zeta / sq) * Math.sin(omegaD * t))
    );
  }
  if (Math.abs(zeta - 1) <= 1e-6) {
    return 1 - Math.exp(-omegaN * t) * (1 + omegaN * t);
  }
  const sq = Math.sqrt(zeta * zeta - 1);
  const s1 = omegaN * (zeta - sq);
  const s2 = omegaN * (zeta + sq);
  return (
    1 -
    (s2 * Math.exp(-s1 * t) - s1 * Math.exp(-s2 * t)) / (s2 - s1)
  );
}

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

  // Live SVG step-response curve geometry
  const plotModel = useMemo(() => {
    if (!result.valid || result.omegaN <= 0) return null;
    const wn = result.omegaN;
    const z = result.zeta;
    const baseWindow =
      result.settlingTime2PctSec !== null
        ? result.settlingTime2PctSec * 1.25
        : (4 * Math.PI) / wn;
    const tMax = Math.max(0.25, Math.min(30, baseWindow));

    const numSamples = 160;
    const samples: StepSample[] = [];
    let yPeakFound = 1;
    for (let i = 0; i <= numSamples; i += 1) {
      const t = (i / numSamples) * tMax;
      const y = evaluateStepResponsePoint(t, wn, z);
      if (y > yPeakFound) yPeakFound = y;
      samples.push({ t, y });
    }

    const yMax = Math.max(1.25, Math.ceil(yPeakFound * 10) / 10 + 0.15);
    const svgW = 540;
    const svgH = 228;
    const padL = 44;
    const padR = 18;
    const padT = 22;
    const padB = 30;
    const innerW = svgW - padL - padR;
    const innerH = svgH - padT - padB;

    const toX = (t: number) => padL + (t / tMax) * innerW;
    const toY = (y: number) => padT + (1 - y / yMax) * innerH;

    const pathD = samples
      .map(
        (pt, idx) =>
          `${idx === 0 ? "M" : "L"}${toX(pt.t).toFixed(2)},${toY(pt.y).toFixed(2)}`
      )
      .join(" ");

    const tp = result.peakTimeSec;
    const mpVal = 1 + result.overshootPct / 100;
    const tpMarker =
      tp !== null && tp > 0 && tp <= tMax
        ? {
            t: tp,
            x: toX(tp),
            y: toY(mpVal),
            mpPct: result.overshootPct,
          }
        : null;

    const ts = result.settlingTime2PctSec;
    const tsMarker =
      ts !== null && ts > 0 && ts <= tMax
        ? {
            t: ts,
            x: toX(ts),
            y: toY(evaluateStepResponsePoint(ts, wn, z)),
          }
        : null;

    return {
      svgW,
      svgH,
      padL,
      padR,
      padT,
      padB,
      tMax,
      yMax,
      yOne: toY(1),
      yBandTop: toY(1.02),
      yBandBot: toY(0.98),
      yZero: toY(0),
      pathD,
      tpMarker,
      tsMarker,
      toX,
      toY,
    };
  }, [result]);

  const regimeBadge =
    result.regime === "Underdamped"
      ? "bg-amber-100 text-amber-900 border-amber-300"
      : result.regime === "Critically Damped"
      ? "bg-emerald-100 text-emerald-900 border-emerald-300"
      : result.regime === "Overdamped"
      ? "bg-[var(--color-accent-light)] text-[var(--color-accent)] border-[var(--color-accent)]/40"
      : "bg-rose-100 text-rose-900 border-rose-300";

  const clampedWnSlider = Math.max(
    1,
    Math.min(40, Number.isFinite(Number(omegaN)) ? Number(omegaN) : 10)
  );
  const clampedZetaSlider = Math.max(
    0,
    Math.min(2.2, Number.isFinite(Number(zeta)) ? Number(zeta) : 0.4)
  );

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
      {/* Left: Model Parameters */}
      <section
        aria-label="Second-order system parameters"
        className="space-y-5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-6 lg:col-span-5"
      >
        <div className="border-b border-[var(--color-border)] pb-3">
          <h2 className="m-0 text-lg font-semibold text-[var(--color-text-primary)]">
            2nd-Order Control &amp; RLC Transient Response
          </h2>
          <p className="mt-0.5 mb-0 text-xs text-[var(--color-text-secondary)]">
            Drag sliders or type coefficients to inspect live step response
            y(t), overshoot, peak time, and settling time.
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
          <div className="space-y-4">
            <div>
              <div className="mb-1 flex items-center justify-between gap-2">
                <label
                  htmlFor="so-wn"
                  className="text-xs font-semibold text-[var(--color-text-secondary)] uppercase"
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
                  className="w-24 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-2.5 py-1 font-mono text-sm font-semibold text-[var(--color-text-primary)] focus:border-[var(--color-border-focus)] focus:outline-none"
                />
              </div>
              <input
                type="range"
                aria-label="Adjust natural frequency omega n"
                min={1}
                max={40}
                step={0.5}
                value={clampedWnSlider}
                onChange={(e) => setOmegaN(e.target.value)}
                className="w-full cursor-pointer accent-[var(--color-accent)]"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between gap-2">
                <label
                  htmlFor="so-zeta"
                  className="text-xs font-semibold text-[var(--color-text-secondary)] uppercase"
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
                  className="w-24 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-2.5 py-1 font-mono text-sm font-semibold text-[var(--color-text-primary)] focus:border-[var(--color-border-focus)] focus:outline-none"
                />
              </div>
              <input
                type="range"
                aria-label="Adjust damping ratio zeta"
                min={0}
                max={2.2}
                step={0.02}
                value={clampedZetaSlider}
                onChange={(e) => setZeta(e.target.value)}
                className="w-full cursor-pointer accent-[var(--color-accent)]"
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

      {/* Right: Live Step-Response SVG Plot + Metrics */}
      <section
        aria-label="Step response characteristics"
        className="space-y-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-6 lg:col-span-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="m-0 text-base font-semibold text-[var(--color-text-primary)]">
            Live Step Response y(t) &amp; Metrics
          </h3>
          {result.valid && (
            <span
              className={`rounded-full border px-3 py-0.5 text-xs font-semibold ${regimeBadge}`}
            >
              {result.regime}
            </span>
          )}
        </div>

        {/* Live Interactive SVG Plot */}
        {plotModel && (
          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3">
            <svg
              data-calc-svg="second-order"
              viewBox={`0 0 ${plotModel.svgW} ${plotModel.svgH}`}
              role="img"
              aria-label={`Unit step response curve showing Mp=${result.overshootPct.toFixed(1)}%`}
              className="h-auto w-full"
            >
              {/* ±2% settling band */}
              <rect
                x={plotModel.padL}
                y={plotModel.yBandTop}
                width={plotModel.svgW - plotModel.padL - plotModel.padR}
                height={Math.max(2, plotModel.yBandBot - plotModel.yBandTop)}
                fill="rgba(42, 122, 120, 0.10)"
              />

              {/* Horizontal grid lines */}
              {[0, 0.5, 1, 1.5].map((tick) => {
                if (tick > plotModel.yMax) return null;
                const y = plotModel.toY(tick);
                return (
                  <g key={tick}>
                    <line
                      x1={plotModel.padL}
                      y1={y}
                      x2={plotModel.svgW - plotModel.padR}
                      y2={y}
                      stroke={tick === 1 ? "#3b5f94" : "#e4e4e7"}
                      strokeWidth={tick === 1 ? 1.1 : 1}
                      strokeDasharray={tick === 0 ? undefined : "4 3"}
                    />
                    <text
                      x={plotModel.padL - 7}
                      y={y + 3.5}
                      textAnchor="end"
                      className="fill-[var(--color-text-muted)] font-mono text-[10px]"
                    >
                      {tick.toFixed(1)}
                    </text>
                  </g>
                );
              })}

              {/* Axes */}
              <line
                x1={plotModel.padL}
                y1={plotModel.padT}
                x2={plotModel.padL}
                y2={plotModel.yZero}
                stroke="#a1a1aa"
                strokeWidth="1.2"
              />
              <line
                x1={plotModel.padL}
                y1={plotModel.yZero}
                x2={plotModel.svgW - plotModel.padR}
                y2={plotModel.yZero}
                stroke="#a1a1aa"
                strokeWidth="1.2"
              />

              {/* Settling time ts marker */}
              {plotModel.tsMarker && (
                <g>
                  <line
                    x1={plotModel.tsMarker.x}
                    y1={plotModel.padT}
                    x2={plotModel.tsMarker.x}
                    y2={plotModel.yZero}
                    stroke="#2a7a78"
                    strokeWidth="1.1"
                    strokeDasharray="3 3"
                  />
                  <circle
                    cx={plotModel.tsMarker.x}
                    cy={plotModel.tsMarker.y}
                    r="4"
                    fill="#2a7a78"
                    stroke="#ffffff"
                    strokeWidth="1.5"
                  />
                  <text
                    x={Math.min(plotModel.svgW - 55, plotModel.tsMarker.x + 6)}
                    y={plotModel.svgH - 8}
                    className="fill-[#2a7a78] font-mono text-[10px] font-bold"
                  >
                    ts={plotModel.tsMarker.t.toFixed(2)}s
                  </text>
                </g>
              )}

              {/* Step response curve */}
              <path
                d={plotModel.pathD}
                fill="none"
                stroke="#3b5f94"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Peak time tp and overshoot Mp marker */}
              {plotModel.tpMarker && (
                <g>
                  <line
                    x1={plotModel.tpMarker.x}
                    y1={plotModel.tpMarker.y}
                    x2={plotModel.tpMarker.x}
                    y2={plotModel.yZero}
                    stroke="#9a6726"
                    strokeWidth="1.1"
                    strokeDasharray="3 3"
                  />
                  <circle
                    cx={plotModel.tpMarker.x}
                    cy={plotModel.tpMarker.y}
                    r="4.5"
                    fill="#9a6726"
                    stroke="#ffffff"
                    strokeWidth="1.5"
                  />
                  <text
                    x={Math.min(plotModel.svgW - 115, plotModel.tpMarker.x + 7)}
                    y={Math.max(14, plotModel.tpMarker.y - 6)}
                    className="fill-[#9a6726] font-mono text-[10px] font-bold"
                  >
                    Mp={plotModel.tpMarker.mpPct.toFixed(1)}% @ tp={plotModel.tpMarker.t.toFixed(2)}s
                  </text>
                </g>
              )}

              {/* Time axis end label */}
              <text
                x={plotModel.svgW - plotModel.padR}
                y={plotModel.svgH - 8}
                textAnchor="end"
                className="fill-[var(--color-text-muted)] font-mono text-[10px]"
              >
                t (0 → {plotModel.tMax.toFixed(2)}s)
              </text>
            </svg>
          </div>
        )}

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

            <div className="col-span-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3 sm:col-span-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[var(--color-text-muted)] uppercase">
                  Characteristic Roots:
                </span>
                <span className="font-mono font-bold text-[var(--color-text-primary)]">
                  s = {result.polesText}
                </span>
              </div>
              <div className="mt-1 font-mono text-[0.72rem] text-[var(--color-text-secondary)]">
                s² + {result.coeffA.toFixed(3)}s + {result.coeffB.toFixed(3)} = 0
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
