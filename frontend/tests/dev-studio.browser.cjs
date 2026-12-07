const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path");
const { chromium } = require(
  process.env.ALGOLOOM_PLAYWRIGHT_PATH || "playwright-core",
);
const { studioClient } = require("./fixtures/studio-client.cjs");
const out = path.resolve(__dirname, "../../artifacts/dev-studio");
fs.mkdirSync(out, { recursive: true });
const checks = [],
  errors = [];
const pass = (name) => {
  checks.push(name);
  console.log("PASS", name);
};
(async () => {
  const b = await chromium.launch(),
    c = await b.newContext({
      viewport: { width: 1440, height: 900 },
      reducedMotion: "reduce",
      permissions: ["clipboard-read", "clipboard-write"],
    });
  await c.addInitScript(studioClient);
  const p = await c.newPage();
  p.on("pageerror", (e) => errors.push(e.message));
  const tool = async (name) => {
    await p
      .locator(".dev-tool-links")
      .getByRole("button", { name, exact: true })
      .click();
    await p.waitForFunction(
      (n) =>
        document
          .querySelector(".dev-tool-links [aria-current=page]")
          ?.getAttribute("aria-label") === n,
      name,
    );
  };
  const live = () => p.locator(".dev-tool-scroll > div:not([hidden])");
  try {
    await p.goto(
      (process.env.ALGOLOOM_TEST_URL || "http://127.0.0.1:5180") +
        "/tools?tool=big-o",
    );
    await p.locator(".dev-chart").waitFor();
    await p.getByLabel("Maximum input size").fill("1000000");
    await p.getByRole("button", { name: "Apply size", exact: true }).click();
    await p.getByLabel("Growth simulation position").fill("100");
    assert.match(await live().innerText(), /301,029/);
    await p.getByLabel("Growth scale").selectOption("linear");
    assert.equal(
      await p
        .locator(".dev-chart path")
        .evaluateAll((ns) =>
          ns.every((n) => !/(?:NaN|Infinity)/.test(n.getAttribute("d"))),
        ),
      true,
    );
    await p.getByLabel("Maximum input size").fill("0");
    await p.getByRole("button", { name: "Apply size", exact: true }).click();
    await p.getByRole("alert").waitFor();
    await p.getByRole("button", { name: "64", exact: true }).click();
    await p.getByLabel("Growth scale").selectOption("log");
    await p
      .getByRole("button", { name: "Play growth simulation", exact: true })
      .click();
    await p.waitForFunction(
      () =>
        +document.querySelector('[aria-label="Growth simulation position"]')
          .value > 0,
    );
    await p
      .getByRole("button", { name: "Pause growth simulation", exact: true })
      .click();
    pass(
      "Growth log/linear scales, large finite chart coordinates, validation and playback",
    );
    await tool("Regex Studio");
    await p.waitForFunction(() =>
      document
        .querySelector(".dev-regex-editor [role=status]")
        ?.textContent.includes("Ready"),
    );
    await p
      .getByLabel("Regular expression", { exact: true })
      .fill("(?<word>hello)(@)?");
    await p.getByLabel("Regex flags", { exact: true }).fill("dg");
    await p.getByLabel("Test text", { exact: true }).fill("hello hello@");
    await p.waitForFunction(
      () => document.querySelectorAll(".dev-match").length === 2,
    );
    await p
      .getByRole("button", { name: "Match 2 at offset 6", exact: true })
      .click();
    assert.match(await live().locator(".dev-inspector").innerText(), /word/);
    await p.getByLabel("Replacement template").fill("$<word>!");
    await p.waitForFunction(
      () =>
        document.querySelector(".dev-replacement-output")?.textContent ===
        "hello! hello!",
    );
    await p.getByLabel("Regex flags", { exact: true }).fill("gg");
    await live().getByRole("alert").waitFor();
    await p.getByLabel("Regex flags", { exact: true }).fill("gu");
    await p.getByLabel("Regular expression", { exact: true }).fill("(?:)");
    await p.getByLabel("Test text", { exact: true }).fill("😀a");
    await p.waitForFunction(
      () => document.querySelectorAll(".dev-match").length === 3,
    );
    pass(
      "Regex capture inspection, replacement, invalid flags and Unicode empty matches",
    );
    await p.getByLabel("Regex flags", { exact: true }).fill("g");
    await p.getByLabel("Regular expression", { exact: true }).fill("(a+)+$");
    await p
      .getByLabel("Test text", { exact: true })
      .fill("a".repeat(100) + "!");
    await live().getByRole("alert").filter({ hasText: "750 ms" }).waitFor();
    await p.getByRole("button", { name: "Re-evaluate", exact: true }).click();
    await p.getByRole("button", { name: "Cancel", exact: true }).click();
    await p.waitForFunction(() =>
      document
        .querySelector(".dev-regex-editor [role=status]")
        ?.textContent.includes("Cancelled"),
    );
    await p.getByLabel("Regular expression", { exact: true }).fill("a+");
    await p.waitForFunction(() =>
      document
        .querySelector(".dev-regex-editor [role=status]")
        ?.textContent.includes("Ready"),
    );
    assert.equal(await p.locator(".dev-match").count(), 1);
    pass(
      "Catastrophic pattern times out; cancellation and subsequent evaluation recover",
    );
    await p.getByRole("button", { name: "Reset example", exact: true }).click();
    await tool("Bitwise Lab");
    await p.getByLabel("Input A", { exact: true }).fill("-1");
    await p.getByRole("button", { name: "Right shift", exact: true }).click();
    await p.getByLabel("Bit interpretation").selectOption("signed");
    assert.equal(
      await live().locator(".dev-conversions code").first().textContent(),
      "-1",
    );
    await p.getByLabel("Bit interpretation").selectOption("unsigned");
    assert.equal(
      await live().locator(".dev-conversions code").first().textContent(),
      "127",
    );
    await p
      .getByRole("button", { name: "Input A bit 0: 1, toggle", exact: true })
      .click();
    assert.equal(
      await p.getByLabel("Input A", { exact: true }).inputValue(),
      "254",
    );
    await p.getByLabel("Shift positions").fill("9");
    await live().getByRole("alert").waitFor();
    await p
      .getByRole("button", { name: "Reset register", exact: true })
      .click();
    await p.getByRole("button", { name: "XOR", exact: true }).click();
    await p
      .getByRole("button", { name: "Set truth row 1 1", exact: true })
      .click();
    assert.equal(
      await p
        .getByRole("button", { name: "Result bit 0: 0, inspect", exact: true })
        .count(),
      1,
    );
    await p.getByLabel("Input A", { exact: true }).fill("0xff");
    await p.getByLabel("Input B", { exact: true }).fill("0x0f");
    assert.equal(
      await live().locator(".dev-conversions code").first().textContent(),
      "240",
    );
    await live()
      .getByRole("button", { name: "Copy to clipboard", exact: true })
      .first()
      .click();
    assert.equal(await p.evaluate(() => navigator.clipboard.readText()), "240");
    pass(
      "Fixed-width signed shifts, editable cells, truth table, conversions, validation and copy",
    );
    await tool("Code Analyzer");
    await p.getByLabel("Analysis example").selectOption("Two Sum");
    assert.match(
      await live().locator(".dev-estimates").innerText(),
      /O\(n\^2\)/,
    );
    await live().locator(".dev-evidence-list button").first().click();
    assert.equal(
      await p
        .getByLabel("JavaScript source")
        .evaluate((e) =>
          e.value.slice(e.selectionStart, e.selectionEnd).startsWith("  for"),
        ),
      true,
    );
    await p.getByLabel("JavaScript source").fill("const retained = 42;");
    assert.match(await live().locator(".dev-estimates").innerText(), /O\(1\)/);
    await tool("Bitwise Lab");
    assert.equal(
      await p.getByLabel("Input A", { exact: true }).inputValue(),
      "0xff",
    );
    await p.getByLabel("Theme preference").selectOption("light");
    assert.equal(
      await p.getByLabel("Input A", { exact: true }).inputValue(),
      "0xff",
    );
    await tool("Code Analyzer");
    assert.equal(
      await p.getByLabel("JavaScript source").inputValue(),
      "const retained = 42;",
    );
    await p
      .getByRole("button", { name: "Explore this growth model", exact: false })
      .click();
    await p.waitForURL(/tool=big-o/);
    await p
      .getByRole("heading", {
        name: "Small input. Big difference.",
        exact: true,
      })
      .waitFor();
    assert.equal(
      await live().locator(".dev-chips button[aria-pressed=true]").count(),
      1,
    );
    pass(
      "Analysis evidence, state preservation across tools/themes and growth integration",
    );
    await p
      .getByRole("button", { name: "Favorite Big-O Explorer", exact: true })
      .click();
    await p.keyboard.press("Control+k");
    assert.equal(
      await p
        .getByLabel("Search tools")
        .evaluate((e) => e === document.activeElement),
      true,
    );
    await p.getByLabel("Search tools").fill("regex");
    assert.equal(await p.locator(".dev-tool-links>div").count(), 1);
    await p.getByLabel("Search tools").fill("");
    await p
      .getByRole("button", { name: "Enter focus mode", exact: true })
      .click();
    assert.equal(await p.locator(".dev-navigation").isVisible(), false);
    await p.keyboard.press("Escape");
    await p
      .getByRole("button", { name: "Hide inspectors", exact: true })
      .click();
    assert.equal(await live().locator(".dev-inspector").isVisible(), false);
    await p
      .getByRole("button", { name: "Show inspectors", exact: true })
      .click();
    await p.getByLabel("Theme preference").selectOption("system");
    await p.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
    await p.waitForFunction(
      () => document.documentElement.dataset.algoloomTheme === "dark",
    );
    pass("Search shortcut, favorite, focus, inspector toggle and system theme");
    for (const [w, h] of [
      [320, 640],
      [375, 812],
      [390, 844],
      [430, 932],
      [768, 1024],
      [1024, 768],
      [1366, 768],
      [1440, 900],
      [1920, 1080],
    ])
      for (const theme of ["dark", "light"]) {
        await p.setViewportSize({ width: w, height: h });
        await p.getByLabel("Theme preference").selectOption(theme);
        for (const [id, name] of [
          ["big-o", "Big-O Explorer"],
          ["regex", "Regex Studio"],
          ["bits", "Bitwise Lab"],
          ["complexity", "Code Analyzer"],
        ]) {
          await tool(name);
          assert.equal(
            await p.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth,
            ),
            true,
            `${w} ${theme} ${id} page overflow`,
          );
          assert.equal(
            await live().evaluate((e) => e.scrollWidth <= e.clientWidth + 1),
            true,
            `${w} ${theme} ${id} workspace overflow`,
          );
          if (w <= 900) {
            await p
              .getByRole("button", { name: "Inspector", exact: true })
              .click();
            assert.equal(
              await live().locator(".dev-inspector").isVisible(),
              true,
            );
            await p
              .getByRole("button", { name: "Workspace", exact: true })
              .click();
          }
          if ([390, 1440].includes(w))
            await p.screenshot({
              path: path.join(out, `${id}-${w}-${theme}.png`),
            });
        }
      }
    pass(
      "72 responsive tool/theme cases across nine viewports; mobile inspector panels",
    );
    await p.setViewportSize({ width: 1440, height: 900 });
    await tool("Code Analyzer");
    await p.getByLabel("JavaScript source").fill("const localDraft = 23;");
    await p
      .getByRole("button", { name: "Open draft in Playground", exact: false })
      .click();
    await p.waitForURL(/devDraft=/);
    assert.ok(!p.url().includes("localDraft"));
    await p.locator(".monaco-editor .view-lines").first().waitFor();
    await p.waitForFunction(() =>
      [...document.querySelectorAll(".view-lines")].some((e) =>
        e.textContent.includes("localDraft"),
      ),
    );
    pass(
      "Same-tab Playground draft handoff loads source without placing code in URL",
    );
    assert.deepEqual(errors, []);
    fs.writeFileSync(
      path.join(out, "browser-results.json"),
      JSON.stringify({ checks, errors }, null, 2),
    );
  } catch (e) {
    await p.screenshot({ path: path.join(out, "failure.png") });
    throw e;
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
