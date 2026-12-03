export type NumberBase = 2 | 8 | 10 | 16;
export type BitWidth = 4 | 8 | 16;

export interface ParsedBaseInput {
  valid: boolean;
  value: number | null;
  error?: string;
}

export interface BaseFormats {
  binary: string;
  groupedBinary: string;
  octal: string;
  decimal: string;
  hex: string;
}

export interface TwosComplementResult {
  bits: BitWidth;
  minSigned: number;
  maxSigned: number;
  isOverflow: boolean;
  isNonInteger: boolean;
  maskedUnsigned: number;
  signedInterpreted: number;
  twosComplementBits: string;
  groupedTwosBits: string;
  onesComplementBits: string;
  hexWord: string;
  signBit: 0 | 1;
}

const BASE_PATTERNS: Record<NumberBase, RegExp> = {
  2: /^[+-]?[01]+$/,
  8: /^[+-]?[0-7]+$/,
  10: /^[+-]?[0-9]+$/,
  16: /^[+-]?[0-9a-fA-F]+$/,
};

export function parseNumberInput(raw: string, base: NumberBase): ParsedBaseInput {
  let cleaned = raw.trim().replace(/[\s_]+/g, "");
  if (!cleaned) {
    return { valid: false, value: null, error: "Enter a value to convert." };
  }

  let sign = 1;
  if (cleaned.startsWith("-")) {
    sign = -1;
    cleaned = cleaned.slice(1);
  } else if (cleaned.startsWith("+")) {
    cleaned = cleaned.slice(1);
  }

  if (base === 2 && (cleaned.startsWith("0b") || cleaned.startsWith("0B"))) {
    cleaned = cleaned.slice(2);
  } else if (base === 8 && (cleaned.startsWith("0o") || cleaned.startsWith("0O"))) {
    cleaned = cleaned.slice(2);
  } else if (base === 16 && (cleaned.startsWith("0x") || cleaned.startsWith("0X"))) {
    cleaned = cleaned.slice(2);
  }

  if (!cleaned || !BASE_PATTERNS[base].test(cleaned)) {
    const label =
      base === 2
        ? "binary (0–1)"
        : base === 8
        ? "octal (0–7)"
        : base === 10
        ? "integer decimal (0–9)"
        : "hexadecimal (0–9, A–F)";
    return { valid: false, value: null, error: `Invalid ${label} digits.` };
  }

  const magnitude = Number.parseInt(cleaned, base);
  if (!Number.isFinite(magnitude) || !Number.isSafeInteger(magnitude)) {
    return {
      valid: false,
      value: null,
      error: "Value exceeds safe integer precision.",
    };
  }

  const finalVal = magnitude === 0 ? 0 : sign * magnitude;
  return { valid: true, value: finalVal };
}

export function groupBits(bitStr: string, groupSize = 4): string {
  if (bitStr.length <= groupSize) return bitStr;
  const groups: string[] = [];
  for (let end = bitStr.length; end > 0; end -= groupSize) {
    const start = Math.max(0, end - groupSize);
    groups.unshift(bitStr.slice(start, end));
  }
  return groups.join(" ");
}

export function formatBases(value: number): BaseFormats {
  const intVal = Math.trunc(value);
  const isNeg = intVal < 0;
  const absVal = Math.abs(intVal);
  const prefix = isNeg ? "-" : "";
  const binMag = absVal.toString(2);
  const padLen = Math.ceil(binMag.length / 4) * 4;
  const paddedBinMag = binMag.padStart(padLen, "0");

  return {
    binary: `${prefix}${binMag}`,
    groupedBinary: `${prefix}${groupBits(paddedBinMag, 4)}`,
    octal: `${prefix}${absVal.toString(8)}`,
    decimal: String(intVal === 0 ? 0 : intVal),
    hex: `${prefix}${absVal.toString(16).toUpperCase()}`,
  };
}

