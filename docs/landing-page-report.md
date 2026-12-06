# AlgoLoom landing page implementation report

Date: 5 December 2026. Branch: `feature/algoloom-landing-page-redesign`.

The public landing page, shared theme system, example links, and fixed execution demonstration are implemented. Production browser and native Electron renderer checks pass. Desktop Lighthouse performance is 100; the follow-up mobile three-run median is 79, so the mobile 90-point goal remains unmet. Native Electron packaging and live Supabase sign-in have not been exercised.

## 1. Initial repository audit

The working tree was clean. The requested feature branch already existed and was active. Recent commits included `bc5f31c` (public AlgoLoom landing page), `d5b0bb3` (sorting/greedy visualizers), and earlier platform transformation changes. No user edits were discarded. No commit, push, merge, or deployment was performed.

Verified stack: React 19, TypeScript 6, Vite 8, Tailwind 3.4, React Router 7, Framer Motion 12, Monaco 0.55, Lucide, Radix, D3, Recharts, Express, Supabase, and Electron. npm workspaces and the existing lockfiles were retained. Baseline tests passed: 5 backend and 20 frontend. The baseline full build passed.

## 2. Previous UI architecture

`App.tsx` already exposed a lazy public root page, an authenticated `HomePage` execution workspace, a shared `PlatformShell`, and role-protected admin routes. The landing page used fixed dark/teal styling and static product previews. Theme state lived inside the execution workspace and did not provide a complete shared Light/Dark/System preference. Monaco used its default remote loader. Compiler, SQL Lab, and Resources routes included foundation pages; their route names did not establish completed tools.

## 3. New landing page architecture

`PublicLandingPage` remains the lazy public entry point, with a single public navbar, semantic main, and footer. Landing-specific code previews, demo controls, navigation, history, and library state are separated into `components/landing`. Typed content and validated links live in `config`. The existing workspace and platform layouts remain separate. One root `ThemeProvider` owns theme preference; no competing theme provider was added. Memoized landing content isolates unchanged code previews and language tabs from auth-loading and example-library updates, while navbar and history consumers retain their own live auth subscriptions.

## 4. Implemented sections

All requested section positions are represented, in this order:

1. Sticky public navigation with resources disclosure, sign-in, theme controls, and mobile navigation.
2. Centered branded hero with the supplied headline and two working CTAs.
3. Lightweight syntax-highlighted event-loop preview and the correct Start -> End -> Promise -> Timer output.
4. Fixed factorial demo with run, play/pause, previous, next, reset, active line, call stack, explanation, progress, and output 24.
5. Four popular examples: Bubble Sort, Binary Search, Selection Sort, and Recursion.
6. Six capability cards reflecting implemented features.
7. Five accessible language tabs with accurate concepts and code previews.
8. Data structure, algorithm, and Playground discovery cards.
9. Five language visualizer links.
10. Five compiler links into the working execution workspace.
11. Five language Playground links.
12. Real recent activity and browser-local public example favorites.
13. Five-column responsive footer with existing routes, GitHub, and feedback.

Selection Sort replaces an advertised Event Loop visualizer because no standalone interactive event-loop route was verified. The hero event-loop code is an explicitly labeled preview.

## 5. Theme implementation

Semantic tokens cover backgrounds, text, cards, borders, actions, focus, status, editors, code syntax, and charts. Midnight indigo, violet, and blue replace repeated green/dark literals across shared components and existing routes. Dark buttons use `#5B5EE6` for a measured 5.01:1 white-text contrast.

The preference is Dark, Light, or System; Dark is the first-run default. It persists under `algoloom-theme`, migrates the previous `codesight-theme` values, follows system changes, and listens for storage changes. The external blocking `theme-init.js` initializes attributes and color scheme before React and styles load. Storage denial does not prevent switching. Monaco follows the resolved global theme. Theme controls appear in the public header, workspace, platform shell, authentication screen, and admin shell. Reduced-motion behavior applies to CSS and the existing lazy workspace/auth/admin animations.

