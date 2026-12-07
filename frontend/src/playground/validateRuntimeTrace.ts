import type { ExecutionTrace } from "../engine/types";
const record = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);
const strings = (value: unknown) =>
  Array.isArray(value) && value.every((item) => typeof item === "string");
const variable = (value: unknown) =>
  record(value) &&
  typeof value.name === "string" &&
  typeof value.scope === "string" &&
  typeof value.value === "string";
const frame = (value: unknown) => {
  if (
    !record(value) ||
    typeof value.line !== "number" ||
    !Number.isFinite(value.line) ||
    typeof value.description !== "string"
  )
    return false;
  if (
    !(Array.isArray(value.variables)
      ? value.variables.every(variable)
      : record(value.variables))
  )
    return false;
  for (const key of ["stdout", "output"] as const)
    if (value[key] !== undefined && !strings(value[key])) return false;
  for (const key of ["stack", "stackFrames"] as const) {
    if (
      value[key] !== undefined &&
      (!Array.isArray(value[key]) ||
        !value[key].every(
          (entry) =>
            record(entry) &&
            typeof entry.name === "string" &&
            Array.isArray(entry.locals) &&
            entry.locals.every(variable),
        ))
    )
      return false;
  }
  for (const key of ["heap", "heapState"] as const) {
    if (
      value[key] !== undefined &&
      (!Array.isArray(value[key]) ||
        !value[key].every(
          (entry) =>
            record(entry) &&
            ["id", "label", "type", "value"].every(
              (field) => typeof entry[field] === "string",
            ),
        ))
    )
      return false;
  }
  return true;
};
/** Validate the existing API contract at its presentation boundary, without
 * inventing missing execution events or normalizing untrusted values into HTML. */
export function validateRuntimeTrace(
  value: unknown,
): asserts value is ExecutionTrace {
  const invalid = () => {
    throw new Error(
      "The runtime returned an incomplete or unsupported trace. Your code is safe; retry the run.",
    );
  };
  if (!record(value)) return invalid();
  if (
    !Array.isArray(value.steps) ||
    !Array.isArray(value.traceFrames) ||
    !value.steps.every(frame) ||
    !value.traceFrames.every(frame)
  )
    return invalid();
  if (
    !strings(value.outputLines) ||
    typeof value.output !== "string" ||
    typeof value.error !== "string" ||
    !Number.isFinite(value.executionTime)
  )
    return invalid();
  if (
    !record(value.traceSummary) ||
    !["full", "fallback", "empty"].includes(
      String(value.traceSummary.quality),
    ) ||
    typeof value.traceSummary.message !== "string"
  )
    return invalid();
  if (
    !record(value.metrics) ||
    !record(value.phases) ||
    !record(value.stdin) ||
    typeof value.stdin.provided !== "boolean"
  )
    return invalid();
  if (
    !Array.isArray(value.diagnostics) ||
    !value.diagnostics.every(
      (item) =>
        record(item) &&
        typeof item.summary === "string" &&
        typeof item.detail === "string" &&
        ["line", "column", "endLine", "endColumn"].every(
          (key) =>
            item[key] === undefined ||
            (typeof item[key] === "number" &&
              Number.isFinite(item[key]) &&
              item[key] >= 1),
        ),
    )
  )
    return invalid();
  if (
    !record(value.logs) ||
    !Array.isArray(value.logs.entries) ||
    !strings(value.logs.system)
  )
    return invalid();
  if (
    ![
      "queued",
      "running",
      "completed",
      "compile_error",
      "runtime_missing",
      "runtime_error",
      "timed_out",
      "memory_limit",
      "trace_failure",
      "internal_error",
    ].includes(String(value.status))
  )
    return invalid();
}
