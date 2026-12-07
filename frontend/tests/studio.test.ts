import assert from "node:assert/strict";
import test from "node:test";
import {
  defaultPreferences,
  parsePreferences,
  playbackRates,
} from "../src/playground/preferences";
import { validateRuntimeTrace } from "../src/playground/validateRuntimeTrace";
import {
  buildExecutionStory,
  type StoryFrame,
} from "../src/playground/executionStory";
import type { ExecutionStep } from "../src/engine/types";

test("studio preferences reject corrupt or outdated data without sharing a mutable default", () => {
  for (const raw of [null, "{", "false", "[]", '{"version":0,"mode":"learn"}'])
    assert.deepEqual(parsePreferences(raw), defaultPreferences);
  const first = parsePreferences(null);
  first.mode = "focus";
  assert.equal(parsePreferences(null).mode, "visualize");
});
test("studio preferences bound panel and editor dimensions and validate presentation choices", () => {
  const parsed = parsePreferences(
    JSON.stringify({
      version: 1,
      mode: "learn",
      explorer: true,
      inspector: false,
      console: true,
      explorerWidth: 5000,
      inspectorWidth: -1,
      consoleHeight: 0,
      fontSize: 100,
      tabSize: 0,
      minimap: "true",
      wrap: false,
      playbackRate: 4,
    }),
  );
  assert.equal(parsed.explorerWidth, 300);
  assert.equal(parsed.inspectorWidth, 300);
  assert.equal(parsed.consoleHeight, 100);
  assert.equal(parsed.fontSize, 22);
  assert.equal(parsed.tabSize, 2);
  assert.equal(parsed.mode, "learn");
  assert.equal(parsed.wrap, false);
  assert.equal(parsed.minimap, false);
  assert.equal(parsed.playbackRate, 4);
  assert.equal(
    parsePreferences('{"version":1,"mode":"unknown","playbackRate":999}')
      .playbackRate,
    1,
  );
  assert.deepEqual(playbackRates, [0.25, 0.5, 1, 1.5, 2, 4]);
});

test("unsupported runtime responses are rejected before they enter the inspector", () => {
  for (const value of [
    null,
    [],
    { steps: [], traceFrames: [] },
    { steps: [null], traceFrames: [] },
  ])
    assert.throws(() => validateRuntimeTrace(value), /Your code is safe/);
  const trace = {
    steps: [],
    traceFrames: [],
    outputLines: [],
    output: "",
    error: "",
    executionTime: 0,
    status: "completed",
    traceSummary: { quality: "empty", message: "No frames" },
    metrics: {},
    phases: {},
    stdin: { provided: false },
    diagnostics: [],
    logs: { entries: [], system: [] },
  };
  assert.doesNotThrow(() => validateRuntimeTrace(trace));
  assert.throws(
    () =>
      validateRuntimeTrace({
        ...trace,
        traceFrames: [
          {
            line: 1,
            description: "Step",
            variables: [],
            stackFrames: [
              {
                name: "main",
                locals: [{ name: "x", scope: "main", value: { unsafe: true } }],
              },
            ],
          },
        ],
      }),
    /unsupported trace/,
  );
  assert.throws(
    () =>
      validateRuntimeTrace({ ...trace, outputLines: [{ html: "<script>" }] }),
    /unsupported trace/,
  );
  assert.throws(
    () => validateRuntimeTrace({ ...trace, status: "imaginary_success" }),
    /unsupported trace/,
  );
});

test("Execution Story uses captured events and does not guess a condition outcome", () => {
  const frame: StoryFrame = {
    changedVariables: [],
    lineCode: "return result;",
    functionName: "square",
    explanation: "Captured runtime state.",
    eventLabel: "Step",
  };
  const step: ExecutionStep = {
    line: 3,
    description: "Returned 9.",
    variables: [],
    output: [],
  };
  assert.deepEqual(buildExecutionStory(step, frame), {
    label: "Return value",
    text: "square: Returned 9.",
  });
  assert.equal(
    buildExecutionStory(
      { ...step, description: "Captured condition", eventType: "STEP" },
      { ...frame, lineCode: "if (value > 0)" },
    ).label,
    "Runtime snapshot",
  );
  assert.equal(
    buildExecutionStory(
      {
        ...step,
        description: "Captured condition",
        eventType: "CONDITION_FALSE",
      },
      frame,
    ).text,
    "The captured condition is false. Captured condition",
  );
  assert.equal(buildExecutionStory(undefined, frame).label, "Ready to explore");
});