export function computeTwosComplement(
  value: number,
  bits: BitWidth
): TwosComplementResult {
  const isNonInteger = !Number.isInteger(value);
  const intVal = Math.trunc(value);
  const mod = 1 << bits;
  const half = 1 << (bits - 1);
  const minSigned = -half;
  const maxSigned = half - 1;
  const isOverflow = isNonInteger || intVal < minSigned || intVal > maxSigned;

  const maskedUnsigned = ((intVal % mod) + mod) % mod;
  const twosComplementBits = maskedUnsigned.toString(2).padStart(bits, "0");
  const onesComplementBits = twosComplementBits
    .split("")
    .map((b) => (b === "1" ? "0" : "1"))
    .join("");
  const signBit: 0 | 1 = twosComplementBits[0] === "1" ? 1 : 0;
  const signedInterpreted = signBit === 1 ? maskedUnsigned - mod : maskedUnsigned;
  const hexWord = `0x${maskedUnsigned
    .toString(16)
    .toUpperCase()
    .padStart(bits / 4, "0")}`;

  return {
    bits,
    minSigned,
    maxSigned,
    isOverflow,
    isNonInteger,
    maskedUnsigned,
    signedInterpreted,
    twosComplementBits,
    groupedTwosBits: groupBits(twosComplementBits, 4),
    onesComplementBits,
    hexWord,
    signBit,
  };
}

export function bitsToTwosComplementValue(bitString: string): number {
  const clean = bitString.replace(/\s+/g, "");
  if (!/^[01]+$/.test(clean) || clean.length === 0) return 0;
  const bits = clean.length;
  const unsigned = Number.parseInt(clean, 2);
  const mod = 1 << bits;
  return clean[0] === "1" ? unsigned - mod : unsigned;
}

// ── K-Map & Boolean SOP Simplifier (Quine-McCluskey + Petrick) ────────────

export type KMapVarCount = 2 | 3 | 4;
export type KMapCellValue = 0 | 1 | "X";

export interface KMapLayout {
  varCount: KMapVarCount;
  rowVarsLabel: string;
  colVarsLabel: string;
  rowLabels: string[];
  colLabels: string[];
  /** grid[rowIdx][colIdx] = minterm index */
  grid: number[][];
  varNames: string[];
}

export interface KMapImplicantResult {
  termText: string;
  termLatex: string;
  minterms: number[];
}

export interface KMapSimplificationResult {
  sopText: string;
  sopLatex: string;
  minterms: number[];
  dontCares: number[];
  implicants: KMapImplicantResult[];
}

export function getKMapLayout(varCount: KMapVarCount): KMapLayout {
  if (varCount === 2) {
    return {
      varCount: 2,
      rowVarsLabel: "A",
      colVarsLabel: "B",
      rowLabels: ["0", "1"],
      colLabels: ["0", "1"],
      grid: [
        [0, 1],
        [2, 3],
      ],
      varNames: ["A", "B"],
    };
  }

  if (varCount === 3) {
    return {
      varCount: 3,
      rowVarsLabel: "A",
      colVarsLabel: "BC",
      rowLabels: ["0", "1"],
      colLabels: ["00", "01", "11", "10"],
      grid: [
        [0, 1, 3, 2],
        [4, 5, 7, 6],
      ],
      varNames: ["A", "B", "C"],
    };
  }

  return {
    varCount: 4,
    rowVarsLabel: "AB",
    colVarsLabel: "CD",
    rowLabels: ["00", "01", "11", "10"],
    colLabels: ["00", "01", "11", "10"],
    grid: [
      [0, 1, 3, 2],
      [4, 5, 7, 6],
      [12, 13, 15, 14],
      [8, 9, 11, 10],
    ],
    varNames: ["A", "B", "C", "D"],
  };
}

interface Implicant {
  value: number;
  dash: number;
  minterms: number[];
}

function popcount(n: number): number {
  let count = 0;
  let x = n >>> 0;
  while (x !== 0) {
    count += x & 1;
    x >>>= 1;
  }
  return count;
}

function isSubsetSorted(sub: readonly number[], sup: readonly number[]): boolean {
  let i = 0;
  let j = 0;
  while (i < sub.length && j < sup.length) {
    if (sub[i] === sup[j]) {
      i += 1;
      j += 1;
    } else if (sub[i] > sup[j]) {
      j += 1;
    } else {
      return false;
    }
  }
  return i === sub.length;
}

