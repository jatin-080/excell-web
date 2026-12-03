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
          Phasor &amp; Impedance Results
        </h3>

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
