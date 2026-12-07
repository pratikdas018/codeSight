import test from "node:test";
import assert from "node:assert/strict";
import {
  growthLog,
  formatGrowth,
  inputSize,
  calculateBits,
  parseInteger,
  type GrowthId,
  type BitOperation,
} from "../src/features/dev-studio/math";
import { evaluateRegex } from "../src/features/dev-studio/regexEngine";
import { analyzeCode } from "../src/features/dev-studio/analyzer";
import {
  complexitySamples,
  regexPresets,
} from "../src/features/dev-studio/examples";
import {
  createDevStudioDraft,
  getDevStudioDraft,
} from "../src/config/devStudioDraft";
test("growth models, zero boundary, numerical overflow and input bounds", () => {
  const models: Record<GrowthId, (n: number) => number> = {
    constant: () => 1,
    logarithmic: Math.log2,
    linear: (n) => n,
    linearithmic: (n) => n * Math.log2(n),
    quadratic: (n) => n * n,
    cubic: (n) => n ** 3,
    exponential: (n) => 2 ** n,
  };
  for (const [id, fn] of Object.entries(models))
    for (const n of [1, 2, 8, 32, 64, 1024]) {
      const actual = growthLog(id as GrowthId, n),
        expected = fn(n);
      if (Number.isFinite(expected))
        assert.ok(
          Math.abs(10 ** actual - expected) <= Math.max(1, expected) * 1e-12,
        );
    }
  assert.equal(formatGrowth(growthLog("logarithmic", 1)), "0");
  assert.ok(Number.isFinite(growthLog("exponential", 1e6)));
  assert.match(formatGrowth(growthLog("exponential", 1e6)), /10\^301,029/);
  for (const input of ["", "NaN", "Infinity", "0", "-1", "2.5", "1000001"])
    assert.throws(() => inputSize(input));
  assert.equal(inputSize("1000000"), 1000000);
});
test("bitwise operations agree with independent 32-bit reference across widths and interpretations", () => {
  for (const width of [8, 16, 32])
    for (const signed of [false, true])
      for (const a of [-2147483648, -257, -1, 0, 1, 42, 255, 65535, 2147483647])
        for (const b of [0, 1, 3, 7])
          for (const op of [
            "and",
            "or",
            "xor",
            "not",
            "left",
            "right",
          ] as BitOperation[]) {
            const r = calculateBits(BigInt(a), BigInt(b), op, width, signed),
              mask = width === 32 ? 0xffffffff : 2 ** width - 1,
              u = a & mask,
              sign =
                width === 32 ? u : u & (2 ** (width - 1)) ? u - 2 ** width : u;
            const expected =
              op === "and"
                ? u & b
                : op === "or"
                  ? u | b
                  : op === "xor"
                    ? u ^ b
                    : op === "not"
                      ? ~u
                      : op === "left"
                        ? u << b
                        : signed
                          ? sign >> b
                          : u >>> b;
            assert.equal(r.result, BigInt((expected & mask) >>> 0));
            assert.equal(r.binary.length, width);
            assert.equal(BigInt(r.hex), r.result);
            assert.equal(BigInt(r.octal), r.result);
          }
  assert.equal(calculateBits(-1n, 8n, "right", 8, true).decimal, -1n);
  assert.equal(calculateBits(255n, 8n, "left", 8, false).result, 0n);
  assert.equal(calculateBits(255n, 8n, "right", 8, false).result, 0n);
  assert.equal(calculateBits(256n, 0n, "or", 8, false).masked, true);
  assert.throws(() => calculateBits(1n, 33n, "left", 32, false));
  assert.throws(() => calculateBits(1n, -1n, "right", 8, false));
  assert.throws(() => calculateBits(1n, 0n, "and", 64, false));
  for (const raw of ["", "1.5", "1e3", "NaN", "0xZZ"])
    assert.throws(() => parseInteger(raw));
  assert.equal(parseInteger("-0xff"), -255n);
  assert.equal(parseInteger("0b1010"), 10n);
});
test("regex flags, captures, UTF-16 offsets, sticky semantics, empty Unicode matches and output limits", () => {
  const run = (
    pattern: string,
    flags: string,
    sample: string,
    replacement = "",
  ) => evaluateRegex({ pattern, flags, sample, replacement });
  let result = run("(?<letter>a)(b)?", "dg", "a ab");
  assert.deepEqual(
    result.matches.map((m) => [m.start, m.end]),
    [
      [0, 1],
      [2, 4],
    ],
  );
  assert.deepEqual(result.matches[0].groups, ["a", null]);
  assert.equal(result.matches[0].named.letter, "a");
  assert.deepEqual(result.matches[1].indices, [
    [2, 4],
    [2, 3],
    [3, 4],
  ]);
  assert.equal(run("a", "", "aaa").matches.length, 1);
  assert.equal(run("a", "y", "ba").matches.length, 0);
  assert.equal(run("a", "gy", "aaba").matches.length, 2);
  assert.deepEqual(
    run("(?:)", "gu", "😀a").matches.map((m) => m.start),
    [0, 2, 3],
  );
  assert.deepEqual(
    run("(?:)", "g", "😀a").matches.map((m) => m.start),
    [0, 1, 2, 3],
  );
  assert.equal(run("(?=a)", "g", "aaa").matches.length, 3);
  for (const flags of ["gg", "uv", "z"])
    assert.throws(() => run("a", flags, "a"));
  assert.throws(() => run("(", "g", "a"));
  assert.throws(() => run("a", "g", "x".repeat(20001)));
  result = run("", "g", "x".repeat(1000));
  assert.equal(result.truncated, true);
  assert.equal(result.matches.length, 500);
  assert.equal(result.replacement, null);
  for (const [pattern, flags, sample] of [
    ["(a)(b)?", "g", "a ab aa"],
    ["(?<x>a)", "g", "baaa"],
    ["", "gu", "😀x"],
  ] as const)
    for (const replacement of [
      "$$-$&-$`-$'",
      "$1/$2/$12/$99/$01",
      "$<x>/$<missing>/$<toString>/$<__proto__>",
    ])
      assert.equal(
        run(pattern, flags, sample, replacement).replacement,
        sample.replace(new RegExp(pattern, flags), replacement),
      );
  for (const preset of Object.values(regexPresets))
    assert.ok(
      run(preset.pattern, preset.flags, preset.sample).matches.length > 0,
    );
});
test("analysis uses syntax structure, distinguishes sequential loops and exposes uncertain costs", () => {
  assert.equal(analyzeCode("const answer = 42;").time, "O(1)");
  assert.equal(
    analyzeCode("for(let i=0;i<n;i++){} for(let j=0;j<n;j++){}").time,
    "O(n)",
  );
  assert.equal(
    analyzeCode("for(let i=0;i<n;i++){for(let j=0;j<n;j++){}}").time,
    "O(n^2)",
  );
  assert.equal(
    analyzeCode('const text="for (;;) { for (;;) {} }"; // fibonacci(n-1)')
      .time,
    "O(1)",
  );
  assert.equal(
    analyzeCode(
      "function a(){for(let i=0;i<n;i++) {}} function b(){for(let j=0;j<n;j++) {}}",
    ).time,
    "O(n)",
  );
  assert.equal(analyzeCode("while(true) {}").time, "Unknown");
  assert.equal(analyzeCode("doWork();").time, "Unknown");
  assert.equal(analyzeCode("items.map(x=>x)").time, "Unknown");
  assert.equal(
    analyzeCode(complexitySamples["Fibonacci (Recursive)"]).time,
    "Unknown",
  );
  assert.equal(analyzeCode(complexitySamples["Binary Search"]).time, "Unknown");
  const two = analyzeCode(complexitySamples["Two Sum"]);
  assert.equal(two.time, "O(n^2)");
  assert.equal(two.evidence[0].line, 2);
  assert.equal(two.space, "Unknown");
  assert.ok(analyzeCode("const =").error);
  assert.ok(analyzeCode("").error);
  assert.ok(analyzeCode("x".repeat(20001)).error);
  assert.ok(
    analyzeCode("const x = new Array(n);").evidence.some(
      (e) => e.kind === "Allocation",
    ),
  );
});
test("Playground handoff carries only an opaque token and is bounded to one in-memory draft", () => {
  const url = createDevStudioDraft('const secret = "local only";'),
    id = new URL(url, "https://local").searchParams.get("devDraft");
  assert.ok(!url.includes("secret"));
  assert.equal(getDevStudioDraft(id)?.source, 'const secret = "local only";');
  assert.equal(getDevStudioDraft("unknown"), null);
  createDevStudioDraft("next");
  assert.equal(getDevStudioDraft(id), null);
  assert.throws(() => createDevStudioDraft("a".repeat(20001)));
});