function mergeSortedUnique(a: readonly number[], bVal: number): number[] {
  if (a.includes(bVal)) return [...a];
  const next = [...a, bVal];
  next.sort((x, y) => x - y);
  return next;
}

function formatImplicant(
  imp: Implicant,
  varNames: readonly string[]
): { termText: string; termLatex: string } {
  const n = varNames.length;
  let text = "";
  let latex = "";

  for (let i = 0; i < n; i += 1) {
    const bitPos = n - 1 - i;
    if ((imp.dash >> bitPos) & 1) continue;
    const isOne = ((imp.value >> bitPos) & 1) === 1;
    const name = varNames[i];
    if (isOne) {
      text += name;
      latex += name;
    } else {
      text += `${name}'`;
      latex += `\\overline{${name}}`;
    }
  }

  if (!text) {
    return { termText: "1", termLatex: "1" };
  }
  return { termText: text, termLatex: latex };
}

function coversMinterm(imp: Implicant, minterm: number): boolean {
  const activeMask = ~imp.dash;
  return (minterm & activeMask) === (imp.value & activeMask);
}

export function simplifyKMap(
  varCount: KMapVarCount,
  truthTable: ReadonlyArray<KMapCellValue>
): KMapSimplificationResult {
  const totalCells = 1 << varCount;
  const varNames =
    varCount === 2
      ? ["A", "B"]
      : varCount === 3
      ? ["A", "B", "C"]
      : ["A", "B", "C", "D"];

  const ones: number[] = [];
  const dontCares: number[] = [];

  for (let m = 0; m < totalCells; m += 1) {
    const val = truthTable[m] ?? 0;
    if (val === 1) ones.push(m);
    else if (val === "X") dontCares.push(m);
  }

  if (ones.length === 0) {
    return {
      sopText: "0",
      sopLatex: "0",
      minterms: ones,
      dontCares,
      implicants: [],
    };
  }

  if (ones.length + dontCares.length === totalCells) {
    return {
      sopText: "1",
      sopLatex: "1",
      minterms: ones,
      dontCares,
      implicants: [
        {
          termText: "1",
          termLatex: "1",
          minterms: Array.from({ length: totalCells }, (_, i) => i),
        },
      ],
    };
  }

  const allOn = [...ones, ...dontCares];
  let currentLevel: Implicant[] = allOn.map((m) => ({
    value: m,
    dash: 0,
    minterms: [m],
  }));

  const primeMap = new Map<string, Implicant>();

  while (currentLevel.length > 0) {
    const used = new Array<boolean>(currentLevel.length).fill(false);
    const nextMap = new Map<string, Implicant>();

    for (let i = 0; i < currentLevel.length; i += 1) {
      for (let j = i + 1; j < currentLevel.length; j += 1) {
        const a = currentLevel[i];
        const b = currentLevel[j];
        if (a.dash !== b.dash) continue;
        const diff = a.value ^ b.value;
        if (popcount(diff) !== 1) continue;

        used[i] = true;
        used[j] = true;
        const nextVal = a.value & ~diff;
        const nextDash = a.dash | diff;
        const key = `${nextVal}:${nextDash}`;
        if (!nextMap.has(key)) {
          const mergedMinterms = Array.from(
            new Set([...a.minterms, ...b.minterms])
          ).sort((x, y) => x - y);
          nextMap.set(key, {
            value: nextVal,
            dash: nextDash,
            minterms: mergedMinterms,
          });
        }
      }
    }

    for (let i = 0; i < currentLevel.length; i += 1) {
      if (!used[i]) {
        const imp = currentLevel[i];
        const key = `${imp.value}:${imp.dash}`;
        if (!primeMap.has(key)) {
          primeMap.set(key, imp);
        }
      }
    }

    currentLevel = Array.from(nextMap.values());
  }

  const allPrimes = Array.from(primeMap.values()).filter((imp) =>
    ones.some((m) => coversMinterm(imp, m))
  );

  const selectedIndices = new Set<number>();
  let remainingOnes = [...ones];
  let activePrimeIndices = allPrimes.map((_, idx) => idx);

  const literalCount = (imp: Implicant) => varCount - popcount(imp.dash);

  // Iteratively extract essential prime implicants and apply row dominance
  let progress = true;
  while (remainingOnes.length > 0 && progress) {
    progress = false;

    const coveringMap = new Map<number, number[]>();
    for (const m of remainingOnes) {
      const covering = activePrimeIndices.filter((piIdx) =>
        coversMinterm(allPrimes[piIdx], m)
      );
      coveringMap.set(m, covering);
    }

    const essentialFound = new Set<number>();
    for (const covering of coveringMap.values()) {
      if (covering.length === 1) {
        essentialFound.add(covering[0]);
      }
    }

    if (essentialFound.size > 0) {
      progress = true;
      for (const piIdx of essentialFound) {
        selectedIndices.add(piIdx);
      }
      remainingOnes = remainingOnes.filter(
        (m) =>
          !Array.from(essentialFound).some((piIdx) =>
            coversMinterm(allPrimes[piIdx], m)
          )
      );
      activePrimeIndices = activePrimeIndices.filter(
        (piIdx) =>
          !essentialFound.has(piIdx) &&
          remainingOnes.some((m) => coversMinterm(allPrimes[piIdx], m))
      );
      continue;
    }

    // Row dominance pruning on remaining primes
    const coverageByPi = new Map<number, Set<number>>();
    for (const piIdx of activePrimeIndices) {
      coverageByPi.set(
        piIdx,
        new Set(
          remainingOnes.filter((m) => coversMinterm(allPrimes[piIdx], m))
        )
      );
    }

    const dominated = new Set<number>();
    for (const aIdx of activePrimeIndices) {
      const covA = coverageByPi.get(aIdx);
      if (!covA || covA.size === 0) {
        dominated.add(aIdx);
        continue;
      }
      const litA = literalCount(allPrimes[aIdx]);

      for (const bIdx of activePrimeIndices) {
        if (aIdx === bIdx || dominated.has(bIdx)) continue;
        const covB = coverageByPi.get(bIdx);
        if (!covB) continue;
        const litB = literalCount(allPrimes[bIdx]);

        let aSubsetOfB = true;
        for (const m of covA) {
          if (!covB.has(m)) {
            aSubsetOfB = false;
            break;
          }
        }
        if (!aSubsetOfB) continue;

        const isStrictSuperset = covB.size > covA.size;
        if (
          (isStrictSuperset && litB <= litA) ||
          (!isStrictSuperset && (litB < litA || (litB === litA && bIdx < aIdx)))
        ) {
          dominated.add(aIdx);
          break;
        }
      }
    }

    if (dominated.size > 0) {
      progress = true;
      activePrimeIndices = activePrimeIndices.filter(
        (piIdx) => !dominated.has(piIdx)
      );
    }
  }

  // Petrick's Method for any cyclic core
  if (remainingOnes.length > 0 && activePrimeIndices.length > 0) {
    let sopProducts: number[][] = [[]];

    for (const m of remainingOnes) {
      const covering = activePrimeIndices.filter((piIdx) =>
        coversMinterm(allPrimes[piIdx], m)
      );
      const nextMap = new Map<string, number[]>();
      for (const prod of sopProducts) {
        for (const piIdx of covering) {
          const merged = mergeSortedUnique(prod, piIdx);
          nextMap.set(merged.join(","), merged);
        }
      }

      // Absorb: X + XY = X
      const sorted = Array.from(nextMap.values()).sort(
        (a, b) => a.length - b.length
      );
      const minimal: number[][] = [];
      for (const candidate of sorted) {
        const absorbed = minimal.some((kept) => isSubsetSorted(kept, candidate));
        if (!absorbed) {
          minimal.push(candidate);
        }
      }
      sopProducts = minimal;
    }

    if (sopProducts.length > 0) {
      let bestProd = sopProducts[0];
      let bestCount = bestProd.length;
      let bestLiterals = Number.POSITIVE_INFINITY;

      for (const prod of sopProducts) {
        const termCnt = prod.length;
        let litSum = 0;
        for (const piIdx of prod) {
          litSum += literalCount(allPrimes[piIdx]);
        }
        if (
          termCnt < bestCount ||
          (termCnt === bestCount && litSum < bestLiterals)
        ) {
          bestProd = prod;
          bestCount = termCnt;
          bestLiterals = litSum;
        }
      }

      for (const piIdx of bestProd) {
        selectedIndices.add(piIdx);
      }
    }
  }

  const chosenImplicants = Array.from(selectedIndices)
    .map((idx) => allPrimes[idx])
    .sort((a, b) => {
      const litDiff = literalCount(a) - literalCount(b);
      if (litDiff !== 0) return litDiff;
      return (a.minterms[0] ?? 0) - (b.minterms[0] ?? 0);
    });

  const formatted: KMapImplicantResult[] = chosenImplicants.map((imp) => {
    const { termText, termLatex } = formatImplicant(imp, varNames);
    return {
      termText,
      termLatex,
      minterms: imp.minterms.filter((m) => truthTable[m] === 1 || truthTable[m] === "X"),
    };
  });

  const sopText = formatted.map((f) => f.termText).join(" + ") || "0";
  const sopLatex = formatted.map((f) => f.termLatex).join(" + ") || "0";

  return {
    sopText,
    sopLatex,
    minterms: ones,
    dontCares,
    implicants: formatted,
  };
}

