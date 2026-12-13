# AlgoLoom search discovery and deployment

For the current branded search, content, and Search Console monitoring plan, see [seo-growth.md](seo-growth.md).

Canonical origin: **https://algoloom-code.vercel.app**. The original SEO implementation was developed on `feature/seo-aeo-geo-optimization` before PR #9 merged into master. Advanced ranking work is documented in [seo-growth.md](seo-growth.md). No deployment or search submission occurs during the build.

## Baseline audit

Production `/`, `/algorithms`, `/tools`, and an invented URL returned HTTP 200, the same homepage title, and an empty React root. Robots and sitemap files returned HTTP 200 with appropriate text/plain and application/xml types; the sitemap contained only `/`. Most workspaces require authentication. Compiler, SQL Lab, and Resources are unfinished module foundations. Blog and individual article routes did not exist. The Search Console live-test screenshot shows eligibility, not inclusion in the index.

## Public routes and architecture

`frontend/src/seo/catalog.ts` is the source of truth for public paths, metadata, structured data, and teaching content. It reuses the existing lab catalog and reviewed JavaScript examples. The build generates **39 public pages**:

- `/`: the actual landing page, with factual product questions and answers.
- `/algorithms`: the actual interactive Algorithm Lab, plus crawlable topic-guide links.
- `/learn`: the learning directory.
- `/learn/playground`, `/learn/compiler`, `/learn/data-structures`, `/learn/developer-tools`, `/learn/examples`.
- `/learn/tools/big-o`, `/learn/tools/regex`, `/learn/tools/bitwise`, `/learn/tools/code-analyzer`.
- `/learn/algorithms/:id`: 19 existing algorithm topics.
- `/learn/data-structures/:id`: eight existing structure topics.

The build renders the **same React components shown to visitors** with react-dom/server. Content is visible without JavaScript; there is no crawler-specific content or hidden SEO text. React mounts to provide interactivity, after loading the initial public component to avoid replacing static content with a loading screen. This is static rendering followed by client mounting, not React hydration or streaming SSR. Vite's manifest supplies route CSS; heavy editors/charts retain lazy loading.

Each public page has unique title/description, an absolute self-canonical, Open Graph and Twitter cards using a branded 1200x630 PNG, and JSON-LD. Schema includes WebSite, WebApplication, WebPage, verified creator Person, and non-root breadcrumbs. No fabricated prices, ratings, publication dates, or Article claims are included. These are learning guides rather than falsely attributed blog posts. All pages use the same truthful branded social preview.

Only verified public paths enter the generated sitemap. Query variants canonicalize to the base public route; topic guides link to the interactive query URLs. No lastmod is emitted because reliable per-page modification dates are not tracked. Build time is not a content-modification date.

## Protected and unfinished surfaces

Fourteen existing private paths receive empty noindex app shells, no canonical, and no public schema: `/home`, `/playground`, `/compiler`, `/sql-lab`, `/tools`, `/data-structures`, `/resources`, `/auth/confirm`, `/admin`, and five admin children. Source code, executions, accounts, and personal history are never prerendered. Existing authentication, role guards, and Supabase access remain intact; robots directives are not access control. Root `?auth=1` also receives a conditional noindex HTTP header and runtime metadata. An anonymous admin request may navigate back to the public homepage, whose metadata then correctly describes that page.

SQL Lab, Resources, nonexistent Blog/article routes, and invented language/compiler pages are excluded. The compiler guide directs readers to working Playground execution and explains that the dedicated Compiler module is unfinished. Public guides document authenticated tools without making personal workspaces indexable.

## Build and hosting

```powershell
npm run build:web --prefix frontend
node frontend/scripts/preview-seo.mjs
```

The local static preview runs at `http://127.0.0.1:5192`. It models clean URLs, static files, compression, cache headers, and private noindex headers. It does not emulate Vercel's CDN/firewall and is not a production server.

`build:web` enables absolute browser assets and `scripts/build-seo.mjs`. `VERCEL=1` also enables web output. Generated `frontend/dist` contains 39 public HTML documents, 14 private shells, `404.html`, `sitemap.xml`, `robots.txt`, and optional `llms.txt`. Old hand-maintained robots/sitemap files were removed to prevent divergence.

Both Vercel configs retain security/cache headers and use cleanUrls with trailingSlash disabled. The blanket SPA rewrite is removed: existing routes have actual HTML files, while unknown routes reach a static 404. The frontend-root config builds `dist` with `npm run build:web`. If the Vercel project uses repository root, retain the project's frontend output directory (`frontend/dist`). Confirm Root Directory and output settings before deployment. No project account settings were changed.

Normal `npm run build` outside Vercel keeps relative assets for Electron and skips web generation. Do not package the web build as the desktop renderer. New routes must be added to the public catalog/private path list so the build emits an entry. Canonical SEO origin is centralized in `SITE_URL`; auth's existing `VITE_SITE_URL` is retained independently. Future domain migration needs a coordinated constant update and real redirects.

## Search and AI crawler policy

