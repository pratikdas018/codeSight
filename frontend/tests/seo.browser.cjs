const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require(
  process.env.ALGOLOOM_PLAYWRIGHT_PATH || "playwright-core",
);
const base = process.env.ALGOLOOM_TEST_URL || "http://127.0.0.1:5192";
const site = "https://algoloom-code.vercel.app";
const artifacts = path.resolve(__dirname, "../../artifacts/seo");
fs.mkdirSync(artifacts, { recursive: true });

(async () => {
  const sitemap = await fetch(base + "/sitemap.xml");
  assert.equal(sitemap.status, 200);
  assert.match(sitemap.headers.get("content-type"), /xml/);
  const routes = [...(await sitemap.text()).matchAll(/<loc>(.*?)<\/loc>/g)].map(
    (m) => new URL(m[1]).pathname,
  );
  const robotsResponse = await fetch(base + "/robots.txt");
  assert.equal(robotsResponse.status, 200);
  assert.match(robotsResponse.headers.get("content-type"), /text\/plain/);
  const robots = await robotsResponse.text();
  assert.ok(robots.includes("Sitemap: " + site + "/sitemap.xml"));
  for (const agent of [
    "Googlebot",
    "Bingbot",
    "OAI-SearchBot",
    "Google-Extended",
  ]) {
    const group = robots
      .split(/\n\s*\n/)
      .find((group) => group.includes("User-agent: " + agent + "\n"));
    assert.ok(group, agent);
    assert.match(group, /^Allow: \/$/m, agent);
    for (const privatePath of ["/admin", "/auth/", "/playground", "/tools"])
      assert.ok(
        group.includes("Disallow: " + privatePath),
        agent + privatePath,
      );
  }
  assert.match(robots, /User-agent: GPTBot\nDisallow: \/\n/);
  const llms = await fetch(base + "/llms.txt");
  assert.equal(llms.status, 200);
  assert.match(await llms.text(), /not an indexing or ranking protocol/);
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 1000 },
    });
    // Public-page tests have no credentials and make no production account requests.
    await context.route(/supabase\.(co|in)/, (route) => route.abort());
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const titles = new Set();
    const descriptions = new Set();
    for (const route of routes) {
      const response = await page.goto(base + route);
      assert.equal(response.status(), 200, route);
      const html = await response.text();
      assert.match(html, /<h1[ >]/, route);
      assert.doesNotMatch(html, /<div id="root"><\/div>/, route);
      assert.match(html, /application\/ld\+json/, route);
      assert.ok(
        html.includes(`href="${site + route}"`),
        `static canonical ${route}`,
      );
      await page.waitForFunction(
        () =>
          document.querySelector("h1") &&
          !document.querySelector("h1").textContent.includes("Opening guide"),
      );
      await page.waitForFunction(
        (url) => document.querySelector('link[rel="canonical"]')?.href === url,
        site + route,
      );
      const info = await page.evaluate(() => ({
        title: document.title,
        description: document.querySelector('meta[name="description"]').content,
        h1: document.querySelectorAll("h1").length,
        robots: document.querySelector('meta[name="robots"]').content,
        schemas: [
          ...document.querySelectorAll('script[type="application/ld+json"]'),
        ].map((s) => JSON.parse(s.textContent)),
        overflow: document.documentElement.scrollWidth > innerWidth + 1,
      }));
      assert.equal(info.h1, 1, route);
      assert.equal(info.overflow, false, route);
      assert.match(info.robots, /^index,/);
      assert.equal(info.schemas.length, 1, route);
      if (route === "/") {
        const website = info.schemas[0]["@graph"].find((node) => node["@type"] === "WebSite");
        assert.equal(website.name, "AlgoLoom");
        assert.equal(website.alternateName, "algoloom-code.vercel.app");
        assert.equal(await page.locator('meta[property="og:site_name"]').getAttribute("content"), "AlgoLoom");
        const icon = await page.locator('link[rel="icon"]').getAttribute("href");
        const favicon = await context.request.get(base + icon);
        assert.equal(favicon.status(), 200);
        assert.match(favicon.headers()["content-type"], /image\/svg\+xml/);
      }
      assert.ok(!titles.has(info.title), route);
      titles.add(info.title);
      assert.ok(!descriptions.has(info.description), route);
      descriptions.add(info.description);
      const internal = await page
        .locator('a[href^="/"]')
        .evaluateAll((links) => [
          ...new Set(links.map((a) => new URL(a.href).pathname)),
        ]);
      for (const link of internal) {
        const r = await context.request.get(base + link);
        assert.equal(r.status(), 200, `${route} → ${link}`);
      }
    }
    for (const width of [390, 768, 1440])
      for (const theme of ["light", "dark"]) {
        await page.setViewportSize({ width, height: 1000 });
        await page.evaluate(
          (theme) => localStorage.setItem("algoloom-theme", theme),
          theme,
        );
        for (const route of [
          "/",
          "/learn",
          "/learn/tools/regex",
          "/about",
          "/learn/javascript",
          "/learn/python",
          "/learn/algorithms/binary-search",
          "/algorithms",
        ]) {
          await page.goto(base + route);
          await page.waitForFunction(
            (theme) => document.documentElement.dataset.algoloomTheme === theme,
            theme,
          );
          await page.waitForTimeout(250);
          assert.equal(
            await page.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth + 1,
            ),
            true,
            `${width} ${theme} ${route}`,
          );
          if (route === "/learn/tools/regex")
            await page.screenshot({
              path: path.join(artifacts, `guide-${width}-${theme}.png`),
              fullPage: true,
            });
        }
      }
    for (const route of ["/tools", "/playground", "/admin/users", "/sql-lab"]) {
      const response = await page.goto(base + route);
      const html = await response.text();
      assert.match(html, /content="noindex,nofollow,noarchive"/);
      assert.match(response.headers()["x-robots-tag"], /noindex/);
      await page.waitForTimeout(350);
      assert.match(
        await page.locator('meta[name="robots"]').getAttribute("content"),
        route.startsWith("/admin") && new URL(page.url()).pathname === "/"
          ? /^index,/
          : /^noindex,/,
      );
      assert.equal(
        await page.locator(".monaco-editor,.dev-studio,.admin-layout").count(),
        0,
      );
    }
    const missing = await page.goto(base + "/learn/this-does-not-exist");
    assert.equal(missing.status(), 404);
    await page
      .getByRole("heading", { name: "This page does not exist." })
      .waitFor();
    assert.match(
      await page.locator('meta[name="robots"]').getAttribute("content"),
      /noindex/,
    );
    const noJs = await browser.newContext({ javaScriptEnabled: false });
    const staticPage = await noJs.newPage();
    for (const route of ["/", "/algorithms", "/learn/tools/regex"]) {
      await staticPage.goto(base + route);
      assert.equal(await staticPage.locator("h1").count(), 1);
      assert.ok((await staticPage.locator("body").innerText()).length > 1000);
    }
    await noJs.close();
    const image = await context.request.get(base + "/og-image.png");
    assert.equal(image.status(), 200);
    assert.match(image.headers()["content-type"], /image\/png/);
    assert.deepEqual(errors, []);
    console.log(
      `PASS ${routes.length} initial/rendered public pages, metadata, schema, internal links, 48 responsive/theme cases, private screens, no-JS content, social image, and 404.`,
    );
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