// ── Resistor Color Code & RC/RL Time Constants ──────────────────────────────

export type ResistorColorKey =
  | "black"
  | "brown"
  | "red"
  | "orange"
  | "yellow"
  | "green"
  | "blue"
  | "violet"
  | "gray"
  | "white"
  | "gold"
  | "silver";

export interface ResistorColorDef {
  key: ResistorColorKey;
  label: string;
  hex: string;
  textHex: string;
  digit: number | null;
  multiplier: number | null;
  multiplierLabel: string;
  tolerancePct: number | null;
}

export const RESISTOR_COLORS: readonly ResistorColorDef[] = [
  {
    key: "black",
    label: "Black",
    hex: "#18181b",
    textHex: "#ffffff",
    digit: 0,
    multiplier: 1,
    multiplierLabel: "×1 Ω",
    tolerancePct: null,
  },
  {
    key: "brown",
    label: "Brown",
    hex: "#7c4a2d",
    textHex: "#ffffff",
    digit: 1,
    multiplier: 10,
    multiplierLabel: "×10 Ω",
    tolerancePct: 1,
  },
  {
    key: "red",
    label: "Red",
    hex: "#dc2626",
    textHex: "#ffffff",
    digit: 2,
    multiplier: 100,
    multiplierLabel: "×100 Ω",
    tolerancePct: 2,
  },
  {
    key: "orange",
    label: "Orange",
    hex: "#ea580c",
    textHex: "#ffffff",
    digit: 3,
    multiplier: 1e3,
    multiplierLabel: "×1 kΩ",
    tolerancePct: null,
  },
  {
    key: "yellow",
    label: "Yellow",
    hex: "#eab308",
    textHex: "#18181b",
    digit: 4,
    multiplier: 1e4,
    multiplierLabel: "×10 kΩ",
    tolerancePct: null,
  },
  {
    key: "green",
    label: "Green",
    hex: "#16a34a",
    textHex: "#ffffff",
    digit: 5,
    multiplier: 1e5,
    multiplierLabel: "×100 kΩ",
    tolerancePct: 0.5,
  },
  {
    key: "blue",
    label: "Blue",
    hex: "#2563eb",
    textHex: "#ffffff",
    digit: 6,
    multiplier: 1e6,
    multiplierLabel: "×1 MΩ",
    tolerancePct: 0.25,
  },
  {
    key: "violet",
    label: "Violet",
    hex: "#7c3aed",
    textHex: "#ffffff",
    digit: 7,
    multiplier: 1e7,
    multiplierLabel: "×10 MΩ",
    tolerancePct: 0.1,
  },
  {
    key: "gray",
    label: "Gray",
    hex: "#64748b",
    textHex: "#ffffff",
    digit: 8,
    multiplier: 1e8,
    multiplierLabel: "×100 MΩ",
    tolerancePct: 0.05,
  },
  {
    key: "white",
    label: "White",
    hex: "#f8fafc",
    textHex: "#18181b",
    digit: 9,
    multiplier: 1e9,
    multiplierLabel: "×1 GΩ",
    tolerancePct: null,
  },
  {
    key: "gold",
    label: "Gold",
    hex: "#ca8a04",
    textHex: "#ffffff",
    digit: null,
    multiplier: 0.1,
    multiplierLabel: "×0.1 Ω",
    tolerancePct: 5,
  },
  {
    key: "silver",
    label: "Silver",
    hex: "#94a3b8",
    textHex: "#0f172a",
    digit: null,
    multiplier: 0.01,
    multiplierLabel: "×0.01 Ω",
    tolerancePct: 10,
  },
];

