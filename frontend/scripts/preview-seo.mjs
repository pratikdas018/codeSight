// Local static-output verifier. Models cleanUrls and known files, not Vercel's network/WAF.
import http from "node:http";
import path from "node:path";
import { readFile, stat } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
const root = fileURLToPath(new URL("../dist/", import.meta.url));
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
};
http
  .createServer(async (req, res) => {
    try {
      const url = new URL(req.url, "http://localhost");
      let route = decodeURIComponent(url.pathname);
      if (route.includes("\\") || route.includes("\0")) {
        res.writeHead(400).end();
        return;
      }
      const relative = route === "/" ? "index.html" : route.slice(1);
      const file = path.resolve(
        root,
        relative + (path.extname(relative) ? "" : ".html"),
      );
      if (!file.startsWith(root) || route.startsWith("/.")) {
        res.writeHead(404).end();
        return;
      }
      let exists = await stat(file)
        .then((s) => s.isFile())
        .catch(() => false);
      if (route.endsWith("/") && route !== "/") {
        res.writeHead(308, { Location: route.slice(0, -1) + url.search }).end();
        return;
      }
      if (route.endsWith(".html") && exists) {
        res
          .writeHead(308, {
            Location: route === "/index.html" ? "/" : route.slice(0, -5),
          })
          .end();
        return;
      }
      const body = await readFile(exists ? file : path.join(root, "404.html"));
      const type = exists
        ? (types[path.extname(file)] ?? "application/octet-stream")
        : "text/html; charset=utf-8";
      const headers = { "Content-Type": type };
      if (
        !exists ||
        /^\/(admin|auth|home|playground|compiler|sql-lab|tools|data-structures|resources)(\/|$)/.test(
          route,
        ) ||
        url.searchParams.get("auth") === "1"
      )
        headers["X-Robots-Tag"] = "noindex, nofollow, noarchive";
      // Model Vercel's compressed text assets and immutable hashed-asset cache.
      if (route.startsWith("/assets/"))
        headers["Cache-Control"] = "public, max-age=31536000, immutable";
      if (
        /text\/|javascript|xml/.test(type) &&
        /gzip/.test(req.headers["accept-encoding"] ?? "")
      ) {
        headers["Content-Encoding"] = "gzip";
        headers.Vary = "Accept-Encoding";
        res.writeHead(exists ? 200 : 404, headers).end(gzipSync(body));
      } else res.writeHead(exists ? 200 : 404, headers).end(body);
    } catch {
      res.writeHead(500).end("Preview error");
    }
  })
  .listen(5192, "127.0.0.1", () =>
    console.log("SEO static preview: http://127.0.0.1:5192"),
  );
