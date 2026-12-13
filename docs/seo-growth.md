# AlgoLoom search growth plan

Production origin: <https://algoloom-code.vercel.app/>. This plan assigns one primary intent to each canonical page. It does not imply a ranking position, indexing guarantee, or access to private Search Console data.

## Brand and search appearance

The homepage is the primary result for **AlgoLoom**, **AlgoLoom Code Visualizer**, and broad **interactive code visualizer** searches. `/algorithms` serves **AlgoLoom Algorithm Visualizer**; `/learn/playground` serves **AlgoLoom Coding Playground** and step-by-step code execution; `/learn/data-structures` serves **AlgoLoom Data Structure Visualizer**; `/learn/compiler` explains the working Playground execution path for **AlgoLoom Online Compiler**. The separate `/compiler` module is unfinished and remains non-indexable.

Google currently labels at least one AlgoLoom result “Vercel” despite the production homepage already having `WebSite.name = AlgoLoom`, `og:site_name`, a canonical URL, and visible branding. This release strengthens those signals and adds the official lowercase subdomain as a fallback `alternateName`. Google's site-name selection is automated; check the crawled homepage and allow recrawl time. A verified custom domain can improve distinct brand identity when the owner is ready, but changing canonical origins requires a separate migration plan.

Search research also found an [unrelated GitHub project using the AlgoLoom name](https://github.com/kritikhatri/AlgoLoom). Keep the official website, `pratikdas018/codeSight` repository, and Pratik profile linked consistently so visitors and search systems can distinguish this project. Do not claim exclusive ownership of the name without verification.

## Keyword-to-page map

| Canonical page | Primary search intent | Related terms and distinct value |
| --- | --- | --- |
| `/` | AlgoLoom, interactive code visualizer | Product purpose, five supported languages, public labs, official source |
| `/about` | About AlgoLoom | Ownership, source repository, supported features and limits |
| `/algorithms` | Algorithm visualizer | Public interactive Algorithm Lab and topic links |
| `/learn/playground` | AlgoLoom coding playground | Recorded execution, variables, output, authenticated editor |
| `/learn/javascript` | JavaScript code visualizer | Factorial calls, state table, input boundaries |
| `/learn/python` | Python code visualizer | Loop state, list aliasing and shallow copy |
| `/learn/javascript-event-loop` | JavaScript event loop order | Promise and timer example, scheduling limits |
| `/learn/compiler` | AlgoLoom online compiler | Execution versus visualization; working Playground link |
| `/learn/data-structures` | Data structure visualizer | Concept index, implementation assumptions |
| `/learn/developer-tools` | AlgoLoom Dev Studio | Four tool purposes and browser-local limits |
| `/learn/tools/big-o` | Big-O complexity visualizer | Theoretical curves, scales, overflow and algorithm links |
| `/learn/tools/regex` | JavaScript regex tester | Match offsets, captures, bounded evaluation |
| `/learn/tools/bitwise` | Bitwise visualizer | Fixed-width operations and signedness |
| `/learn/tools/code-analyzer` | Code complexity analyzer | Heuristic evidence and assumptions |
| `/learn/examples` | Small runnable programming examples | Recursion, binary search, sorting and boundary checks |
| `/learn/algorithms/:id` | Individual algorithm name + visualizer | Topic-specific model, complexity, worked examples where available |
| `/learn/data-structures/:id` | Individual structure name + visualizer | Operation model, practical uses, worked examples where available |

Do not create more language or compiler pages until each has a distinct interactive experience or substantial original lesson. SQL Lab has no usable public guide and is excluded from indexing. Search intent is a working hypothesis; refine it with actual Search Console queries and pages.

## Current indexing investigation

On December 13, 2026, the owner reported 10 URLs as “Crawled – currently not indexed,” first detected December 8, last crawled December 8–9. The affected paths were `/learn/tools/regex`, `/learn/data-structures/hash-map`, `/learn/data-structures/stack`, `/learn/data-structures/bst`, `/learn/algorithms/linear-search`, `/learn/developer-tools`, `/learn/examples`, `/learn/algorithms/exponential-search`, `/learn/algorithms/binary-search`, and `/learn/algorithms/max-window`. Direct checks found HTTP 200, HTML, a unique title, a self canonical, `index,follow`, and one initial HTML `h1` on each. No technical block was reproduced. Several guides used a similar structural template; topic-specific worked examples and links now improve their distinct value. Google makes its own quality and indexing decisions.

The same report listed the homepage as “Discovered – currently not indexed,” first detected November 24. A newer owner-provided URL Inspection screenshot says **URL is on Google** and **Page is indexed**, and Google results show the page. Treat this as an aggregate-report discrepancy until URL Inspection changes. Inspect individual URLs to diagnose current status; the aggregate report may lag and is not the status of a single URL.

After deployment, verify sitemap status and compare its discovered URLs with the canonical pages. For each of the ten paths, inspect the **indexed** and **live** versions, Google-selected canonical, last crawl, and any rendered content differences. If a real mismatch appears, record the exact URL and evidence before changing routing or robots policy. Request recrawl sparingly after meaningful updates; resubmitting does not guarantee indexing.

## Content and genuine authority

Next original lessons: a deeper binary-search comparison with duplicates, linked-list deletion edge cases, a recursion stack walkthrough, and a measured distinction between algorithmic cost and visualization overhead. Each should include an executable example, expected output, boundary case, assumptions, and a relevant lab link. Avoid publishing many nearly identical pages. Correct existing material when tests or user reports reveal a mistake.

Keep the website, GitHub README and repository description, release notes, and any verified public developer profile consistent about the name AlgoLoom and the production URL. Share useful demos with programming educators and relevant open-source communities under their rules. Earn references by providing a useful example or contribution; do not purchase backlinks, manufacture reviews, or automate link spam.

## Measurement routine

Search Console data has not been exported or connected here. Set a baseline manually with **Performance → Search results**: export queries and pages for the last 28 days, with country and device filters recorded. Track exact branded queries (`AlgoLoom`, `AlgoLoom code visualizer`, etc.) separately from non-branded queries. Record impressions, clicks, CTR, average position, and the main landing URL. Position is an average across impressions, not a stable rank. Each week, review query-to-page fit, title CTR, the ten URL Inspection statuses, sitemap processing, and errors. Each month, compare equivalent date ranges and note content/deployment dates. Check Bing Webmaster Tools for the same sitemap and query trends. Validate web performance with field Core Web Vitals when enough data exists; local Lighthouse is only a lab measurement.

Useful official references: [site names](https://developers.google.com/search/docs/appearance/site-names), [people-first content](https://developers.google.com/search/docs/fundamentals/creating-helpful-content), [page indexing report](https://support.google.com/webmasters/answer/7440203), [Search Essentials](https://developers.google.com/search/docs/essentials), and [Search Console performance](https://support.google.com/webmasters/answer/7576553).