export function getResistorColor(key: ResistorColorKey): ResistorColorDef {
  return (
    RESISTOR_COLORS.find((c) => c.key === key) ?? RESISTOR_COLORS[0]
  );
}

export function formatResistance(ohms: number): string {
  if (!Number.isFinite(ohms) || ohms < 0) return "—";
  if (ohms >= 1e9) return `${Number((ohms / 1e9).toPrecision(4))} GΩ`;
  if (ohms >= 1e6) return `${Number((ohms / 1e6).toPrecision(4))} MΩ`;
  if (ohms >= 1e3) return `${Number((ohms / 1e3).toPrecision(4))} kΩ`;
  return `${Number(ohms.toPrecision(4))} Ω`;
}

export function formatTimeSec(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "—";
  if (sec === 0) return "0 s";
  if (sec < 1e-6) return `${Number((sec * 1e9).toPrecision(4))} ns`;
  if (sec < 1e-3) return `${Number((sec * 1e6).toPrecision(4))} µs`;
  if (sec < 1) return `${Number((sec * 1e3).toPrecision(4))} ms`;
  return `${Number(sec.toPrecision(4))} s`;
}

export function formatFrequencyHz(hz: number): string {
  if (!Number.isFinite(hz) || hz <= 0) return "—";
  if (hz >= 1e6) return `${Number((hz / 1e6).toPrecision(4))} MHz`;
  if (hz >= 1e3) return `${Number((hz / 1e3).toPrecision(4))} kHz`;
  return `${Number(hz.toPrecision(4))} Hz`;
}