## 6. Reused components and services

Reused the existing logo, Button, Radix-backed Tabs, authentication provider, protected routes, workspace, runtime/execution services, algorithm studios, history service, dialogs, drawers, feedback panel, and shared UI primitives. No second general execution engine was created. The homepage demo is a fixed local teaching trace, verified against trusted JavaScript test output.

## 7. New files

30 new files, including this report:

```text
docs/landing-page-report.md
frontend/public/theme-init.js
frontend/src/assets/fonts/Geist-OFL.txt
frontend/src/assets/fonts/JetBrainsMono-OFL.txt
frontend/src/assets/fonts/MaterialSymbols-LICENSE.txt
frontend/src/assets/fonts/geist-latin.woff2
frontend/src/assets/fonts/jetbrains-mono-latin.woff2
frontend/src/assets/fonts/material-symbols-outlined.woff2
frontend/src/components/ThemeSwitcher.tsx
frontend/src/components/landing/CodePreview.tsx
frontend/src/components/landing/ContinueLearning.tsx
frontend/src/components/landing/InteractiveDemo.tsx
frontend/src/components/landing/PublicNavigation.tsx
frontend/src/components/landing/demoTrace.ts
frontend/src/components/landing/exampleLibrary.ts
frontend/src/config/landingContent.ts
frontend/src/config/playgroundLinks.ts
frontend/src/context/ThemeContext.tsx
frontend/src/editor/setup.ts
frontend/src/styles/fonts.css
frontend/src/styles/landing.css
frontend/src/styles/theme.css
frontend/src/styles/workspace-fonts.css
frontend/src/theme.ts
frontend/tests/landing.browser.cjs
frontend/tests/landing.electron.cjs
frontend/tests/landing.performance.cjs
frontend/tests/landing.test.ts
frontend/tests/fixtures/auth.cjs
frontend/tests/fixtures/electron-main.cjs
```

Font assets include their redistribution licenses. Geist and JetBrains Mono are loaded locally; legacy Material Symbols are local and deferred to the workspace.

## 8. Existing files modified

71 existing files were modified. Most changes outside the landing page replace hardcoded shared surface/text colors with semantic variables. The complete tracked diff summary is in section 25.

