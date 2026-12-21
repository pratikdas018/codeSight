import { test } from "node:test";
import assert from "node:assert/strict";
import { env } from "../src/config/env";
import { executeCodeDirect } from "../src/services/executeService";
import { executionReadiness } from "../src/services/readinessService";
import { ExecutionQueue } from "../src/executors/executionQueue";
import { runCommandWithLimits } from "../src/executors/runCommandWithLimits";
import { executionContext } from "../src/executors/executionContext";
import app from "../src/app";
import { startHttpServer } from "../src/utils/server";

test("production direct execution fails closed before evaluating source", async () => {
  const previous = env.isProduction;
  env.isProduction = true;
  try {
    await assert.rejects(executeCodeDirect("throw new Error('must not run')", "javascript"), /isolated execution service/);
    assert.equal((await executionReadiness("javascript")).code, "EXECUTION_DISABLED");
  } finally { env.isProduction = previous; }
});
test("production HTTP readiness and execution fail closed, liveness stays available", async () => {
  const previous = env.isProduction;
  env.isProduction = true;
  const server = await startHttpServer(app, 0, "security test", "127.0.0.1");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const url = `http://127.0.0.1:${address.port}`;
  try {
    assert.equal((await fetch(`${url}/live`)).status, 200);
    const readiness = await fetch(`${url}/ready?language=javascript`);
    assert.equal(readiness.status, 503);
    assert.equal((await readiness.json()).code, "EXECUTION_DISABLED");
    const run = await fetch(`${url}/execute`, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ language: "javascript", code: "console.log('never run')" }),
    });
    assert.equal(run.status, 503);
    assert.equal((await run.json()).code, "EXECUTION_DISABLED");
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()));
    env.isProduction = previous;
  }
});
test("queued cancellation removes work before it can execute", async () => {
  const queue = new ExecutionQueue(1, 1);
  let finish!: () => void;
  const active = queue.enqueue(() => new Promise<void>(resolve => { finish = resolve; }));
  const controller = new AbortController();
  let executed = false;
  const pending = queue.enqueue(async () => { executed = true; }, controller.signal);
  await assert.rejects(queue.enqueue(async () => {}), /queue is full/);
  controller.abort();
  await assert.rejects(pending, { name: "AbortError" });
  finish(); await active;
  assert.equal(executed, false);
  assert.equal(queue.getDepth(), 0);
});
test("excess output is bounded even while a child is terminating", async () => {
  const result = await runCommandWithLimits({ command: process.execPath,
    args: ["-e", "process.stdout.write('x'.repeat(100000)); setInterval(()=>{},1000)"],
    timeoutMs: 3000, outputLimitBytes: 1024 });
  assert.equal(result.outputLimitExceeded, true);
  assert.ok(Buffer.byteLength(result.stdout) <= 1024);
});
test("cancellation terminates an active child", async () => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 200);
  try {
    const result = await executionContext.run(controller.signal, () => runCommandWithLimits({ command: process.execPath,
      args: ["-e", "setInterval(()=>{},1000)"], timeoutMs: 5000, outputLimitBytes: 1024 }));
    assert.equal(result.timedOut, false);
    assert.ok(result.durationMs < 4500);
  } finally { clearTimeout(timer); }
});
