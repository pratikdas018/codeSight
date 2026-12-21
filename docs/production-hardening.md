# Production hardening review

Branch: `feature/production-hardening`. This change requires a separate deployment decision; it has not been committed or deployed.

## Execution boundary and current service status

The original `/execute` route launched Node, Python, C, C++, and Java programs as child processes of the API host. Per-request timeouts, a queue, temporary directories, and filtered child environment variables existed, but neither the child process nor the JavaScript tracer isolated user code from host files or the network. The configured memory, CPU, and process values in `render.yaml` were reported in traces but were not enforced on the host. The previous production `EXECUTOR_MODE=local` is therefore unsafe for arbitrary submitted code. `/execute` also has IP rate limiting but no verified user identity or per-user quota. SQL Lab and standalone Compiler are currently placeholder routes; they have no SQL execution path or compiler endpoint. Electron invokes the same backend API through IPC.

Production API and packaged Electron now return `503 EXECUTION_DISABLED` from `/ready` and `/execute` when there is no explicitly configured isolated executor. `/live` still reports API liveness. A secure executor has **not** been implemented in this repository. The legacy executor process is deliberately restricted to local development. Never set `ISOLATED_EXECUTOR_ENABLED=true` with the old `backend/src/executorApp.ts` service or a copy of the API host: that does not add isolation.

To restore production code execution, provision a dedicated execution service outside the API trust boundary. It must create a fresh, disposable sandbox for each run, with enforced wall time, CPU, memory, process, output, filesystem, and network limits; no application credentials or other users' data; restricted filesystem permissions; and cleanup on timeout or cancellation. Evaluate container escape risk, rootless runtime settings, seccomp/AppArmor, and host kernel separation. The API integration expects `GET /ready` to return JSON `{ "status": "ready", "languages": ["javascript", "python", "c", "cpp", "java"] }` for the runtimes actually available, and `POST` at `REMOTE_EXECUTOR_URL` to accept `{code,language,stdin}` and return a bounded execution trace. Both routes require the shared token. A dedicated service must enforce its own authentication, concurrency, quotas, and cancellation. The current API's IP limiter alone does not meet per-user quota requirements. The shared token needs at least 32 random bytes and must never be exposed to the frontend. After an independent security review, set API `EXECUTOR_MODE=remote`, `REMOTE_EXECUTOR_URL=https://.../internal/execute`, `EXECUTOR_SHARED_SECRET`, and `ISOLATED_EXECUTOR_ENABLED=true` in Render. Keep `NODE_ENV=production`, `FRONTEND_URL=https://algoloom-code.vercel.app`, and the existing CORS restrictions. The Render Blueprint still has `EXECUTOR_MODE=local`, so deployment without these manual settings safely disables Run.

The backend validates source and input types, byte limits, language IDs, bounded queue depth, and response size. It filters sensitive execution diagnostics out of server logs and redacts credential headers. Request cancellation reaches queued and active local tasks; remote HTTP requests are aborted on client disconnect. This reduces abuse and accidental leaks but is not a sandbox. Cancellation of an already submitted Electron IPC execution remains limited by the bridge's request deadline and cannot guarantee stopping a remote executor; the executor service must provide that guarantee.

## Connection lifecycle

Entering Playground makes a bounded `/ready?language=...` request. Simultaneous checks share one request; successful readiness is cached for ten seconds and invalidated on network changes or API errors. Retryable gateway, HTML startup, and network responses use up to five attempts with jittered backoff. The UI distinguishes checking, connecting, backend response, runtime initialization, readiness, unavailable, and execution failure. Run waits for confirmed language readiness, preserves code and stdin, blocks duplicate clicks, and offers cancellation or retry. The execution POST is sent once and is never automatically retried. Public content browsing does not wake the API. The previous 30-second polling loop is removed. `GET /health` remains available for detailed local runtime diagnostics, while `/live` is the cheap Render health check.

## Loading and SEO

The router already lazily loaded major route components. Dev Studio's Big-O, Regex, Bitwise, and Analyzer workspaces now load separately and visited tools stay mounted while switching tools. Monaco setup and editor code load after Playground mounts. The workspace uses a theme-aware skeleton and route prefetching only on pointer or keyboard intent with network and device checks. Public SEO prerendering, canonical metadata, and content stay in the static HTML; `npm run build:web --prefix frontend` remains the production web build. A stale chunk displays a reload message that warns about unsaved edits.

## Measured build output

The measurements below are minified Vite output, including each route's static import graph. They are file sizes, not Core Web Vitals or real-user load times. The baseline was captured before these edits with the original dependency lockfile; compare cautiously because dependency security updates also change chunk hashes and sizes.

| Route or entry | Baseline gzip | After gzip | Notes |
|---|---:|---:|---|
| Initial entry graph | 180,633 B | 173,854 B | Browser shell and shared imports |
| Playground graph | 1,203,492 B | 276,029 B | Monaco deferred into editor chunk |
| Dev Studio graph | 235,110 B | 179,006 B | Tools split into separate chunks |
| Landing graph | 208,785 B | 201,442 B | SEO-critical route |

Local browser smoke tests confirmed HTTP 200, one page heading, and no page script errors for the homepage, Algorithms, and a Binary Search guide at desktop and mobile widths. A manual theme toggle showed the light palette on mobile. These checks do not measure deployed Core Web Vitals; repeat real-user and Lighthouse tests after deployment.

## Dependency and deployment checks

An npm production audit before updating the lockfile found 13 advisories: one critical, eight high, and four moderate. A compatible `npm audit fix --ignore-scripts` updated transitive dependencies. Monaco was upgraded to 0.58.0, and explicit transitive overrides select DOMPurify 3.5.2 and semver 7.8.6. The follow-up `npm audit --omit=dev --json` reported **zero production advisories**; this is a point-in-time registry result, not a guarantee against future findings. Verify runtime versions, production CORS preflight, and the hosted `/ready` response after Render deploy. Keep the existing Vercel prerendering configuration; do not point the frontend at the executor directly.

The full install audit still reported 13 advisories in development tooling and build dependencies (11 moderate, two high). Review these separately before running untrusted build inputs. They do not appear in the production-only audit above.

Local verification: backend tests passed (11), frontend tests passed (62), backend and Electron TypeScript builds passed, and the production web build prerendered 43 public pages and 14 private noindex shells. The browser smoke checks above inspected generated HTML and rendering. A hosted Render cold start, a dedicated sandbox, signed desktop binaries, and deployed Core Web Vitals could not be validated locally.

The code change is reversible locally. Turning it on in production without a dedicated isolated execution service would leave Run disabled by design. Do not deploy as a drop-in release if existing public execution must remain available.
