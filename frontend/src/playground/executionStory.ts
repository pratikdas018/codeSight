import type { ExecutionStep } from "../engine/types";
import type { ExecutionClassroomFrame } from "../visualization/executionClassroom";
export type StoryFrame = Pick<
  ExecutionClassroomFrame,
  | "changedVariables"
  | "lineCode"
  | "functionName"
  | "explanation"
  | "eventLabel"
>;
/** Presentation of captured state, not an interpreter or generated assistant. */
export function buildExecutionStory(
  step: ExecutionStep | undefined,
  frame: StoryFrame,
) {
  if (!step)
    return {
      label: "Ready to explore",
      text: "Run a program to capture its execution story.",
    };
  const definition = frame.lineCode.trim().match(/^function\s+([\w$]+)/);
  if (definition)
    return {
      label: "Function defined",
      text: `${definition[1]} is defined. Its body runs when the function is called.`,
    };
  if (/^Returned\b/i.test(step.description))
    return {
      label: "Return value",
      text: `${frame.functionName}: ${step.description}`,
    };
  const call = step.functionCalls?.find(
    (entry) =>
      entry.event === "enter" &&
      entry.name !== "global" &&
      entry.name !== "<module>",
  );
  if (call)
    return {
      label: "Function call",
      text: `${call.name} enters the captured call stack. ${step.description}`,
    };
  if (frame.changedVariables.length)
    return {
      label: frame.changedVariables.every(
        (variable) => variable.previousValue === undefined,
      )
        ? "State initialized"
        : "State updated",
      text: frame.changedVariables
        .slice(0, 3)
        .map((variable) =>
          variable.previousValue === undefined
            ? `${variable.name} is now ${variable.currentValue}.`
            : variable.change === "removed"
              ? `${variable.name} leaves the captured scope.`
              : `${variable.name} changes from ${variable.previousValue} to ${variable.currentValue}.`,
        )
        .join(" "),
    };
  if (
    step.eventType === "CONDITION_TRUE" ||
    step.eventType === "CONDITION_FALSE"
  )
    return {
      label: "Condition checked",
      text: `The captured condition is ${step.eventType === "CONDITION_TRUE" ? "true" : "false"}. ${step.description}`,
    };
  if (/^for\s*\(|^while\s*\(/.test(frame.lineCode.trim()))
    return {
      label: "Loop checkpoint",
      text: frame.explanation || step.description,
    };
  return {
    label:
      frame.eventLabel && frame.eventLabel !== "Step"
        ? frame.eventLabel
        : "Runtime snapshot",
    text:
      frame.explanation ||
      step.description ||
      "This frame records the available runtime state.",
  };
}
