import test from "node:test";
import assert from "node:assert/strict";
import {
  publicPages,
  publicPageByPath,
  privatePaths,
  resolveMetadata,
  pageSchema,
  SITE_URL,
} from "../src/seo/catalog";
import { parsePlaygroundLink } from "../src/config/playgroundLinks";

test("public routes have unique, self-canonical metadata and substantive teaching content", () => {
  for (const key of ["path", "title", "description"] as const)
    assert.equal(
      new Set(publicPages.map((p) => p[key])).size,
      publicPages.length,
      key,
    );
  for (const page of publicPages) {
    const m = resolveMetadata(page.path, "?utm_source=test");
    assert.equal(m.canonical, SITE_URL + page.path);
    assert.match(m.robots, /^index,/);
    assert.ok(!/[?#]/.test(page.path));
    if (page.path.startsWith("/learn")) {
      assert.ok(page.sections.length >= 3);
      assert.ok(page.sections.every((s) => s.text.length > 15));
    }
    for (const link of page.related ?? [])
      assert.ok(
        publicPageByPath.has(link),
        `${page.path} links to unknown ${link}`,
      );
    if (page.action) {
      const path = new URL(page.action.href, SITE_URL).pathname;
      assert.ok(privatePaths.includes(path) || publicPageByPath.has(path));
    }
  }
});
test("private, authentication, and unknown routes never inherit homepage metadata", () => {
  for (const path of [
    ...privatePaths,
    "/admin/new",
    "/not-real",
    "/learn/missing",
  ]) {
    assert.match(resolveMetadata(path).robots, /^noindex,/);
    assert.equal(resolveMetadata(path).canonical, null);
    assert.equal(resolveMetadata(path).page, undefined);
  }
  assert.match(
    resolveMetadata("/", "?auth=1&next=%2Fplayground").robots,
    /^noindex,/,
  );
  assert.equal(resolveMetadata("/learn/").canonical, SITE_URL + "/learn");
});
test("structured data identifies actual software and breadcrumbs without fabricated ratings", () => {
  for (const p of publicPages) {
    const schema = JSON.parse(JSON.stringify(pageSchema(p)));
    assert.equal(schema["@context"], "https://schema.org");
    assert.ok(
      schema["@graph"].some((n: any) => n["@type"] === "WebApplication"),
    );
    const page = schema["@graph"].find((n: any) => n["@type"] === "WebPage");
    assert.equal(page.url, SITE_URL + p.path);
    const breadcrumbs = schema["@graph"].find(
      (n: any) => n["@type"] === "BreadcrumbList",
    );
    if (p.path !== "/")
      breadcrumbs.itemListElement.forEach((item: any, i: number) => {
        assert.equal(item.position, i + 1);
        assert.ok(publicPageByPath.has(new URL(item.item).pathname));
      });
    assert.doesNotMatch(
      JSON.stringify(schema),
      /aggregateRating|reviewCount|price|datePublished/,
    );
  }
});

test("homepage identifies AlgoLoom, its source, and a documented domain fallback", () => {
  const graph = pageSchema(publicPageByPath.get("/")!)["@graph"] as Record<string, unknown>[];
  const website = graph.find((node) => node["@type"] === "WebSite")!;
  const app = graph.find((node) => node["@type"] === "WebApplication")!;
  const creator = graph.find((node) => node["@type"] === "Person")!;
  assert.equal(website.name, "AlgoLoom");
  assert.equal(website.url, SITE_URL + "/");
  assert.equal(website.alternateName, "algoloom-code.vercel.app");
  assert.equal(app.name, "AlgoLoom");
  assert.equal(app.sameAs, "https://github.com/pratikdas018/codeSight");
  assert.equal(creator.name, "Pratik Chandra Das");
  assert.ok((creator.sameAs as string[]).includes("https://pratik-web.vercel.app/"));
  assert.equal(publicPageByPath.get("/about")?.heading, "About AlgoLoom");
});

test("reported crawled pages include distinct explanations, examples, and valid related routes", () => {
  const affected = [
    "/learn/tools/regex", "/learn/data-structures/hash-map",
    "/learn/data-structures/stack", "/learn/data-structures/bst",
    "/learn/algorithms/linear-search", "/learn/developer-tools",
    "/learn/examples", "/learn/algorithms/exponential-search",
    "/learn/algorithms/binary-search", "/learn/algorithms/max-window",
  ];
  for (const path of affected) {
    const page = publicPageByPath.get(path)!;
    assert.ok(page, path);
    assert.match(resolveMetadata(path).robots, /^index,/);
    assert.ok(page.sections.some((section) => /example|worked|choose the tool|inspect both|recursion: factorial/i.test(section.heading)), path);
    assert.ok(page.sections.some((section) => section.code || section.table || section.items?.length), path);
    for (const related of page.related ?? []) assert.ok(publicPageByPath.has(related), `${path} → ${related}`);
  }
});

test("reported discovered algorithm guides have specific worked examples and a public route from the learning hub", () => {
  assert.ok(publicPageByPath.get("/learn")!.related!.includes("/algorithms"));
  for (const id of ["bubble-sort", "fibonacci", "graph-dfs", "insertion-sort", "jump-search", "knapsack", "lcs", "merge-sort", "n-queens"]) {
    const page = publicPageByPath.get(`/learn/algorithms/${id}`)!;
    assert.ok(page.sections.some((s) => s.heading.startsWith("Worked example")), id);
    assert.equal(page.action?.href, `/algorithms?algorithm=${id}`);
    for (const section of page.sections) for (const link of section.links ?? []) {
      if (link.href.startsWith("/playground?")) {
        const parsed = parsePlaygroundLink(new URL(link.href, SITE_URL).search);
        assert.equal(parsed.labExample?.source, section.code, id);
      }
    }
  }
});