export interface ResistorResult {
  ohms: number;
  formatted: string;
  tolerancePct: number;
  minFormatted: string;
  maxFormatted: string;
  significand: number;
  multiplier: number;
}

export function calculateResistorValue(params: {
  bands: 4 | 5;
  band1: ResistorColorKey;
  band2: ResistorColorKey;
  band3: ResistorColorKey;
  multiplier: ResistorColorKey;
  tolerance: ResistorColorKey;
}): ResistorResult {
  const d1 = getResistorColor(params.band1).digit ?? 0;
  const d2 = getResistorColor(params.band2).digit ?? 0;
  const d3 = getResistorColor(params.band3).digit ?? 0;
  const mult = getResistorColor(params.multiplier).multiplier ?? 1;
  const tol = getResistorColor(params.tolerance).tolerancePct ?? 5;

  const significand =
    params.bands === 4 ? d1 * 10 + d2 : d1 * 100 + d2 * 10 + d3;
  const ohms = significand * mult;
  const delta = ohms * (tol / 100);

  return {
    ohms,
    formatted: formatResistance(ohms),
    tolerancePct: tol,
    minFormatted: formatResistance(Math.max(0, ohms - delta)),
    maxFormatted: formatResistance(ohms + delta),
    significand,
    multiplier: mult,
  };
}

export interface RcCalculationResult {
  tauSec: number;
  fcHz: number;
  fiveTauSec: number;
  valid: boolean;
}

export function calculateRcMetrics(
  rOhms: number,
  cFarads: number
): RcCalculationResult {
  if (
    !Number.isFinite(rOhms) ||
    !Number.isFinite(cFarads) ||
    rOhms <= 0 ||
    cFarads <= 0
  ) {
    return { tauSec: 0, fcHz: 0, fiveTauSec: 0, valid: false };
  }
  const tauSec = rOhms * cFarads;
  const fcHz = 1 / (2 * Math.PI * tauSec);
  return {
    tauSec,
    fcHz,
    fiveTauSec: 5 * tauSec,
    valid: true,
  };
}

