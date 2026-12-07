/* Optional accessibility, failure-state and workload checks. No live accounts. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { createRequire } = require("node:module");
const { chromium } = require(
  process.env.ALGOLOOM_PLAYWRIGHT_PATH || "playwright-core",
);
const { studioClient } = require("./fixtures/studio-client.cjs");
const base = process.env.ALGOLOOM_TEST_URL || "http://127.0.0.1:5390";
const backend = process.env.ALGOLOOM_TEST_BACKEND || "http://127.0.0.1:5391";
const output = path.resolve(__dirname, "../../artifacts/flow-studio");
const qa = createRequire(
  path.join(
    process.env.ALGOLOOM_QA_MODULES ||
      path.join(os.tmpdir(), "algoloom-landing-qa"),
    "qa.cjs",
  ),
);
const { default: AxeBuilder } = qa("@axe-core/playwright");
fs.mkdirSync(output, { recursive: true });
(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      reducedMotion: "reduce",
    });
    await context.addInitScript(studioClient);
    await context.addInitScript(() => {
      window.__studioLongTasks = [];
      if (PerformanceObserver.supportedEntryTypes.includes("longtask"))
        new PerformanceObserver((list) =>
          window.__studioLongTasks.push(
            ...list.getEntries().map((entry) => entry.duration),
          ),
        ).observe({ type: "longtask", buffered: true });
    });
    await context.route("**/health", async (route) => {
      const r = await fetch(backend + "/health");
      await route.fulfill({
        status: r.status,
        contentType: "application/json",
        body: await r.text(),
      });
    });
    await context.route("**/runtimes**", async (route) => {
      const response = await fetch(backend + "/runtimes");
      await route.fulfill({
        status: response.status,
        contentType: "application/json",
        body: await response.text(),
      });
    });
    let mode = "live";
    await context.route("**/execute", async (route) => {
      if (mode === "malformed") {
        await route.fulfill({
          contentType: "application/json",
          body: '{"steps":[null]}',
        });
        return;
      }
      if (mode === "timeout") {
        let trace;
        const filename = path.join(output, "timeout-trace.json");
        if (fs.existsSync(filename))
          trace = JSON.parse(fs.readFileSync(filename, "utf8"));
        else {
          const response = await fetch(backend + "/execute", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              language: "javascript",
              code: "while (true) {}",
            }),
          });
          trace = await response.json();
          fs.writeFileSync(filename, JSON.stringify(trace, null, 2));
        }
        assert.equal(trace.status, "timed_out");
        await route.fulfill({
          contentType: "application/json",
          body: JSON.stringify(trace),
        });
        return;
      }
      if (mode === "offline") {
        await route.abort("connectionrefused");
        return;
      }
      const r = await fetch(backend + "/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: route.request().postData(),
      });
      const body = await r.text();
      const trace = JSON.parse(body);
      console.log(
        "Runtime",
        trace.status,
        trace.traceFrames?.length,
        trace.outputLines,
      );
      fs.writeFileSync(path.join(output, "quality-last-trace.json"), body);
      await route.fulfill({
        status: r.status,
        contentType: "application/json",
        body,
      });
    });
    const p = await context.newPage();
    const errors = [];
    p.on("pageerror", (error) => errors.push(error.message));
    const navigationStarted = Date.now();
    await p.goto(base + "/playground?language=javascript");
    await p.locator(".view-lines").waitFor();
    const editorReadyMs = Date.now() - navigationStarted;
    await p.screenshot({ path: path.join(output, "empty-state.png") });
    const scans = [];
    for (const theme of ["dark", "light"]) {
      await p.setViewportSize({ width: 1440, height: 900 });
      await p.getByLabel("Theme preference").selectOption(theme);
      await p.waitForTimeout(500);
      for (const width of [1440, 390]) {
        await p.setViewportSize({ width, height: width === 390 ? 844 : 900 });
        const result = await new AxeBuilder({ page: p })
          .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
          .analyze();
        scans.push({
          theme,
          width,
          violations: result.violations,
          passes: result.passes.length,
          incomplete: result.incomplete.map((item) => ({
            id: item.id,
            nodes: item.nodes.map((node) => ({
              target: node.target,
              html: node.html,
              summary: node.failureSummary,
            })),
          })),
        });
      }
    }
    fs.writeFileSync(
      path.join(output, "accessibility-results.json"),
      JSON.stringify(scans, null, 2),
    );
    console.log(
      "Accessibility:",
      scans.map((scan) => ({
        theme: scan.theme,
        width: scan.width,
        violations: scan.violations.map((item) => item.id),
      })),
    );
    await p.setViewportSize({ width: 1440, height: 900 });
    await p
      .getByRole("button", { name: "Command palette", exact: true })
      .click();
    await p.getByRole("combobox", { name: "Search commands" }).fill("theme");
    await p.screenshot({ path: path.join(output, "command-palette.png") });
    const paletteScan = await new AxeBuilder({ page: p })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    scans.push({
      state: "palette",
      violations: paletteScan.violations,
      passes: paletteScan.passes.length,
    });
    await p.keyboard.press("Escape");
    mode = "malformed";
    await p
      .getByRole("button", { name: "Run & Visualize", exact: true })
      .first()
      .click();
    await p
      .getByText(
        "The runtime returned an incomplete or unsupported trace. Your code is safe; retry the run.",
        { exact: true },
      )
      .first()
      .waitFor();
    assert.match(await p.locator(".view-lines").innerText(), /square/);
    await p.screenshot({ path: path.join(output, "error-state.png") });
    mode = "timeout";
    await p
      .getByRole("button", { name: "Run & Visualize", exact: true })
      .first()
      .click();
    await p.waitForFunction(() =>
      document
        .querySelector(".studio-error")
        ?.textContent.includes("timed out"),
    );
    await p.screenshot({ path: path.join(output, "timeout-state.png") });
    mode = "offline";
    await p
      .getByRole("button", { name: "Run & Visualize", exact: true })
      .first()
      .click();
    await p.waitForFunction(() =>
      document
        .querySelector(".studio-error")
        ?.textContent.includes("could not reach"),
    );
    mode = "live";
    await p.getByLabel("Programming language").selectOption("python");
    await p
      .getByRole("button", { name: "Run & Visualize", exact: true })
      .first()
      .click();
    await p.waitForFunction(() =>
      document
        .querySelector(".studio-error")
        ?.textContent.includes("Python runtime"),
    );
    assert.equal(
      await p.getByLabel("Programming language").inputValue(),
      "python",
    );
    await p.getByLabel("Programming language").selectOption("java");
    await p
      .getByRole("button", { name: "Run & Visualize", exact: true })
      .first()
      .click();
    await p.waitForFunction(() =>
      document
        .querySelector(".studio-error")
        ?.textContent.includes("Java compiler"),
    );
    await p.getByLabel("Programming language").selectOption("c");
    await p.locator(".view-lines").click({ position: { x: 140, y: 35 } });
    await p.keyboard.press("Control+a");
    await p.keyboard.insertText(
      '#include <stdio.h>\nint main(void) { int n; if (scanf("%d", &n) != 1) return 1; printf("%d\\n", n*n); return 0; }',
    );
    await p.getByRole("tab", { name: "Input", exact: true }).click();
    await p
      .getByLabel("Standard input \u00b7 sent with the next run")
      .fill("4");
    await p
      .getByRole("button", { name: "Run & Visualize", exact: true })
      .first()
      .click();
    await p
      .getByRole("button", { name: "Running\u2026", exact: true })
      .first()
      .waitFor({ state: "hidden" });
    await p.getByRole("tab", { name: "Console", exact: true }).click();
    await p.getByRole("slider", { name: "Execution timeline" }).focus();
    await p.keyboard.press("End");
    await p.waitForFunction(
      () =>
        document
          .querySelector(".studio-console-output pre")
          ?.textContent.trim() === "16",
    );
    await p.screenshot({ path: path.join(output, "stdin-c.png") });
    p.once("dialog", (dialog) => dialog.accept());
    await p.getByLabel("Programming language").selectOption("javascript");
    await p.getByRole("tab", { name: "Input", exact: true }).click();
    await p.getByLabel("Standard input \u00b7 sent with the next run").fill("");
    await p.getByRole("tab", { name: "Console", exact: true }).click();
    await p.locator(".view-lines").click({ position: { x: 140, y: 35 } });
    await p.keyboard.press("Control+a");
    await p.keyboard.insertText(
      'throw new Error("Flow Studio runtime regression");',
    );
    await p
      .getByRole("button", { name: "Run & Visualize", exact: true })
      .first()
      .click();
    await p.waitForFunction(() =>
      document
        .querySelector(".studio-stderr")
        ?.textContent.includes("Flow Studio runtime regression"),
    );
    await p.screenshot({ path: path.join(output, "runtime-error.png") });
    await p.locator(".view-lines").click({ position: { x: 140, y: 20 } });
    await p.keyboard.press("Control+a");
    await p.keyboard.insertText(
      "let total = 0;\nfor (let i = 0; i < 200; i++) {\n  total += i;\n}\nconsole.log(total);",
    );
    await p
      .getByRole("button", { name: "Run & Visualize", exact: true })
      .first()
      .click();
    await p.waitForFunction(
      () =>
        Number(
          document.querySelector('input[aria-label="Execution timeline"]').max,
        ) > 200,
    );
    const frames =
      Number(
        await p
          .getByRole("slider", { name: "Execution timeline" })
          .getAttribute("max"),
      ) + 1;
    await p.evaluate(() => {
      window.__studioLongTasks = [];
      window.__qualityEditor = document.querySelector(".monaco-editor");
    });
    const start = Date.now();
    for (let i = 0; i < 10; i++)
      await p.getByRole("button", { name: "Next step", exact: true }).click();
    for (const name of ["Focus", "Learn", "Visualize"])
      await p
        .locator(".studio-mode-switch")
        .getByRole("button", { name, exact: true })
        .click();
    const workload = await p.evaluate(() => ({
      domNodes: document.querySelectorAll("*").length,
      storyItems: document.querySelectorAll(".studio-story-list>button").length,
      monacoPreserved:
        window.__qualityEditor === document.querySelector(".monaco-editor"),
      longTasks: window.__studioLongTasks,
    }));
    workload.frames = frames;
    workload.automationDurationMs = Date.now() - start;
    assert.equal(workload.monacoPreserved, true);
    assert.ok(workload.storyItems <= 9);
    await p.getByRole("button", { name: "Final step", exact: true }).click();
    await p.waitForFunction(() =>
      document
        .querySelector(".studio-console-output pre")
        ?.textContent.includes("19900"),
    );
    await p.screenshot({ path: path.join(output, "large-trace.png") });
    const changesBefore = await p
      .getByRole("slider", { name: "Execution timeline" })
      .inputValue();
    await p
      .getByRole("separator", { name: "Resize Runtime Inspector" })
      .focus();
    await p.keyboard.press("ArrowLeft");
    assert.equal(
      await p.getByRole("slider", { name: "Execution timeline" }).inputValue(),
      changesBefore,
    );
    await p
      .getByRole("button", { name: "Workspace settings", exact: true })
      .click();
    await p.getByLabel("Editor font size").fill("18");
    await p.getByText("Word wrap", { exact: true }).click();
    await p
      .getByRole("button", { name: "Reset workspace layout & preferences" })
      .click();
    assert.equal(
      await p
        .getByRole("separator", { name: "Resize Runtime Inspector" })
        .getAttribute("aria-valuenow"),
      "360",
    );
    assert.equal(
      await p
        .getByRole("separator", { name: "Resize Console" })
        .getAttribute("aria-valuenow"),
      "170",
    );
    fs.writeFileSync(
      path.join(output, "accessibility-results.json"),
      JSON.stringify(scans, null, 2),
    );
    fs.writeFileSync(
      path.join(output, "quality-results.json"),
      JSON.stringify(
        {
          base,
          browser: browser.version(),
          editorReadyMs,
          workload,
          errors,
          checks: [
            "Malformed runtime response",
            "Backend network error",
            "Recorded response from actual backend timeout",
            "Missing Python runtime",
            "Missing Java compiler",
            "Actual C standard input: 4 -> 16",
            "Actual JavaScript runtime error",
            "Large real trace and bounded event rendering",
            "Resize keys preserve execution position",
            "Settings and layout reset",
          ],
        },
        null,
        2,
      ),
    );
    assert.deepEqual(errors, []);
    assert.ok(
      scans.every((scan) => scan.violations.length === 0),
      "Review accessibility-results.json",
    );
    console.log(
      "PASS failure states, workload, settings and accessibility checks",
      JSON.stringify(workload),
    );
  } catch (error) {
    const page = browser.contexts()[0]?.pages()[0];
    await page
      ?.screenshot({ path: path.join(output, "quality-failure.png") })
      .catch(() => {});
    throw error;
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
