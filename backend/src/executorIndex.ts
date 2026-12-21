import dotenv from "dotenv";
dotenv.config();

import { env, requireExecutorSecret } from "./config/env";
import executorApp from "./executorApp";
import { startHttpServer } from "./utils/server";
import { requireExecutionAvailable } from "./services/executionPolicy";

const startExecutor = async () => {
  try {
    requireExecutorSecret();
    requireExecutionAvailable(true);
    await startHttpServer(executorApp, env.port, "CodeSight executor", "127.0.0.1");
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown startup error.";
    console.error(`Unable to start CodeSight executor: ${message}`);
    process.exit(1);
  }
};

void startExecutor();