export function calculateRlMetrics(
  rOhms: number,
  lHenries: number
): RcCalculationResult {
  if (
    !Number.isFinite(rOhms) ||
    !Number.isFinite(lHenries) ||
    rOhms <= 0 ||
    lHenries <= 0
  ) {
    return { tauSec: 0, fcHz: 0, fiveTauSec: 0, valid: false };
  }
  const tauSec = lHenries / rOhms;
  const fcHz = rOhms / (2 * Math.PI * lHenries);
  return {
    tauSec,
    fcHz,
    fiveTauSec: 5 * tauSec,
    valid: true,
  };
}

// ── Op-Amp Gain Calculator ──────────────────────────────────────────────────

export type OpAmpTopology = "inverting" | "non-inverting" | "differential";

export interface OpAmpInput {
  topology: OpAmpTopology;
  r1Ohms: number;
  rfOhms: number;
  r2Ohms: number;
  rgOhms: number;
  balancedDiff: boolean;
  vIn1: number;
  vIn2: number;
  vRail: number;
}

export interface OpAmpResult {
  valid: boolean;
  error?: string;
  gainAv: number;
  gainDb: number | null;
  vOutIdeal: number;
  vOutClamped: number;
  isSaturated: boolean;
  saturationSide: "positive" | "negative" | null;
}

export function calculateOpAmp(input: OpAmpInput): OpAmpResult {
  const {
    topology,
    r1Ohms,
    rfOhms,
    r2Ohms,
    rgOhms,
    balancedDiff,
    vIn1,
    vIn2,
    vRail,
  } = input;

  if (!Number.isFinite(vRail) || vRail <= 0) {
    return {
      valid: false,
      error: "Supply rail V_rail must be greater than 0 V.",
      gainAv: 0,
      gainDb: null,
      vOutIdeal: 0,
      vOutClamped: 0,
      isSaturated: false,
      saturationSide: null,
    };
  }

  if (
    !Number.isFinite(r1Ohms) ||
    !Number.isFinite(rfOhms) ||
    r1Ohms <= 0 ||
    rfOhms < 0
  ) {
    return {
      valid: false,
      error: "Input resistor must be > 0 and feedback resistor must be ≥ 0.",
      gainAv: 0,
      gainDb: null,
      vOutIdeal: 0,
      vOutClamped: 0,
      isSaturated: false,
      saturationSide: null,
    };
  }

  let gainAv = 0;
  let vOutIdeal = 0;

  if (topology === "inverting") {
    gainAv = -(rfOhms / r1Ohms);
    vOutIdeal = gainAv * vIn1;
  } else if (topology === "non-inverting") {
    gainAv = 1 + rfOhms / r1Ohms;
    vOutIdeal = gainAv * vIn1;
  } else {
    if (balancedDiff) {
      gainAv = rfOhms / r1Ohms;
      vOutIdeal = gainAv * (vIn2 - vIn1);
    } else {
      if (
        !Number.isFinite(r2Ohms) ||
        !Number.isFinite(rgOhms) ||
        r2Ohms <= 0 ||
        rgOhms < 0
      ) {
        return {
          valid: false,
          error: "Non-inverting leg resistors R2 > 0 and Rg ≥ 0 are required.",
          gainAv: 0,
          gainDb: null,
          vOutIdeal: 0,
          vOutClamped: 0,
          isSaturated: false,
          saturationSide: null,
        };
      }
      const invTerm = -(rfOhms / r1Ohms);
      const nonInvTerm = (rgOhms / (r2Ohms + rgOhms)) * (1 + rfOhms / r1Ohms);
      gainAv = nonInvTerm;
      vOutIdeal = nonInvTerm * vIn2 + invTerm * vIn1;
    }
  }

  const absGain = Math.abs(gainAv);
  const gainDb = absGain > 0 ? 20 * Math.log10(absGain) : null;
  const isSaturated = Math.abs(vOutIdeal) > vRail;
  const saturationSide =
    vOutIdeal > vRail ? "positive" : vOutIdeal < -vRail ? "negative" : null;
  const vOutClamped = Math.max(-vRail, Math.min(vRail, vOutIdeal));

  return {
    valid: true,
    gainAv,
    gainDb,
    vOutIdeal,
    vOutClamped,
    isSaturated,
    saturationSide,
  };
}
