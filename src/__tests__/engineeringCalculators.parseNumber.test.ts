import { describe, expect, it } from "vitest";
import { parseNumberInput, type NumberBase } from "@/lib/engineeringCalculators";

describe("parseNumberInput", () => {
  it.each<[string, NumberBase, number]>([
    ["13", 10, 13],
    ["-13", 10, -13],
    ["+13", 10, 13],
    ["1011", 2, 11],
    ["-0b1011", 2, -11],
    ["+77", 8, 63],
    ["-0o77", 8, -63],
    ["1A", 16, 26],
    ["-0x1A", 16, -26],
  ])("parses valid input %s in base %i as %i", (raw, base, expected) => {
    const result = parseNumberInput(raw, base);
    expect(result.valid).toBe(true);
    expect(result.value).toBe(expected);
  });

  it.each<[string, NumberBase]>([
    ["--13", 10],
    ["++13", 10],
    ["+-13", 10],
    ["-+13", 10],
    ["--1011", 2],
    ["0b+1011", 2],
    ["+-77", 8],
    ["-+1A", 16],
    ["-0x-1A", 16],
  ])(
    "regression: rejects malformed double-sign input %s in base %i as invalid",
    (raw, base) => {
      const result = parseNumberInput(raw, base);
      expect(result.valid).toBe(false);
      expect(result.value).toBeNull();
      expect(result.error).toBeTruthy();
    }
  );
});
