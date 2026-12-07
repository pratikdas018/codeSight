const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { pathToFileURL } = require("node:url");
const { _electron: electron } = require(
  process.env.ALGOLOOM_PLAYWRIGHT_PATH || "playwright-core",
);
const { studioClient } = require("./fixtures/studio-client.cjs");
(async () => {
  const profile = fs.mkdtempSync(
      path.join(os.tmpdir(), "algoloom-dev-studio-"),
    ),
    env = { ...process.env, ALGOLOOM_ELECTRON_QA_PROFILE: profile };
  delete env.ELECTRON_RUN_AS_NODE;
  const app = await electron.launch({
    executablePath: require("electron"),
    args: [path.resolve(__dirname, "fixtures/electron-main.cjs")],
    env,
  });
  const checks = [],
    errors = [];
  try {
    const p = await app.firstWindow();
    p.on("pageerror", (e) => errors.push(e.message));
    await p.addInitScript(studioClient);
    await p.emulateMedia({ reducedMotion: "reduce" });
    const entry = pathToFileURL(
      path.resolve(
        __dirname,
        "../../artifacts/dev-studio/desktop-build/index.html",
      ),
    ).href;
    await app.evaluate(
      async (_, url) => global.__qaWindow.loadURL(url + "#/tools?tool=regex"),
      entry,
    );
    await p.getByLabel("Regular expression", { exact: true }).waitFor();
    await p.waitForFunction(() =>
      document
        .querySelector(".dev-regex-editor [role=status]")
        ?.textContent.includes("Ready"),
    );
    assert.equal(await p.locator(".dev-match").count(), 2);
    checks.push(
      "Packaged file:// module worker evaluates regex with real sandboxed preload",
    );
    await p.getByLabel("Regular expression", { exact: true }).fill("(a+)+$");
    await p
      .getByLabel("Test text", { exact: true })
      .fill("a".repeat(100) + "!");
    await p.getByRole("alert").filter({ hasText: "750 ms" }).waitFor();
    checks.push("Regex timeout terminates worker in native renderer");
    await p
      .locator(".dev-tool-links")
      .getByRole("button", { name: "Bitwise Lab", exact: true })
      .click();
    await p.getByLabel("Input A", { exact: true }).fill("255");
    assert.equal(
      await p.locator(".dev-conversions code").first().textContent(),
      "254",
    );
    await p.getByLabel("Theme preference").selectOption("light");
    assert.equal(
      await p.getByLabel("Input A", { exact: true }).inputValue(),
      "255",
    );
    checks.push("Bit calculation and global theme preserve input");
    await p
      .locator(".dev-tool-links")
      .getByRole("button", { name: "Code Analyzer", exact: true })
      .click();
    await p.getByLabel("JavaScript source").fill("const nativeDraft = 17;");
    await p
      .getByRole("button", { name: "Open draft in Playground", exact: false })
      .click();
    await p.waitForFunction(() =>
      [...document.querySelectorAll(".view-lines")].some((e) =>
        e.textContent.includes("nativeDraft"),
      ),
    );
    assert.equal(
      await app.evaluate(() => global.__qaWindow.isVisible()),
      false,
    );
    assert.equal(
      await p.evaluate(() => window.electronAPI.env.isElectron),
      true,
    );
    checks.push(
      "Native hash-route handoff opens source in real Monaco editor without execution",
    );
    assert.deepEqual(errors, []);
    fs.writeFileSync(
      path.resolve(
        __dirname,
        "../../artifacts/dev-studio/electron-results.json",
      ),
      JSON.stringify({ checks, errors }, null, 2),
    );
    console.log(checks);
  } finally {
    await app.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