```text
.gitignore
frontend/index.html
frontend/public/icon.svg
frontend/public/og-image.svg
frontend/src/App.tsx
frontend/src/brand.ts
frontend/src/components/AppStatusScreen.tsx
frontend/src/components/ArrayVisualizer.tsx
frontend/src/components/AuthConfirmScreen.tsx
frontend/src/components/AuthScreen.tsx
frontend/src/components/CodeEditorPane.tsx
frontend/src/components/CodeSightLogo.tsx
frontend/src/components/DrawerPanel.tsx
frontend/src/components/ErrorBoundary.tsx
frontend/src/components/ExecutionVisualizer.tsx
frontend/src/components/FeedbackPanel.tsx
frontend/src/components/FooterBar.tsx
frontend/src/components/HeapNode.tsx
frontend/src/components/HeapView.tsx
frontend/src/components/HelpPanel.tsx
frontend/src/components/LinkedListVisualizer.tsx
frontend/src/components/MemoryLegend.tsx
frontend/src/components/MemoryVisualizer.tsx
frontend/src/components/PlaybackDock.tsx
frontend/src/components/RecursionTree.tsx
frontend/src/components/RuntimeBadge.tsx
frontend/src/components/RuntimeManagerPanel.tsx
frontend/src/components/StackFrame.tsx
frontend/src/components/StackView.tsx
frontend/src/components/StatusIndicator.tsx
frontend/src/components/TimelineScrubber.tsx
frontend/src/components/TimelineTooltip.tsx
frontend/src/components/ToastViewport.tsx
frontend/src/components/UpdateModal.tsx
frontend/src/components/VariableDiffBadge.tsx
frontend/src/components/VariableTransition.tsx
frontend/src/components/admin/CodePreviewDialog.tsx
frontend/src/components/admin/MetricCard.tsx
frontend/src/components/admin/SystemHealthPanel.tsx
frontend/src/components/platform/PlatformShell.tsx
frontend/src/components/platform/PlatformSidebar.tsx
frontend/src/components/ui/badge.tsx
frontend/src/components/ui/button.tsx
frontend/src/components/ui/card.tsx
frontend/src/components/ui/dialog.tsx
frontend/src/components/ui/input.tsx
frontend/src/components/ui/scroll-area.tsx
frontend/src/components/ui/table.tsx
frontend/src/components/ui/tabs.tsx
frontend/src/components/ui/textarea.tsx
frontend/src/components/visualizer/VisualizerShell.tsx
frontend/src/components/visualizer/renderers/BarChartRenderer.tsx
frontend/src/components/visualizer/renderers/TimelineRenderer.tsx
frontend/src/hooks/useAutoUpdate.ts
frontend/src/index.css
frontend/src/main.tsx
frontend/src/pages/HomePage.tsx
frontend/src/pages/PublicLandingPage.tsx
frontend/src/pages/admin/AdminLayout.tsx
frontend/src/pages/admin/AdminOverviewPage.tsx
frontend/src/pages/admin/AnalyticsPage.tsx
frontend/src/pages/admin/ErrorsPage.tsx
frontend/src/pages/admin/FeedbackPage.tsx
frontend/src/pages/platform/AlgorithmExplorerPage.tsx
frontend/src/pages/platform/DataStructureExplorerPage.tsx
frontend/src/pages/platform/DeveloperToolsPage.tsx
frontend/src/pages/platform/LearnPage.tsx
frontend/src/pages/platform/PlatformModulePage.tsx
frontend/src/seo.tsx
frontend/src/services/historyService.ts
frontend/vite.config.ts
```

## 9. Routing changes

No application path was removed and no duplicate editor route was added. Web `/` stays public even for authenticated users. Electron's hash root continues to open its existing sign-in/workspace flow.

| Destination | Behavior |
| --- | --- |
| `/playground?language=?` | Validated selection of JavaScript, Python, C, C++, or Java |
| `/playground?example=factorial` | Loads the same JavaScript example as the demo |
| `/playground?history=?` | Restores a snapshot from the current account's existing history |
| `/playground?snippet=?` | Validated snippet identifier, loaded through the owner-checked service |
| `/playground?panel=feedback` | Opens the existing feedback panel |
| `/algorithms?category=?&algorithm=?` | Selects verified studios/examples |
| `/?auth=1&next=?` | Preserves an allowlisted local destination through sign-in |

Compiler cards use the same working execution workspace with the selected language. The standalone foundation `/compiler`, `/sql-lab`, and `/resources` routes remain intact and are not advertised as completed tools. The Vercel SPA rewrite is unchanged. Vite emits absolute asset paths when `VERCEL=1`, while ordinary desktop builds retain relative file URLs.

## 10. Dependencies

No project package dependency or lockfile was added, removed, or upgraded. QA tools were installed in a temporary directory outside the repository; browser automation used the available Playwright 1.61 installation and Chromium 149.0.7827.55. Monaco uses the already installed package and locally bundled workers. Only supported language contributions are registered.

## 11. Database changes

None. No migrations, schema changes, RLS changes, or admin permission changes. The existing history query gained an optional bounded limit; existing callers retain their previous default behavior.

## 12. Security and privacy

Guests issue no homepage history database query. Authenticated history uses the existing verified-session and owner filter, loads only near the continuation section, and guards against stale responses from another account. Browser favorites/history contain allowlisted public example IDs and timestamps, not private source code or tokens. Corrupt storage is ignored; unavailable storage gets an in-memory fallback. Return URLs are allowlisted local routes. The demo neither evaluates arbitrary browser code nor calls a public execution endpoint. Backend execution security and session handling were preserved. Authenticated browser tests use an isolated fake client and synthetic data; no production account data was read or written.