- Googlebot, Bingbot, and OAI-SearchBot may crawl public content. Each applicable group excludes private paths.
- GPTBot is independently blocked. OpenAI distinguishes ChatGPT search crawling from foundation-model training: [official crawler documentation](https://developers.openai.com/api/docs/bots).
- Google-Extended is allowed on public content for the requested non-Search AI grounding. This also permits eligible foundation-model training; that token cannot select those two uses separately. It does not affect normal Google Search ranking. Google's documentation describes separate Search generative-AI controls in Search Console: [Google-Extended](https://developers.google.com/crawling/docs/google-extended).
- `llms.txt` is an optional factual directory, not a required ranking/indexing protocol or crawler authorization mechanism.

Review Vercel Deployment Protection, Firewall/Bot Protection, and logs against the crawlers' current official IP-verification guidance. A user-agent-only probe cannot prove access from a real crawler IP. Ordinary production requests succeeded. After an IPv6 timeout, IPv4 probes using Googlebot, Bingbot, and OAI-SearchBot user-agent strings each returned HTTP 200 and HTML without an X-Robots-Tag. Genuine crawler-IP/firewall access remains unverified. No firewall settings were changed.

## Manual steps after an approved deployment

1. Preserve the current Google verification token. `VITE_GOOGLE_SITE_VERIFICATION` overrides it at build/runtime; `VITE_BING_SITE_VERIFICATION` supplies Bing's msvalidate.01. Rebuild after changes. These are public verification values. Use a URL-prefix property for this Vercel subdomain; DNS verification requires a domain you control.
2. Check the deployed homepage, a guide, robots.txt, sitemap.xml, og-image.png, a private route, and an invented URL. Verify HTTP status/content type, source HTML, canonical, noindex headers, and .html/trailing-slash normalization. An unknown URL must return 404.
3. Submit `https://algoloom-code.vercel.app/sitemap.xml` in Google Search Console. Inspect the homepage and representative guides, review the live rendered HTML/canonical, and request indexing where appropriate. Do not use Google's restricted Indexing API for ordinary pages.
4. Verify/import the property in Bing Webmaster Tools and submit the same sitemap.
5. Validate deployed JSON-LD in Schema.org Validator and Google Rich Results Test. Generic schema does not guarantee rich-result eligibility. Test the PNG in social sharing inspectors.
6. Monitor discovered/indexed URLs, crawl errors, selected canonicals, impressions, and queries. Core Web Vitals require field data. Add useful links from the actual GitHub project/documentation without buying or fabricating links.

No ranking, indexing, AI citation, training use, crawl date, or search-console action is guaranteed. Production remains unchanged until an approved deployment.

## Validation

```powershell
npm test
npm run build:web --prefix frontend
node frontend/scripts/preview-seo.mjs
# Separate terminal, with Playwright installed or ALGOLOOM_PLAYWRIGHT_PATH set:
node frontend/tests/seo.browser.cjs
npm run build --prefix backend
npm run build:electron
git diff --check
```

There is no configured lint script. Builds perform TypeScript checking. Unit tests check metadata, private defaults, links, and schema structure. The browser suite checks all 39 public initial/rendered pages, internal links, representative 390/768/1440 widths in both themes, private access, no-JavaScript content, social assets, and 404s. Screenshots and Lighthouse reports are stored in ignored `artifacts/seo/`. The static preview models compressed text/hashed-asset caching for local measurements; Lighthouse scores are not production or field measurements. External rich-result/social validators and the final CDN response still need post-deployment checks.
## Results from this implementation session

- 6 backend tests and 53 frontend tests passed (59 total), including the three SEO test groups.
- The web production build, backend TypeScript build, Electron TypeScript build, and separate desktop Vite build passed. The desktop output retains relative script URLs and a client-only entry; web prerendering correctly skips that build.
- All 39 public paths passed initial/rendered HTML, metadata, schema parsing, canonical, link, and status checks. Robots groups, sitemap content type, llms.txt, social PNG, no-JavaScript content, private screens, and the unknown-page 404 passed.
- 30 representative viewport/theme cases passed, with six saved guide screenshots. The existing sidebar/workspace browser regression passed, including pin persistence, mobile focus, route switching, and the unsaved-editor guard.
- Final mobile Lighthouse on the local compressed production preview: homepage Performance 62, Accessibility 100, Best Practices 100, SEO 100; regex guide Performance 78, Accessibility 100, Best Practices 100, SEO 100. LCP was 3.8s / 3.3s respectively; CLS was 0 on both. These are local lab results, not deployed measurements. Client startup cost and unused JavaScript remain performance limitations. Earlier runs used an uncompressed local server during concurrent tests and are not an apples-to-apples baseline.
- Existing large-editor-chunk and stale Browserslist warnings remain. Monaco stays lazy; no dependency upgrades were made for these unrelated warnings.
- External schema/social validators, actual crawler IP access, Vercel CDN behavior after deployment, Search Console submissions, indexing, and field Core Web Vitals remain manual verification steps. Native Electron GUI behavior has not been exercised in this SEO session.

Primary changed areas: `src/seo/catalog.ts`, `src/seo/GuidePage.tsx`, `src/seo/guides.css`, `src/seo/prerender.tsx`, `src/seo.tsx`, `scripts/build-seo.mjs`, `scripts/preview-seo.mjs`, SEO tests, App/main routing and startup, landing content, algorithm guide links, minimal server-safe theme/auth/media-query guards, Vite/build scripts, social image assets, both Vercel configs, and this document. No backend/database behavior or authentication permissions were changed.
