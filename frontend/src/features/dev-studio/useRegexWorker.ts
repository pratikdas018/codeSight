import { useEffect, useRef, useState } from "react";
import type { RegexRequest, RegexResult } from "./regexEngine";
export function useRegexWorker(input: RegexRequest, active: boolean) {
  const [result, setResult] = useState<RegexResult | null>(null),
    [status, setStatus] = useState("Waiting"),
    [nonce, setNonce] = useState(0);
  const cancelRef = useRef<() => void>(() => {});
  useEffect(() => {
    if (!active) return;
    let worker: Worker | undefined;
    let deadline: ReturnType<typeof setTimeout> | undefined;
    let disposed = false;
    setStatus("Waiting");
    setResult(null);
    const stop = () => {
      disposed = true;
      clearTimeout(delay);
      clearTimeout(deadline);
      worker?.terminate();
    };
    cancelRef.current = () => {
      stop();
      setStatus("Cancelled");
    };
    const delay = setTimeout(() => {
      if (disposed) return;
      try {
        worker = new Worker(new URL("./regex.worker.ts", import.meta.url), {
          type: "module",
        });
        setStatus("Evaluating");
        deadline = setTimeout(() => {
          stop();
          setStatus("Timed out");
          setResult({
            matches: [],
            replacement: null,
            truncated: false,
            error:
              "Evaluation exceeded 750 ms. The worker was terminated. Simplify the pattern or shorten the text.",
          });
        }, 750);
        worker.onmessage = ({ data }: { data: RegexResult }) => {
          if (disposed) return;
          setResult(data);
          setStatus(data.error ? "Invalid" : "Ready");
          stop();
        };
        worker.onerror = () => {
          if (disposed) return;
          setResult({
            matches: [],
            replacement: null,
            truncated: false,
            error:
              "Regex worker could not start. Retry or reload the application.",
          });
          setStatus("Error");
          stop();
        };
        worker.postMessage(input);
      } catch {
        setStatus("Error");
        setResult({
          matches: [],
          replacement: null,
          truncated: false,
          error: "Worker isolation is unavailable in this environment.",
        });
        stop();
      }
    }, 180);
    return stop;
  }, [
    input.pattern,
    input.flags,
    input.sample,
    input.replacement,
    active,
    nonce,
  ]);
  return {
    result,
    status,
    cancel: () => cancelRef.current(),
    retry: () => setNonce((n) => n + 1),
  };
}