## 13. Responsive verification

Production browser tests passed at every requested viewport in both themes: 320x640, 375x812, 390x844, 430x932, 768x1024, 1024x768, 1366x768, 1440x900, and 1920x1080. No page-level horizontal overflow was detected. Code and narrow tab lists can scroll within their own containers. Mobile navigation opening, closing, Escape handling, focus return, and theme access were tested.

Screenshots are saved locally under `artifacts/landing` (ignored by Git): [desktop dark](../artifacts/landing/desktop-dark.png), [desktop light](../artifacts/landing/desktop-light.png), [mobile dark](../artifacts/landing/mobile-dark.png), [mobile light](../artifacts/landing/mobile-light.png), [demo](../artifacts/landing/interactive-demo.png), [language explorer](../artifacts/landing/language-explorer.png), [mobile navigation](../artifacts/landing/mobile-navigation.png), and [workspace light](../artifacts/landing/workspace-light.png).

## 14. Accessibility verification

Axe checks for WCAG 2 A/AA, 2.1 AA, and 2.2 AA reported zero violations at 1440px and 390px in both themes. Each scan flagged 15 gradient-backed text nodes for manual contrast review. These were visually inspected and supplemented with conservative token calculations: the minimum checked normal-text contrast was 4.73:1; sampled large gradient headings exceeded 3:1 in both themes. See `accessibility-results.json`, `manual-contrast-review.json`, and `contrast-tokens.json` in the artifacts directory.

Keyboard language-tab activation, mobile disclosure navigation, visible focus styles, skip navigation, one H1, named controls, reduced-motion settings, and semantic execution status were checked. This is not a claim of comprehensive screen-reader certification across every protected application view.

## 15. Performance measurements

Production preview at `http://127.0.0.1:5280/`, Lighthouse 13.7.0, Windows headless Chrome 158, GPU disabled, fresh audit profiles. Tests ran sequentially after the functional/browser work, without a concurrent production build. The mobile audit used 412x823, DPR 1.75, simulated 150ms RTT, approximately 1.6Mbps throughput, and 4x CPU slowdown. Desktop used the standard Lighthouse desktop preset (1350x940, CPU multiplier 1). Mobile numbers below are medians of three consecutive follow-up runs against unchanged code; desktop is a single follow-up run.

| Measurement | Desktop | Mobile |
| --- | --- | --- |
| Performance | 100 | 79 |
| Accessibility | 100 | 100 |
| Best practices | 100 | 100 |
| SEO | 100 | 100 |
| LCP | 0.3 s | 1.1 s |
| CLS | 0 | 0 |
| Total blocking time | 60 ms | 900 ms |
| Speed index | 0.9 s | 2.5 s |

The mobile 90-point performance goal was not reached. An earlier single-run score of 85 was not reproduced in the final three-run series (75, 80, 79). No mobile performance improvement is claimed. Startup CPU remains the main limitation. LCP and CLS goals were met in these lab runs. The controlled browser interaction sample is recorded separately in `browser-results.json`; it is not field INP. No production Core Web Vitals or real-user INP claim is made. Individual JSON/HTML reports and `lighthouse-mobile-summary.json` preserve the follow-up results.

The initial production page does not load Monaco, its workers, workspace services, or algorithm engines. The existing manual chunk rule was removed after measurements showed it pulling React into the Monaco chunk and preloading the editor. Auth screens and notifications are lazy; full-page route animation overhead was removed. Local fonts and route-local editor assets avoid external loading dependencies. Raw HTML/JSON Lighthouse reports are saved alongside screenshots.

## 16. Linting

The repository has no lint script or configured ESLint workflow. No lint result is fabricated. `git diff --check` is used for whitespace validation; Git reports Windows line-ending conversion notices separately.

