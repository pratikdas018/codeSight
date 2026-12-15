# Indexing and crawlability audit

Production origin: https://algoloom-code.vercel.app. Audit performed December 15, 2026. Search Console figures and examples below are owner-provided, with the aggregate report last updated December 11; they are not a current independently verified list of indexed URLs.

## Valid and indexable

The production sitemap returned HTTP 200 with 43 canonical URLs. A direct unauthenticated fetch of every sitemap URL returned HTTP 200, `index,follow`, one initial HTML `h1`, a self-referencing canonical, and a unique title and description. No `X-Robots-Tag: noindex` was observed on those public responses. A traversal of initial HTML links starting at `/` reached all 43 sitemap URLs. One concurrent fetch took 117–526 ms per full response in this local audit; these are point-in-time network timings, not field server or Core Web Vitals measurements. Google-selected canonical URLs and real crawler IP access remain unverified.

The reported `/algorithms`, `/learn/algorithms/bubble-sort`, `/learn/algorithms/fibonacci`, `/learn/algorithms/graph-dfs`, `/learn/algorithms/insertion-sort`, `/learn/algorithms/jump-search`, `/learn/algorithms/knapsack`, `/learn/algorithms/lcs`, `/learn/algorithms/merge-sort`, and `/learn/algorithms/n-queens` were included in those checks. Their initial HTML is public and already linked from Algorithm Lab. Technical eligibility does not establish whether Google has crawled, selected, or indexed a URL.

## Intentionally excluded

The four reported robots-blocked URLs are workspace or authentication states: `/data-structures?structure=stack`, `/?auth=1`, `/playground?language=cpp&mode=run`, and `/playground?language=javascript`. Each returned an HTTP `X-Robots-Tag: noindex, nofollow, noarchive` in the production check; the workspace shells also contain noindex metadata. They are absent from the canonical sitemap. Their public alternatives are `/learn/data-structures/stack`, `/learn/playground`, `/learn/compiler`, and `/learn/javascript`. Authenticated data and operations remain protected by the existing application authentication.

Robots blocking prevents a crawler from seeing the noindex header, so a blocked URL can sometimes appear as a URL-only search result. These exclusions remain in place to preserve the existing crawl policy. If one of those exact URLs appears in results, investigate the indexed URL first. Separately assess whether permitting a crawler to fetch the non-sensitive shell and read noindex is appropriate; test authentication and response behavior before changing the rules. Do not unblock a private workspace merely to make the report green. See [Google's noindex documentation](https://developers.google.com/search/docs/crawling-indexing/block-indexing).

## Technical issues detected and resolved

No verified HTTP, canonical, robots, duplicate-metadata, or sitemap defect was found in the 43 public production pages. A weaker discovery path and example handoff were improved as described below; neither proves why Google has not indexed a particular page.

## Improvements in this branch

The learning hub now links directly to public Algorithm Lab. Previously that hub relied on shared navigation for access to the lab; all pages were still reachable through other links. The Fibonacci, graph DFS, insertion sort, jump search, 0/1 knapsack, longest common subsequence, and N-Queens guides now provide specific worked examples and boundary or complexity explanations. Existing bubble-sort and merge-sort worked examples remain. These guides link to related concepts and their existing interactive labs.

Guides that already include a reviewed JavaScript example now offer a direct Playground link that loads that exact example after sign-in. No new backend, crawler exception, sitemap URL, or public access to a private workspace was introduced.

## Awaiting Google crawling or indexing

The owner reports 21 URLs under “Discovered – currently not indexed” and supplied the ten examples above. The full list and current status of each URL were not available to this audit. An eligible page may remain unindexed while Google schedules crawling or chooses what to index; this is not proof of a site defect. Do not infer the status of the other eleven URLs from the aggregate count or the sitemap.

## Requires manual verification after deployment

1. In Search Console, confirm the exact URL-prefix property and sitemap `https://algoloom-code.vercel.app/sitemap.xml` show successful processing. Export all 21 discovered URLs, including query variants and the report date.
2. Inspect `/algorithms` and several affected guides individually. Compare the indexed and live tests, last crawl, Google-selected canonical, response and rendered HTML. Investigate any actual redirect, noindex, duplicate, soft 404, or blocked resource before making a correction.
3. Request indexing selectively for a few important pages after deployment. Requests are quota-limited and do not guarantee crawling or indexing. Monitor the report over time rather than repeatedly requesting the same page.
4. The four private states are intentionally excluded; do not request indexing for them. Check actual Google results for an unexpected URL-only result and follow the noindex guidance above if needed.
5. Review Vercel firewall logs and official crawler verification for Googlebot, Bingbot, and OAI-SearchBot. User-agent probes alone cannot prove real crawler IP accessibility. Confirm crawler rules, private headers, sitemap content type, and unknown-route 404 on the deployed build. Verify structured data with an external validator.

No ranking, crawl time, indexing, or AI answer inclusion is guaranteed. The 18 indexed and 25 not-indexed counts are the owner's historical Search Console snapshot; they are not changed by this local audit.
