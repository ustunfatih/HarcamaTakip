---
# Penetration Test Scope & Boundaries

**Primary Directive:** This analysis covers only network-accessible attack surface elements in the repository present in the working directory. I verified every finding against source files. Anything that cannot be invoked via an HTTP request handled by the application's runtime is treated as out-of-scope.

### In-Scope: Network-Reachable Components
- Public SPA static files and PWA endpoints (/, /index.html, /manifest.json, /sw.js). Source/built paths: /target-repo/index.html, /target-repo/public/manifest.json, /target-repo/public/sw.js, /target-repo/dist/*.
- API proxy endpoint(s): GET /api/ynab and GET /api/ynab/* implemented by the Node server and duplicated for serverless platforms. Handlers: /target-repo/server/index.js -> proxyRequest -> /target-repo/server/ynabProxy.js; serverless wrappers: /target-repo/api/ynab.js (Vercel) and /target-repo/netlify/functions/ynab.js (Netlify). These are the only network-exposed dynamic endpoints.

### Out-of-Scope: Locally Executable Only
- CLI/build/test scripts and git hook samples (e.g., /target-repo/scripts/*, .git/hooks/*.sample) are out-of-scope because they are not invoked via the deployed application's HTTP server.
- No database migration tools or admin-only maintenance utilities were detected in any network-reachable path.

---

## 1. Executive Summary

This repository implements a single-page React application (TypeScript + Vite) and a minimal Node ESM static server which also exposes a single proxied API surface: /api/ynab (GET only). The server holds a single server-side secret (YNAB_ACCESS_TOKEN) and attaches it to upstream calls to https://api.ynab.com/v1. The public surface therefore consists of: static assets (SPA + PWA), a service worker that caches API responses, and one dynamic proxy endpoint that forwards client GET requests to YNAB using the server token.

From an external attacker perspective, the highest-priority attack surface is the unauthenticated proxy: /api/ynab/*. There are several security issues that make this high-impact: (1) the proxy does not require callers to authenticate before returning proxied YNAB data, (2) deployment-level CORS is permissive (Access-Control-Allow-Origin: "*") while Access-Control-Allow-Credentials is set to true in vercel.json (misconfiguration), and (3) the service worker and client caches persist proxied responses (transaction data) on client devices. Separately, a client-side standalone HTML generator accepts compressed shared data (via a data=... URL/query/hash parameter), decompresses it, and produces downloadable HTML; this flow contains an XSS vector when unescaped values (currency symbol or formatted currency) are inserted into the generated HTML.

Overall posture: small attack surface but high impact if abused. The server centralizes a powerful secret (YNAB_ACCESS_TOKEN) and returns upstream data to any caller. The codebase lacks server-side authentication/authorization, lacks server-configured security headers (HSTS, X-Content-Type-Options, etc.), and ships a weak CSP (meta tag with 'unsafe-inline' and 'unsafe-eval'). These factors materially increase the likelihood of data exposure or exploitation by cross-origin or crafted link vectors.

---

## 2. Architecture & Technology Stack

- Framework & Language: The app uses TypeScript + React for the client and Node.js (ESM) for the small server. Build tooling is Vite. Evidence: /target-repo/package.json (React, Vite, TypeScript), /target-repo/vite.config.ts, /target-repo/tsconfig.json. The server runtime is plain Node (server/index.js) using global fetch/AbortController semantics (implying Node >= 18 in production).

- Architectural Pattern: Monorepo-like single web application: a client-side SPA served as static assets, and a single backend component that serves static files and a single API proxy. The repo also includes serverless wrappers for the proxy (serverless handler /target-repo/api/ynab.js and Netlify function /target-repo/netlify/functions/ynab.js) so the same proxy logic can be deployed to different hosting models. Trust boundaries are: browser client <-> public server (static + proxy) <-> upstream YNAB API (server holds secret). The server is a thin but privileged layer — it stores YNAB_ACCESS_TOKEN (server-side secret) and uses it for all upstream calls; therefore server compromise or token leakage leads to upstream access.

- Critical security components: authentication/authorization is effectively absent for client callers (no login endpoints, no JWT or SSO), while server-side secret handling is centralized in /target-repo/server/ynabProxy.js (see lines ~74-82 where process.env.YNAB_ACCESS_TOKEN is read). Caching (cacheStore Map) and inflight dedupe are implemented in memory in the same module — these can influence data availability and resource exhaustion. CSP is configured via meta tag in /target-repo/index.html (weak policy: 'unsafe-inline'/'unsafe-eval'). Deployment headers are configured in /target-repo/vercel.json (CORS headers applied to /api/*).

Security implications: Minimal server code reduces large attack surface but concentrates privilege in a single secret. In-memory caches and optional in-process rate-limiting mean scaling or multi-instance deployments need operational controls to avoid bypassable rate-limits and inconsistent caches. Weak CSP and permissive CORS increase exploitation risk for any client-side XSS or link-based attack.

---

## 3. Authentication & Authorization Deep Dive

Authentication mechanisms: None for callers. There are no login, logout, token refresh, or password reset endpoints. The only authentication in code is outbound: the server reads a single upstream token and attaches it to outgoing YNAB requests. Evidence:
- /target-repo/server/ynabProxy.js — accessToken read: const accessToken = process.env.YNAB_ACCESS_TOKEN; if (!accessToken) return buildError(500, ...). (lines ~74-82 and ~116-121 where Authorization: `Bearer ${accessToken}` is attached).

Exhaustive list of auth-related endpoints: There are no application endpoints used for user authentication. The only networked endpoints are the static SPA + /api/ynab proxy. Therefore there are no endpoints for login/logout/session management to enumerate. The repo contains no JWT/OAuth/SSO flows: no usage of jsonwebtoken, passport, or oidc libraries; no callback endpoints. Explicit search and code review confirmed: no JWT signing/verification or OAuth state/nonce validation code exists.

Session management and cookie security: The codebase does not implement server-side sessions or set cookies for auth. I searched for Set-Cookie / SameSite / HttpOnly / Secure and found no application code configuring cookies. Explicit evidence: no Set-Cookie occurrences in server code; thus there are no lines where cookie flags are configured (the repo lacks session-handling middleware). Recommendation: if you add session cookies, set HttpOnly, Secure and an appropriate SameSite value.

Authorization model and bypasses: Because the proxy does not authenticate callers, it acts as an unauthenticated gateway that uses a server-secret to access upstream data. This is a functional authorization bypass: any network client that can reach /api/ynab/* can retrieve YNAB data allowed by the server token. The trust boundary to mitigate is: only the server should hold the secret and only authorized callers should be permitted to retrieve user-specific data. Current code does not enforce this. Potential privilege escalation: if an attacker can submit requests that cause the server to act on user-privileged actions (not present currently since proxy restricts to GET), they would act with server privileges; but even reading data is sensitive if intended to be user-limited.

SSO/OAuth/OIDC flows: Not applicable — no code implementing these flows, thus no callback endpoints or state/nonce validation code to audit.

---

## 4. Data Security & Storage

Database security: No server-side database or persistent store exists in the application. I found no references to database clients or DATABASE_URL. Data is fetched from YNAB and cached in server memory (Map), stored in the browser (service worker cache and localStorage), or included in downloadable HTML. Files implicated: /target-repo/server/ynabProxy.js (cacheStore/inflightStore), /target-repo/public/sw.js & /target-repo/dist/sw.js (Service Worker caching), and localStorage helpers (/target-repo/utils/subscriptions/subscriptionStorage.ts, /target-repo/utils/goals/goalStorage.ts).

Sensitive data flows: Transaction-level data (payee_name, memo, amounts, dates) flows from the YNAB API -> server/ynabProxy.js -> client services (/target-repo/services/ynabService.ts) -> UI and service worker cache -> localStorage / downloadable reports (generateStandaloneHtml). Example: YNAB response is fetched in server/ynabProxy.js and returned to client; service worker code in /target-repo/public/sw.js will clone and cache API responses (caches.open(API_CACHE_NAME).then(cache.put(request, cachedResponse))). The downloadable HTML generator /target-repo/services/htmlGenerator.ts includes payee names and amounts in the generated document (escaped for some fields but not all — see XSS section). These flows mean PII-like transaction data is stored and can be recovered from the browser cache or localStorage on client devices.

Secrets management and encryption: The single server runtime secret is YNAB_ACCESS_TOKEN (process.env.YNAB_ACCESS_TOKEN in /target-repo/server/ynabProxy.js). There is an explicit .env.example listing VITE_YNAB_TOKEN and VITE_GEMINI_API_KEY and a warning that VITE_ variables will be embedded into the client bundle if set at build time (/target-repo/.env.example). The code contains no custom cryptography libraries for key management, no use of KMS/Vault, and no encryption-at-rest implementation. Recommendation: keep YNAB_ACCESS_TOKEN in platform secrets (not VITE_*), rotate it regularly, and ensure CI/build does not set VITE_YNAB_TOKEN.

Multi-tenant isolation: Not applicable — there is no multi-tenant DB partitioning model in code. However, because the server proxies requests using a single server token, there is potential for data exposure across logical user boundaries if the proxy is not augmented to enforce per-user authorization.

---

## 5. Attack Surface Analysis

External Entry Points (in-scope):
1. GET /api/ynab and GET /api/ynab/* (proxy)
   - Handlers and evidence:
     - Node server: /target-repo/server/index.js routes requests beginning with '/api/ynab' to handleProxy (see routing check: if (req.url.startsWith('/api/ynab')) { handleProxy(req,res); }).
     - Proxy implementation: /target-repo/server/ynabProxy.js (enforces GET-only, uses process.env.YNAB_ACCESS_TOKEN when making outbound requests). Lines of interest: method check (if (method !== 'GET') return 405) and token usage (const accessToken = process.env.YNAB_ACCESS_TOKEN; Authorization: `Bearer ${accessToken}` attached to outbound fetch).
     - Serverless wrappers (same logic): /target-repo/api/ynab.js and /target-repo/netlify/functions/ynab.js. Deployment rewrites: /target-repo/netlify.toml and /target-repo/vercel.json.
   - Auth required: NO (no client authentication enforced).
   - Input forwarded upstream: path suffix and query string; client headers influence rate-limiting keys (getClientId reads x-forwarded-for) but Authorization to upstream is server-side token only.
   - Security impact: unauthenticated data exposure, scraping, and reliance on server token privileges.

2. Static SPA endpoints and PWA assets
   - Files: /target-repo/dist/index.html, /target-repo/dist/assets/*, /target-repo/dist/sw.js, /target-repo/dist/manifest.json. Source equivalents are /target-repo/index.html, /target-repo/public/sw.js, /target-repo/public/manifest.json.
   - Service worker caches /api/ynab responses (public/sw.js). The service worker also contains caching logic that can serve cached API data while offline — risk for PII persistence on client devices.

3. Downloadable report generator (client-side) — indirect network risk
   - UI accepts compressed shared data via query/hash parameter: code reads new URLSearchParams(window.location.search).get('data') or window.location.hash.split('data=')[1] in /target-repo/hooks/useReportData.ts (lines ~747-751). That shared data is decompressed (LZString.decompressFromEncodedURIComponent) and parsed (JSON.parse in /target-repo/utils.ts lines ~229-236). The decompressed values are used by generateStandaloneHtml in /target-repo/services/htmlGenerator.ts to produce a downloadable HTML file (downloadHtmlFile in /target-repo/utils.ts lines ~143-152). This flow can be abused to craft malicious shared links which cause a victim to download/open an HTML file containing attacker-controlled content (see XSS section).

Internal Service Communication & Trust Relationships:
- The server trusts headers like X-Forwarded-For and Host when forming rate-limiting keys and for parsing the incoming URL (resolveTargetUrl uses new URL(requestUrl, `http://${host||'localhost'}`) in /target-repo/server/ynabProxy.js). If the app is not deployed behind a trusted reverse proxy that sets these headers, an attacker can spoof them. The server's logic uses these headers for clientId and cache key construction (getClientId reads headers['x-forwarded-for']). This creates potential for rate-limit bypass and cache key manipulation.

Input Validation Patterns:
- The proxy validates HTTP method (only GET allowed) but does not validate or whitelist specific path segments or query parameters; it forwards path + search to the fixed upstream host. Static file serving uses path normalization and start-with checks to prevent directory traversal (resolveFilePath in /target-repo/server/index.js uses normalize(join(distDir, sanitized)) and verifies startsWith(distDir)). Client-side decompressed shared data is JSON-parsed but not validated beyond structure; some values get escaped before being inserted into HTML templates while some formatted values are inserted raw (services/htmlGenerator.ts).

Background Processing:
- No background job system or message queue was found. Caching and inflight dedupe logic are in-process synchronous Maps in /target-repo/server/ynabProxy.js.

Out-of-scope components (not network accessible):
- Build/test scripts in /target-repo/scripts/* (CLI), .git hooks samples, and local-only utilities are out-of-scope for external attacker testing.

---

## 6. Infrastructure & Operational Security

Secrets management: The repo expects YNAB_ACCESS_TOKEN to be present in the server runtime environment and reads it in /target-repo/server/ynabProxy.js (const accessToken = process.env.YNAB_ACCESS_TOKEN). There is a clear operational risk: if operators set VITE_YNAB_TOKEN or other VITE_* build-time variables, those values would be embedded into the client bundle and leak publicly. Evidence: /target-repo/.env.example lists VITE_YNAB_TOKEN and VITE_GEMINI_API_KEY and warns about client embedding.

Configuration security: Security headers are configured only at the deployment manifest level for CORS in /target-repo/vercel.json. Important missing headers (not set server-side) include HSTS, X-Content-Type-Options: nosniff, X-Frame-Options or CSP via HTTP header. A CSP meta tag exists in /target-repo/index.html but it is weak (includes 'unsafe-inline' and 'unsafe-eval') and can be overridden or bypassed if an attacker can control served HTML in some flows.

External dependencies: Key third-party clients and libs are present in package.json: React, Vite, @google/generative-ai, lz-string, tailwind/postcss, etc. Special caution: generativelanguage.googleapis.com is allowed in connect-src in the CSP meta tag (index.html). If any generative API keys were used client-side (VITE_ variables), that would expose third-party credentials. The Google generative client appears in dependencies but I did not find a server-side usage that would securely house that API key.

Monitoring & logging: The server prints basic logs and error messages (console.log/console.error) in /target-repo/server/index.js and /target-repo/server/ynabProxy.js. There is no structured logging, no audit log of proxied requests, and no evidence of alerting or security event pipelines (SIEM). If required for production, add structured logs and audit trails for proxy access and secrets usage.

---

## 7. Overall Codebase Indexing

Repository layout and discoverability: The codebase is organized as a single full-stack project with client sources, public assets, server code, and deployment shims in the root under a top-level directory (referred here as /target-repo). Key folders/files:
- /target-repo/src or client files (React/TSX) and supporting hooks/services (e.g., /target-repo/services/ynabService.ts, /target-repo/hooks/useReportData.ts).
- /target-repo/public (PWA assets: sw.js, manifest.json)
- /target-repo/server (Node static server + proxy: index.js, ynabProxy.js)
- /target-repo/api and /target-repo/netlify/functions (serverless adapters for the same proxy logic)
- /target-repo/dist (Vite production build output)
- /target-repo/package.json, vite.config.ts, tsconfig.json, .env.example

This structure concentrates all security-relevant code in a small number of files (server/index.js, server/ynabProxy.js, api/ynab.js, netlify/functions/ynab.js, public/sw.js, services/htmlGenerator.ts). That makes review and hardening efficient: a small set of files controls most of the privilege, secrets handling, and attack surface. However, client-side code (many components/hooks) still contains potential flows for XSS and storage that must be inspected before enabling auth or embedding secrets into the build.

---

## 8. Critical File Paths

Configuration:
- /target-repo/package.json
- /target-repo/vite.config.ts
- /target-repo/vercel.json
- /target-repo/netlify.toml
- /target-repo/.env.example
- /target-repo/tsconfig.json
- /target-repo/dist/* (production build output)

Authentication & Authorization (secrets & proxy):
- /target-repo/server/ynabProxy.js  (primary server-side secret use and proxy logic; see lines ~74-121)
- /target-repo/server/index.js (server routing — routes /api/ynab to the proxy)
- /target-repo/api/ynab.js (Vercel serverless wrapper)
- /target-repo/netlify/functions/ynab.js (Netlify function wrapper)

API & Routing:
- /target-repo/server/index.js (static file serving and proxy routing)
- /target-repo/server/ynabProxy.js (proxy implementation, caching, inflight dedupe, rate limiting)
- /target-repo/services/ynabService.ts (client-side service calling /api/ynab)
- /target-repo/vercel.json (headers and rewrites for /api/*)

Data Models & DB Interaction:
- /target-repo/types.ts (Y N A B transaction types and shapes)
- Note: No server-side DB; data is in-memory and client-side caches.

Sensitive Data & Secrets Handling:
- /target-repo/server/ynabProxy.js (process.env.YNAB_ACCESS_TOKEN read and used)
- /target-repo/.env.example (notes about VITE_ variables risk)

Middleware & Input Validation:
- /target-repo/server/index.js (resolveFilePath path normalization & startsWith check)
- /target-repo/server/ynabProxy.js (method check, resolveTargetUrl parsing, getClientId reads X-Forwarded-For)

Logging & Monitoring:
- /target-repo/server/index.js (console.log startup)
- /target-repo/server/ynabProxy.js (console.error on fetch failure)

Infrastructure & Deployment:
- /target-repo/vercel.json (CORS headers / rewrites)
- /target-repo/netlify.toml (redirect for Netlify functions)
- /target-repo/api/ynab.js (serverless function entry)

XSS & Render Contexts (critical sinks):
- /target-repo/services/htmlGenerator.ts — generateStandaloneHtml(template) lines of concern:
  - escapeHtml helper: /target-repo/services/htmlGenerator.ts lines ~9-17
  - formatCurrency inserted without escaping: /target-repo/services/htmlGenerator.ts lines ~82, ~158 (formatCurrency(...) inserted raw into HTML template)
  - inline onclick handler generation: /target-repo/services/htmlGenerator.ts line ~77 (onclick="toggleCard('cat-${index}')").

XSS input source & download flow:
- /target-repo/hooks/useReportData.ts — reads shared compressed data from URL (new URLSearchParams(window.location.search).get('data') or window.location.hash.split('data=')[1]) (lines ~747-751)
- /target-repo/utils.ts — decompressData uses LZString.decompressFromEncodedURIComponent and JSON.parse (lines ~224-236)
- /target-repo/utils.ts — downloadHtmlFile(blob) creates downloadable HTML and URL.createObjectURL (lines ~143-152)

XSS test/eval sink (non-runtime but present):
- /target-repo/services/ynabProxy.test.ts — uses eval-wrapped dynamic import: return (0, eval)(`import(${JSON.stringify(fileUrl)})`); (line ~5)

Service Worker / Caching (PII at rest):
- /target-repo/public/sw.js (service worker source) and /target-repo/dist/sw.js (built) — caches '/api/ynab' responses into API cache (lines ~154-176) and stores clones of responses.

SSRF / External request tracing:
- /target-repo/server/ynabProxy.js — resolveTargetUrl uses new URL(requestUrl, `http://${host||'localhost'}`) and constructs targetUrl = `${YNAB_BASE_URL}${path}${url.search}`; YNAB_BASE_URL is fixed to 'https://api.ynab.com/v1' (no arbitrary host selection). (resolveTargetUrl and fetch call are around lines ~54-72 and ~114-121.)

Other client storage & local persistence:
- /target-repo/utils/subscriptions/subscriptionStorage.ts (localStorage key 'harcama-takip-subscriptions')
- /target-repo/hooks/useIOSInstallPrompt.ts (localStorage keys for install prompt)
- /target-repo/utils/merchantRules.ts, /target-repo/utils/goals/goalStorage.ts, /target-repo/components/CollapsibleSection.tsx

---

## 9. XSS Sinks and Render Contexts

Summary of confirmed XSS-relevant sinks (network-facing): the most actionable vector is the "shared data -> downloadable HTML" flow that can include attacker-controlled strings in a generated HTML file that a victim will open locally. The application accepts compressed shared payloads via the URL, decompresses and JSON.parse()s them, and uses some fields (currencySymbol, currencyCode, formatted currency output) without escaping when composing a downloadable HTML report. Because the generated HTML includes inline scripts and event handlers, an attacker-controlled value can lead to stored/executable content when the victim opens the downloaded file.

Exact locations and rationale (filepath + lines):
- Source of attacker-controlled data: /target-repo/hooks/useReportData.ts
  - Lines ~747-751: reads shared data from the URL/hash: const shared = new URLSearchParams(window.location.search).get('data') || window.location.hash.split('data=')[1]; if (shared) { const data = decompressData(shared); ... }
- Decompression & parsing: /target-repo/utils.ts
  - Lines ~229-236: decompressData uses LZString.decompressFromEncodedURIComponent(compressed) and JSON.parse(json) to obtain values including currencySymbol and currencyCode. JSON.parse here deserializes attacker-controlled payload into runtime values.
- Download and HTML creation: /target-repo/utils.ts
  - Lines ~143-152: downloadHtmlFile constructs a Blob from the content and triggers a file download (URL.createObjectURL). This gives an attacker a way to get a victim to open a crafted HTML file.
- Template generation & raw insertions: /target-repo/services/htmlGenerator.ts
  - escapeHtml helper: lines ~9-17 (exists and is used for names/labels)
  - Unescaped formatted output: formatCurrency(...) is inserted directly into the template at lines ~82 and ~158 and formatDateRange(...) inserted without explicit escaping at ~162. The currency symbol used by formatCurrency can be set from decompressed shared data in the earlier step.
  - Inline event handler included: onclick="toggleCard('cat-${index}')" at ~77 — generated HTML contains inline scripts/handlers.

Attack vector and exploitability: An attacker crafts a compressed data payload where currencySymbol (or another field used without escaping) contains an HTML/JS payload, then crafts a URL linking to the application with data=COMPRESSED_PAYLOAD. A victim who visits the link triggers the app to decompress+parse and then can choose to download a standalone HTML report (downloadHtmlFile). If the generated HTML contains the unescaped malicious payload, the victim opening the downloaded file in their browser will execute the injected script. The presence of inline scripts and inline handlers in the generated HTML and the app’s CSP policy allowing 'unsafe-inline'/'unsafe-eval' increases the likelihood of successful exploitation.

Other XSS-related observations:
- No instances of innerHTML, document.write, insertAdjacentHTML, or React dangerouslySetInnerHTML were found in the runtime application code. However, the downloadable HTML pipeline composes raw HTML strings (a server-less vector triggered by the client) and therefore is a high-priority sink.
- Test-time eval usage: /target-repo/services/ynabProxy.test.ts line ~5 calls return (0, eval)(`import(${JSON.stringify(fileUrl)})`); this is non-runtime but demonstrates eval usage that should not be copy-pasted into production code paths.

Remediation recommendations (immediate):
1. Escape all values included in generated HTML: wrap formatCurrency(...) output and any currency symbol insertion with an HTML-escape function (escapeHtml) before embedding into template in /target-repo/services/htmlGenerator.ts.
2. Remove inline script attributes and inline script blocks from generated HTML where possible; prefer injecting data in JSON blob that the page sanitizes at runtime.
3. Harden CSP: move CSP into an HTTP response header set by the server and remove 'unsafe-inline'/'unsafe-eval' in /target-repo/index.html. If inline scripts are required, use nonces or hashes.

---

## 10. SSRF Sinks

Findings: No server-side SSRF sink that allows an attacker to control the outbound request hostname was found.

Evidence and reasoning:
- The only server-side outbound HTTP client is in /target-repo/server/ynabProxy.js. It constructs the outbound URL as:
  - resolveTargetUrl(requestUrl, host) -> const url = new URL(requestUrl, `http://${host||'localhost'}`); const path = url.pathname.replace(/^\/api\/ynab/, '') || '/'; return { targetUrl: `${YNAB_BASE_URL}${path}${url.search}`, ... }.
  - YNAB_BASE_URL is a fixed string: 'https://api.ynab.com/v1'. The fetch to upstream uses fetchWithTimeout(targetUrl, { headers: { Authorization: `Bearer ${accessToken}`, ... } }). These calls appear around lines ~54-72 (resolveTargetUrl) and ~114-121 (fetchWithTimeout & proxy request) in /target-repo/server/ynabProxy.js.
- Because the code always prefixes path+search onto the fixed YNAB_BASE_URL, user-controllable input affects only the path and query being requested at api.ynab.com — it does not permit fetching arbitrary hosts (no raw net.Dial, no axios({url: userInput}) to variable host, no file read-from-URL constructs). Therefore SSRF to arbitrary internal hosts is not possible via the server proxy code as implemented.

Caveats and operational notes:
- resolveTargetUrl uses new URL(requestUrl, `http://${host||'localhost'}`) where host is derived from the Host header passed into the function. While the base used there is only used to parse the requestUrl into pathname/search, absolute-form request targets or unexpected Host header behavior could affect parsing. Recommendation: ensure server rejects absolute-form request-targets from untrusted clients and do not trust Host/X-Forwarded-For unless provided by a trusted proxy.

---

### Critical file paths (recap)
(Ordered by priority for manual review)
1. /target-repo/server/ynabProxy.js  (primary - token usage, proxy logic, caching, rate-limiting)
2. /target-repo/server/index.js  (server routing and static-file serving)
3. /target-repo/api/ynab.js  (serverless adapter)
4. /target-repo/netlify/functions/ynab.js  (Netlify adapter)
5. /target-repo/vercel.json  (deployment headers and CORS configuration)
6. /target-repo/netlify.toml  (Netlify redirect mapping)
7. /target-repo/index.html  (CSP meta tag and CSP details)
8. /target-repo/public/sw.js  and /target-repo/dist/sw.js  (service worker caching of API responses)
9. /target-repo/services/htmlGenerator.ts  (downloadable HTML generation — XSS sink)
10. /target-repo/hooks/useReportData.ts  (shared data reading from URL; source of attacker-controlled data)
11. /target-repo/utils.ts  (decompressData and downloadHtmlFile implementations)
12. /target-repo/services/ynabService.ts  (client service calling /api/ynab)
13. /target-repo/services/ynabProxy.test.ts  (eval in tests — code smell)
14. /target-repo/.env.example  (VITE_ token warnings — build-time secret embed risk)
15. /target-repo/utils/subscriptions/subscriptionStorage.ts  (localStorage key for PII)
16. /target-repo/types.ts  (transaction data types — what to look for)

---

## Appendix: Immediate, High-Priority Action Items for Penetration Testers

1. Validate /api/ynab is reachable externally and enumerate accessible paths. The proxy does not require authentication — test for data leakage using many common YNAB endpoints. Confirm whether the server or platform restricts access by origin or IP in production.
2. Test CORS/credential configuration: verify responses include Access-Control-Allow-Origin: * and Access-Control-Allow-Credentials: true (vercel.json). Use cross-origin requests to confirm whether the combination allows data exfiltration to third-party sites from a victim browser.
3. Reproduce the downloadable report XSS: craft compressed data payloads where currencySymbol or similar display fields contain HTML/JS; visit the app with data=payload and attempt to download and open the generated HTML to confirm whether a script executes. Focus on the path: /target-repo/hooks/useReportData.ts -> /target-repo/utils.ts::decompressData -> /target-repo/services/htmlGenerator.ts -> /target-repo/utils.ts::downloadHtmlFile.
4. Check for rate-limit bypass: test whether spoofing X-Forwarded-For headers causes per-client counters to be reset or alter rate-limit behavior (getClientId in /target-repo/server/ynabProxy.js uses headers['x-forwarded-for']).
5. Inspect built artifacts in /target-repo/dist for accidental secret embedding (search for known secret names or patterns). Confirm that no VITE_* tokens are embedded.

---

End of analysis.
