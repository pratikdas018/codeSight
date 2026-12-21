import { env } from "../config/env";

export class ExecutionUnavailableError extends Error {
  readonly status = 503;
  constructor() {
    super("Code execution is unavailable until an isolated execution service is configured. Your code has not been run.");
  }
}

// A remote URL is not proof of isolation. Deployment operators must provision
// and audit the external sandbox before explicitly enabling this integration.
export function executionAvailable() {
  if (env.executorMode === "remote") {
    try {
      const url = new URL(env.remoteExecutorUrl);
      return url.protocol === "https:" && !url.username && !url.password &&
        env.executorSharedSecret.length >= 32 &&
        process.env.ISOLATED_EXECUTOR_ENABLED === "true";
    } catch { return false; }
  }
  return !env.isProduction && !process.env.RENDER;
}

export function requireExecutionAvailable(direct = false) {
  if (!executionAvailable() || (direct && (env.isProduction || Boolean(process.env.RENDER)))) {
    throw new ExecutionUnavailableError();
  }
}
