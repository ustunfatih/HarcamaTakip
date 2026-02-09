---
# Penetration Test Scope & Boundaries

**Primary Directive:** This report strictly covers the network-accessible attack surface of the application as delivered in the repository. All findings below are confirmed from repository source files and are in-scope only if they can be initiated by a network request handled by the deployed application server (examples: HTTP requests that the Node server, serverless functions, or static host will accept). Out-of-scope components such as test-only helpers, developer-only scripts, build tools, and CI jobs are explicitly excluded except where they affect runtime configuration.

### In-Scope: Network-Reachable Components
- The SPA client assets served from dist (index.html + JS bundles) — served by server/index.js or by platform rewrites (vercel/netlify). These are in-scope because they are delivered over HTTP(S) to end users and define client-side attack surface (XSS, supply-chain).
- The server-side proxy endpoint: /api/ynab/* (GET only). Implementations: server/index.js -> server/ynabProxy.js, serverless wrappers: api/ynab.js (Vercel) and netlify/functions/ynab.js (Netlify). This endpoint is in-scope because it is a network-accessible HTTP endpoint.
- Service worker (public/sw.js / dist/sw.js) that intercepts fetch events and caches API responses — in-scope because it can serve modified responses or cache sensitive data accessible via the network-delivered origin.

### Out-of-Scope: Locally Executable Only
- Test files (e.g., services/ynabProxy.test.ts and transpiled test artifacts in .vitest-dist) and local test helpers that use eval and dynamic import. These are executed only in test environments and are not reachable via the deployed HTTP surface.
- Developer CLI scripts and build tooling (scripts/*.cjs), CI utilities, and ephemeral local tooling not exposed as HTTP endpoints.

---

## 1. Executive Summary

This repository is a hybrid Single Page Application (React + TypeScript, built with Vite) combined with a small server-side proxy that forwards GET requests at /api/ynab/* to the YNAB API using a server-side token. The principal network attack surfaces are: (1) the browser-delivered SPA (client-side XSS, supply-chain and CSP weaknesses), (2) the server-side proxy (/api/ynab/*) which holds a sensitive server-side secret (YNAB_ACCESS_TOKEN) and may forward upstream headers, and (3) the service worker cache that persists API responses client-side.

From an external attacker perspective, the most critical concerns are: permissive CORS and header configuration at the platform layer, the CSP allowing 'unsafe-inline' and 'unsafe-eval', and the client handling of attacker-crafted shared data (a compressed ?data= payload) combined with string-built downloadable HTML. Although the server-side proxy is constrained to a fixed upstream host (low SSRF risk), it exposes sensitive financial data that flows through server memory and the client, and the hosting configuration (vercel.json) applies permissive Access-Control headers that broaden who can call the proxy from other origins.

---

## 2. Architecture & Technology Stack

- Framework & Language: React (React 19) + TypeScript for the client; server-side components use plain Node.js (ES module style). Evidence: package.json, index.tsx, App.tsx, tsconfig.json, server/index.js.
  Security implications: client-side code executes in user browsers and is subject to XSS and supply-chain risks. TypeScript provides developer-time type checks but no runtime memory safety. The Node server is a minimal HTTP server (server/index.js) without built-in TLS or an express-like middleware stack.

- Architectural Pattern: SPA + single-process proxy (hybrid). The SPA is served as static assets with a client-side router. A single server-side proxy component implements /api/ynab/* (server/ynabProxy.js). Platform deployment files (vercel.json and netlify.toml) show serverless wrappers are also supported, mapping the same proxy logic into serverless functions.
  Trust boundary analysis: the browser (untrusted remote) interacts with the origin-hosted SPA and calls /api/ynab/* (trusted server-side proxy). The boundary between untrusted client input and the server is the HTTP interface; the proxy holds the YNAB token and thus any compromise of the proxy or client-side leakage of the token would expose upstream financial data. The service worker forms a cross-cutting trust component — it can serve cached responses to clients and read or store API responses within the browser profile.

- Critical Security Components: authentication is handled solely via a server-side secret (YNAB_ACCESS_TOKEN) used to authenticate to an external API. There is no cookie-based session store, no JWT issuance, and no OAuth flows present in the repository. The CSP is defined as an HTML meta tag in index.html but includes 'unsafe-inline' and 'unsafe-eval', which weakens client-side defenses. Platform headers (vercel.json) set permissive CORS headers for /api/* (Access-Control-Allow-Origin: * with Access-Control-Allow-Credentials: true), which is a misconfiguration and increases the attack surface for cross-origin misuse.

Relevant files (examples):
- /target-repo/index.html (CSP meta tag)
- /target-repo/index.tsx (client bootstrap)
- /target-repo/App.tsx (client wiring)
- /target-repo/server/index.js (server entry, static and route dispatch)
- /target-repo/server/ynabProxy.js (proxy implementation, YNAB_ACCESS_TOKEN usage)
- /target-repo/vercel.json and /target-repo/netlify.toml (platform deployment rules)

---

## 3. Authentication & Authorization Deep Dive

Authentication mechanisms and endpoints:
- There are no user authentication endpoints (login/logout/password reset) implemented in this repository. The only authentication of note is server-to-upstream authentication: the server-side proxy uses a server-only environment variable YNAB_ACCESS_TOKEN to authenticate requests made to the YNAB API. Evidence:
  - /target-repo/server/ynabProxy.js lines ~79-83: checks process.env.YNAB_ACCESS_TOKEN and returns a 500 ConfigurationError if missing.
  - /target-repo/server/ynabProxy.js lines ~116-121: uses Authorization: `Bearer ${accessToken}` when calling the upstream API.

- Exhaustive list of API endpoints used for authentication: none. No endpoints in the code accept user credentials or issue tokens on behalf of users. The exposed network endpoint /api/ynab/* does not require client-supplied authentication (authentication to upstream is provided by the server secret), therefore /api/ynab/* is publicly callable by any client that can reach the host.

Session management and cookie security flags:
- No server-side cookie-based session management is implemented. There is no code setting cookies, and no code that configures HttpOnly, Secure, or SameSite cookie attributes. Searches for express-session, cookie-parser, Set-Cookie handling, or cookie flags returned no application-level usage. The precise confirmation: no file configures session cookie flags; therefore there are no server-set session cookies to audit. Files examined: server/index.js, server/ynabProxy.js, api/ynab.js — none set cookies.

Authorization model and bypass scenarios:
- There is no role-based authorization or per-user permission checks implemented. The proxy grants access to upstream data to any caller of /api/ynab/* (no client auth). This design means the authorization boundary is effectively: anyone with network access to the hosted endpoint can query the server's YNAB data accessible via the server token. Bypass risk: because the proxy does not require authentication, attackers can enumerate YNAB endpoints and retrieve data that the server token permits. Mitigation: require client authentication or restrict Access-Control origins and platform-level allowlists.

Multi-tenancy and SSO/OAuth:
- No multi-tenant data partitioning or SSO/OIDC flows are present in the repository. There are no callback handlers, and no code validating state/nonce parameters for OIDC. Therefore no SSO attack surface is present in this codebase.

Files and exact references (examples):
- /target-repo/server/ynabProxy.js — YNAB_ACCESS_TOKEN reading and Authorization header usage (lines ~79-83 and ~116-121)
- /target-repo/server/index.js — routes requests to handleProxy when req.url starts with '/api/ynab' (lines ~91-103)
- /target-repo/api/ynab.js and /target-repo/netlify/functions/ynab.js — serverless wrappers that delegate to proxyRequest (lines ~3-13)

---

## 4. Data Security & Storage

Database security and persistence: there is no server-side persistent database in this repository. The application fetches financial data from YNAB at runtime and uses in-memory caching on the server (Map-based caches in server/ynabProxy.js) and browser-side storage (localStorage and Cache Storage via service worker). Evidence: repository contains no drivers for postgres/mysql/sqlite/prisma/mongoose; /target-repo/server/ynabProxy.js implements in-process cacheStore; local storage keys are used in client utilities.

Sensitive data flows and protection mechanisms:
- Sensitive data types: transaction records (amount, date, payee_name, memo), account names, budget metadata — these may include PII or otherwise sensitive financial context. Path example: Client -> /api/ynab (network) -> server/ynabProxy.js reads YNAB_ACCESS_TOKEN -> outbound fetch to https://api.ynab.com -> JSON response returned to client and optionally cached in server memory and by the service worker on the client. Key file evidence: /target-repo/server/ynabProxy.js (proxyRequest and writeNodeResponse), /target-repo/public/sw.js (service worker caching), and /target-repo/utils/* code writing to localStorage.

Secrets management: the repository expects secrets to be provided via environment variables. The critical secret is YNAB_ACCESS_TOKEN, read in server/ynabProxy.js (lines ~79-83). The repository explicitly warns in .env.example not to set VITE_YNAB_TOKEN because Vite will bake VITE_* env values into the client bundle (publicly exposed). There is no integration with a vault/KMS — secrets are expected in runtime/process.env by the hosting environment. Recommendations: store YNAB_ACCESS_TOKEN only in server-side secret stores (host-provided environment secrets, Vault, or CI secrets) and ensure CI doesn't inject VITE_* secrets into client builds.

Data-at-rest: client-side localStorage and service worker Cache Storage hold transaction-derived data unencrypted. The server-side cache is in-memory only (Map), not persisted to disk by the code. Impact: any XSS that can run in the origin or a malicious party with physical access to the device can read sensitive stored data.

---

## 5. Attack Surface Analysis

External Entry Points (confirmed in-scope):
- GET /api/ynab/*
  - Handler locations (evidence):
    - /target-repo/server/index.js — request routing: "if (req.url.startsWith('/api/ynab')) { handleProxy(req, res); return; }" (lines ~91-103).
    - Core logic: /target-repo/server/ynabProxy.js — checks method (lines ~75-77), checks YNAB_ACCESS_TOKEN presence (lines ~79-83), performs outbound fetch to https://api.ynab.com (lines ~114-121), returns proxied response (function writeNodeResponse lines ~160-163).
  - Authentication: none required from the caller; the server uses an internal secret to talk to upstream. Because the endpoint is unauthenticated, it is reachable by any remote client (subject to hosting-level firewall/allowlist).
  - Attack vectors: data exposure (exfiltration of YNAB data via any origin that can reach the endpoint), abuse if rate-limiting disabled (env YNAB_PROXY_RATE_LIMIT default: disabled), and header forwarding that could propagate upstream headers into client responses (server forwards certain headers from the upstream response).

- Static assets & SPA routes (/*)
  - Handler: /target-repo/server/index.js serves dist files and falls back to dist/index.html for SPA routes (serveStatic, file resolution). Platform rewrites in /target-repo/vercel.json also route non-api paths to /index.html. Attack vectors: XSS via delivered assets or via client-side script injection; supply-chain threats if dependencies are compromised.

Internal Service Communication & Trust Relationships:
- The server acts as the single trust anchor for the YNAB token. The client trusts the server to fetch YNAB data. The service worker also forms a trust boundary: it caches API responses and serves them offline — a compromised worker or tampered cached content can serve stale/malicious data. Trust boundaries summary: (Browser)---HTTP--->(Server proxy)---HTTPS--->(YNAB API). The server must validate and normalize the path/query but it does not validate caller identity.

Input Validation Patterns:
- Path/query validation: The proxy enforces GET-only and constructs the outbound target URL by joining YNAB_BASE_URL with normalized path and query (resolveTargetUrl in server/ynabProxy.js). This constrains outbound hosts to YNAB_BASE_URL; however the code does not perform validation to disallow suspicious path segments or excessively long queries (no input length checks, no path whitelist beyond removing the '/api/ynab' prefix).
- Client-side: The app accepts a compressed shared payload via a data query/hash parameter. The code decompresses and JSON.parse()s that payload (hooks/useReportData.ts and utils.decompressData in utils.ts), then uses parts of that data (currency symbol) in generateStandaloneHtml without escaping. This allows crafted shared payloads to influence generated HTML content and is reachable from any external attacker who can send a crafted URL to a victim.

Background Processing & Job Privilege Models:
- There are no background job queues or worker processes in this repository. The only background-like component is the service worker (public/sw.js) which runs in the browser context and caches API responses; its privileges are the same-origin browser storage and fetch interception.

Out-of-scope components (brief):
- Test artifacts and test-only eval dynamic import usage (services/ynabProxy.test.ts) — not network accessible.
- Build scripts and local utilities (scripts/*) — invoked locally, not by network.

---

## 6. Infrastructure & Operational Security

Secrets Management and Configuration:
- Secrets expected as environment variables: YNAB_ACCESS_TOKEN (server-side), optional VITE_* variables (developer warning in .env.example). The repo does not integrate with a secrets manager; it expects platform/CI to supply variables. Evidence: /target-repo/server/ynabProxy.js read of process.env.YNAB_ACCESS_TOKEN and /target-repo/.env.example containing warnings about VITE_YNAB_TOKEN.

Platform-level security headers & TLS:
- CSP is set as a meta tag in index.html and built dist/index.html, but it permits 'unsafe-inline' and 'unsafe-eval'. Server/index.js starts a plain HTTP server (node:http) on PORT (lines ~105-108) so TLS termination is expected to be performed by hosting (Vercel/Netlify). Platform header overrides in vercel.json set Access-Control-Allow-Origin: * and Access-Control-Allow-Credentials: true for /api/* which is an insecure combination and must be corrected. Files of interest: /target-repo/index.html (CSP meta), /target-repo/vercel.json (header configuration). If you self-host server/index.js directly in production, ensure TLS is provided by reverse proxy.

External Dependencies and Supply-chain:
- Standard Node and front-end dependencies exist (React, Vite, Tailwind, LZString). Attention must be paid to third-party dependency updates and to any client-side SDKs included (e.g., @google/generative-ai references in package.json) as they run in the client context and increase supply-chain risk. Also ensure that any build-time secrets are not injected into the build artifacts (VITE_*).

Monitoring & Logging:
- There is limited logging in the server (console.log on server.start). There is no evidence of structured security logging, alerting or audit trails for access to /api/ynab/* and token usage. Recommendation: add access logs with client identifiers and rate-limit events and ensure logs do not contain sensitive payloads.

---

## 7. Overall Codebase Indexing

Directory structure and conventions: The repository is organized as a typical modern frontend-first project with the following notable top-level entries: package.json, tsconfig.json, vite.config.ts, index.html, src/ (TSX/TS code including components, hooks, services, utils), server/ (Node server and proxy), api/ (serverless handler for Vercel), netlify/ (serverless function), public/ (static assets including service worker and manifest), dist/ (build artifacts). Testing artifacts and scripts are under tests/ or .vitest-dist. Deployment configuration files are present at vercel.json and netlify.toml.

Implications for security discovery: Security-relevant code is concentrated in a small set of files, making targeted review effective: server/ynabProxy.js (proxy and secrets usage), public/sw.js (service worker caching), services/htmlGenerator.ts (string-built downloadable HTML), utils.ts (decompression/JSON.parse and setCurrency), hooks/useReportData.ts (accepts shared payload from URL), index.html (CSP meta), and vercel.json (platform headers/CORS). Because the server side is intentionally minimal (no framework obfuscation), these files provide a high coverage of potential runtime vulnerabilities.

Tooling conventions: Vite build injects import.meta.env values; any environment variables prefixed with VITE_ are embedded into client bundles. The .env.example calls this out as a major operational risk if misused. Tests use Vitest. The presence of serverless wrappers indicates deployment flexibility but also multiplicity of hosting configuration points (platform header rules must be checked on every deployment target).

---

## 8. Critical File Paths

Configuration:
- /target-repo/vercel.json
- /target-repo/netlify.toml
- /target-repo/.env.example
- /target-repo/package.json
- /target-repo/vite.config.ts
- /target-repo/tsconfig.json

Authentication & Authorization:
- /target-repo/server/ynabProxy.js   (YNAB_ACCESS_TOKEN checks: lines ~75-83; Authorization header: lines ~116-121; header passthrough: lines ~160-163)
- /target-repo/api/ynab.js           (Vercel serverless wrapper for proxy: lines ~3-12)
- /target-repo/netlify/functions/ynab.js  (Netlify function wrapper: lines ~3-13)

API & Routing:
- /target-repo/server/index.js      (HTTP server, routing to proxy and static serving: lines ~49-78, ~91-103)
- /target-repo/server/ynabProxy.js  (proxy implementation: method checks ~75-77, token check ~79-83, fetch ~114-121, writeNodeResponse ~160-163)
- /target-repo/dist/index.html
- /target-repo/index.html

Data Models & DB Interaction:
- No server-side database files detected. Client-side local storage code:
  - /target-repo/utils/subscriptions/subscriptionStorage.ts
  - /target-repo/utils/goals/goalStorage.ts

Sensitive Data & Secrets Handling:
- /target-repo/server/ynabProxy.js (process.env.YNAB_ACCESS_TOKEN)
- /target-repo/.env.example (warnings about VITE_* variables)

Middleware & Input Validation:
- /target-repo/server/ynabProxy.js (method enforcement, path normalization)
- /target-repo/server/index.js (resolveFilePath path normalization for static serve)

Logging & Monitoring:
- /target-repo/server/index.js (server startup console.log)

Infrastructure & Deployment:
- /target-repo/vercel.json (headers/CORS; rewrites)
- /target-repo/netlify.toml (redirects to serverless function)

XSS / Injection Relevant Files:
- /target-repo/hooks/useReportData.ts  (reads ?data= or hash 'data' and calls decompressData — lines ~747-755)
- /target-repo/utils.ts                (decompressData uses LZString.decompressFromEncodedURIComponent and JSON.parse — lines ~231-233; setCurrency stores currency symbol without escaping — lines ~102-105)
- /target-repo/services/htmlGenerator.ts  (generateStandaloneHtml: string-built HTML templates with unescaped currency symbol and formatCurrency substitutes — lines ~69-162)
- /target-repo/index.html              (CSP meta tag that includes 'unsafe-inline'/'unsafe-eval' — lines ~26-39)
- /target-repo/dist/sw.js and /target-repo/public/sw.js (service worker caching behavior)

SSRF / Outbound Requests:
- /target-repo/server/ynabProxy.js (outbound fetch to https://api.ynab.com/v1; resolveTargetUrl builds path from incoming request — lines ~54-58 and fetch ~114-121)
- /target-repo/api/ynab.js, /target-repo/netlify/functions/ynab.js, /target-repo/server/index.js (wrappers that pass req.url to proxy)

Dependency manifests:
- /target-repo/package.json


---

## 9. XSS Sinks and Render Contexts

Summary of findings: There are no direct DOM sinks using innerHTML/outerHTML/document.write/dangerouslySetInnerHTML in production code that were discovered. However, there is a client-side data ingestion path that accepts attacker-controllable compressed payloads from the URL (?data= or hash) and deserializes them via LZString.decompressFromEncodedURIComponent + JSON.parse. Values from that payload are used by the application and, crucially, used unescaped in a string-built standalone HTML export. This combination enables an XSS-like attack that results in executable HTML delivered to a victim who opens the generated HTML file.

Detailed locations and contexts (exact files & lines):
- URL-driven deserialization (network-reachable):
  - /target-repo/hooks/useReportData.ts — lines ~747-749: "const shared = new URLSearchParams(window.location.search).get('data') || window.location.hash.split('data=')[1]; if (shared) { const data = decompressData(shared); ... }"
  - /target-repo/utils.ts — lines ~231-233: decompressData() uses LZString.decompressFromEncodedURIComponent(compressed) then JSON.parse(json);
  Security implications: An attacker can craft a URL with ?data=<compressed_payload> that will be loaded in the victim's browser. The decompressed JSON is treated as application data — not executed directly — but later flows lead to unescaped HTML construction.

- Unescaped insertion into downloadable HTML (render context: HTML body/script context when downloaded and opened):
  - /target-repo/services/htmlGenerator.ts — lines ~69,71,72,101,105,107,158,162: generateStandaloneHtml constructs an HTML document string using template literals and interpolations. Although escapeHtml() is used for some textual fields (category/payee names), the currency symbol and formatted numeric outputs (via formatCurrency()) are not escaped before being inserted into the template. Because setCurrency() (utils.ts lines ~102-105) stores a currency symbol that can be set from the decompressed payload, this value can be attacker-controlled.
  Example vulnerable pattern (conceptual):
    - setCurrency(symbol, code) assigns currentCurrencySymbol = symbol (no escaping) — /target-repo/utils.ts lines ~102-105
    - generateStandaloneHtml injects ${formatCurrency(total)} and ${currencySymbol} directly into HTML template — /target-repo/services/htmlGenerator.ts lines ~69-162
  Attack vector: Craft compressed shared payload with currencySymbol set to a string containing HTML or <script> tags; have victim open the generated HTML file (downloaded from the app). When the downloaded file is opened in a browser, the attacker-controlled markup executes.

- CSP considerations (client-side config):
  - /target-repo/index.html — CSP meta tag (lines ~26-39) includes 'unsafe-inline' and 'unsafe-eval' in script/style sources. Practical impact: If any risky dynamic code execution or inline script injection occurs, the CSP will not reliably block it, increasing real-world exploitability.

Recommendations (actionable):
1. Treat decompressData output as untrusted. Sanitize or strictly validate incoming compressed payloads. Only accept expected fields and permitted formats. Do not use arbitrary user-provided strings as markup in generated downloads.
2. Escape all interpolations placed into HTML templates. At minimum, escape currencySymbol and any string derived from user-controlled input. Prefer using a templating engine that escapes by default or create DOM nodes and set textContent rather than concatenating strings.
3. Remove 'unsafe-inline' and 'unsafe-eval' from CSP; if inline scripts are required, use nonces or hashes for inline scripts.
4. Avoid caching downloadable payloads in service worker caches if they are sensitive or include untrusted values.

---

## 10. SSRF Sinks

Summary: A focused scan of server-side code identified a single outbound HTTP client usage: the YNAB proxy in /target-repo/server/ynabProxy.js. That code constructs an outbound URL by concatenating a fixed upstream base (YNAB_BASE_URL = 'https://api.ynab.com/v1') with the normalized path and query derived from the incoming request. Because the upstream host is a constant and not influenced by user input, the classic SSRF attack (making the server connect to arbitrary internal resources) is not possible with the current code. Therefore SSRF risk is Low for the present implementation.

Exact code locations and analysis:
- /target-repo/server/ynabProxy.js
  - resolveTargetUrl (lines ~54-58): builds URL object from incoming request path and host; extracts path and search, then returns targetUrl: `${YNAB_BASE_URL}${path}${url.search}`.
  - proxyRequest (lines ~74-84 and ~114-121): enforces method === 'GET' and then calls fetchWithTimeout(targetUrl, { headers: { Authorization: `Bearer ${accessToken}` } }).
  - writeNodeResponse (lines ~160-163): forwards certain response headers from the upstream to the client.

Exploitability rating and caveats:
- Rating: Low. The proxy constrains the hostname to YNAB_BASE_URL; user control is limited to the path and query appended to that fixed host. An attacker cannot force the proxy to connect to an arbitrary IP or internal service. Caveats: Ensure resolveTargetUrl normalizes and percent-decodes path segments safely to avoid edge cases that might trick the path handling into unintended behavior. Also be cautious about forwarding upstream headers (e.g., Set-Cookie) to the client; although YNAB is trusted, header forwarding increases the chance of leaking upstream header values unintentionally.

Recommendations:
1. Keep YNAB_BASE_URL constant and never permit callers to override the upstream host.
2. Normalize and validate path length and characters; reject requests with suspicious or overly long paths.
3. Continue to avoid reflecting or forwarding untrusted headers to the client without explicit whitelisting.

---


# Appendix: All critical file paths referenced (single list)

- /target-repo/index.html
- /target-repo/dist/index.html
- /target-repo/index.tsx
- /target-repo/App.tsx
- /target-repo/hooks/useReportData.ts
- /target-repo/utils.ts
- /target-repo/services/htmlGenerator.ts
- /target-repo/services/ynabService.ts
- /target-repo/server/index.js
- /target-repo/server/ynabProxy.js
- /target-repo/api/ynab.js
- /target-repo/netlify/functions/ynab.js
- /target-repo/netlify.toml
- /target-repo/vercel.json
- /target-repo/public/sw.js
- /target-repo/dist/sw.js
- /target-repo/.env.example
- /target-repo/vite.config.ts
- /target-repo/tsconfig.json
- /target-repo/package.json
- /target-repo/utils/subscriptions/subscriptionStorage.ts
- /target-repo/utils/goals/goalStorage.ts
- /target-repo/services/ynabProxy.test.ts



Notes: This report is derived directly from repository source files. If you want, I can (a) produce concrete PoCs for the XSS vector (compressed ?data payload + generated HTML), (b) prepare a minimal patch to escape currencySymbol in services/htmlGenerator.ts, or (c) produce a prioritized action list for remediation. 

---

END