## 17. Type checking

Passed through the actual build scripts: frontend strict TypeScript, backend TypeScript, and Electron TypeScript. No standalone typecheck script was invented.

## 18. Automated tests

Final Node suite: 5 backend + 27 frontend tests, all passing. Seven frontend tests were added for theme migration/resolution, pre-React theme initialization and denied storage, language links, safe auth returns, factorial trace correctness, event-loop output order, and malformed/local-library data handling.

The production Playwright suite passed 17 grouped checks, including both themes, all viewports, guest and synthetic authenticated states, history empty/error/retry/populated states, snapshot restoration, auth return selection, favorites persistence, demo playback/stepping/reset/output, keyboard tabs, selected algorithms, Monaco light theme, admin guards, and simulated Electron hash routing. No uncaught errors occurred in the checked guest or synthetic authenticated web flows. Evidence: `browser-results.json`.

The separate native renderer suite passed five grouped checks under Electron 41.3.0. It reuses the synthetic auth fixture, launches a hidden native window with the real compiled preload and production security settings, and blocks all HTTP requests. See `electron-results.json`; the two deliberately blocked backend-health requests are recorded separately from file-asset failures, of which there were none.

## 19. Production build

The complete npm workspace build passed, compiling backend, frontend, and Electron. A final full build also passed with `VERCEL=1` for web asset paths. Build warnings remain for the existing stale Browserslist dataset, Vite plugin timings, and large deferred editor/TypeScript-worker chunks. Those editor assets are not part of the initial homepage requests.

## 20. Electron compatibility

Preserved HashRouter selection, root workspace/sign-in behavior, the preload bridge, local runtime integration, and desktop build scripts. The simulated bridge verified that the hash root opens the workspace, theme switching remains responsive, and hash navigation retains theme. Testing exposed an existing effect-event subscription loop in recent files/update listeners; dependencies were corrected so rerenders do not repeatedly subscribe and refresh recent files.

An isolated hidden native Electron 41.3.0 window now verifies the real compiled preload with context isolation, sandboxing, and disabled Node integration. The production renderer opens its authenticated hash-root workspace from a relative-asset build, both editor and TypeScript workers initialize from local `file://` URLs, theme selection survives reload and hash navigation, and recent-file subscriptions stay bounded. Authentication and IPC responses use test fixtures; no real account or backend is accessed. The separate desktop build is saved under ignored `artifacts/landing/desktop-build`, preserving the web preview build.

Installer generation, the application's complete main-process startup/backend, file dialogs, auto-update delivery, and an installed packaged application remain untested. This renderer harness does not substitute for those release checks.

## 21. Reference comparison

The result follows the reference's centered hero, editor preview, two-column demonstration, four popular cards, six capability cards, language explorer, three discovery cards, three tool directories, continuation section, and structured footer. Duplicate navbars/headings and stitching lines were omitted. Indigo/violet identity, original copy, local typography, accessible light mode, an inspectable call stack, and working controls distinguish AlgoLoom. The complete reference composition and final dark/light screenshots were visually reviewed; no pixel-identity claim is made.

## 22. Known limitations

The final mobile Lighthouse median is 79 rather than the 90-point goal, with substantial run-to-run variation. Field INP and deployed Core Web Vitals are unmeasured. Native Electron packaging and live Supabase sessions were not tested; the isolated native renderer harness passed. Five language runtime paths were verified in code/configuration; actual Python/C/C++/Java availability depends on the configured backend and installed tools and was not asserted through invented runtime versions. The existing production canonical domain was retained from repository configuration, not replaced by an assumed custom domain; live domain ownership/hosting was not independently established.

## 23. Incomplete or unsupported features

