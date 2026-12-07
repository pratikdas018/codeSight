export const growthFunctions = [
  {
    id: "constant",
    label: "O(1)",
    color: "#2cae9c",
    note: "Constant work, independent of input size.",
    algorithm: "linear-search",
  },
  {
    id: "logarithmic",
    label: "O(log n)",
    color: "#369fe0",
    note: "Base-2 logarithm. Binary search repeatedly halves a sorted interval.",
    algorithm: "binary-search",
  },
  {
    id: "linear",
    label: "O(n)",
    color: "#8d7af1",
    note: "One unit of work per element, as in a linear scan.",
    algorithm: "linear-search",
  },
  {
    id: "linearithmic",
    label: "O(n log n)",
    color: "#bf9026",
    note: "n × log₂(n). A useful model for merge sort.",
    algorithm: "merge-sort",
  },
  {
    id: "quadratic",
    label: "O(n²)",
    color: "#e38b44",
    note: "All pairs of elements. Compare with bubble sort.",
    algorithm: "bubble-sort",
  },
  {
    id: "cubic",
    label: "O(n³)",
    color: "#df668c",
    note: "Three independent n-sized loops.",
    algorithm: "selection-sort",
  },
  {
    id: "exponential",
    label: "O(2ⁿ)",
    color: "#b369df",
    note: "Doubling for every added element; a model of binary branching.",
    algorithm: "n-queens",
  },
] as const;
export type GrowthId = (typeof growthFunctions)[number]["id"];
export function inputSize(raw: string) {
  const n = Number(raw);
  if (!raw.trim() || !Number.isInteger(n) || n < 2 || n > 1_000_000)
    throw new Error("Choose a whole input size from 2 to 1,000,000.");
  return n;
}
// Log-domain values retain useful information even when 2**n overflows a float.
export function growthLog(id: GrowthId, n: number): number {
  if (!Number.isFinite(n) || n < 1)
    throw new Error("n must be finite and at least 1.");
  const log = Math.log10(n);
  switch (id) {
    case "constant":
      return 0;
    case "logarithmic":
      return Math.log10(Math.log2(n));
    case "linear":
      return log;
    case "linearithmic":
      return log + Math.log10(Math.log2(n));
    case "quadratic":
      return 2 * log;
    case "cubic":
      return 3 * log;
    case "exponential":
      return n * Math.LOG10E * Math.LN2;
  }
}
export function formatGrowth(log: number): string {
  if (log === -Infinity) return "0";
  if (log < 6)
    return (10 ** log).toLocaleString("en-US", { maximumFractionDigits: 2 });
  return `${(10 ** (log - Math.floor(log))).toFixed(2)} × 10^${Math.floor(log).toLocaleString("en-US")}`;
}
export type BitOperation = "and" | "or" | "xor" | "not" | "left" | "right";
export function parseInteger(raw: string): bigint {
  if (
    raw.length > 80 ||
    !/^-?(?:\d+|0x[\da-f]+|0b[01]+|0o[0-7]+)$/i.test(raw.trim())
  )
    throw new Error(
      "Enter an integer: decimal, 0x hex, 0b binary, or 0o octal (up to 80 characters).",
    );
  const s = raw.trim();
  return s.startsWith("-") ? -BigInt(s.slice(1)) : BigInt(s);
}
export function calculateBits(
  a: bigint,
  b: bigint,
  operation: BitOperation,
  width: number,
  signed: boolean,
) {
  if (![8, 16, 32].includes(width))
    throw new Error("Supported widths are 8, 16, and 32 bits.");
  if (
    (operation === "left" || operation === "right") &&
    (b < 0n || b > BigInt(width))
  )
    throw new Error(`Shift count must be between 0 and ${width}.`);
  const mask = (1n << BigInt(width)) - 1n,
    input = a & mask,
    operand = b & mask;
  const interpret = (value: bigint) =>
    signed ? BigInt.asIntN(width, value) : BigInt.asUintN(width, value);
  const unmasked =
    operation === "and"
      ? input & operand
      : operation === "or"
        ? input | operand
        : operation === "xor"
          ? input ^ operand
          : operation === "not"
            ? ~input
            : operation === "left"
              ? input << b
              : (signed ? interpret(input) : input) >> b;
  const result = unmasked & mask;
  return {
    input,
    operand,
    result,
    decimal: interpret(result),
    inputDecimal: interpret(input),
    masked: a !== interpret(input),
    discarded:
      operation === "left"
        ? input >> (BigInt(width) - b)
        : operation === "right" && b > 0n
          ? input & ((1n << b) - 1n)
          : 0n,
    signFill: operation === "right" && signed && interpret(input) < 0n,
    binary: result.toString(2).padStart(width, "0"),
    hex: `0x${result
      .toString(16)
      .toUpperCase()
      .padStart(width / 4, "0")}`,
    octal: `0o${result.toString(8)}`,
  };
}
