import { test } from "node:test";
import assert from "node:assert/strict";
import { BackendReadiness } from "../src/utils/backendReadiness";
const ready = () => Response.json({ status: "ready", languages: ["javascript"] });

test("readiness deduplicates callers and caches successful checks", async () => {
  let calls = 0;
  const manager = new BackendReadiness("https://example.test", async () => { calls++; return ready(); });
  await Promise.all([manager.ensure("javascript"), manager.ensure("javascript")]);
  await manager.ensure("javascript");
  assert.equal(calls, 1);
  manager.invalidate();
  await manager.ensure("javascript");
  assert.equal(calls, 2);
});
test("HTML and gateway responses retry with a bounded budget", async () => {
  let calls = 0;
  const manager = new BackendReadiness("https://example.test", async () => {
    calls++; return new Response("Starting", { status: 502 });
  }, 20, 1);
  await assert.rejects(manager.ensure("javascript"), /temporarily unavailable/);
  assert.equal(calls, 5);
});
test("disabled execution fails immediately without retrying", async () => {
  let calls = 0;
  const manager = new BackendReadiness("https://example.test", async () => {
    calls++; return Response.json({ code: "EXECUTION_DISABLED", message: "Isolated executor required" }, { status: 503 });
  }, 20, 1);
  await assert.rejects(manager.ensure("javascript"), /Isolated executor required/);
  assert.equal(calls, 1);
});
test("cancelled subscriber does not cancel another subscriber", async () => {
  let finish!: (response: Response) => void;
  let requestSignal: AbortSignal | null | undefined;
  const manager = new BackendReadiness("https://example.test", async (_url, options) => {
    requestSignal = options?.signal;
    return new Promise<Response>(resolve => { finish = resolve; });
  });
  const controller = new AbortController();
  const first = manager.ensure("javascript", controller.signal);
  const second = manager.ensure("javascript");
  controller.abort();
  await assert.rejects(first, { name: "AbortError" });
  assert.equal(requestSignal?.aborted, false);
  finish(ready());
  await second;
});
test("last cancelled subscriber aborts the shared request", async () => {
  let requestSignal: AbortSignal | null | undefined;
  const manager = new BackendReadiness("https://example.test", async (_url, options) => {
    requestSignal = options?.signal;
    return new Promise<Response>((_, reject) => options?.signal?.addEventListener("abort", () => reject(new DOMException("Cancelled", "AbortError"))));
  });
  const controller = new AbortController();
  const pending = manager.ensure("javascript", controller.signal);
  controller.abort();
  await assert.rejects(pending, { name: "AbortError" });
  assert.equal(requestSignal?.aborted, true);
});
test("readiness validates the selected language, not only API liveness", async () => {
  const manager = new BackendReadiness("https://example.test", async () => ready(), 20, 1);
  await assert.rejects(manager.ensure("python"), /runtime is not ready/);
});
