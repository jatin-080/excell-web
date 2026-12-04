"use client";

import { useMemo, useState } from "react";
import MathText from "@/components/MathText";
import {
  calculateAcPhasorAnalysis,
  formatEngineeringUnit,
  polarToRectangular,
} from "@/lib/engineeringCalculators";

function formatComplex(re: number, im: number): string {
  const sign = im >= 0 ? "+" : "−";
  return `${re.toFixed(3)} ${sign} j${Math.abs(im).toFixed(3)}`;
}

export default function AcPhasorCalculator() {
  const [z1Real, setZ1Real] = useState("6");
  const [z1Imag, setZ1Imag] = useState("8");
  const [z2Real, setZ2Real] = useState("4");
  const [z2Imag, setZ2Imag] = useState("-3");

  // Quick Polar -> Rectangular converter state
  const [polarMag, setPolarMag] = useState("10");
  const [polarAngleDeg, setPolarAngleDeg] = useState("53.13");

  // Series RLC resonance
  const [rlcR, setRlcR] = useState("10");
  const [rlcLMilli, setRlcLMilli] = useState("25");
  const [rlcCMicro, setRlcCMicro] = useState("1");

  // Single-phase PF correction
  const [pfPowerKw, setPfPowerKw] = useState("5");
  const [pfVrms, setPfVrms] = useState("230");
  const [pfFreqHz, setPfFreqHz] = useState("50");
  const [pfInitial, setPfInitial] = useState("0.72");
  const [pfTarget, setPfTarget] = useState("0.95");

  const analysis = useMemo(
    () =>
      calculateAcPhasorAnalysis({
        z1Real: Number(z1Real),
        z1Imag: Number(z1Imag),
        z2Real: Number(z2Real),
        z2Imag: Number(z2Imag),
        rlcR: Number(rlcR),
        rlcLHenry: (Number(rlcLMilli) || 0) * 1e-3,
        rlcCFarad: (Number(rlcCMicro) || 0) * 1e-6,
        pfRealPowerWatts: (Number(pfPowerKw) || 0) * 1e3,
        pfVrms: Number(pfVrms) || 0,
        pfFreqHz: Number(pfFreqHz) || 0,
        pfInitial: Number(pfInitial) || 0,
        pfTarget: Number(pfTarget) || 0,
      }),
    [
      z1Real,
      z1Imag,
      z2Real,
      z2Imag,
      rlcR,
      rlcLMilli,
      rlcCMicro,
      pfPowerKw,
      pfVrms,
      pfFreqHz,
      pfInitial,
      pfTarget,
    ]
  );

  const polarConverted = useMemo(() => {
    const m = Number(polarMag);
    const a = Number(polarAngleDeg);
    if (!Number.isFinite(m) || !Number.isFinite(a)) return null;
    return polarToRectangular(m, a);
  }, [polarMag, polarAngleDeg]);

  // Live Complex-Plane Phasor SVG Geometry (R, +jXL, -jXC, resultant Z, phase angle theta)
  const phasorDiagram = useMemo(() => {
    if (!analysis.valid) return null;
    const x1 = Number(z1Imag) || 0;
    const x2 = Number(z2Imag) || 0;
    const totalR = analysis.series.real;
    const jXL = Math.max(0, x1) + Math.max(0, x2);
    const jXC = Math.min(0, x1) + Math.min(0, x2); // negative or 0
    const netX = analysis.series.imag;
    const zMag = analysis.series.magnitude;
    const thetaDeg = analysis.series.angleDeg;

    const svgSize = 260;
    const cx = 104;
    const cy = 132;
    const maxExtent = Math.max(
      1,
      Math.abs(totalR),
      Math.abs(jXL),
      Math.abs(jXC),
      Math.abs(netX)
    );
    const scale = 88 / maxExtent;

    const rEndX = cx + totalR * scale;
    const xlEndY = cy - jXL * scale;
    const xcEndY = cy - jXC * scale;
    const zEndX = cx + totalR * scale;
    const zEndY = cy - netX * scale;

    // Phase angle arc from +Re axis to resultant Z
    const arcR = Math.min(34, Math.max(14, zMag * scale * 0.4));
    const rad = (thetaDeg * Math.PI) / 180;
    const arcEndX = cx + arcR * Math.cos(rad);
    const arcEndY = cy - arcR * Math.sin(rad);
    const sweepFlag = thetaDeg >= 0 ? 0 : 1;

    return {
      svgSize,
      cx,
      cy,
      totalR,
      jXL,
      jXC,
      netX,
      zMag,
      thetaDeg,
      rEndX,
      xlEndY,
      xcEndY,
      zEndX,
      zEndY,
      arcR,
      arcEndX,
      arcEndY,
      sweepFlag,
    };
  }, [analysis, z1Imag, z2Imag]);

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
      {/* Left: Impedance Inputs + Polar Converter + RLC + PF Inputs */}
      <section
        aria-label="AC phasor and impedance inputs"
        className="space-y-5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-6 lg:col-span-6"
      >
        <div className="border-b border-[var(--color-border)] pb-3">
          <h2 className="m-0 text-lg font-semibold text-[var(--color-text-primary)]">
            AC Phasors, Series/Parallel Z, RLC &amp; PF Correction
          </h2>
          <p className="mt-0.5 mb-0 text-xs text-[var(--color-text-secondary)]">
            Compute phasor conversions, combined impedances, resonant Q-factor,
            and power factor capacitor sizing.
          </p>
        </div>

        {/* Complex Impedances Z1 & Z2 */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3">
            <div className="mb-2 text-xs font-bold tracking-wider text-[var(--color-accent)] uppercase">
              Impedance Z₁ = R₁ + jX₁ (Ω)
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label
                  htmlFor="ac-z1-r"
                  className="mb-1 block text-[0.7rem] font-medium text-[var(--color-text-secondary)]"
                >
                  R₁ (Ω)
                </label>
                <input
                  id="ac-z1-r"
                  type="number"
                  step="any"
                  value={z1Real}
                  onChange={(e) => setZ1Real(e.target.value)}
                  className="w-full rounded border border-[var(--color-border)] bg-white px-2.5 py-1.5 font-mono text-sm font-semibold text-[var(--color-text-primary)]"
                />
              </div>
              <div>
                <label
                  htmlFor="ac-z1-x"
                  className="mb-1 block text-[0.7rem] font-medium text-[var(--color-text-secondary)]"
                >
                  X₁ (Ω)
                </label>
                <input
                  id="ac-z1-x"
                  type="number"
                  step="any"
                  value={z1Imag}
                  onChange={(e) => setZ1Imag(e.target.value)}
                  className="w-full rounded border border-[var(--color-border)] bg-white px-2.5 py-1.5 font-mono text-sm font-semibold text-[var(--color-text-primary)]"
                />
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3">
            <div className="mb-2 text-xs font-bold tracking-wider text-[var(--color-accent)] uppercase">
              Impedance Z₂ = R₂ + jX₂ (Ω)
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label
                  htmlFor="ac-z2-r"
                  className="mb-1 block text-[0.7rem] font-medium text-[var(--color-text-secondary)]"
                >
                  R₂ (Ω)
                </label>
                <input
                  id="ac-z2-r"
                  type="number"
                  step="any"
                  value={z2Real}
                  onChange={(e) => setZ2Real(e.target.value)}
                  className="w-full rounded border border-[var(--color-border)] bg-white px-2.5 py-1.5 font-mono text-sm font-semibold text-[var(--color-text-primary)]"
                />
              </div>
              <div>
                <label
                  htmlFor="ac-z2-x"
                  className="mb-1 block text-[0.7rem] font-medium text-[var(--color-text-secondary)]"
                >
                  X₂ (Ω)
                </label>
                <input
                  id="ac-z2-x"
                  type="number"
                  step="any"
                  value={z2Imag}
                  onChange={(e) => setZ2Imag(e.target.value)}
                  className="w-full rounded border border-[var(--color-border)] bg-white px-2.5 py-1.5 font-mono text-sm font-semibold text-[var(--color-text-primary)]"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Polar -> Rectangular Quick Converter */}
        <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3.5">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold tracking-wider text-[var(--color-text-secondary)] uppercase">
              Polar → Rectangular Converter
            </span>
            <span className="font-mono text-xs font-bold text-[var(--color-accent)]">
              {polarConverted
                ? formatComplex(polarConverted.real, polarConverted.imag) + " Ω"
                : "—"}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="ac-polar-mag"
                className="mb-1 block text-xs text-[var(--color-text-secondary)]"
              >
                Magnitude |Z|
              </label>
              <input
                id="ac-polar-mag"
                type="number"
                step="any"
                value={polarMag}
                onChange={(e) => setPolarMag(e.target.value)}
                className="w-full rounded border border-[var(--color-border)] bg-white px-2.5 py-1.5 font-mono text-sm font-semibold text-[var(--color-text-primary)]"
              />
            </div>
            <div>
              <label
                htmlFor="ac-polar-ang"
                className="mb-1 block text-xs text-[var(--color-text-secondary)]"
              >
                Angle θ (degrees)
              </label>
              <input
                id="ac-polar-ang"
                type="number"
                step="any"
                value={polarAngleDeg}
                onChange={(e) => setPolarAngleDeg(e.target.value)}
                className="w-full rounded border border-[var(--color-border)] bg-white px-2.5 py-1.5 font-mono text-sm font-semibold text-[var(--color-text-primary)]"
              />
            </div>
          </div>
        </div>

        {/* Series RLC Resonance */}
        <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3.5">
          <div className="mb-2 text-xs font-bold tracking-wider text-[var(--color-text-secondary)] uppercase">
            Series RLC Resonance Parameters
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label
                htmlFor="ac-rlc-r"
                className="mb-1 block text-[0.7rem] text-[var(--color-text-secondary)]"
              >
                R (Ω)
              </label>
              <input
                id="ac-rlc-r"
                type="number"
                min={0.01}
                step="any"
                value={rlcR}
                onChange={(e) => setRlcR(e.target.value)}
                className="w-full rounded border border-[var(--color-border)] bg-white px-2 py-1.5 font-mono text-xs font-semibold text-[var(--color-text-primary)]"
              />
            </div>
            <div>
              <label
                htmlFor="ac-rlc-l"
                className="mb-1 block text-[0.7rem] text-[var(--color-text-secondary)]"
              >
                L (mH)
              </label>
              <input
                id="ac-rlc-l"
                type="number"
                min={0.001}
                step="any"
                value={rlcLMilli}
                onChange={(e) => setRlcLMilli(e.target.value)}
                className="w-full rounded border border-[var(--color-border)] bg-white px-2 py-1.5 font-mono text-xs font-semibold text-[var(--color-text-primary)]"
              />
            </div>
            <div>
              <label
                htmlFor="ac-rlc-c"
                className="mb-1 block text-[0.7rem] text-[var(--color-text-secondary)]"
              >
                C (µF)
              </label>
              <input
                id="ac-rlc-c"
                type="number"
                min={0.0001}
                step="any"
                value={rlcCMicro}
                onChange={(e) => setRlcCMicro(e.target.value)}
                className="w-full rounded border border-[var(--color-border)] bg-white px-2 py-1.5 font-mono text-xs font-semibold text-[var(--color-text-primary)]"
              />
            </div>
          </div>
        </div>

        {/* PF Correction Inputs */}
        <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3.5">
          <div className="mb-2 text-xs font-bold tracking-wider text-[var(--color-text-secondary)] uppercase">
            1-Φ Power Factor Correction
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            <div>
              <label
                htmlFor="ac-pf-p"
                className="mb-1 block text-[0.68rem] text-[var(--color-text-secondary)]"
              >
                Load P (kW)
              </label>
              <input
                id="ac-pf-p"
                type="number"
                step="any"
                value={pfPowerKw}
                onChange={(e) => setPfPowerKw(e.target.value)}
                className="w-full rounded border border-[var(--color-border)] bg-white px-2 py-1 font-mono text-xs font-semibold"
              />
            </div>
            <div>
              <label
                htmlFor="ac-pf-v"
                className="mb-1 block text-[0.68rem] text-[var(--color-text-secondary)]"
              >
                Vrms (V)
              </label>
              <input
                id="ac-pf-v"
                type="number"
                step="any"
                value={pfVrms}
                onChange={(e) => setPfVrms(e.target.value)}
                className="w-full rounded border border-[var(--color-border)] bg-white px-2 py-1 font-mono text-xs font-semibold"
              />
            </div>
            <div>
              <label
                htmlFor="ac-pf-f"
                className="mb-1 block text-[0.68rem] text-[var(--color-text-secondary)]"
              >
                Freq (Hz)
              </label>
              <input
                id="ac-pf-f"
                type="number"
                step="any"
                value={pfFreqHz}
                onChange={(e) => setPfFreqHz(e.target.value)}
                className="w-full rounded border border-[var(--color-border)] bg-white px-2 py-1 font-mono text-xs font-semibold"
              />
            </div>
            <div>
              <label
                htmlFor="ac-pf-1"
                className="mb-1 block text-[0.68rem] text-[var(--color-text-secondary)]"
              >
                pf₁ (lag)
              </label>
              <input
                id="ac-pf-1"
                type="number"
                min={0.05}
                max={1}
                step={0.01}
                value={pfInitial}
                onChange={(e) => setPfInitial(e.target.value)}
                className="w-full rounded border border-[var(--color-border)] bg-white px-2 py-1 font-mono text-xs font-semibold"
              />
            </div>
            <div>
              <label
                htmlFor="ac-pf-2"
                className="mb-1 block text-[0.68rem] text-[var(--color-text-secondary)]"
              >
                Target pf₂
              </label>
              <input
                id="ac-pf-2"
                type="number"
                min={0.05}
                max={1}
                step={0.01}
                value={pfTarget}
                onChange={(e) => setPfTarget(e.target.value)}
                className="w-full rounded border border-[var(--color-border)] bg-white px-2 py-1 font-mono text-xs font-semibold"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Right: Output Readouts */}
      <section
        aria-label="AC phasor results"
        className="space-y-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-6 lg:col-span-6"
      >
        <h3 className="m-0 text-base font-semibold text-[var(--color-text-primary)]">
          Phasor Diagram &amp; Impedance Results
        </h3>

        {/* Live Complex-Plane Vector Diagram */}
        {phasorDiagram && (
          <div className="flex flex-col items-center gap-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3 sm:flex-row">
            <svg
              data-calc-svg="ac-phasor"
              viewBox={`0 0 ${phasorDiagram.svgSize} ${phasorDiagram.svgSize}`}
              role="img"
              aria-label={`Complex plane phasor diagram showing resultant Z = ${phasorDiagram.zMag.toFixed(2)} ohms at ${phasorDiagram.thetaDeg.toFixed(1)} degrees`}
              className="h-56 w-56 shrink-0"
            >
              <defs>
                <marker
                  id="arrow-z"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="5"
                  markerHeight="5"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#3b5f94" />
                </marker>
                <marker
                  id="arrow-xl"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="5"
                  markerHeight="5"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#2a7a78" />
                </marker>
                <marker
                  id="arrow-xc"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="5"
                  markerHeight="5"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#9a6726" />
                </marker>
              </defs>

              {/* Axes */}
              <line
                x1="16"
                y1={phasorDiagram.cy}
                x2={phasorDiagram.svgSize - 16}
                y2={phasorDiagram.cy}
                stroke="#cbd5e1"
                strokeWidth="1"
              />
              <line
                x1={phasorDiagram.cx}
                y1="16"
                x2={phasorDiagram.cx}
                y2={phasorDiagram.svgSize - 16}
                stroke="#cbd5e1"
                strokeWidth="1"
              />
              <text
                x={phasorDiagram.svgSize - 18}
                y={phasorDiagram.cy - 6}
                textAnchor="end"
                className="fill-[var(--color-text-muted)] font-mono text-[10px]"
              >
                +R (Real)
              </text>
              <text
                x={phasorDiagram.cx + 6}
                y="22"
                className="fill-[#2a7a78] font-mono text-[10px]"
              >
                +jXL
              </text>
              <text
                x={phasorDiagram.cx + 6}
                y={phasorDiagram.svgSize - 16}
                className="fill-[#9a6726] font-mono text-[10px]"
              >
                -jXC
              </text>

              {/* Dashed projection lines from Z tip */}
              <line
                x1={phasorDiagram.rEndX}
                y1={phasorDiagram.cy}
                x2={phasorDiagram.zEndX}
                y2={phasorDiagram.zEndY}
                stroke="#94a3b8"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
              <line
                x1={phasorDiagram.cx}
                y1={phasorDiagram.zEndY}
                x2={phasorDiagram.zEndX}
                y2={phasorDiagram.zEndY}
                stroke="#94a3b8"
                strokeDasharray="3 3"
                strokeWidth="1"
              />

              {/* Resistive component R */}
              {Math.abs(phasorDiagram.totalR) > 0.001 && (
                <line
                  x1={phasorDiagram.cx}
                  y1={phasorDiagram.cy}
                  x2={phasorDiagram.rEndX}
                  y2={phasorDiagram.cy}
                  stroke="#52525b"
                  strokeWidth="2.2"
                />
              )}

              {/* Inductive +jXL vector */}
              {phasorDiagram.jXL > 0.001 && (
                <line
                  x1={phasorDiagram.cx}
                  y1={phasorDiagram.cy}
                  x2={phasorDiagram.cx}
                  y2={phasorDiagram.xlEndY}
                  stroke="#2a7a78"
                  strokeWidth="2"
                  markerEnd="url(#arrow-xl)"
                />
              )}

              {/* Capacitive -jXC vector */}
              {phasorDiagram.jXC < -0.001 && (
                <line
                  x1={phasorDiagram.cx}
                  y1={phasorDiagram.cy}
                  x2={phasorDiagram.cx}
                  y2={phasorDiagram.xcEndY}
                  stroke="#9a6726"
                  strokeWidth="2"
                  markerEnd="url(#arrow-xc)"
                />
              )}

              {/* Phase angle theta arc */}
              {Math.abs(phasorDiagram.thetaDeg) > 1 &&
                phasorDiagram.zMag > 0.01 && (
                  <path
                    d={`M ${phasorDiagram.cx + phasorDiagram.arcR} ${phasorDiagram.cy} A ${phasorDiagram.arcR} ${phasorDiagram.arcR} 0 0 ${phasorDiagram.sweepFlag} ${phasorDiagram.arcEndX.toFixed(1)} ${phasorDiagram.arcEndY.toFixed(1)}`}
                    fill="none"
                    stroke="#3b5f94"
                    strokeWidth="1.3"
                  />
                )}

              {/* Resultant Z vector */}
              {phasorDiagram.zMag > 0.001 && (
                <line
                  x1={phasorDiagram.cx}
                  y1={phasorDiagram.cy}
                  x2={phasorDiagram.zEndX}
                  y2={phasorDiagram.zEndY}
                  stroke="#3b5f94"
                  strokeWidth="2.6"
                  markerEnd="url(#arrow-z)"
                />
              )}

              {/* Angle theta label */}
              <text
                x={phasorDiagram.cx + 12}
                y={
                  phasorDiagram.thetaDeg >= 0
                    ? phasorDiagram.cy - 10
                    : phasorDiagram.cy + 16
                }
                className="fill-[#3b5f94] font-mono text-[10px] font-bold"
              >
                θ={phasorDiagram.thetaDeg.toFixed(1)}°
              </text>
            </svg>

            <div className="min-w-0 flex-1 space-y-1.5 text-xs">
              <div className="font-bold tracking-wider text-[var(--color-text-muted)] uppercase">
                Series Z_eq Vector Components
              </div>
              <div className="flex items-center justify-between rounded border border-[var(--color-border)] bg-white px-2.5 py-1">
                <span className="font-semibold text-zinc-700">R (Real)</span>
                <span className="font-mono font-bold">
                  {phasorDiagram.totalR.toFixed(2)} Ω
                </span>
              </div>
              <div className="flex items-center justify-between rounded border border-[var(--color-border)] bg-white px-2.5 py-1">
                <span className="font-semibold text-[#2a7a78]">+jXL</span>
                <span className="font-mono font-bold text-[#2a7a78]">
                  +j{phasorDiagram.jXL.toFixed(2)} Ω
                </span>
              </div>
              <div className="flex items-center justify-between rounded border border-[var(--color-border)] bg-white px-2.5 py-1">
                <span className="font-semibold text-[#9a6726]">-jXC</span>
                <span className="font-mono font-bold text-[#9a6726]">
                  -j{Math.abs(phasorDiagram.jXC).toFixed(2)} Ω
                </span>
              </div>
              <div className="flex items-center justify-between rounded border border-[var(--color-accent)]/40 bg-[var(--color-accent-light)]/50 px-2.5 py-1">
                <span className="font-semibold text-[var(--color-accent)]">
                  Resultant |Z|∠θ
                </span>
                <span className="font-mono font-bold text-[var(--color-accent)]">
                  {phasorDiagram.zMag.toFixed(2)} ∠ {phasorDiagram.thetaDeg.toFixed(1)}°
                </span>
              </div>
            </div>
          </div>
        )}

        {!analysis.valid && analysis.error ? (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            {analysis.error}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3.5">
              <div className="text-[0.7rem] font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">
                Z₁ &amp; Z₂ in Polar Form
              </div>
              <div className="mt-1.5 space-y-1 font-mono text-sm font-bold text-[var(--color-text-primary)]">
                <div>
                  Z₁ = {analysis.z1Polar.magnitude.toFixed(3)} ∠{" "}
                  {analysis.z1Polar.angleDeg.toFixed(2)}° Ω
                </div>
                <div>
                  Z₂ = {analysis.z2Polar.magnitude.toFixed(3)} ∠{" "}
                  {analysis.z2Polar.angleDeg.toFixed(2)}° Ω
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3.5">
              <div className="text-[0.7rem] font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">
                Series Z_eq = Z₁ + Z₂
              </div>
              <div className="mt-1.5 font-mono text-sm font-bold text-[var(--color-accent)]">
                {formatComplex(analysis.series.real, analysis.series.imag)} Ω
              </div>
              <div className="mt-0.5 font-mono text-xs text-[var(--color-text-secondary)]">
                {analysis.series.magnitude.toFixed(3)} ∠{" "}
                {analysis.series.angleDeg.toFixed(2)}° Ω
              </div>
            </div>

            <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3.5 sm:col-span-2">
              <div className="text-[0.7rem] font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">
                Parallel Z_eq = Z₁ ∥ Z₂
              </div>
              {analysis.parallel ? (
                <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-2 font-mono">
                  <span className="text-sm font-bold text-[var(--color-accent)]">
                    {formatComplex(
                      analysis.parallel.real,
                      analysis.parallel.imag
                    )}{" "}
                    Ω
                  </span>
                  <span className="text-xs text-[var(--color-text-secondary)]">
                    {analysis.parallel.magnitude.toFixed(3)} ∠{" "}
                    {analysis.parallel.angleDeg.toFixed(2)}° Ω
                  </span>
                </div>
              ) : (
                <p className="mt-1 mb-0 text-xs text-rose-700">
                  Undefined (Z₁ + Z₂ = 0 parallel resonance).
                </p>
              )}
            </div>
          </div>
        )}

        {/* RLC Resonance Output */}
        <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-4">
          <div className="mb-2 text-xs font-bold tracking-wider text-[var(--color-text-muted)] uppercase">
            Series RLC Resonance Readout
          </div>
          {analysis.resonanceValid &&
          analysis.resonanceFreqHz !== null &&
          analysis.qFactor !== null &&
          analysis.bandwidthHz !== null ? (
            <div className="grid grid-cols-3 gap-2 font-mono text-sm">
              <div>
                <div className="text-[0.68rem] text-[var(--color-text-muted)]">
                  f₀
                </div>
                <div className="font-bold text-[var(--color-accent)]">
                  {formatEngineeringUnit(analysis.resonanceFreqHz, "Hz")}
                </div>
              </div>
              <div>
                <div className="text-[0.68rem] text-[var(--color-text-muted)]">
                  Q-Factor
                </div>
                <div className="font-bold text-[var(--color-text-primary)]">
                  {analysis.qFactor.toFixed(3)}
                </div>
              </div>
              <div>
                <div className="text-[0.68rem] text-[var(--color-text-muted)]">
                  Bandwidth Δf
                </div>
                <div className="font-bold text-[var(--color-text-primary)]">
                  {formatEngineeringUnit(analysis.bandwidthHz, "Hz")}
                </div>
              </div>
            </div>
          ) : (
            <p className="m-0 text-xs text-amber-800">
              Enter positive R, L, and C to compute resonant frequency and Q.
            </p>
          )}
        </div>

        {/* PF Correction Output */}
        <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-4">
          <div className="mb-2 text-xs font-bold tracking-wider text-[var(--color-text-muted)] uppercase">
            Power Factor Correction Capacitor
          </div>
          {analysis.pfCorrectionValid &&
          analysis.pfCapFarads !== null &&
          analysis.reactiveKvarCompensated !== null ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs text-[var(--color-text-secondary)]">
                  Required Shunt Capacitance C
                </div>
                <div className="mt-0.5 font-mono text-lg font-bold text-[var(--color-accent)]">
                  {formatEngineeringUnit(analysis.pfCapFarads, "F")}
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs text-[var(--color-text-secondary)]">
                  Reactive Qc
                </div>
                <div className="mt-0.5 font-mono text-sm font-bold text-[var(--color-text-primary)]">
                  {analysis.reactiveKvarCompensated.toFixed(3)} kVAR
                </div>
              </div>
            </div>
          ) : (
            <p className="m-0 text-xs text-amber-800">
              {analysis.pfCorrectionError}
            </p>
          )}
        </div>

        <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-muted)]/60 p-3 text-xs text-[var(--color-text-secondary)]">
          <MathText
            text="$f_0 = \frac{1}{2\pi\sqrt{LC}}, \quad Q = \frac{1}{R}\sqrt{\frac{L}{C}}, \quad C_{\text{pf}} = \frac{P(\tan\phi_1 - \tan\phi_2)}{2\pi f V_{\text{rms}}^2}$"
            inline
          />
        </div>
      </section>
    </div>
  );
}
