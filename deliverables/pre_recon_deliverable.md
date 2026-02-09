# Pre-Reconnaissance Report

## Port Discovery (naabu)
Status: Skipped
Naabu scan was not performed in this phase.

## Network Scanning (nmap)
Status: Skipped  
Nmap scan was not performed in this phase.

## Subdomain Discovery (subfinder)
Status: Skipped
Subfinder scan was not performed in this phase.

## Technology Detection (whatweb)
Status: Skipped
WhatWeb scan was not performed in this phase.

## Code Analysis
# Penetration Test Scope & Boundaries

**Primary Directive:** This report is limited to the network-reachable attack surface of the application as present in the source code. All findings below are tied to code evidence (file paths and line numbers) and describe how an external attacker could interact with the deployed application.

### In-Scope: Network-Reachable Components
- Public SPA static files served by the Node server (dist/). Evidence: /target-repo/server/index.js (serveStatic implementation and distDir usage) — see lines 9 and 49–78.
- Public proxy API: /api/ynab/* exposed by Node server and by Netlify/Vercel platform wrappers. Evidence: /target-repo/server/index.js (routing to handleProxy lines 91–102 and handleProxy lines 80–89); /target-repo/server/ynabProxy.js (proxyRequest implementation lines 74–158); platform routing in /target-repo/netlify.toml and /target-repo/vercel.json.
- Service worker endpoints and Cache Storage for same-origin requests (dist/public sw.js). Evidence: /target-repo/public/sw.js (API_PATTERNS includes '/api/ynab' lines 23–26 and caching logic lines 154–176) and built sw at /target-repo/dist/sw.js.
- Any client-side operations that issue requests to the server-side proxy (BASE_URL = '/api/ynab') — evidence: /target-repo/services/ynabService.ts (BASE_URL line 4 and calls such as getBudgets lines 175–177).

### Out-of-Scope: Local-only or non-network components
- CLI and build scripts, test harnesses and developer utilities (e.g., /target-repo/scripts/*, tests under /target-repo/tests/*) are out-of-scope unless exposed by an in-scope network route. Examples: /target-repo/scripts/smoke-deploy.cjs, /target-repo/tests/**.
- Local tooling that reads files (contrast-audit.cjs, test scripts) is out-of-scope.

---

## 1. Executive Summary

This repository implements a TypeScript React single-page application (Vite) served as static assets and a minimal Node.js HTTP server whose primary dynamic capability is a single upstream proxy for YNAB at /api/ynab/*. The server is intentionally small (no Express/Koa) but it proxies client GET requests to https://api.ynab.com/v1 using a server-side secret (YNAB_ACCESS_TOKEN). The surface visible to an external attacker is therefore the SPA and the public proxy endpoint; both must be treated as primary attack surfaces.

The most critical findings for an external attacker are: (1) an XSS vector in the client-side share/download flow that allows unescaped user-supplied currency symbols to be embedded into downloaded HTML (file: /target-repo/services/htmlGenerator.ts with upstream dataflow from /target-repo/hooks/useReportData.ts and /target-repo/utils.ts), and (2) an unprotected, publicly routable server-side proxy that forwards arbitrary path+query to the YNAB API using a single server-managed token (files: /target-repo/server/ynabProxy.js and /target-repo/server/index.js). The proxy is not classic SSRF to arbitrary hosts (upstream host is fixed), but it is effectively an open API-key proxy unless protected by authentication, allowlisting, or rate-limiting. Both findings are backed by exact file locations and code excerpts below and should be prioritized by the red-team as entry vectors into data exfiltration and client-side compromise.

---

## 2. Architecture & Technology Stack

- Framework & Language: The app is a React + TypeScript Single Page Application built with Vite. Evidence: /target-repo/package.json (react, react-dom, vite, typescript), /target-repo/vite.config.ts, and /target-repo/tsconfig.json. The build produces /target-repo/dist which the Node server serves.

- Runtime / Server: A minimal Node.js HTTP server (built-in node:http) serves static files and implements a focused proxy at /api/ynab. Evidence: /target-repo/server/index.js (createServer, serveStatic, handleProxy — routing lines 80–102) and /target-repo/server/ynabProxy.js (proxyRequest, caching, rate-limit logic lines 74–158). There is no heavy server framework (no Express/Koa) nor any DB driver or ORM in the repository.

- Architectural Pattern & Trust Boundaries: The application is a mono-repo that contains the client and a single monolithic server process. Trust boundaries of primary interest:
  - Browser ↔ Server boundary: all client requests to /api/ynab cross this boundary. The server enforces method restriction (GET-only) in proxyRequest (see /target-repo/server/ynabProxy.js lines 74–77), but the endpoint does not implement per-request authentication — the server supplies a single server-side YNAB token (process.env.YNAB_ACCESS_TOKEN). This creates a trust boundary where the server-side token is used to access protected YNAB resources on behalf of potentially unauthenticated callers.
  - Server ↔ YNAB upstream boundary: the proxy always calls a fixed host (YNAB_BASE_URL = 'https://api.ynab.com/v1') but with a server Authorization header (see proxy auth lines 116–119). This means the server can access privileged data upstream even if callers are unauthenticated locally. The server also caches payloads in-memory (cacheStore — /target-repo/server/ynabProxy.js lines 17 and 124–126), expanding the blast radius of any compromise.

- Security-relevant components: CSP is present in the static HTML (index.html and /dist/index.html) but uses 'unsafe-inline' and 'unsafe-eval' which weakens protection (see /target-repo/index.html lines 28–39). Service worker and client-side Cache Storage are used (public/sw.js lines 23–26 and 154–176), and Vite/webpack style build-time env variables (VITE_*) are present in .env.example and vite-env.d.ts (risk: VITE_* envs embed in client) — see /target-repo/.env.example and /target-repo/vite-env.d.ts.

---

## 3. Authentication & Authorization Deep Dive

Authentication/Authorization mechanisms: There is no application-level authentication, JWT issuance, OAuth code-exchange, or RBAC enforcement implemented in the runtime code. Multiple searches returned only documentation references to OAuth in docs/, but no runtime passport/oidc/jwt code paths. Evidence: grep/no-runtime-auth results and the absence of auth handlers. In practice, the application uses a single server-level secret (YNAB_ACCESS_TOKEN) read from process.env in /target-repo/server/ynabProxy.js (see lines 79–82 and 116–119) to authenticate to the YNAB API on behalf of callers.

Exhaustive list of authentication endpoints: None. There are no login, logout, token refresh, password reset, or OAuth callback endpoints in the codebase. Explicit evidence: no files implementing /auth/* or /oauth/callback handlers and no jwt.sign/jwt.verify usage. The only Authorization usage is server -> YNAB upstream in /target-repo/server/ynabProxy.js where Authorization: `Bearer ${accessToken}` is set (lines 116–119).

Session Management and Cookie Security: The codebase does not create or manage server-set session cookies. The Node server does not set cookie flags and there is no session store. The proxy forwarding code will forward any headers from the upstream response to the client without filtering (writeNodeResponse function — /target-repo/server/ynabProxy.js lines 160–163: it sets response.headers to res directly). This implies any Set-Cookie from upstream would be passed through verbatim; there is no central place in the app setting HttpOnly, Secure or SameSite flags. Explicit evidence: no Set-Cookie handling or cookie-flag code was found.

Authorization model & bypass scenarios: Because there is no per-request authentication, the /api/ynab endpoint acts as an unauthenticated gateway to YNAB when YNAB_ACCESS_TOKEN is present. An attacker can call /api/ynab with arbitrary paths and queries (for GET) and cause the server to call the server-scoped YNAB API. If YNAB_ACCESS_TOKEN has broad privileges (read/write), then unauthorized data access or actions are possible. Recommendation: require caller auth, enforce per-user scoping, and restrict proxied paths to an allowlist. (See file: /target-repo/server/ynabProxy.js lines 74–82 and resolveTargetUrl lines 54–58.)

SSO/OAuth/OIDC flows: None present. Therefore there are no code locations validating state/nonce. Any future addition of OAuth must include explicit state/nonce generation and validation.

---

## 4. Data Security & Storage

Database Security: No persistent database is present in the codebase. I found no postgres/mysql/mongo clients, no prisma schema/migrations, and no DB connection code. The primary data stores are: (1) server in-memory caches (cacheStore, inflightStore) in /target-repo/server/ynabProxy.js (lines 17–19 and 124–126), (2) client-side Cache Storage used by the service worker (public/sw.js lines 154–176), and (3) localStorage/sessionStorage persisted keys used by the SPA (examples: persistStartupFatalDiagnostic in /target-repo/utils.ts lines 32–46, and CHUNK_RELOAD_GUARD_KEY uses sessionStorage in /target-repo/App.tsx lines 268–276).

Sensitive data flows: YNAB responses (transactions, payee_name, account names, amounts, memos) flow from upstream -> server proxy -> browser UI. Evidence: /target-repo/services/ynabService.ts (fetch calls to /api/ynab and subsequent parsing of data.data.transactions; see lines ~175–220), /target-repo/types.ts defining YNABTransaction fields (payee_name, amount), and /target-repo/server/ynabProxy.js which returns JSON payloads (writeNodeResponse, lines 160–163). The service worker caches API responses (public/sw.js lines 154–176) and the server caches responses in-memory (ynabProxy.js lines 124–126). The app also supports generating share links that embed compressed report data containing payee names and amounts (compressData in /target-repo/utils.ts lines 165–226) and generating downloadable HTML reports (generateStandaloneHtml in /target-repo/services/htmlGenerator.ts), which embeds formatted currency and other report contents.

PII exposure and logs: The code logs network errors and occasionally includes response-derived messages into logs (e.g., services/ynabService.ts builds an errorMessage from response.json() — lines 146–152). The server prints console.error('[ynabProxy] Failed to fetch', error) (ynabProxy.js line 149). LocalStorage diagnostics (persistStartupFatalDiagnostic — /target-repo/utils.ts lines 32–46) persist messages that might include sanitized error text. Recommendations: scrub logs, avoid persisting raw response bodies to localStorage, and default sharing to a redacted/summary mode.

Encryption & transport: Server -> YNAB is using HTTPS (YNAB_BASE_URL = 'https://api.ynab.com/v1'), so transport to upstream is encrypted. The Node server listens on plain HTTP in source (createServer), so production deployment MUST terminate TLS in front of the server (platform load balancer / reverse proxy) and enforce HSTS. There is no encryption-at-rest implemented for caches; in-memory and client cache storage are not encrypted.

Multi-tenant data isolation: The app is single-tenant in code. There is no multi-tenant data partitioning logic. If the single server token were shared across users, it becomes a global credential with no per-user isolation. Recommend using per-user tokens or server-side user authentication and mapping to resource-level authorization checks.

---

## 5. Attack Surface Analysis

External Entry Points (confirmed in-scope):
- GET / (SPA index) and other static assets under /index.html and /assets/* — served by /target-repo/server/index.js (resolveFilePath/serveStatic lines 40–78). The SPA contains client-side logic and can be used as the delivery vector for social-engineering (phishing) and XSS payloads loaded into the victim's browser.

- GET /api/ynab/* — server-side proxy. Exact routing: /target-repo/server/index.js checks req.url.startsWith('/api/ynab') (lines 91–102) and calls handleProxy which calls proxyRequest (ynabProxy.js lines 74–158). The proxy enforces GET-only (proxyRequest lines 74–77) and uses a server-side token (process.env.YNAB_ACCESS_TOKEN lines 79–82) to call the YNAB API. This endpoint is the highest-value attack surface because it exposes the server’s upstream token to potential misuse.

Trust relationships and internal service communication: The Node server trusts its environment to hold secrets (YNAB_ACCESS_TOKEN) and (optionally) an in-memory flag for rate-limiting (YNAB_PROXY_RATE_LIMIT). The server trusts the Vercel/Netlify platform routing to implement CORS/headers as configured in /target-repo/vercel.json and /target-repo/netlify.toml. The service worker (client-side) trusts same-origin responses and caches them; any cross-origin fetch will be blocked by the SW code (public/sw.js lines 149–152). There is a trust assumption that the server is deployed behind TLS and a platform edge providing proper security headers — the code does not enforce these.

Input validation patterns: Static file serving implements path traversal guards (resolveFilePath in /target-repo/server/index.js lines 40–47 that validates resolved path startsWith distDir). Proxy request handling constructs a URL via new URL(requestUrl, `http://${host}`) and then builds targetUrl = `${YNAB_BASE_URL}${path}${url.search}` (ynabProxy.js lines 54–58). The proxy restricts method to GET (ynabProxy.js lines 74–77) and offers optional local rate-limiting (ynabProxy.js lines 3–5 and checkRateLimit lines 31–46) but default deployment may have the limiter disabled unless YNAB_PROXY_RATE_LIMIT is set. Input validation for proxied path segments is minimal — allowlisting of YNAB paths is not implemented.

Background processing & jobs: Service worker background sync/caching runs in client context and caches API responses (public/sw.js lines 154–176). There are no server-side background workers or scheduled jobs found in the repository that are network-triggerable.

Notable out-of-scope components (brief): build/test scripts (/target-repo/scripts/*, /target-repo/tests/*), local utilities and CI scripts (smoke-deploy.cjs), and docs — none are network-exposed by the application server and are excluded from the attack surface.

---

## 6. Infrastructure & Operational Security

Secrets Management: The server expects YNAB_ACCESS_TOKEN to be provided via environment variables and validates presence (ynabProxy.js lines 79–82). The repository includes a .env.example that warns against embedding VITE_ prefixed secrets into the client bundle (/target-repo/.env.example). There is no integration with a secrets manager in code; developers should ensure this variable is injected securely via platform secret storage and rotated regularly.

Configuration Security: There is no Dockerfile, docker-compose.yml, or k8s manifests in the repository (search: none found). Platform-level security headers are configured in /target-repo/vercel.json (headers for /api/* set Access-Control-Allow-Origin: '*' and Access-Control-Allow-Credentials: 'true' — see /target-repo/vercel.json lines 19–24). This origin/credentials pairing is misconfigured: Access-Control-Allow-Credentials:true must not be used with wildcard '*' origin. Missing security headers: code/config does not add Strict-Transport-Security (HSTS), X-Content-Type-Options, X-Frame-Options, or Referrer-Policy. Index HTML sets a CSP meta, but it includes 'unsafe-inline' and 'unsafe-eval' (index.html lines 28–39) which weakens CSP effectiveness.

External Dependencies & Supply Chain: The package.json lists multiple third-party dependencies (react, @google/generative-ai, framer-motion, recharts, tailwindcss, vite). These add supply-chain risk. No package integrity verification or lockfile audits are present in code; the repo includes package-lock.json but CI-level dependency scanning should be enforced. The presence of @google/generative-ai and references to generativelanguage.googleapis.com in CSP (index.html connect-src) indicate third-party network calls are expected by the client.

Monitoring & Logging: Logs are ad hoc (console.error/console.log in server and client). There is no central structured logging or audit trail, and no explicit mechanisms for alerting on anomalous proxy access. The server logs proxy errors (ynabProxy.js line 149) and the client logs error messages derived from upstream (services/ynabService.ts lines 146–156), which could leak sensitive details into logs. Recommendation: use structured logging, scrub sensitive fields, and emit audit events for /api/ynab usage.

---

## 7. Overall Codebase Indexing

Directory and file organization: The repository is a single TypeScript React app with a small server component. Top-level items of interest:
- /package.json, package-lock.json — project manifest and dependency lock.
- /vite.config.ts, /tsconfig.json — build tooling.
- /index.html and /dist/* — client entry and built outputs.
- /public/* — public assets including service worker /manifest.
- /server/* — Node server files: index.js (static file serving + router) and ynabProxy.js (proxy logic, caching, rate-limiting).
- /services, /hooks, /utils, /components — client app source code (React components, hooks, services such as services/ynabService.ts and services/htmlGenerator.ts).
- /netlify and /vercel.json — platform routing configuration and function wrappers (netlify/functions/ynab.js re-exports same proxy logic).

How this structure affects discovery: Security-relevant code is concentrated in server/ (proxy) and services/htmlGenerator.ts + hooks/useReportData.ts + utils.ts (share/download/data flows). The service worker (public/sw.js) and platform headers (vercel.json) are also critical. Because the server is small and uses the Node built-in http module, manual review is straightforward — there are only a few files that handle network input and sensitive flows. This reduces blind spots but increases risk because a small misconfiguration (open proxy, mis-set envs) has high impact.

---

## 8. Critical File Paths

Configuration
- /target-repo/.env.example
- /target-repo/vercel.json
- /target-repo/netlify.toml
- /target-repo/vite.config.ts

Authentication & Authorization
- /target-repo/server/ynabProxy.js (proxyRequest + token usage, validate presence of YNAB_ACCESS_TOKEN lines 74–82 and Authorization header lines 116–119)
- /target-repo/server/index.js (handleProxy routing to /api/ynab lines 80–102)
- /target-repo/netlify/functions/ynab.js (Netlify function wrapper lines 3–13)

API & Routing
- /target-repo/server/index.js (static serving, SPA fallback, routing lines 40–78 and 91–102)
- /target-repo/server/ynabProxy.js (proxy implementation lines 54–121)
- /target-repo/services/ynabService.ts (client calls to /api/ynab, BASE_URL line 4 and getBudgets lines 175–177)

Data Models & DB Interaction
- /target-repo/types.ts (YNABTransaction, YNABAccount types — fields: payee_name, amount, account_id)
- Note: No database files present (no migrations, no prisma schema)

Sensitive Data & Secrets Handling
- /target-repo/server/ynabProxy.js (reads process.env.YNAB_ACCESS_TOKEN lines 79–82; in-memory cacheStore lines 17 and 124–126)
- /target-repo/.env.example (VITE_* warnings and example tokens)
- /target-repo/vite-env.d.ts (VITE_* env declarations)

Middleware & Input Validation
- /target-repo/server/index.js (resolveFilePath traversal guard lines 40–47)
- /target-repo/server/ynabProxy.js (proxyRequest method guard and path resolution lines 74–77 and 54–58)

Logging & Monitoring
- /target-repo/server/ynabProxy.js (console.error on failures line 149)
- /target-repo/services/ynabService.ts (client-side error message construction lines 146–152)
- /target-repo/utils.ts (persistStartupFatalDiagnostic localStorage writes lines 32–46)

Infrastructure & Deployment
- /target-repo/vercel.json (headers/CORS configuration lines 14–36)
- /target-repo/netlify.toml (rewrites/redirects lines 5–8)

Files involved in XSS / rendering flows (critical)
- /target-repo/services/htmlGenerator.ts (generateStandaloneHtml template; currency insertion at template interpolation lines ~71–158)
- /target-repo/hooks/useReportData.ts (reading ?data= or hash data and calling setCurrency lines 747–756)
- /target-repo/utils.ts (decompressData lines 229–236 and setCurrency/formatCurrency lines 102–114)
- /target-repo/App.tsx (handleDownload/performShare using generateStandaloneHtml and compressData lines 301–306 and 397–400)

Service Worker & Client Caching
- /target-repo/public/sw.js (API_PATTERNS includes '/api/ynab' lines 23–26 and caching logic lines 154–176)
- /target-repo/dist/sw.js (built sw included in dist)

Dependency manifests
- /target-repo/package.json
- /target-repo/package-lock.json

Testing & Scripts (out-of-scope but reference)
- /target-repo/scripts/smoke-deploy.cjs
- /target-repo/tests/**

---

## 9. XSS Sinks and Render Contexts

Summary and prioritized findings:
- High severity — Unescaped currency symbol injection into generated downloadable HTML: user-supplied shared data (URL ?data= compressed payload) can set currencySymbol which flows into setCurrency -> formatCurrency -> generateStandaloneHtml and is interpolated into the HTML without escaping. Files/flow evidence:
  - /target-repo/hooks/useReportData.ts lines 747–756: reads shared payload from URL and calls setCurrency (lines 747–755). Example excerpt: 747: const shared = new URLSearchParams(window.location.search).get('data') || window.location.hash.split('data=')[1]; 749: const data = decompressData(shared); 751: if (data.currencySymbol || data.currencyCode) { ... setCurrency(symbol, code); }
  - /target-repo/utils.ts lines 229–236 and 261–270: decompressData extracts currencySymbol and returns it (e.g., 235: const [, , , , , currencySymbol, currencyCode, shareMode] = minified; and returns currencySymbol at 267–268).
  - /target-repo/utils.ts lines 102–105 and 110–114: setCurrency and formatCurrency set the global currentCurrencySymbol and format strings as `${symbol}${formatted}` without escaping.
  - /target-repo/services/htmlGenerator.ts (generateStandaloneHtml template): multiple interpolations of ${formatCurrency(...)} are present inside the returned HTML template (lines ~71–75, 81–83, 107, 158). The template uses escapeHtml for some text fields but not for formatted currency values.

Render context and exploitability:
- Render context: The generated downloadable file is a full HTML document. The currency symbol is interpolated into the HTML body (element text/content context) but without HTML escaping. Therefore an attacker can inject markup (e.g., <img onerror=...> or <script>...</script>) via currencySymbol into the downloaded file. When the victim opens the downloaded HTML in their browser, the injected markup will execute.
- Exploitability from network: High in practical terms because an attacker can craft a compressed share link (the compressData format is client-side LZString-encoded JSON) and send this link to victims. Once the victim opens the link and downloads/opens the generated HTML, the payload executes. The attack requires user interaction (victim opens the link and downloads/opens the HTML), but the social-sharing flow makes this realistic.

Recommendations and mitigations:
1. Escape currency output before embedding in HTML templates. In /target-repo/services/htmlGenerator.ts replace `${formatCurrency(...)} ` interpolations with `
   ${escapeHtml(formatCurrency(...))}`. escapeHtml is already implemented and used for names — reuse it for currency strings.
2. Whitelist/validate currencySymbol at acceptance (defense-in-depth): in /target-repo/utils.ts setCurrency (lines 102–105) validate incoming symbol against an allowlist or map currencyCode -> canonical symbol; reject or normalize unexpected input containing angle brackets or control characters.
3. Consider adding a restrictive CSP meta to the generated standalone HTML (e.g., disallow scripts) to block inline-script execution even if injected.

Other DOM sinks: Explicit searches for dangerous DOM sinks and eval-style APIs returned negative. The repo does not contain uses of innerHTML/outerHTML/insertAdjacentHTML/document.write/dangerouslySetInnerHTML/Function/eval/vm.runInNewContext/dynamic require/child_process.exec or server-side template engines with unescaped triple-stash. Evidence: extensive repo search returned no matches for those sinks.

Exact locations for the key XSS issue (quick reference):
- /target-repo/hooks/useReportData.ts — lines 747–756 (reading shared payload and applying setCurrency)
- /target-repo/utils.ts — setCurrency lines 102–105; formatCurrency lines 110–114; decompressData lines 229–236 and 261–270
- /target-repo/services/htmlGenerator.ts — generateStandaloneHtml template interpolations at lines ~71–158 (formatCurrency inserted without escaping)

---

## 10. SSRF Sinks

Summary: There are no arbitrary-host SSRF sinks that allow the server to fetch arbitrary user-supplied hosts or perform DNS lookups for arbitrary destinations. The server-side proxy constructs a target URL by appending the client-supplied path and query to a fixed upstream base (YNAB_BASE_URL = 'https://api.ynab.com/v1'), so remote host control is not possible. Evidence: /target-repo/server/ynabProxy.js resolveTargetUrl function lines 54–58 constructs `targetUrl = ${YNAB_BASE_URL}${path}${url.search}` and the fetch call uses that targetUrl (lines 116–121).

However, the proxy presents an important related risk (open API-key proxy): an unauthenticated remote caller can control the path/query appended to the fixed upstream and cause the application server to query arbitrary YNAB API endpoints using the server-side token. Details and evidence:
- Proxy entrypoints and routing: /target-repo/server/index.js routes requests starting with '/api/ynab' to handleProxy (lines 91–102), which passes req.url and headers to proxyRequest (lines 80–89). /target-repo/netlify/functions/ynab.js also wraps the same proxy for Netlify (lines 3–13).
- Proxy behavior: /target-repo/server/ynabProxy.js enforces GET-only (lines 74–77), checks presence of process.env.YNAB_ACCESS_TOKEN (lines 79–82), and performs fetchWithTimeout(targetUrl, { headers: { Authorization: `Bearer ${accessToken}`, ... }}) (lines 116–121).

Exploitability and impact:
- An attacker can craft GET requests to /api/ynab/<any-path>?<query> and cause the server to call the corresponding YNAB API path with the server token. If the token is read-scoped, the attacker can enumerate or exfiltrate data accessible to that token. If the token is write-scoped, dangerous actions might be possible (though the proxy denies non-GET methods by returning 405). The primary attack is therefore data exfiltration via the token.

Mitigations (recommended):
1. Enforce caller authentication and authorization at /api/ynab; require callers to present per-user credentials and map to their permitted YNAB resources.
2. Implement allowlisting of proxied paths — only forward a known set of YNAB endpoints required by the app. Validate path segments (budgetId / UUID format) and query parameters strictly.
3. Use least-privilege server tokens (read-only, narrow scope), rotate them regularly, and monitor for anomalous proxy usage.
4. Enable a robust distributed rate limiter or move rate-limiting to the platform edge; the code’s in-memory Map-based rate limiter (ynabProxy.js lines 17–46) is per-process and disabled by default unless YNAB_PROXY_RATE_LIMIT is 'true'.

Exact SSRF-relevant file locations (quick reference):
- /target-repo/server/ynabProxy.js — resolveTargetUrl (lines 54–58), proxyRequest method guard (lines 74–77), Authorization header (lines 116–119), caching (lines 124–126) and rate-limiter toggle (lines 3–5, checkRateLimit lines 31–46).
- /target-repo/server/index.js — routes /api/ynab to handleProxy (lines 80–102).
- /target-repo/netlify/functions/ynab.js — Netlify wrapper (lines 3–13).

---

Appendix: All critical file paths referenced in this report (repeat)
- /target-repo/package.json
- /target-repo/package-lock.json
- /target-repo/vite.config.ts
- /target-repo/tsconfig.json
- /target-repo/index.html
- /target-repo/dist/index.html
- /target-repo/dist/sw.js
- /target-repo/dist/assets/*
- /target-repo/public/sw.js
- /target-repo/public/manifest.json
- /target-repo/server/index.js
- /target-repo/server/ynabProxy.js
- /target-repo/netlify/functions/ynab.js
- /target-repo/netlify.toml
- /target-repo/vercel.json
- /target-repo/services/ynabService.ts
- /target-repo/services/htmlGenerator.ts
- /target-repo/hooks/useReportData.ts
- /target-repo/utils.ts
- /target-repo/types.ts
- /target-repo/.env.example
- /target-repo/vite-env.d.ts
- /target-repo/public/sw.js
- /target-repo/scripts/smoke-deploy.cjs
- /target-repo/tests/**


Notes on schemas: No OpenAPI/Swagger/GraphQL schema files (*.json, *.yaml, *.yml, *.graphql, *.gql) were found to copy into outputs/schemas/. No schema files were discovered by the Entry Point Mapper.


End of analysis.

---
Report generated at: 2026-02-09T19:36:40+00:00