Not implemented or advertised: standalone interactive Event Loop/JVM/GC visualizers, a completed SQL Lab, a separate completed compiler foundation page, cloud-synced example favorites, nonexistent legal pages, or new Blog workflows. Existing routes remain available with their previous capabilities. Public example favorites are browser-local and account-scoped, rather than a fabricated Supabase bookmark feature. Live auth integration and complete native release checks remain verification gaps, not newly added substitute backends.

## 24. Recommended next steps and reproduction

Profile mobile startup CPU before further optimization; keep the current lab result as the baseline. Run a real test-account sign-in, verify deployed deep-route refreshes, execute each configured language against the intended backend, and perform the native desktop smoke test in `docs/deployment.md` before release. Add real-user web-vitals measurement if field targets must be certified.

Existing commands:

```powershell
npm.cmd test
npm.cmd run build
# A web build uses absolute asset paths; do not set VERCEL for desktop packaging.
$env:VERCEL = '1'
npm.cmd run build --prefix frontend
npm.cmd run preview --prefix frontend
```

Optional browser tools can live outside the project:

```powershell
$qaRoot = Join-Path $env:TEMP 'algoloom-landing-qa'
npm.cmd install --prefix $qaRoot --no-save --package-lock=false playwright @axe-core/playwright lighthouse
$env:ALGOLOOM_PLAYWRIGHT_PATH = Join-Path $qaRoot 'node_modules/playwright'
$env:ALGOLOOM_CHROME_PATH = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
$env:ALGOLOOM_TEST_URL = 'http://127.0.0.1:5280'
node frontend/tests/landing.browser.cjs
$env:ALGOLOOM_QA_MODULES = $qaRoot
$env:CHROME_PATH = $env:ALGOLOOM_CHROME_PATH
node frontend/tests/landing.performance.cjs mobile
node frontend/tests/landing.performance.cjs desktop
```

Native renderer smoke test (the existing Playwright path also supports Electron):

```powershell
# Build relative assets separately, keeping the web preview intact.
Remove-Item Env:VERCEL -ErrorAction SilentlyContinue
Push-Location frontend
node ../node_modules/vite/bin/vite.js build --outDir ../artifacts/landing/desktop-build
Pop-Location
$env:ALGOLOOM_ELECTRON_QA_DIST = Join-Path (Get-Location) 'artifacts/landing/desktop-build'
node frontend/tests/landing.electron.cjs
```

The harness uses a disposable profile, removes the IDE's inherited `ELECTRON_RUN_AS_NODE` flag for the child process, opens no visible window, and cleans up its own profile after the check.

## 25. Git diff summary

71 tracked files modified and 30 new files. No dependency, backend source, database, or Electron main/preload source was changed. The broad component diff is primarily semantic-token replacement needed for the global light theme. Generated QA artifacts are ignored and remain available locally. All changes are uncommitted on the existing feature branch.

Tracked-file statistics (new files are listed separately above):

