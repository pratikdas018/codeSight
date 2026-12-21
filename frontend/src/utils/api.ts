import type { SupportedLanguage } from "./types";
import type { ExecutionTrace } from "../engine/types";
import { BackendReadiness, type ConnectionState } from "./backendReadiness";

export const API_BASE_URL =
  window.electronAPI?.env.backendUrl ??
  import.meta.env.VITE_API_BASE_URL ??
  "http://localhost:4000";

const REQUEST_TIMEOUT_MS = 60_000;
const backendFetch: typeof fetch = async (input, options) => {
  if (window.electronAPI?.backendStatus && (!options?.method || options.method === "GET")) {
    const url = new URL(String(input));
    if (options?.signal?.aborted) throw new DOMException("Cancelled", "AbortError");
    const result = await window.electronAPI.backendStatus(url.pathname + url.search);
    if (options?.signal?.aborted) throw new DOMException("Cancelled", "AbortError");
    return new Response(result.body, { status: result.status, headers: { "Content-Type": result.contentType } });
  }
  return fetch(input, options);
};
export const backendReadiness = new BackendReadiness(API_BASE_URL, backendFetch);
window.addEventListener("online", () => backendReadiness.invalidate());
window.addEventListener("offline", () => backendReadiness.invalidate());

const request = async <T>(path: string, options: RequestInit = {}) => {
  const { headers, ...rest } = options;
  const controller = new AbortController();
  const timeoutHandle = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const externalSignal = options.signal;
  const abortExternal = () => controller.abort();
  if (externalSignal?.aborted) controller.abort();
  externalSignal?.addEventListener("abort", abortExternal, { once: true });

  try {
    const response = await backendFetch(`${API_BASE_URL}${path}`, {
      ...rest,
      signal: controller.signal,
      headers: {
        ...(rest.body ? { "Content-Type": "application/json" } : {}),
        ...(headers ?? {}),
      },
    });

    const payload = (await response.json().catch(() => ({}))) as {
      message?: string;
    } & T;

    if (!response.ok) {
      backendReadiness.invalidate();
      const error = new Error(payload.message ?? "Request failed.");
      (error as Error & { status?: number }).status = response.status;
      throw error;
    }

    return payload;
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      if (externalSignal?.aborted) throw error;
      throw new Error("The request timed out or was cancelled. Please try again.");
    }
    if (error instanceof TypeError && /fetch/i.test(error.message)) {
      backendReadiness.invalidate();
      throw new Error(
        "Unable to reach the execution service. Check your connection and try again. Your code is unchanged.",
      );
    }
    throw error;
  } finally {
    window.clearTimeout(timeoutHandle);
    externalSignal?.removeEventListener("abort", abortExternal);
  }
};

export const executeCodeRequest = async (
  code: string,
  language: SupportedLanguage,
  stdin = "",
  options?: { signal?: AbortSignal; onState?: (state: ConnectionState | "executing") => void },
) => {
  await backendReadiness.ensure(language, options?.signal, options?.onState);
  if (options?.signal?.aborted) throw new DOMException("Cancelled", "AbortError");
  options?.onState?.("executing");
  return (
  window.electronAPI?.runCode
    ? window.electronAPI.runCode({ code, language, stdin })
    : request<ExecutionTrace>("/execute", {
        method: "POST",
        body: JSON.stringify({ code, language, stdin }),
        signal: options?.signal,
      }));
};

export interface RuntimeCommandStatus {
  key: "node" | "python" | "java" | "javac" | "gcc" | "g++";
  label: string;
  installed: boolean;
  command: string;
  version: string | null;
  error: string | null;
}

export interface RuntimeStatusItem {
  id: "nodejs" | "python" | "java" | "gcc" | "gpp";
  label: string;
  installed: boolean;
  version: string | null;
  guidance: string;
  commands: RuntimeCommandStatus[];
}

export interface RuntimeManagerSnapshot {
  checkedAt: string;
  installedCount: number;
  missingCount: number;
  items: RuntimeStatusItem[];
}

export interface RuntimeHealthPayload {
  status: "ok";
  service: string;
  executorMode: "local" | "remote";
  executionProvider: string;
  executionEnabled: boolean;
  runtimeManager: RuntimeManagerSnapshot | null;
}

export const fetchRuntimeHealth = (signal?: AbortSignal) =>
  request<RuntimeHealthPayload>("/health", { signal });

export const fetchRuntimeManager = (options?: {
  signal?: AbortSignal;
  refresh?: boolean;
}) => {
  const query = options?.refresh ? "?refresh=1" : "";
  return request<RuntimeManagerSnapshot>(`/runtimes${query}`, {
    signal: options?.signal,
  });
};
