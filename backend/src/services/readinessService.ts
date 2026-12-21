import { env } from "../config/env";
import { executionAvailable } from "./executionPolicy";
import { getRuntimeManagerSnapshot } from "./runtimeManagerService";
import type { SupportedLanguage } from "../types/execution";

const runtimeIds: Record<SupportedLanguage, string> = {
  javascript: "nodejs", python: "python", java: "java", c: "gcc", cpp: "gpp",
};
let cached: { expires: number; languages: string[] } | undefined;
let pending: Promise<string[]> | undefined;

async function availableLanguages(): Promise<string[]> {
  if (env.executorMode !== "remote") {
    const snapshot = await getRuntimeManagerSnapshot();
    return Object.entries(runtimeIds).filter(([, id]) => snapshot.items.some(item => item.id === id && item.installed)).map(([language]) => language);
  }
  if (cached && cached.expires > Date.now()) return cached.languages;
  if (!pending) {
    pending = (async () => {
      const response = await fetch(new URL("/ready", env.remoteExecutorUrl), {
        headers: { "x-executor-token": env.executorSharedSecret },
        signal: AbortSignal.timeout(8_000), redirect: "error",
      });
      if (!response.ok || !response.headers.get("content-type")?.includes("application/json")) throw new Error("Executor unavailable");
      if (Number(response.headers.get("content-length")) > 4096) throw new Error("Invalid executor readiness");
      const body = await response.text();
      if (body.length > 4096) throw new Error("Invalid executor readiness");
      const payload = JSON.parse(body);
      if (payload.status !== "ready" || !Array.isArray(payload.languages)) throw new Error("Executor initializing");
      const languages = payload.languages.filter((language: unknown) => typeof language === "string" && language in runtimeIds);
      cached = { expires: Date.now() + 5_000, languages };
      return languages;
    })().finally(() => { pending = undefined; });
  }
  return pending;
}

export async function executionReadiness(language?: SupportedLanguage) {
  if (!executionAvailable()) return { status: "unavailable", code: "EXECUTION_DISABLED", message: "An isolated execution service must be configured before code can run." };
  try {
    const languages = await availableLanguages();
    if (language && !languages.includes(language)) return { status: "unavailable", code: "RUNTIME_UNAVAILABLE", message: "The selected language runtime is unavailable." };
    return { status: "ready", languages };
  } catch {
    return { status: "initializing", message: "The execution service is not ready yet. Please retry shortly." };
  }
}
