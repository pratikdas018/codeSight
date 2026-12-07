const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const { chromium } = require(
  process.env.ALGOLOOM_PLAYWRIGHT_PATH || "playwright-core",
);
const AxeBuilder = require(
  process.env.ALGOLOOM_AXE_PATH || "@axe-core/playwright",
).default;
const { studioClient } = require("./fixtures/studio-client.cjs");
(async () => {
  const b = await chromium.launch(),
    c = await b.newContext({ reducedMotion: "reduce" });
  await c.addInitScript(studioClient);
  const p = await c.newPage(),
    results = [];
  try {
    await p.goto(
      (process.env.ALGOLOOM_TEST_URL || "http://127.0.0.1:5180") + "/tools",
    );
    for (const width of [390, 1440])
      for (const theme of ["dark", "light"])
        for (const [id, name] of [
          ["big-o", "Big-O Explorer"],
          ["regex", "Regex Studio"],
          ["bits", "Bitwise Lab"],
          ["complexity", "Code Analyzer"],
        ]) {
          await p.setViewportSize({ width, height: 900 });
          await p.getByLabel("Theme preference").selectOption(theme);
          await p
            .locator(".dev-tool-links")
            .getByRole("button", { name, exact: true })
            .click();
          await p.waitForTimeout(250);
          const result = await new AxeBuilder({ page: p })
            .include(".dev-studio")
            .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
            .analyze();
          results.push({ width, theme, id, violations: result.violations });
          if (width === 390) {
            await p
              .getByRole("button", { name: "Inspector", exact: true })
              .click();
            const inspected = await new AxeBuilder({ page: p })
              .include(".dev-studio")
              .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
              .analyze();
            results.push({
              width,
              theme,
              id: `${id}-inspector`,
              violations: inspected.violations,
            });
            await p
              .getByRole("button", { name: "Workspace", exact: true })
              .click();
          }
          console.log(
            width,
            theme,
            id,
            result.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
          );
        }
    fs.writeFileSync(
      path.resolve(
        __dirname,
        "../../artifacts/dev-studio/quality-results.json",
      ),
      JSON.stringify(results, null, 2),
    );
    assert.equal(results.flatMap((r) => r.violations).length, 0);
    assert.equal(
      await p
        .locator(".dev-tool")
        .first()
        .evaluate((e) => getComputedStyle(e).animationName),
      "none",
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
