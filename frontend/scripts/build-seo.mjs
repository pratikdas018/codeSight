import { createServer, loadEnv } from "vite";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
process.chdir(root);
// Packaged file:// Electron builds keep their relative-asset shell untouched.
if (process.env.VERCEL !== "1" && process.env.SEO_BUILD !== "1") {
  console.log(
    "SEO prerender skipped for the desktop build. Use build:web for web output.",
  );
  process.exit(0);
}
const env = { ...loadEnv("production", root, "VITE_"), ...process.env };
const server = await createServer({
  root,
  server: { middlewareMode: true },
  appType: "custom",
  mode: "production",
  optimizeDeps: { noDiscovery: true, include: [] },
});
const escape = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
try {
  const {
    publicPages,
    privatePaths,
    resolveMetadata,
    pageSchema,
    renderPublicPage,
    SITE_URL,
    GOOGLE_VERIFICATION,
  } = await server.ssrLoadModule("/src/seo/prerender.tsx");
  const dist = path.join(root, "dist");
  const shellFile = path.join(dist, ".vite/seo-shell.html");
  const template = await readFile(shellFile, "utf8").catch(() =>
    readFile(path.join(dist, "index.html"), "utf8"),
  );
  await writeFile(shellFile, template);
  const manifest = JSON.parse(
    await readFile(path.join(dist, ".vite/manifest.json"), "utf8"),
  );
  const cssFor = (key) => {
    const css = new Set(),
      seen = new Set();
    const visit = (k) => {
      if (seen.has(k)) return;
      seen.add(k);
      const entry = manifest[k];
      if (!entry) return;
      (entry.css ?? []).forEach((c) => css.add(c));
      (entry.imports ?? []).forEach(visit);
    };
    visit("index.html");
    visit(key);
    return [...css]
      .filter((css) => !template.includes(`/${css}`))
      .map((css) => `<link rel="stylesheet" href="/${css}">`)
      .join("\n");
  };
  function documentFor(route, body = "") {
    const metadata = resolveMetadata(route);
    const tags = [
      `<title>${escape(metadata.title)}</title>`,
      `<meta name="description" content="${escape(metadata.description)}">`,
      `<meta name="robots" content="${metadata.robots}">`,
      `<meta name="google-site-verification" content="${escape(env.VITE_GOOGLE_SITE_VERIFICATION?.trim() || GOOGLE_VERIFICATION)}">`,
      ...(env.VITE_BING_SITE_VERIFICATION
        ? [
            `<meta name="msvalidate.01" content="${escape(env.VITE_BING_SITE_VERIFICATION.trim())}">`,
          ]
        : []),
      `<meta property="og:type" content="website"><meta property="og:site_name" content="AlgoLoom"><meta property="og:locale" content="en_US">`,
      `<meta name="twitter:card" content="summary_large_image">`,
      ...["og", "twitter"].flatMap((prefix) =>
        ["title", "description", "image", "image:alt"].map(
          (key) =>
            `<meta ${prefix === "og" ? "property" : "name"}="${prefix}:${key}" content="${escape(key === "image" ? SITE_URL + "/og-image.png" : key === "image:alt" ? "AlgoLoom — understand code, visualize logic, build better software" : metadata[key])}">`,
        ),
      ),
      `<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:type" content="image/png">`,
      ...(metadata.canonical
        ? [
            `<link rel="canonical" href="${metadata.canonical}"><meta property="og:url" content="${metadata.canonical}">`,
          ]
        : []),
      ...(metadata.page
        ? [
            `<script type="application/ld+json" data-codesight-schema="true">${JSON.stringify(pageSchema(metadata.page)).replace(/</g, "\\u003c")}</script>`,
          ]
        : []),
      cssFor(
        route === "/"
          ? "src/pages/PublicLandingPage.tsx"
          : route === "/algorithms"
            ? "src/pages/platform/AlgorithmExplorerPage.tsx"
            : "src/seo/GuidePage.tsx",
      ),
    ].join("\n");
    return template
      .replace(/<title>[\s\S]*?<\/title>/g, "")
      .replace(
        /<meta\s+(?:name|property)="(?:description|robots|google-site-verification|msvalidate\.01|og:[^"]+|twitter:[^"]+)"[^>]*>/g,
        "",
      )
      .replace(/<link\s+rel="canonical"[^>]*>/g, "")
      .replace("</head>", tags + "\n</head>")
      .replace('<div id="root"></div>', `<div id="root">${body}</div>`);
  }
  for (const page of publicPages) {
    const file =
      page.path === "/" ? "index.html" : `${page.path.slice(1)}.html`;
    await mkdir(path.dirname(path.join(dist, file)), { recursive: true });
    await writeFile(
      path.join(dist, file),
      documentFor(page.path, renderPublicPage(page.path)),
    );
  }
  // One noindex shell per protected route: no user sessions or data are rendered.
  for (const route of privatePaths) {
    const file = path.join(dist, `${route.slice(1)}.html`);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, documentFor(route));
  }
  await writeFile(
    path.join(dist, "404.html"),
    documentFor("/404", renderPublicPage("/404")),
  );
  await writeFile(
    path.join(dist, "sitemap.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${publicPages.map((p) => `  <url><loc>${SITE_URL}${p.path}</loc></url>`).join("\n")}\n</urlset>\n`,
  );
  const exclusions =
    privatePaths
      .filter((p) => !p.startsWith("/admin/") && !p.startsWith("/auth/"))
      .map((p) => `Disallow: ${p}`)
      .join("\n") +
    "\nDisallow: /auth/\nDisallow: /*?auth=1\nDisallow: /*?*&auth=1";
  const group = (agents) =>
    `${agents.map((a) => `User-agent: ${a}`).join("\n")}\nAllow: /\n${exclusions}\n`;
  await writeFile(
    path.join(dist, "robots.txt"),
    `${group(["*"])}\n${group(["Googlebot", "Bingbot", "OAI-SearchBot"])}\n# Google-Extended permits non-Search grounding AND eligible model training.\n${group(["Google-Extended"])}\n# Training access is independent of ChatGPT search access.\nUser-agent: GPTBot\nDisallow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`,
  );
  await writeFile(
    path.join(dist, "llms.txt"),
    `# AlgoLoom\n\n> Open-source programming education through code traces, algorithm visualization, data structure models, and developer tools.\n\nJavaScript, Python, C, C++, and Java execution requires sign-in and a runtime backend. Algorithm Lab and the following guides are public. SQL Lab, Compiler, and Resources module shells are not finished standalone products; working code execution is in Playground.\n\n## Public guides\n${publicPages
      .filter(
        (p) =>
          p.path === "/" ||
          p.path === "/algorithms" ||
          p.path.split("/").length <= 3,
      )
      .map((p) => `- [${p.heading}](${SITE_URL}${p.path}): ${p.description}`)
      .join(
        "\n",
      )}\n\n## Source\n- [GitHub](https://github.com/pratikdas018/codeSight)\n\nThis optional index is informational, not an indexing or ranking protocol.\n`,
  );
  console.log(
    `Prerendered ${publicPages.length} public pages, ${privatePaths.length} private noindex shells, and a 404. Generated sitemap, robots.txt, and llms.txt.`,
  );
} finally {
  await server.close();
}
