/* Optional UI regression suite; uses isolated auth data and a local backend. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require(
  process.env.ALGOLOOM_PLAYWRIGHT_PATH || "playwright-core",
);
const { studioClient } = require("./fixtures/studio-client.cjs");
const base = process.env.ALGOLOOM_TEST_URL || "http://127.0.0.1:5390";
const backend = process.env.ALGOLOOM_TEST_BACKEND || "http://127.0.0.1:5391";
const output = path.resolve(__dirname, "../../artifacts/flow-studio");
const sizes = [
  [320, 640],
  [375, 812],
  [390, 844],
  [430, 932],
  [768, 1024],
  [1024, 768],
  [1366, 768],
  [1440, 900],
  [1920, 1080],
];
const checks = [];
const pass = (name, details = {}) => {
  checks.push({ name, ...details });
  console.log("PASS " + name);
};
fs.mkdirSync(output, { recursive: true });
(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
    colorScheme: "dark",
  });
  await context.addInitScript(studioClient);
  let requests = 0,
    lastTrace = null;
  await context.route("**/health", async (route) => {
    const r = await fetch(backend + "/health");
    await route.fulfill({
      status: r.status,
      contentType: "application/json",
      body: await r.text(),
    });
  });
  await context.route("**/execute", async (route) => {
    requests++;
    await new Promise((resolve) => setTimeout(resolve, 120));
    const r = await fetch(backend + "/execute", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: route.request().postData(),
    });
    const body = await r.text();
    lastTrace = JSON.parse(body);
    await route.fulfill({
      status: r.status,
      contentType: "application/json",
      body,
    });
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  try {
    const start = Date.now();
    await page.goto(base + "/playground?language=javascript");
    await page.locator(".flow-studio").waitFor();
    await page
      .locator(".monaco-editor .view-lines")
      .first()
      .waitFor({ timeout: 60000 });
    const readyMs = Date.now() - start;
    await page.waitForFunction(
      () =>
        document.querySelector(".view-line") &&
        getComputedStyle(document.querySelector(".view-line")).fontSize ===
          "16px",
    );
    assert.match(
      await page.locator(".monaco-editor .view-lines").innerText(),
      /square/,
    );
    await page.evaluate(() => {
      window.__studioEditorNode = document.querySelector(".monaco-editor");
    });
    pass(
      "Authenticated editor loads, existing source is intact, existing account font preference is reused",
      { readyMs },
    );

    await page
      .locator(".studio-mode-switch")
      .getByRole("button", { name: "Focus", exact: true })
      .click();
    assert.equal(
      await page.locator(".studio-inspector-slot").isVisible(),
      false,
    );
    await page
      .locator(".studio-mode-switch")
      .getByRole("button", { name: "Visualize", exact: true })
      .click();
    await page.keyboard.press("Control+k");
    await page
      .getByRole("combobox", { name: "Search commands" })
      .fill("Switch to Learn Mode");
    await page.keyboard.press("Enter");
    await page.getByRole("dialog").waitFor({ state: "hidden" });
    assert.equal(
      await page
        .locator(".studio-mode-switch")
        .getByRole("button", { name: "Learn", exact: true })
        .getAttribute("aria-pressed"),
      "true",
    );
    await page
      .locator(".studio-mode-switch")
      .getByRole("button", { name: "Visualize", exact: true })
      .click();
    assert.equal(
      await page.evaluate(
        () =>
          window.__studioEditorNode ===
          document.querySelector(".monaco-editor"),
      ),
      true,
    );
    pass(
      "Focus / Visualize / Learn and keyboard command palette preserve the Monaco instance",
    );

    await page
      .getByRole("button", { name: "Toggle Explorer", exact: true })
      .click();
    const explorer = page.getByRole("separator", { name: "Resize Explorer" });
    await explorer.focus();
    await page.keyboard.press("ArrowRight");
    assert.equal(await explorer.getAttribute("aria-valuenow"), "236");
    const inspector = page.getByRole("separator", {
      name: "Resize Runtime Inspector",
    });
    const box = await inspector.boundingBox();
    await page.mouse.move(box.x, box.y + 70);
    await page.mouse.down();
    await page.mouse.move(box.x - 50, box.y + 70);
    await page.mouse.up();
    assert.equal(await inspector.getAttribute("aria-valuenow"), "410");
    const consoleHandle = page.getByRole("separator", {
      name: "Resize Console",
    });
    await consoleHandle.focus();
    await page.keyboard.press("ArrowUp");
    assert.equal(await consoleHandle.getAttribute("aria-valuenow"), "186");
    await page
      .getByRole("button", { name: "Close explorer", exact: true })
      .click();
    await page.reload();
    await page.locator(".monaco-editor .view-lines").waitFor();
    await page.evaluate(() => {
      window.__studioEditorNode = document.querySelector(".monaco-editor");
    });
    assert.equal(
      await page
        .getByRole("separator", { name: "Resize Runtime Inspector" })
        .getAttribute("aria-valuenow"),
      "410",
    );
    assert.equal(
      await page
        .getByRole("separator", { name: "Resize Console" })
        .getAttribute("aria-valuenow"),
      "186",
    );
    pass(
      "Pointer / keyboard resizing and account-scoped layout persistence work",
    );

    await page
      .getByRole("button", { name: "Run & Visualize", exact: true })
      .first()
      .click();
    await page
      .getByRole("button", { name: "Run & Visualize", exact: true })
      .first()
      .waitFor({ state: "visible" });
    await page.waitForFunction(
      () => !document.querySelector('button[aria-label="Final step"]').disabled,
    );
    assert.equal(requests, 1);
    assert.equal(lastTrace.status, "completed");
    assert.ok(lastTrace.outputLines.includes("total 14"));
    assert.equal(lastTrace.traceFrames.length, 30);
    assert.doesNotMatch(
      await page.locator(".studio-console-output pre").first().innerText(),
      /total 14/,
    );
    await page.getByRole("button", { name: "Next step", exact: true }).click();
    assert.ok((await page.locator(".current-execution-line").count()) > 0);
    await page.locator(".view-lines").click({ position: { x: 160, y: 30 } });
    await page.keyboard.press("F8");
    await page.waitForFunction(
      () =>
        document.querySelector('input[aria-label="Execution timeline"]')
          .value === "2",
    );
    await page.keyboard.press("Shift+F8");
    await page.waitForFunction(
      () =>
        document.querySelector('input[aria-label="Execution timeline"]')
          .value === "1",
    );
    await page.keyboard.press("Control+Shift+p");
    await page.getByRole("dialog").waitFor();
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Final step", exact: true }).click();
    await page.waitForFunction(() =>
      document
        .querySelector(".studio-console-output pre")
        ?.textContent.includes("total 14"),
    );
    assert.match(
      await page.locator(".studio-console-output pre").first().innerText(),
      /total 14/,
    );
    await page.screenshot({ path: path.join(output, "desktop-dark.png") });
    pass(
      "Real Square Accumulator run returns total 14, 30 trace frames, synchronized line and final output",
    );

    await page.getByRole("slider", { name: "Execution timeline" }).focus();
    await page.keyboard.press("Home");
    await page.getByRole("button", { name: "Next step", exact: true }).click();
    await page.getByRole("slider", { name: "Execution timeline" }).focus();
    await page.keyboard.press("Home");
    for (let i = 0; i < 6; i++) await page.keyboard.press("ArrowRight");
    await page.waitForFunction(
      () =>
        document.querySelector('input[aria-label="Execution timeline"]')
          .value === "6",
    );
    await page.getByRole("tab", { name: "Stack", exact: true }).click();
    assert.match(
      await page.locator(".studio-stack-frame.active summary").innerText(),
      /square/,
    );
    await page.screenshot({ path: path.join(output, "call-stack.png") });
    await page.getByRole("tab", { name: "Variables", exact: true }).click();
    assert.ok((await page.locator(".studio-variable").count()) > 0);
    await page.screenshot({ path: path.join(output, "variables.png") });
    await page.getByRole("tab", { name: "Memory", exact: true }).click();
    assert.match(
      await page.locator(".studio-inspector-body").innerText(),
      /Conceptual view/,
    );
    await page.getByRole("tab", { name: "Flow", exact: true }).click();
    assert.ok((await page.locator(".studio-story-list>button").count()) <= 9);
    await page
      .locator(".studio-mode-switch")
      .getByRole("button", { name: "Learn", exact: true })
      .click();
    await page.getByRole("tab", { name: "Learn", exact: true }).waitFor();
    assert.equal(
      await page
        .getByRole("slider", { name: "Execution timeline" })
        .inputValue(),
      "6",
    );
    await page.screenshot({ path: path.join(output, "learn-mode.png") });
    await page
      .locator(".studio-mode-switch")
      .getByRole("button", { name: "Focus", exact: true })
      .click();
    await page.screenshot({ path: path.join(output, "focus-mode.png") });
    await page
      .locator(".studio-mode-switch")
      .getByRole("button", { name: "Visualize", exact: true })
      .click();
    await page.getByLabel("Playback speed").selectOption("4");
    await page.getByRole("button", { name: "Play trace", exact: true }).click();
    await page.waitForTimeout(300);
    await page
      .getByRole("button", { name: "Pause playback", exact: true })
      .click();
    const paused = await page
      .getByRole("slider", { name: "Execution timeline" })
      .inputValue();
    await page.waitForTimeout(350);
    assert.equal(
      await page
        .getByRole("slider", { name: "Execution timeline" })
        .inputValue(),
      paused,
    );
    await page
      .getByRole("button", { name: "Restart playback", exact: true })
      .click();
    await page.waitForFunction(
      () =>
        document.querySelector('input[aria-label="Execution timeline"]')
          .value === "0",
    );
    assert.equal(
      await page
        .getByRole("slider", { name: "Execution timeline" })
        .inputValue(),
      "0",
    );
    pass(
      "Scrubbing, previous / next, restart, 4x playback, pause, variables, real call stack, flow and learning stay synchronized",
    );

    await page.getByRole("button", { name: "Switch to light theme" }).click();
    await page.screenshot({ path: path.join(output, "desktop-light.png") });
    await page.getByLabel("Theme preference").selectOption("system");
    await page.emulateMedia({ colorScheme: "dark" });
    await page.getByRole("button", { name: "Switch to light theme" }).waitFor();
    await page.emulateMedia({ colorScheme: "light" });
    await page.getByRole("button", { name: "Switch to dark theme" }).waitFor();
    assert.equal(
      await page.evaluate(
        () =>
          window.__studioEditorNode ===
          document.querySelector(".monaco-editor"),
      ),
      true,
    );
    const viewports = [];
    for (const theme of ["dark", "light"]) {
      await page.getByLabel("Theme preference").selectOption(theme);
      for (const [width, height] of sizes) {
        await page.setViewportSize({ width, height });
        await page.waitForTimeout(60);
        const metrics = await page.evaluate(() => ({
          width: innerWidth,
          scrollWidth: document.documentElement.scrollWidth,
          height: innerHeight,
          scrollHeight: document.documentElement.scrollHeight,
        }));
        assert.ok(metrics.scrollWidth <= width, JSON.stringify(metrics));
        assert.ok(metrics.scrollHeight <= height + 1, JSON.stringify(metrics));
        viewports.push({ theme, ...metrics });
      }
    }
    await page.setViewportSize({ width: 390, height: 844 });
    for (const view of ["Code", "Visualize", "Output", "Learn"]) {
      await page
        .locator(".studio-mobile-navigation")
        .getByRole("button", { name: view, exact: true })
        .click();
      assert.equal(
        await page.locator(".flow-studio").getAttribute("data-mobile-view"),
        view.toLowerCase(),
      );
    }
    await page
      .locator(".studio-mobile-navigation")
      .getByRole("button", { name: "Code", exact: true })
      .click();
    await page.screenshot({ path: path.join(output, "mobile-light.png") });
    await page.getByRole("button", { name: "Switch to dark theme" }).click();
    await page.screenshot({ path: path.join(output, "mobile-dark.png") });
    await page
      .locator(".studio-mobile-navigation")
      .getByRole("button", { name: "Visualize", exact: true })
      .click();
    await page.screenshot({ path: path.join(output, "mobile-inspector.png") });
    pass(
      "Both themes, system changes, all nine viewports and all four mobile views work without page overflow",
      { viewports },
    );

    await page.setViewportSize({ width: 1440, height: 900 });
    await page
      .locator(".studio-mode-switch")
      .getByRole("button", { name: "Visualize", exact: true })
      .click();
    await page
      .locator(".monaco-editor .view-lines")
      .click({ position: { x: 200, y: 40 } });
    await page.keyboard.press("Control+End");
    await page.keyboard.insertText("\n// Studio regression edit");
    await page
      .getByText(
        "Source changed. This trace belongs to the previous code. Run again to synchronize.",
      )
      .waitFor();
    assert.equal(
      await page
        .getByRole("button", { name: "Play trace", exact: true })
        .isDisabled(),
      true,
    );
    assert.equal(await page.locator(".current-execution-line").count(), 0);
    page.once("dialog", (dialog) => dialog.dismiss());
    await page.getByLabel("Programming language").selectOption("python");
    assert.equal(
      await page.getByLabel("Programming language").inputValue(),
      "javascript",
    );
    await page.keyboard.press("Control+s");
    await page.waitForFunction(() => window.__studioData.snippets.length === 1);
    assert.equal(
      await page.evaluate(() => window.__studioData.snippets[0].workspace_id),
      "33333333-3333-4333-8333-333333333333",
    );
    assert.match(
      await page.evaluate(() => window.__studioData.snippets[0].code),
      /Studio regression edit/,
    );
    await page
      .getByRole("button", { name: "Run & Visualize", exact: true })
      .first()
      .click();
    await page.waitForFunction(
      () => window.__studioData.execution_history.length === 1,
    );
    const ownership = await page.evaluate(() =>
      window.__studioQueries.filter((query) =>
        ["snippets", "execution_history", "workspaces"].includes(query.table),
      ),
    );
    assert.ok(
      ownership
        .filter((q) => q.method === "select")
        .every((q) => q.filters.some(([key]) => key === "user_id")),
    );
    pass(
      "Editing invalidates stale trace decorations; unsaved source is protected; saving resolves the owned workspace and persists history",
    );

    await page.locator(".view-lines").click({ position: { x: 180, y: 35 } });
    await page.keyboard.press("Control+End");
    await page.keyboard.insertText('\nconsole.log("snapshot", total);');
    await page.keyboard.press("Control+Enter");
    await page.waitForFunction(
      () => window.__studioData.execution_history.length === 2,
    );
    assert.match(
      await page.evaluate(
        () => window.__studioData.execution_history[1].snippet_code,
      ),
      /snapshot/,
    );
    assert.doesNotMatch(
      await page.evaluate(() => window.__studioData.snippets[0].code),
      /snapshot/,
    );
    await page.locator(".view-lines").click({ position: { x: 180, y: 35 } });
    await page.keyboard.press("Control+End");
    await page.keyboard.insertText("\n// Later saved source");
    await page.keyboard.press("Control+s");
    await page.waitForFunction(() =>
      window.__studioData.snippets[0].code.includes("Later saved source"),
    );
    await page.waitForFunction(
      () => !document.querySelector(".studio-unsaved-dot"),
    );
    await page
      .getByRole("button", { name: "Execution history", exact: true })
      .click();
    await page
      .locator(".studio-file-row.history")
      .filter({ hasText: "snapshot 14" })
      .click();
    await page.waitForFunction(
      () =>
        !document.querySelector(".view-lines")?.textContent.includes("Later"),
    );
    const restoredSource = (
      await page.locator(".view-lines").innerText()
    ).replaceAll("\u00a0", " ");
    assert.match(restoredSource, /snapshot/);
    assert.doesNotMatch(restoredSource, /Later saved source/);
    await page
      .getByRole("button", { name: "Close explorer", exact: true })
      .click();
    pass(
      "Editor run/save shortcuts use current source; history preserves the executed snapshot after later snippet edits",
    );

    await page
      .getByRole("button", { name: "Command palette", exact: true })
      .click();
    await page
      .getByRole("combobox", { name: "Search commands" })
      .fill("Open Standard Input");
    await page.keyboard.press("Enter");
    await page.getByLabel("Standard input · sent with the next run").fill("4");
    assert.equal(
      await page
        .getByLabel("Standard input · sent with the next run")
        .inputValue(),
      "4",
    );
    await page.keyboard.press("Control+k");
    await page
      .getByRole("combobox", { name: "Search commands" })
      .fill("not-a-command");
    assert.match(await page.getByRole("dialog").innerText(), /No matching/);
    await page.keyboard.press("Escape");
    assert.deepEqual(errors, []);
    pass(
      "Standard input and palette empty / Escape states work; no uncaught renderer errors",
    );
    fs.writeFileSync(
      path.join(output, "browser-results.json"),
      JSON.stringify(
        { base, backend, browser: browser.version(), checks, errors, requests },
        null,
        2,
      ),
    );
  } catch (error) {
    fs.writeFileSync(
      path.join(output, "browser-data.json"),
      JSON.stringify(
        await page.evaluate(() => ({
          data: window.__studioData,
          queries: window.__studioQueries,
        })),
        null,
        2,
      ),
    );
    await page
      .screenshot({ path: path.join(output, "browser-failure.png") })
      .catch(() => {});
    fs.writeFileSync(
      path.join(output, "browser-failure.txt"),
      String(error.stack) + "\n" + JSON.stringify(errors),
    );
    throw error;
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
