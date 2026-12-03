"use client";

import { LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { useMemo, useState } from "react";
import MathText from "@/components/MathText";
import { EXEC_EASE, EXEC_SPRING } from "@/components/MotionPrimitives";
import {
  bitsToTwosComplementValue,
  computeTwosComplement,
  formatBases,
  parseNumberInput,
  type BitWidth,
  type NumberBase,
} from "@/lib/engineeringCalculators";

const BIT_WIDTHS: readonly BitWidth[] = [4, 8, 16];
const PRESETS = [
  { label: "42", val: 42 },
  { label: "-5", val: -5 },
  { label: "127", val: 127 },
  { label: "-128", val: -128 },
  { label: "255", val: 255 },
  { label: "-2048", val: -2048 },
];

export default function NumberSystemCalculator() {
  const shouldReduce = useReducedMotion();
  const [bitWidth, setBitWidth] = useState<BitWidth>(8);
  const [numericValue, setNumericValue] = useState<number>(-13);
  const [activeEditBase, setActiveEditBase] = useState<NumberBase | null>(null);
  const [draftText, setDraftText] = useState<string>("-13");
  const [inputError, setInputError] = useState<string | null>(null);

  const formatted = useMemo(() => formatBases(numericValue), [numericValue]);
  const twos = useMemo(
    () => computeTwosComplement(numericValue, bitWidth),
    [numericValue, bitWidth]
  );

  function handleBaseInputChange(base: NumberBase, raw: string) {
    setActiveEditBase(base);
    setDraftText(raw);

    if (!raw.trim()) {
      setInputError("Enter a valid integer value.");
      return;
    }

    const parsed = parseNumberInput(raw, base);
    if (!parsed.valid || parsed.value === null) {
      setInputError(parsed.error ?? "Invalid input.");
      return;
    }

    setInputError(null);
    setNumericValue(parsed.value);
  }

  function handleSelectPreset(val: number) {
    setActiveEditBase(null);
    setInputError(null);
    setNumericValue(val);
    setDraftText(String(val));
  }

  function handleToggleBit(bitIndexFromLeft: number) {
    const chars = twos.twosComplementBits.split("");
    chars[bitIndexFromLeft] = chars[bitIndexFromLeft] === "1" ? "0" : "1";
    const nextSigned = bitsToTwosComplementValue(chars.join(""));
    setActiveEditBase(null);
    setInputError(null);
    setNumericValue(nextSigned);
    setDraftText(String(nextSigned));
  }

  const decimalValue = activeEditBase === 10 ? draftText : formatted.decimal;
  const binaryValue = activeEditBase === 2 ? draftText : formatted.binary;
  const octalValue = activeEditBase === 8 ? draftText : formatted.octal;
  const hexValue = activeEditBase === 16 ? draftText : formatted.hex;

  const bitsArray = twos.twosComplementBits.split("");

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
      {/* Left: Inputs across bases + Bit register */}
      <section
        aria-label="Number base inputs"
        className="space-y-5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-6 lg:col-span-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] pb-3">
          <div>
            <h2 className="m-0 text-lg font-semibold text-[var(--color-text-primary)]">
              Base &amp; Signed Inputs
            </h2>
            <p className="mt-0.5 mb-0 text-xs text-[var(--color-text-secondary)]">
              Edit any base field below to convert live across all four radices.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => handleSelectPreset(preset.val)}
                className={`cursor-pointer rounded border px-2 py-1 font-mono text-xs font-semibold ${
                  numericValue === preset.val && !inputError
                    ? "border-[var(--color-accent)] bg-[var(--color-accent-light)] text-[var(--color-accent)]"
                    : "border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-secondary)] hover:border-[var(--color-accent)]/40 hover:text-[var(--color-text-primary)]"
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="calc-base-dec"
              className="mb-1 block text-xs font-semibold tracking-wide text-[var(--color-text-secondary)] uppercase"
            >
              Decimal (Base 10)
            </label>
            <input
              id="calc-base-dec"
              type="text"
              inputMode="text"
              value={decimalValue}
              onFocus={() => {
                setInputError(null);
                setActiveEditBase(10);
                setDraftText(formatted.decimal);
              }}
              onBlur={() => {
                if (!inputError) setActiveEditBase(null);
              }}
              onChange={(e) => handleBaseInputChange(10, e.target.value)}
              placeholder="e.g. -13 or 42"
              className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-2 font-mono text-sm font-semibold text-[var(--color-text-primary)] focus:border-[var(--color-border-focus)] focus:bg-[var(--color-bg-surface)] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="calc-base-hex"
              className="mb-1 block text-xs font-semibold tracking-wide text-[var(--color-text-secondary)] uppercase"
            >
              Hexadecimal (Base 16)
            </label>
            <input
              id="calc-base-hex"
              type="text"
              value={hexValue}
              onFocus={() => {
                setInputError(null);
                setActiveEditBase(16);
                setDraftText(formatted.hex);
              }}
              onBlur={() => {
                if (!inputError) setActiveEditBase(null);
              }}
              onChange={(e) => handleBaseInputChange(16, e.target.value)}
              placeholder="e.g. 2A or -D"
              className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-2 font-mono text-sm font-semibold text-[var(--color-text-primary)] focus:border-[var(--color-border-focus)] focus:bg-[var(--color-bg-surface)] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="calc-base-bin"
              className="mb-1 block text-xs font-semibold tracking-wide text-[var(--color-text-secondary)] uppercase"
            >
              Binary (Base 2)
            </label>
            <input
              id="calc-base-bin"
              type="text"
              value={binaryValue}
              onFocus={() => {
                setInputError(null);
                setActiveEditBase(2);
                setDraftText(formatted.binary);
              }}
              onBlur={() => {
                if (!inputError) setActiveEditBase(null);
              }}
              onChange={(e) => handleBaseInputChange(2, e.target.value)}
              placeholder="e.g. 101010 or -1101"
              className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-2 font-mono text-sm font-semibold text-[var(--color-text-primary)] focus:border-[var(--color-border-focus)] focus:bg-[var(--color-bg-surface)] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="calc-base-oct"
              className="mb-1 block text-xs font-semibold tracking-wide text-[var(--color-text-secondary)] uppercase"
            >
              Octal (Base 8)
            </label>
            <input
              id="calc-base-oct"
              type="text"
              value={octalValue}
              onFocus={() => {
                setInputError(null);
                setActiveEditBase(8);
                setDraftText(formatted.octal);
              }}
              onBlur={() => {
                if (!inputError) setActiveEditBase(null);
              }}
              onChange={(e) => handleBaseInputChange(8, e.target.value)}
              placeholder="e.g. 52 or -15"
              className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-2 font-mono text-sm font-semibold text-[var(--color-text-primary)] focus:border-[var(--color-border-focus)] focus:bg-[var(--color-bg-surface)] focus:outline-none"
            />
          </div>
        </div>

        {inputError && (
          <div
            role="alert"
            className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800"
          >
            {inputError}
          </div>
        )}

        {/* Bit-Width Selector + Interactive Bit Flipper */}
        <div className="border-t border-[var(--color-border)] pt-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold text-[var(--color-text-primary)]">
              Signed Two&apos;s Complement Width
            </span>
            <LayoutGroup id="ns-bitwidth-group">
              <div
                role="group"
                aria-label="Select two's complement bit width"
                className="inline-flex rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-0.5"
              >
                {BIT_WIDTHS.map((bw) => {
                  const active = bitWidth === bw;
                  return (
                    <button
                      key={bw}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setBitWidth(bw)}
                      className={`relative cursor-pointer rounded-md border-0 px-3 py-1 text-xs font-semibold ${
                        active
                          ? "text-white"
                          : "bg-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="ns-bitwidth-pill"
                          transition={
                            shouldReduce ? { duration: 0 } : EXEC_SPRING
                          }
                          aria-hidden="true"
                          className="absolute inset-0 rounded-md bg-[var(--color-accent)]"
                        />
                      )}
                      <span className="relative z-10">{bw}-bit</span>
                    </button>
                  );
                })}
              </div>
            </LayoutGroup>
          </div>

          <p className="mt-0 mb-2 text-xs text-[var(--color-text-secondary)]">
            Click any bit cell below to toggle <span className="font-mono">0/1</span>{" "}
            and inspect its signed two&apos;s complement value (MSB is the sign bit):
          </p>

          <div
            className={`grid gap-1.5 ${
              bitWidth === 4
                ? "grid-cols-4"
                : "grid-cols-4 sm:grid-cols-8"
            }`}
          >
            {bitsArray.map((bit, idx) => {
              const bitPos = bitWidth - 1 - idx;
              const isMsb = idx === 0;
              return (
                <motion.button
                  key={`${bitWidth}-${bitPos}`}
                  type="button"
                  onClick={() => handleToggleBit(idx)}
                  aria-label={`Bit ${bitPos}${isMsb ? " (sign bit)" : ""}: ${bit}`}
                  whileTap={shouldReduce ? undefined : { scale: 0.92 }}
                  transition={shouldReduce ? { duration: 0 } : EXEC_SPRING}
                  className={`flex cursor-pointer flex-col items-center rounded-lg border py-1.5 transition-colors ${
                    isMsb
                      ? bit === "1"
                        ? "border-amber-400 bg-amber-50 text-amber-900"
                        : "border-[var(--color-accent)]/40 bg-[var(--color-accent-light)]/50 text-[var(--color-text-primary)]"
                      : bit === "1"
                      ? "border-[var(--color-accent)] bg-[var(--color-accent-light)] text-[var(--color-accent)]"
                      : "border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-secondary)]"
                  }`}
                >
                  <span className="font-mono text-sm font-bold">{bit}</span>
                  <span className="text-[0.62rem] font-medium opacity-75">
                    {isMsb ? `b${bitPos} (S)` : `b${bitPos}`}
                  </span>
                </motion.button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Right: Readout + Two's Complement Details + Formulas */}
      <section
        aria-label="Conversion and two's complement results"
        className="space-y-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-6 lg:col-span-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] pb-3">
          <h2 className="m-0 text-lg font-semibold text-[var(--color-text-primary)]">
            {bitWidth}-Bit Signed Representation
          </h2>
          <span
            className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
              twos.isOverflow
                ? "border-rose-200 bg-rose-50 text-rose-800"
                : "border-emerald-200 bg-emerald-50 text-emerald-800"
            }`}
          >
            {twos.isOverflow ? "Range Overflow" : "Within Signed Range"}
          </span>
        </div>

        {/* Overflow Alert */}
        {twos.isOverflow && (
          <div
            role="status"
            className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs leading-relaxed text-amber-950"
          >
            <strong>Overflow detected:</strong> {numericValue} lies outside the{" "}
            {bitWidth}-bit signed range [{twos.minSigned}, +{twos.maxSigned}].
            The register pattern shown below wraps modulo{" "}
            <MathText text={`$2^{${twos.bits}}$`} inline /> to{" "}
            <strong className="font-mono">{twos.signedInterpreted}</strong>.
          </div>
        )}

        {/* Primary Metric Grid */}
        <motion.div
          key={`${bitWidth}-${twos.twosComplementBits}`}
          initial={shouldReduce ? false : { opacity: 0.6, y: 2 }}
          animate={{ opacity: 1, y: 0 }}
          transition={
            shouldReduce
              ? { duration: 0 }
              : { duration: 0.16, ease: EXEC_EASE }
          }
          className="grid grid-cols-1 gap-3 sm:grid-cols-2"
        >
          <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3.5">
            <div className="text-[0.7rem] font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">
              Two&apos;s Complement ({bitWidth}-bit)
            </div>
            <div className="mt-1 break-all font-mono text-base font-bold text-[var(--color-accent)]">
              {twos.groupedTwosBits}
            </div>
            <div className="mt-1 text-xs text-[var(--color-text-secondary)]">
              Hex word: <span className="font-mono font-semibold">{twos.hexWord}</span>
            </div>
          </div>

          <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3.5">
            <div className="text-[0.7rem] font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">
              One&apos;s Complement (Bitwise Invert)
            </div>
            <div className="mt-1 break-all font-mono text-base font-bold text-[var(--color-text-primary)]">
              {twos.onesComplementBits.replace(/(.{4})(?=.)/g, "$1 ")}
            </div>
            <div className="mt-1 text-xs text-[var(--color-text-secondary)]">
              Sign bit (MSB): <span className="font-mono font-semibold">{twos.signBit}</span> (
              {twos.signBit === 1 ? "Negative" : "Non-negative"})
            </div>
          </div>

          <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3.5">
            <div className="text-[0.7rem] font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">
              Unsigned Register Value
            </div>
            <div className="mt-1 font-mono text-base font-bold text-[var(--color-text-primary)]">
              {twos.maskedUnsigned}
            </div>
            <div className="mt-0.5 text-xs text-[var(--color-text-muted)]">
              Range: 0 to {(1 << bitWidth) - 1}
            </div>
          </div>

          <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3.5">
            <div className="text-[0.7rem] font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">
              Grouped Magnitude (Base 2)
            </div>
            <div className="mt-1 break-all font-mono text-base font-bold text-[var(--color-text-primary)]">
              {formatted.groupedBinary}
            </div>
            <div className="mt-0.5 text-xs text-[var(--color-text-muted)]">
              Signed range: [{twos.minSigned}, +{twos.maxSigned}]
            </div>
          </div>
        </motion.div>

        {/* Formulas with KaTeX */}
        <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-muted)]/60 p-3.5">
          <p className="mt-0 mb-2 text-xs font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">
            Key Identities
          </p>
          <div className="space-y-1.5 text-xs text-[var(--color-text-secondary)]">
            <MathText
              text={`Signed range for $n = ${bitWidth}$ bits: $\\left[-2^{n-1},\\; 2^{n-1}-1\\right] = [${twos.minSigned},\\; ${twos.maxSigned}]$`}
            />
            <MathText
              text={"Weighted value: $V = -b_{n-1} 2^{n-1} + \\sum_{i=0}^{n-2} b_i 2^i$"}
            />
            <MathText
              text={"Negation rule: $-x \\equiv \\overline{x} + 1 \\pmod{2^n}$"}
            />
          </div>
        </div>
      </section>
    </div>
  );
}
