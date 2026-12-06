import assert from "node:assert/strict";
import test from "node:test";
import vm from "node:vm";
import { readFileSync } from "node:fs";
import { FACTORIAL_CODE, EVENT_LOOP_CODE, parsePlaygroundLink, playgroundLink, safeReturnPath } from "../src/config/playgroundLinks";
import { languages, popularExamples } from "../src/config/landingContent";
import { factorialTrace } from "../src/components/landing/demoTrace";
import { parseExampleLibrary } from "../src/components/landing/exampleLibrary";
import { normalizeTheme, resolveTheme } from "../src/theme";

test("theme defaults, legacy preferences, and system resolution are deterministic", () => {
  for (const legacy of [null, "noctis", "graphite", "invalid"]) assert.equal(normalizeTheme(legacy), "dark");
  assert.equal(normalizeTheme("light"), "light");
  assert.equal(resolveTheme("system", true), "dark");
  assert.equal(resolveTheme("system", false), "light");
  assert.equal(resolveTheme("light", true), "light");
  assert.equal(resolveTheme("dark", false), "dark");
});

test("blocking theme bootstrap initializes before React, including denied storage", () => {
  const source = readFileSync(new URL("../public/theme-init.js", import.meta.url), "utf8");
  for (const [stored, systemDark, expected] of [[null, true, "dark"], ["light", true, "light"], ["system", false, "light"]] as const) {
    const root = { dataset: {} as Record<string, string>, style: { colorScheme: "" } };
    vm.runInNewContext(source, { localStorage: { getItem: () => stored }, window: { matchMedia: () => ({ matches: systemDark }) }, document: { documentElement: root } });
    assert.equal(root.dataset.algoloomTheme, expected);
    assert.equal(root.style.colorScheme, expected);
  }
  const root = { dataset: {} as Record<string, string>, style: {} };
  vm.runInNewContext(source, { localStorage: { getItem() { throw new Error("denied"); } }, document: { documentElement: root } });
  assert.equal(root.dataset.algoloomTheme, "dark");
});

test("all language directories round-trip to validated workspace selections", () => {
  for (const { id } of languages) {
    const href = playgroundLink(id);
    assert.equal(parsePlaygroundLink(href.slice(href.indexOf("?"))).language, id);
    assert.match(playgroundLink(id, undefined, "run"), /mode=run/);
  }
  assert.equal(parsePlaygroundLink("?language=ruby").language, null);
  assert.equal(parsePlaygroundLink("?language=java&example=factorial").language, "javascript");
  assert.equal(parsePlaygroundLink("?example=arbitrary-code").example, null);
});

test("authentication preserves local workspace queries and rejects external redirects", () => {
  assert.equal(safeReturnPath("/playground?language=java"), "/playground?language=java");
  assert.equal(safeReturnPath("/data-structures"), "/data-structures");
  for (const bad of [null, "https://example.com", "//example.com", "/\\example.com", "/%2fexample.com", "/unknown", "javascript:alert(1)"]) {
    assert.equal(safeReturnPath(bad), "/playground");
  }
});

test("fixed recursion trace agrees with JavaScript output and valid call-stack unwinding", () => {
  const output: string[] = [];
  vm.runInNewContext(FACTORIAL_CODE, { console: { log: (value: unknown) => output.push(String(value)) } }, { timeout: 1000 });
  assert.deepEqual(factorialTrace.at(-1)?.output, output);
  assert.equal(output.join("\n"), "24");
  assert.equal(factorialTrace[0].line, null);
  const deepest = factorialTrace.findIndex((step) => step.stack.length === 4);
  assert.deepEqual(factorialTrace[deepest].stack, [4, 3, 2, 1]);
  assert.deepEqual(factorialTrace.slice(deepest + 1).filter((step) => step.result !== null).map((step) => step.result), [1, 2, 6, 24, 24, 24]);
  assert.ok(factorialTrace.every((step) => step.line === null || (step.line >= 1 && step.line <= FACTORIAL_CODE.split("\n").length)));
  assert.ok(factorialTrace.slice(0, -1).every((step) => step.output.length === 0));
  assert.deepEqual(factorialTrace.at(-1)?.stack, []);
});

test("event loop preview reports synchronous output, then microtask, then timer", async () => {
  const output: string[] = [];
  vm.runInNewContext(EVENT_LOOP_CODE, { console: { log: (value: unknown) => output.push(String(value)) }, setTimeout }, { timeout: 1000 });
  await new Promise((resolve) => setTimeout(resolve, 30));
  assert.deepEqual(output, ["Start", "End", "Promise", "Timer"]);
});

test("browser example library ignores corrupt, unknown, and private payloads", () => {
  assert.deepEqual(parseExampleLibrary("not-json"), { favorites: [], recent: [] });
  assert.deepEqual(parseExampleLibrary("null"), { favorites: [], recent: [] });
  const parsed = parseExampleLibrary(JSON.stringify({ favorites: ["factorial", "factorial", "/admin", { secret: "private" }], recent: [null, { id: "factorial", at: 123, code: "private source" }, { id: "unknown", at: 123 }], token: "private" }));
  assert.deepEqual(parsed, { favorites: ["factorial"], recent: [{ id: "factorial", at: 123 }] });
  assert.ok(parsed.favorites.every((id) => popularExamples.some((example) => example.id === id)));
});
