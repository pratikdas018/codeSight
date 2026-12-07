import { evaluateRegex, type RegexRequest } from "./regexEngine";
self.onmessage = ({ data }: { data: RegexRequest }) => {
  try {
    self.postMessage(evaluateRegex(data));
  } catch (error) {
    self.postMessage({
      matches: [],
      replacement: null,
      truncated: false,
      error:
        error instanceof Error ? error.message : "Regex evaluation failed.",
    });
  }
};
