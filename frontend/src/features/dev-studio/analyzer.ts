import { parse } from "acorn";
import type { GrowthId } from "./math";
type SyntaxNode = {
  type: string;
  start: number;
  end: number;
  loc?: { start: { line: number }; end: { line: number } };
  [key: string]: unknown;
};
export interface Evidence {
  line: number;
  endLine: number;
  kind: string;
  detail: string;
}
export interface Analysis {
  time: string;
  space: string;
  growth?: GrowthId;
  evidence: Evidence[];
  assumptions: string[];
  suggestions: string[];
  error?: string;
}
const node = (value: unknown): value is SyntaxNode =>
  !!value && typeof value === "object" && "type" in value;
export function analyzeCode(source: string): Analysis {
  const evidence: Evidence[] = [],
    assumptions = [
      "Static JavaScript syntax inspection; code is never executed.",
      "n represents an input length. Bounds, termination, call costs and reachable paths are not proven.",
      "Auxiliary space excludes the input and output; allocation lifetime and garbage collection are not inferred.",
    ];
  const base = {
    time: "Unknown",
    space: "Unknown",
    evidence,
    assumptions,
    suggestions: [] as string[],
  };
  if (!source.trim())
    return { ...base, error: "Add JavaScript to inspect its structure." };
  if (source.length > 20000)
    return { ...base, error: "Source is limited to 20,000 characters." };
  let ast: SyntaxNode;
  try {
    ast = parse(source, {
      ecmaVersion: "latest",
      sourceType: "module",
      locations: true,
    }) as unknown as SyntaxNode;
  } catch (error) {
    return {
      ...base,
      error:
        error instanceof Error
          ? error.message
          : "Unsupported JavaScript syntax.",
    };
  }
  let maxDepth = 0,
    loops = 0,
    unknownLoops = 0,
    recursion = 0,
    allocations = 0,
    calls = 0,
    iterationCalls = 0,
    unsupported = 0;
  const add = (n: SyntaxNode, kind: string, detail: string) => {
    if (evidence.length < 150)
      evidence.push({
        line: n.loc?.start.line ?? 1,
        endLine: n.loc?.end.line ?? 1,
        kind,
        detail,
      });
  };
  function visit(n: SyntaxNode, depth: number, functionName: string | null) {
    let nextDepth = depth,
      name = functionName;
    if (
      [
        "FunctionDeclaration",
        "FunctionExpression",
        "ArrowFunctionExpression",
      ].includes(n.type)
    ) {
      nextDepth = 0;
      name = node(n.id) && typeof n.id.name === "string" ? n.id.name : null;
    }
    if (
      [
        "ForStatement",
        "ForOfStatement",
        "ForInStatement",
        "WhileStatement",
        "DoWhileStatement",
      ].includes(n.type)
    ) {
      loops++;
      nextDepth++;
      maxDepth = Math.max(maxDepth, nextDepth);
      // A structural candidate, not a proof: arbitrary conditions may terminate early or never terminate.
      const counted =
        n.type === "ForStatement" ||
        n.type === "ForOfStatement" ||
        n.type === "ForInStatement";
      if (!counted) unknownLoops++;
      add(
        n,
        "Loop",
        `${n.type.replace("Statement", "")}, nesting depth ${nextDepth}. ${counted ? "Assuming this iterates O(n) times." : "Iteration count is unknown; termination must be checked."}`,
      );
    }
    if (n.type === "CallExpression") {
      const callee = node(n.callee) ? n.callee : null;
      if (callee?.type === "Identifier" && callee.name === name) {
        recursion++;
        add(
          n,
          "Recursion",
          "Direct self-call. The recurrence, decreasing argument and stack depth require manual review.",
        );
      } else if (
        callee?.type === "MemberExpression" &&
        node(callee.property) &&
        [
          "map",
          "filter",
          "reduce",
          "forEach",
          "sort",
          "slice",
          "includes",
          "indexOf",
          "find",
        ].includes(String(callee.property.name))
      ) {
        iterationCalls++;
        add(
          n,
          "Collection call",
          `${String(callee.property.name)} may traverse or allocate. Receiver, callback cost and engine behavior are unknown.`,
        );
      } else if (!(
        callee?.type === "MemberExpression" &&
        node(callee.object) &&
        callee.object.name === "Math"
      )) {
        calls++;
        add(n, "Call", "Callee implementation and cost are not resolved.");
      }
    }
    if (
      ["ArrayExpression", "ObjectExpression", "NewExpression"].includes(n.type)
    ) {
      allocations++;
      add(
        n,
        "Allocation",
        "Allocation site detected. Size and lifetime are not proven; returned values may be output space.",
      );
    }
    if (
      [
        "AwaitExpression",
        "YieldExpression",
        "ImportExpression",
        "WithStatement",
      ].includes(n.type)
    ) {
      unsupported++;
      add(
        n,
        "Unsupported",
        "Async, dynamic loading or dynamic scope is outside this estimator.",
      );
    }
    for (const [key, value] of Object.entries(n)) {
      if (key === "loc") continue;
      if (node(value)) visit(value, nextDepth, name);
      else if (Array.isArray(value))
        for (const child of value)
          if (node(child)) visit(child, nextDepth, name);
    }
  }
  try {
    visit(ast, 0, null);
  } catch {
    return { ...base, error: "Source nesting is too deep to inspect safely." };
  }
  const uncertain =
    recursion || unknownLoops || calls || iterationCalls || unsupported;
  const time = uncertain
    ? "Unknown"
    : maxDepth
      ? `O(n${maxDepth === 1 ? "" : `^${maxDepth}`})`
      : "O(1)";
  if (maxDepth)
    assumptions.push(
      `Candidate loop model: ${maxDepth} nested loop${maxDepth === 1 ? "" : "s"}, each assumed O(n); sequential loops do not multiply. Fixed, logarithmic or dependent bounds change this estimate.`,
    );
  if (recursion)
    base.suggestions.push(
      "Derive a recurrence before optimizing recursion. Memoization can reduce repeated work when subproblems overlap, at a memory cost.",
    );
  if (maxDepth >= 2)
    base.suggestions.push(
      "For repeated membership checks, a Set or Map may reduce scanning when keys are suitable; budget O(n) extra storage. This does not apply to every nested loop.",
    );
  if (unknownLoops)
    base.suggestions.push(
      "For binary search, verify sorted input, interval shrinkage and constant-time access before assuming O(log n).",
    );
  if (!evidence.length)
    add(
      ast,
      "Straight-line syntax",
      "No loops or direct recursion detected. Constant work is a candidate only if operators have bounded costs.",
    );
  return {
    ...base,
    time,
    space:
      allocations || recursion || calls || iterationCalls || unsupported
        ? "Unknown"
        : "O(1) candidate",
    growth: uncertain
      ? undefined
      : maxDepth === 0
        ? "constant"
        : maxDepth === 1
          ? "linear"
          : maxDepth === 2
            ? "quadratic"
            : maxDepth === 3
              ? "cubic"
              : undefined,
  };
}
