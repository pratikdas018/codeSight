import type { ExecutionTrace, SupportedLanguage } from "../types/execution";
import { env, requireRemoteExecutorConfig } from "../config/env";

interface RemoteErrorPayload {
  message?: string;
}

export const executeRemotely = async (
  code: string,
  language: SupportedLanguage,
  stdin = "",
  signal?: AbortSignal,
): Promise<ExecutionTrace> => {
  requireRemoteExecutorConfig();
  const controller = new AbortController();
  const cancel = () => controller.abort();
  signal?.addEventListener("abort", cancel, { once: true });
  if (signal?.aborted) controller.abort();
  const timeoutHandle = setTimeout(
    () => controller.abort(),
    env.remoteExecutorTimeoutMs,
  );

  try {
    const response = await fetch(env.remoteExecutorUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-executor-token": env.executorSharedSecret,
      },
      body: JSON.stringify({ code, language, stdin }),
      signal: controller.signal,
      redirect: "error",
    });

    if (!response.headers.get("content-type")?.includes("application/json")) throw new Error("Invalid executor response.");
    const reader = response.body?.getReader();
    if (!reader) throw new Error("Empty executor response.");
    const chunks: Uint8Array[] = [];
    let bytes = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 8 * 1024 * 1024) { await reader.cancel(); throw new Error("Executor response exceeds the limit."); }
      chunks.push(value);
    }
    const payload = JSON.parse(Buffer.concat(chunks).toString("utf8")) as
      | ExecutionTrace
      | RemoteErrorPayload;

    if (!response.ok) {
      throw new Error(
        "message" in payload && payload.message
          ? payload.message
          : "Remote executor request failed.",
      );
    }

    if (!("traceFrames" in payload) || !Array.isArray(payload.traceFrames) || !("status" in payload)) throw new Error("Invalid execution trace.");
    return payload as ExecutionTrace;
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error(
        `Remote executor timed out after ${env.remoteExecutorTimeoutMs}ms.`,
      );
    }

    throw error;
  } finally {
    clearTimeout(timeoutHandle);
    signal?.removeEventListener("abort", cancel);
  }
};
