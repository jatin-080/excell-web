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

  // Live SVG waveform model for Vc (1/3..2/3 Vcc) & Vout square wave
  const waveformSvg = useMemo(() => {
    if (!timerResult.valid || timerResult.periodSec <= 0) return null;
    const svgW = 500;
    const svgH = 200;
    const padL = 48;
    const padR = 14;
    const vcTop = 18;
    const vcBot = 104;
    const voutTop = 128;
    const voutBot = 182;
    const plotW = svgW - padL - padR;

    const totalCycles = 2.25;
    const tTotal = timerResult.periodSec * totalCycles;
    const tH = timerResult.tHighSec;
    const tL = timerResult.tLowSec;
    const period = timerResult.periodSec;

    // Exponential time constants: tauChg = (RA+RB)*C = tH / ln(2), tauDis = RB*C = tL / ln(2)
    const tauChg = tH / Math.LN2;
    const tauDis = tL / Math.LN2;

    const toX = (t: number) => padL + (t / tTotal) * plotW;
    const vcToY = (normV: number) => vcBot - normV * (vcBot - vcTop);

    const vcPoints: string[] = [];
    const voutPoints: string[] = [];
    const transitionXs: number[] = [];

    const steps = 180;
    let prevHigh: boolean | null = null;
    for (let i = 0; i <= steps; i += 1) {
      const t = (i / steps) * tTotal;
      const tCycle = t % period;
      const isHigh = tCycle <= tH;

      const vcNorm = isHigh
        ? 1 - (2 / 3) * Math.exp(-tCycle / tauChg)
        : (2 / 3) * Math.exp(-(tCycle - tH) / tauDis);

      const x = toX(t);
      const yVc = vcToY(vcNorm);
      vcPoints.push(`${i === 0 ? "M" : "L"}${x.toFixed(2)},${yVc.toFixed(2)}`);

      const yOut = isHigh ? voutTop : voutBot;
      if (prevHigh === null) {
        voutPoints.push(`M${x.toFixed(2)},${yOut.toFixed(2)}`);
      } else if (prevHigh !== isHigh) {
        const prevY = prevHigh ? voutTop : voutBot;
        voutPoints.push(`L${x.toFixed(2)},${prevY.toFixed(2)}`);
        voutPoints.push(`L${x.toFixed(2)},${yOut.toFixed(2)}`);
        transitionXs.push(x);
      } else {
        voutPoints.push(`L${x.toFixed(2)},${yOut.toFixed(2)}`);
      }
      prevHigh = isHigh;
    }

    return {
      svgW,
      svgH,
      padL,
      padR,
      vcTop,
      vcBot,
      voutTop,
      voutBot,
      yTwoThirds: vcToY(2 / 3),
      yOneThird: vcToY(1 / 3),
      vcPath: vcPoints.join(" "),
      voutPath: voutPoints.join(" "),
      transitionXs,
    };
  }, [timerResult]);

  const raSlider = Math.max(1, Math.min(100, Number(raKOhm) || 10));
  const rbSlider = Math.max(1, Math.min(100, Number(rbKOhm) || 47));

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
      {/* Left: 555 Astable Timer + Live Stacked Waveform SVG */}
      <section
        aria-label="555 astable timer calculator"
        className="space-y-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-6 lg:col-span-6"
      >
        <div className="border-b border-[var(--color-border)] pb-3">
          <h2 className="m-0 text-lg font-semibold text-[var(--color-text-primary)]">
            555 Timer Astable Oscillator
          </h2>
          <p className="mt-0.5 mb-0 text-xs text-[var(--color-text-secondary)]">
            Compute oscillation frequency, high/low pulse widths, and live V_C
            sawtooth vs. V_out waveforms.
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
            <input
              type="range"
              aria-label="Adjust RA resistor kOhm"
              min={1}
              max={100}
              step={1}
              value={raSlider}
              onChange={(e) => setRaKOhm(e.target.value)}
              className="mt-1.5 w-full cursor-pointer accent-[var(--color-accent)]"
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
            <input
              type="range"
              aria-label="Adjust RB resistor kOhm"
              min={1}
              max={100}
              step={1}
              value={rbSlider}
              onChange={(e) => setRbKOhm(e.target.value)}
              className="mt-1.5 w-full cursor-pointer accent-[var(--color-accent)]"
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

        {/* Live Stacked Capacitor Sawtooth (Vc) + Output Square Wave (Vout) SVG */}
        {waveformSvg && (
          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-base)] p-2.5">
            <svg
              data-calc-svg="timer-555"
              viewBox={`0 0 ${waveformSvg.svgW} ${waveformSvg.svgH}`}
              role="img"
              aria-label={`555 timer capacitor sawtooth between 1/3 and 2/3 Vcc and output square wave at ${timerResult.dutyCyclePct.toFixed(1)}% duty cycle`}
              className="h-auto w-full"
            >
              {/* Threshold rails for Vc */}
              <line
                x1={waveformSvg.padL}
                y1={waveformSvg.yTwoThirds}
                x2={waveformSvg.svgW - waveformSvg.padR}
                y2={waveformSvg.yTwoThirds}
                stroke="#9a6726"
                strokeWidth="1"
                strokeDasharray="4 3"
              />
              <text
                x={waveformSvg.padL - 5}
                y={waveformSvg.yTwoThirds + 3}
                textAnchor="end"
                className="fill-[#9a6726] font-mono text-[9.5px] font-bold"
              >
                ⅔ Vcc
              </text>

              <line
                x1={waveformSvg.padL}
                y1={waveformSvg.yOneThird}
                x2={waveformSvg.svgW - waveformSvg.padR}
                y2={waveformSvg.yOneThird}
                stroke="#2a7a78"
                strokeWidth="1"
                strokeDasharray="4 3"
              />
              <text
                x={waveformSvg.padL - 5}
                y={waveformSvg.yOneThird + 3}
                textAnchor="end"
                className="fill-[#2a7a78] font-mono text-[9.5px] font-bold"
              >
                ⅓ Vcc
              </text>

              {/* Axis labels */}
              <text
                x={waveformSvg.padL - 5}
                y={waveformSvg.vcTop + 6}
                textAnchor="end"
                className="fill-[var(--color-text-primary)] font-mono text-[10px] font-bold"
              >
                Vc(t)
              </text>
              <text
                x={waveformSvg.padL - 5}
                y={waveformSvg.voutTop + 10}
                textAnchor="end"
                className="fill-[var(--color-accent)] font-mono text-[10px] font-bold"
              >
                Vout
              </text>

              {/* Transition alignment lines */}
              {waveformSvg.transitionXs.map((tx, idx) => (
                <line
                  key={idx}
                  x1={tx}
                  y1={waveformSvg.yTwoThirds}
                  x2={tx}
                  y2={waveformSvg.voutBot}
                  stroke="#cbd5e1"
                  strokeWidth="0.9"
                  strokeDasharray="2 3"
                />
              ))}

              {/* Baseline dividers */}
              <line
                x1={waveformSvg.padL}
                y1={waveformSvg.vcBot}
                x2={waveformSvg.svgW - waveformSvg.padR}
                y2={waveformSvg.vcBot}
                stroke="#d4d4d8"
              />
              <line
                x1={waveformSvg.padL}
                y1={waveformSvg.voutBot}
                x2={waveformSvg.svgW - waveformSvg.padR}
                y2={waveformSvg.voutBot}
                stroke="#d4d4d8"
              />

              {/* Capacitor exponential sawtooth */}
              <path
                d={waveformSvg.vcPath}
                fill="none"
                stroke="#9a6726"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Output square wave */}
              <path
                d={waveformSvg.voutPath}
                fill="none"
                stroke="#3b5f94"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        )}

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