```text
 .gitignore                                         |   1 +
 frontend/index.html                                |  12 +-
 frontend/public/icon.svg                           |   6 +-
 frontend/public/og-image.svg                       |   2 +-
 frontend/src/App.tsx                               |  73 +++----
 frontend/src/brand.ts                              |  16 +-
 frontend/src/components/AppStatusScreen.tsx        |  22 +-
 frontend/src/components/ArrayVisualizer.tsx        |  14 +-
 frontend/src/components/AuthConfirmScreen.tsx      |  16 +-
 frontend/src/components/AuthScreen.tsx             |  59 +++---
 frontend/src/components/CodeEditorPane.tsx         |   1 +
 frontend/src/components/CodeSightLogo.tsx          |  26 +--
 frontend/src/components/DrawerPanel.tsx            |   6 +-
 frontend/src/components/ErrorBoundary.tsx          |   8 +-
 frontend/src/components/ExecutionVisualizer.tsx    |  24 +--
 frontend/src/components/FeedbackPanel.tsx          |  10 +-
 frontend/src/components/FooterBar.tsx              |   2 +-
 frontend/src/components/HeapNode.tsx               |   8 +-
 frontend/src/components/HeapView.tsx               |   4 +-
 frontend/src/components/HelpPanel.tsx              |  24 +--
 frontend/src/components/LinkedListVisualizer.tsx   |  10 +-
 frontend/src/components/MemoryLegend.tsx           |  10 +-
 frontend/src/components/MemoryVisualizer.tsx       |   6 +-
 frontend/src/components/PlaybackDock.tsx           |   4 +-
 frontend/src/components/RecursionTree.tsx          |   8 +-
 frontend/src/components/RuntimeBadge.tsx           |   8 +-
 frontend/src/components/RuntimeManagerPanel.tsx    |   8 +-
 frontend/src/components/StackFrame.tsx             |  14 +-
 frontend/src/components/StackView.tsx              |   4 +-
 frontend/src/components/StatusIndicator.tsx        |  16 +-
 frontend/src/components/TimelineScrubber.tsx       |   8 +-
 frontend/src/components/TimelineTooltip.tsx        |   8 +-
 frontend/src/components/ToastViewport.tsx          |  16 +-
 frontend/src/components/UpdateModal.tsx            |  22 +-
 frontend/src/components/VariableDiffBadge.tsx      |   4 +-
 frontend/src/components/VariableTransition.tsx     |  20 +-
 .../src/components/admin/CodePreviewDialog.tsx     |   6 +-
 frontend/src/components/admin/MetricCard.tsx       |   2 +-
 .../src/components/admin/SystemHealthPanel.tsx     |   6 +-
 frontend/src/components/platform/PlatformShell.tsx |   3 +-
 .../src/components/platform/PlatformSidebar.tsx    |   2 +-
 frontend/src/components/ui/badge.tsx               |   6 +-
 frontend/src/components/ui/button.tsx              |  12 +-
 frontend/src/components/ui/card.tsx                |   2 +-
 frontend/src/components/ui/dialog.tsx              |   2 +-
 frontend/src/components/ui/input.tsx               |   4 +-
 frontend/src/components/ui/scroll-area.tsx         |   2 +-
 frontend/src/components/ui/table.tsx               |   2 +-
 frontend/src/components/ui/tabs.tsx                |   4 +-
 frontend/src/components/ui/textarea.tsx            |   4 +-
 .../src/components/visualizer/VisualizerShell.tsx  |  25 +--
 .../visualizer/renderers/BarChartRenderer.tsx      |   5 +-
 .../visualizer/renderers/TimelineRenderer.tsx      |   2 +-
 frontend/src/hooks/useAutoUpdate.ts                |   2 +-
 frontend/src/index.css                             |  74 -------
 frontend/src/main.tsx                              |   7 +-
 frontend/src/pages/HomePage.tsx                    | 143 ++++++++-----
 frontend/src/pages/PublicLandingPage.tsx           | 224 ++++++++-------------
 frontend/src/pages/admin/AdminLayout.tsx           |  27 ++-
 frontend/src/pages/admin/AdminOverviewPage.tsx     |  26 +--
 frontend/src/pages/admin/AnalyticsPage.tsx         |  54 ++---
 frontend/src/pages/admin/ErrorsPage.tsx            |   4 +-
 frontend/src/pages/admin/FeedbackPage.tsx          |   2 +-
 .../src/pages/platform/AlgorithmExplorerPage.tsx   |  15 +-
 .../pages/platform/DataStructureExplorerPage.tsx   |  18 +-
 frontend/src/pages/platform/DeveloperToolsPage.tsx |  10 +-
 frontend/src/pages/platform/LearnPage.tsx          |  10 +-
 frontend/src/pages/platform/PlatformModulePage.tsx |   6 +-
 frontend/src/seo.tsx                               |  13 +-
 frontend/src/services/historyService.ts            |   6 +-
 frontend/vite.config.ts                            |  26 +--
 71 files changed, 587 insertions(+), 669 deletions(-)
```
