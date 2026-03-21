# Security Remediation Action Plan
**Application**: HarcamaTakip (Expense Tracking App)
**Date**: February 9, 2026
**Cost of Analysis**: $1.53 (OpenAI)
**Security Review Status**: Pre-Reconnaissance Phase Complete

---

## Executive Summary

This action plan addresses critical security vulnerabilities discovered in the HarcamaTakip application. The application is a React/TypeScript SPA with a minimal Node.js proxy server that forwards requests to the YNAB API. Two **critical vulnerabilities** require immediate attention:

1. **XSS vulnerability in HTML report generation** - Allows arbitrary JavaScript execution via crafted share links
2. **Unauthenticated API proxy** - Exposes server-side YNAB token to potential abuse

Additionally, several high and medium severity issues need remediation to establish a robust security posture.

**Total Issues Identified**: 12
**Critical**: 2 | **High**: 4 | **Medium**: 4 | **Low**: 2

---

## Table of Contents

1. [Critical Priority Issues](#critical-priority-issues)
2. [High Priority Issues](#high-priority-issues)
3. [Medium Priority Issues](#medium-priority-issues)
4. [Low Priority Issues](#low-priority-issues)
5. [Implementation Roadmap](#implementation-roadmap)

---

## Critical Priority Issues

### 🔴 CRITICAL #1: XSS via Currency Symbol Injection in HTML Reports

**Severity**: Critical (CVSS 8.6)
**Effort**: 2-4 hours
**Files Affected**:
- `services/htmlGenerator.ts` (lines 71-158)
- `utils.ts` (lines 102-114, 229-270)
- `hooks/useReportData.ts` (lines 747-756)

#### What is this vulnerability?

When users share expense reports via URL, the application encodes report data (including currency symbols) into a compressed query parameter. When another user opens this link and downloads the HTML report, the currency symbol is inserted directly into the HTML without escaping. An attacker can craft a malicious share link containing JavaScript code in the currency symbol field, which executes when the victim opens the downloaded HTML file.

**Example Attack Scenario**:
```
1. Attacker crafts malicious URL with payload:
   currencySymbol: "<img src=x onerror=alert(document.cookie)>"

2. Victim clicks share link → downloads HTML report

3. Victim opens HTML file → malicious script executes
   → Session hijacking, credential theft, or phishing
```

**Business Impact**:
- User data compromise
- Brand reputation damage
- Potential regulatory violations (GDPR, privacy laws)
- User trust erosion

#### How to Fix

**Solution 1: Escape Currency Output (Primary Fix)**

**File**: `services/htmlGenerator.ts`

**Current Code** (lines ~71-158):
```typescript
export function generateStandaloneHtml(reportData: ReportData): string {
  return `
    <div class="metric">
      <div class="metric-value">${formatCurrency(reportData.totalSpent)}</div>
      <div class="metric-label">Total Spent</div>
    </div>
    <!-- Multiple other instances -->
  `;
}
```

**Fixed Code**:
```typescript
// Add helper at top of file
const escapeHtml = (text: string): string => {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
};

export function generateStandaloneHtml(reportData: ReportData): string {
  return `
    <div class="metric">
      <div class="metric-value">${escapeHtml(formatCurrency(reportData.totalSpent))}</div>
      <div class="metric-label">Total Spent</div>
    </div>
    <!-- Apply escapeHtml to ALL formatCurrency calls -->
  `;
}
```

**Solution 2: Validate Currency Symbol (Defense-in-Depth)**

**File**: `utils.ts`

**Current Code** (lines 102-105):
```typescript
export function setCurrency(symbol: string, code: string) {
  currentCurrencySymbol = symbol;
  currentCurrencyCode = code;
}
```

**Fixed Code**:
```typescript
// Add currency symbol allowlist
const VALID_CURRENCY_SYMBOLS: Record<string, string> = {
  'USD': '$',
  'EUR': '€',
  'GBP': '£',
  'TRY': '₺',
  'JPY': '¥',
  'CNY': '¥',
  // Add other currencies as needed
};

export function setCurrency(symbol: string, code: string) {
  // Validate and sanitize
  let safeSymbol = symbol;

  // If code is provided, use canonical symbol
  if (code && VALID_CURRENCY_SYMBOLS[code.toUpperCase()]) {
    safeSymbol = VALID_CURRENCY_SYMBOLS[code.toUpperCase()];
  } else {
    // Strip dangerous characters
    safeSymbol = symbol.replace(/[<>"'&]/g, '');

    // If nothing left, use default
    if (!safeSymbol) {
      safeSymbol = '$';
      console.warn('Invalid currency symbol provided, using default');
    }
  }

  currentCurrencySymbol = safeSymbol;
  currentCurrencyCode = code;
}
```

**Solution 3: Add CSP to Generated HTML (Additional Protection)**

**File**: `services/htmlGenerator.ts`

Add this to the `<head>` section of the generated HTML:
```html
<meta http-equiv="Content-Security-Policy"
      content="default-src 'none';
               style-src 'unsafe-inline';
               img-src data:;
               script-src 'none';">
```

#### Testing & Verification

**Task Checklist**:
- [ ] Apply escapeHtml to all formatCurrency calls in htmlGenerator.ts
- [ ] Implement currency symbol validation in utils.ts setCurrency
- [ ] Add CSP meta tag to generated HTML template
- [ ] Write unit test: malicious currency symbol gets escaped
- [ ] Write unit test: formatCurrency output is HTML-safe
- [ ] Manual test: Create share link with `<script>alert(1)</script>` as currency
- [ ] Manual test: Download and open HTML - verify no script execution
- [ ] Security test: Try bypass with double-encoding, Unicode tricks
- [ ] Code review: Check for other unescaped interpolations in template
- [ ] Deploy to staging and verify reports render correctly

**Time Estimate**: 3-4 hours (2h implementation + 1-2h testing)

---

### 🔴 CRITICAL #2: Unauthenticated Public API Proxy

**Severity**: Critical (CVSS 9.1)
**Effort**: 8-16 hours
**Files Affected**:
- `server/ynabProxy.js` (lines 54-158)
- `server/index.js` (lines 80-102)
- `netlify/functions/ynab.js` (lines 3-13)

#### What is this vulnerability?

The `/api/ynab/*` endpoint acts as an open proxy to the YNAB API using a single server-side access token. Any unauthenticated user can send GET requests to arbitrary YNAB API endpoints, and the server will forward them with the server's credentials. This allows attackers to:

- Enumerate all budgets, transactions, accounts
- Exfiltrate sensitive financial data
- Abuse API rate limits
- Potentially modify data if token has write permissions

**Example Attack Scenario**:
```
1. Attacker discovers endpoint: GET /api/ynab/budgets

2. Attacker enumerates all YNAB data:
   GET /api/ynab/budgets/{id}/transactions
   GET /api/ynab/budgets/{id}/accounts
   GET /api/ynab/budgets/{id}/payees

3. Server forwards all requests with YNAB_ACCESS_TOKEN

4. Attacker exfiltrates complete financial history
```

**Business Impact**:
- **Critical data breach**: All user financial data exposed
- GDPR/privacy law violations
- Loss of user trust
- Potential legal liability
- YNAB API abuse (may lead to account suspension)

#### How to Fix

**Solution 1: Implement Authentication Middleware**

**File**: `server/authMiddleware.js` (NEW FILE)

```javascript
import { validateSession, getUserFromToken } from './auth.js';

/**
 * Authentication middleware for API routes
 * Verifies user session and attaches user context
 */
export async function requireAuth(req, res, handler) {
  // Extract auth token from header or cookie
  const authHeader = req.headers.authorization;
  const token = authHeader?.replace('Bearer ', '');

  if (!token) {
    return {
      statusCode: 401,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Authentication required' })
    };
  }

  try {
    // Validate token and get user
    const user = await validateSession(token);

    if (!user) {
      return {
        statusCode: 401,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Invalid or expired token' })
      };
    }

    // Attach user context to request
    req.user = user;

    // Call the protected handler
    return await handler(req, res);
  } catch (error) {
    console.error('[authMiddleware] Validation failed:', error);
    return {
      statusCode: 401,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Authentication failed' })
    };
  }
}
```

**File**: `server/index.js` (MODIFY)

**Current Code** (lines 91-102):
```javascript
if (req.url.startsWith('/api/ynab')) {
  return handleProxy(req, res);
}
```

**Fixed Code**:
```javascript
if (req.url.startsWith('/api/ynab')) {
  // Require authentication for all proxy requests
  return requireAuth(req, res, handleProxy);
}
```

**Solution 2: Implement Path Allowlisting**

**File**: `server/ynabProxy.js` (MODIFY)

**Add after line 5**:
```javascript
// Allowlist of permitted YNAB API paths
const ALLOWED_PATHS = [
  /^\/budgets$/,                                    // List budgets
  /^\/budgets\/[a-f0-9-]{36}$/,                    // Get specific budget
  /^\/budgets\/[a-f0-9-]{36}\/transactions$/,      // List transactions
  /^\/budgets\/[a-f0-9-]{36}\/accounts$/,          // List accounts
  /^\/budgets\/[a-f0-9-]{36}\/categories$/,        // List categories
  /^\/budgets\/[a-f0-9-]{36}\/payees$/,            // List payees
];

/**
 * Validate that the requested path is in the allowlist
 */
function validatePath(path) {
  return ALLOWED_PATHS.some(pattern => pattern.test(path));
}
```

**Modify proxyRequest function** (after line 77):
```javascript
export async function proxyRequest(requestUrl, method, headers) {
  // Existing method check
  if (method !== 'GET') {
    return { statusCode: 405, body: 'Method not allowed' };
  }

  // NEW: Validate path is in allowlist
  const url = new URL(requestUrl, `http://${headers.host}`);
  const path = url.pathname.replace('/api/ynab', '');

  if (!validatePath(path)) {
    console.warn(`[ynabProxy] Blocked unauthorized path: ${path}`);
    return {
      statusCode: 403,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        error: 'Access to this endpoint is not permitted',
        path: path
      })
    };
  }

  // Rest of existing code...
```

**Solution 3: Per-User Token Mapping**

**File**: `server/ynabProxy.js` (MODIFY)

**Current Code** (lines 79-82):
```javascript
const accessToken = process.env.YNAB_ACCESS_TOKEN;
if (!accessToken) {
  throw new Error('YNAB_ACCESS_TOKEN not configured');
}
```

**Fixed Code**:
```javascript
/**
 * Get YNAB token for authenticated user
 * In multi-tenant setup, each user should have their own token
 */
function getYnabTokenForUser(userId) {
  // Option 1: Environment variables (single-tenant)
  if (!userId) {
    const token = process.env.YNAB_ACCESS_TOKEN;
    if (!token) {
      throw new Error('YNAB_ACCESS_TOKEN not configured');
    }
    return token;
  }

  // Option 2: Database lookup (multi-tenant)
  // const user = await db.users.findById(userId);
  // return user.ynabAccessToken;

  // Option 3: Encrypted token storage
  // const encrypted = await db.tokens.findByUserId(userId);
  // return decrypt(encrypted);
}

// In proxyRequest function, replace token access:
const accessToken = getYnabTokenForUser(req.user?.id);
```

**Solution 4: Enable Rate Limiting**

**File**: `server/ynabProxy.js` (MODIFY line 3)

**Current**:
```javascript
const ENABLE_RATE_LIMIT = process.env.YNAB_PROXY_RATE_LIMIT === 'true';
```

**Fixed**:
```javascript
// Enable by default, allow opt-out for development
const ENABLE_RATE_LIMIT = process.env.YNAB_PROXY_RATE_LIMIT !== 'false';

// Improve rate limit settings (after line 19)
const RATE_LIMIT = {
  windowMs: 60 * 1000,        // 1 minute
  maxRequests: 10,             // 10 requests per minute per IP
  maxConcurrent: 2,            // Max 2 concurrent requests per IP
};
```

**Modify checkRateLimit** (lines 31-46):
```javascript
function checkRateLimit(identifier) {
  if (!ENABLE_RATE_LIMIT) return true;

  const now = Date.now();
  const userLimit = rateLimitStore.get(identifier) || {
    count: 0,
    resetTime: now + RATE_LIMIT.windowMs,
    concurrent: 0
  };

  // Check concurrent requests
  if (userLimit.concurrent >= RATE_LIMIT.maxConcurrent) {
    return false;
  }

  // Reset window if expired
  if (now > userLimit.resetTime) {
    userLimit.count = 0;
    userLimit.resetTime = now + RATE_LIMIT.windowMs;
  }

  // Check rate limit
  if (userLimit.count >= RATE_LIMIT.maxRequests) {
    return false;
  }

  userLimit.count++;
  userLimit.concurrent++;
  rateLimitStore.set(identifier, userLimit);

  // Decrement concurrent after response
  setTimeout(() => {
    userLimit.concurrent = Math.max(0, userLimit.concurrent - 1);
    rateLimitStore.set(identifier, userLimit);
  }, 100);

  return true;
}
```

#### Testing & Verification

**Task Checklist**:
- [ ] Implement authentication middleware (requireAuth)
- [ ] Add path allowlist validation to proxyRequest
- [ ] Update all proxy entry points (server, Netlify, Vercel)
- [ ] Enable rate limiting by default
- [ ] Write integration test: unauthenticated request → 401
- [ ] Write integration test: authenticated valid path → 200
- [ ] Write integration test: authenticated blocked path → 403
- [ ] Write integration test: rate limit exceeded → 429
- [ ] Manual test: Try accessing /api/ynab/budgets without auth
- [ ] Manual test: Try accessing non-allowlisted path with auth
- [ ] Manual test: Verify legitimate app functionality still works
- [ ] Security test: Attempt path traversal (../../internal)
- [ ] Security test: Attempt parameter pollution
- [ ] Load test: Verify rate limiting works under load
- [ ] Deploy to staging with authentication enabled
- [ ] Monitor logs for blocked requests (tune allowlist if needed)

**Time Estimate**: 12-16 hours (6-8h implementation + 6-8h testing + integration)

---

## High Priority Issues

### 🟠 HIGH #1: CORS Misconfiguration (Wildcard with Credentials)

**Severity**: High (CVSS 7.4)
**Effort**: 1-2 hours
**Files Affected**: `vercel.json` (lines 19-24)

#### What is this vulnerability?

The Vercel configuration sets `Access-Control-Allow-Origin: *` and `Access-Control-Allow-Credentials: true` simultaneously. This is a **security violation** that browsers reject. If this were actually working (which it shouldn't be), it would allow any malicious website to make authenticated requests to your API on behalf of logged-in users.

**Current Configuration**:
```json
{
  "headers": [
    {
      "source": "/api/(.*)",
      "headers": [
        {
          "key": "Access-Control-Allow-Origin",
          "value": "*"
        },
        {
          "key": "Access-Control-Allow-Credentials",
          "value": "true"
        }
      ]
    }
  ]
}
```

**Why this is dangerous**:
- Allows cross-origin requests from ANY domain
- With credentials enabled, malicious sites could steal user data
- CSRF attacks become trivial

#### How to Fix

**Option 1: Remove Credentials Flag (Recommended for Public API)**

**File**: `vercel.json`

```json
{
  "headers": [
    {
      "source": "/api/(.*)",
      "headers": [
        {
          "key": "Access-Control-Allow-Origin",
          "value": "*"
        }
        // REMOVE Access-Control-Allow-Credentials header
      ]
    }
  ]
}
```

**Option 2: Whitelist Specific Origins (Recommended for Private API)**

```json
{
  "headers": [
    {
      "source": "/api/(.*)",
      "headers": [
        {
          "key": "Access-Control-Allow-Origin",
          "value": "https://yourdomain.com"
        },
        {
          "key": "Access-Control-Allow-Credentials",
          "value": "true"
        },
        {
          "key": "Vary",
          "value": "Origin"
        }
      ]
    }
  ]
}
```

**Option 3: Dynamic Origin Validation (Most Flexible)**

**File**: `server/corsMiddleware.js` (NEW)

```javascript
const ALLOWED_ORIGINS = [
  'https://yourdomain.com',
  'https://www.yourdomain.com',
  'https://staging.yourdomain.com',
  // Add development origins in non-production
  ...(process.env.NODE_ENV !== 'production' ? ['http://localhost:5173'] : [])
];

export function setCorsHeaders(req, res) {
  const origin = req.headers.origin;

  if (origin && ALLOWED_ORIGINS.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
  } else {
    // Don't set CORS headers for non-allowlisted origins
    console.warn(`[CORS] Blocked origin: ${origin}`);
  }

  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Vary', 'Origin');
}
```

Apply in `server/index.js`:
```javascript
import { setCorsHeaders } from './corsMiddleware.js';

const server = createServer(async (req, res) => {
  // Set CORS headers for all responses
  setCorsHeaders(req, res);

  // Handle preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // Rest of request handling...
});
```

#### Testing & Verification

**Task Checklist**:
- [ ] Update vercel.json and netlify.toml CORS configuration
- [ ] Implement dynamic origin validation if needed
- [ ] Test: Valid origin → CORS headers present
- [ ] Test: Invalid origin → CORS headers absent
- [ ] Test: OPTIONS preflight → 204 response
- [ ] Test: Frontend can make authenticated requests
- [ ] Security test: Malicious origin → blocked
- [ ] Browser test: Check console for CORS errors
- [ ] Deploy to staging and verify app functionality

**Time Estimate**: 1-2 hours

---

### 🟠 HIGH #2: Weak Content Security Policy

**Severity**: High (CVSS 6.8)
**Effort**: 2-4 hours
**Files Affected**: `index.html` (lines 28-39)

#### What is this vulnerability?

The Content Security Policy includes `'unsafe-inline'` and `'unsafe-eval'` which defeat the purpose of having a CSP. These directives allow inline scripts and eval(), making XSS exploitation much easier.

**Current CSP** (in index.html):
```html
<meta http-equiv="Content-Security-Policy"
      content="default-src 'self';
               script-src 'self' 'unsafe-inline' 'unsafe-eval' https://accounts.google.com;
               style-src 'self' 'unsafe-inline';
               img-src 'self' data: https:;
               connect-src 'self' https://generativelanguage.googleapis.com https://api.ynab.com;">
```

#### How to Fix

**Solution: Use Nonces for Inline Scripts**

**Step 1**: Generate CSP nonce in server

**File**: `server/index.js` (MODIFY)

```javascript
import crypto from 'crypto';

function generateNonce() {
  return crypto.randomBytes(16).toString('base64');
}

async function serveStatic(filePath, res) {
  try {
    let content = await fs.readFile(filePath, 'utf8');
    const contentType = /* ... existing logic ... */;

    // For HTML files, inject nonce and set CSP header
    if (contentType === 'text/html') {
      const nonce = generateNonce();

      // Inject nonce into inline scripts
      content = content.replace(
        /<script>/g,
        `<script nonce="${nonce}">`
      );

      // Set CSP header with nonce
      res.setHeader('Content-Security-Policy', `
        default-src 'self';
        script-src 'self' 'nonce-${nonce}' https://accounts.google.com;
        style-src 'self' 'nonce-${nonce}';
        img-src 'self' data: https:;
        connect-src 'self' https://generativelanguage.googleapis.com https://api.ynab.com;
        font-src 'self' data:;
        object-src 'none';
        base-uri 'self';
        form-action 'self';
        frame-ancestors 'none';
        upgrade-insecure-requests;
      `.replace(/\s+/g, ' ').trim());
    }

    res.writeHead(200, { 'Content-Type': contentType });
    res.end(content);
  } catch (error) {
    // ... existing error handling
  }
}
```

**Step 2**: Update inline scripts in HTML

**File**: `index.html` (MODIFY)

Remove the meta CSP tag (let server handle it), and ensure any inline scripts are minimal:

```html
<!-- BEFORE -->
<script>
  // Inline initialization code
  window.__APP_CONFIG__ = { /* ... */ };
</script>

<!-- AFTER: Move to external file -->
<script src="/config.js" type="module"></script>
```

**Step 3**: Externalize inline styles

Move critical CSS to external stylesheet or use style-src with hash:

```javascript
// Generate hash for inline styles
const styleContent = `body { margin: 0; }`;
const hash = crypto.createHash('sha256')
  .update(styleContent)
  .digest('base64');

// CSP: style-src 'self' 'sha256-${hash}';
```

**Enhanced CSP** (final result):
```
Content-Security-Policy:
  default-src 'self';
  script-src 'self' 'nonce-{RANDOM}' https://accounts.google.com;
  style-src 'self' 'nonce-{RANDOM}';
  img-src 'self' data: https:;
  connect-src 'self' https://generativelanguage.googleapis.com;
  font-src 'self' data:;
  object-src 'none';
  base-uri 'self';
  form-action 'self';
  frame-ancestors 'none';
  upgrade-insecure-requests;
  block-all-mixed-content;
```

#### Testing & Verification

**Task Checklist**:
- [ ] Implement nonce generation in server
- [ ] Update CSP header to use nonces
- [ ] Externalize all inline scripts
- [ ] Externalize or hash inline styles
- [ ] Test: App loads without CSP violations
- [ ] Test: Check browser console for CSP reports
- [ ] Test: Try injecting inline script → blocked by CSP
- [ ] Security test: XSS payload blocked by CSP
- [ ] Use CSP validator: https://csp-evaluator.withgoogle.com/
- [ ] Monitor CSP violations in production (add report-uri)

**Time Estimate**: 3-4 hours

---

### 🟠 HIGH #3: Missing Security Headers

**Severity**: High (CVSS 6.5)
**Effort**: 1 hour
**Files Affected**: `server/index.js`, `vercel.json`, `netlify.toml`

#### What is this vulnerability?

The application is missing critical security headers that protect against common attacks:

- **No HSTS**: Allows downgrade to HTTP (man-in-the-middle attacks)
- **No X-Content-Type-Options**: Allows MIME-sniffing attacks
- **No X-Frame-Options**: Allows clickjacking
- **No Referrer-Policy**: Leaks sensitive URLs to third parties

#### How to Fix

**File**: `server/securityHeaders.js` (NEW)

```javascript
/**
 * Security headers middleware
 * Apply defense-in-depth headers to all responses
 */
export function setSecurityHeaders(res) {
  // HSTS: Force HTTPS for 1 year, include subdomains
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');

  // Prevent MIME-sniffing
  res.setHeader('X-Content-Type-Options', 'nosniff');

  // Prevent clickjacking
  res.setHeader('X-Frame-Options', 'DENY');

  // Control referrer information
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

  // Disable FLoC (Google's tracking)
  res.setHeader('Permissions-Policy', 'interest-cohort=()');

  // XSS Protection (legacy browsers)
  res.setHeader('X-XSS-Protection', '1; mode=block');
}
```

**File**: `server/index.js` (MODIFY)

```javascript
import { setSecurityHeaders } from './securityHeaders.js';

const server = createServer(async (req, res) => {
  // Apply security headers to all responses
  setSecurityHeaders(res);

  // Rest of request handling...
});
```

**File**: `vercel.json` (ADD)

```json
{
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        { "key": "Strict-Transport-Security", "value": "max-age=31536000; includeSubDomains; preload" },
        { "key": "X-Content-Type-Options", "value": "nosniff" },
        { "key": "X-Frame-Options", "value": "DENY" },
        { "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" },
        { "key": "Permissions-Policy", "value": "interest-cohort=()" }
      ]
    }
  ]
}
```

#### Testing & Verification

**Task Checklist**:
- [ ] Implement security headers middleware
- [ ] Apply to all server responses
- [ ] Add headers to platform config (Vercel/Netlify)
- [ ] Test: All headers present in response
- [ ] Test: HSTS header includes preload directive
- [ ] Test: Clickjacking protection works (iframe test)
- [ ] Use security scanner: https://securityheaders.com/
- [ ] Submit to HSTS preload list: https://hstspreload.org/

**Time Estimate**: 1 hour

---

### 🟠 HIGH #4: Secrets Management Issues

**Severity**: High (CVSS 6.2)
**Effort**: 2-3 hours
**Files Affected**: `.env.example`, `server/ynabProxy.js`

#### What is this vulnerability?

The application stores sensitive API tokens in environment variables without rotation, encryption, or audit logging. The `.env.example` file warns about VITE_ prefixes but doesn't enforce it.

**Risks**:
- Tokens never expire or rotate
- No audit trail of token usage
- Tokens in environment variables visible to all processes
- Accidental exposure in logs/errors

#### How to Fix

**Solution 1: Token Rotation Schedule**

**File**: `server/tokenManager.js` (NEW)

```javascript
import { SecretsManagerClient, GetSecretValueCommand } from '@aws-sdk/client-secrets-manager';

const client = new SecretsManagerClient({ region: process.env.AWS_REGION });

let tokenCache = null;
let tokenExpiry = null;
const TOKEN_CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

/**
 * Fetch YNAB token from secure secret store
 * Implements caching to reduce API calls
 */
export async function getYnabToken() {
  const now = Date.now();

  // Return cached token if still valid
  if (tokenCache && tokenExpiry && now < tokenExpiry) {
    return tokenCache;
  }

  try {
    // Fetch from AWS Secrets Manager (or your secret store)
    const command = new GetSecretValueCommand({
      SecretId: process.env.YNAB_SECRET_NAME || 'prod/ynab/access-token',
    });

    const response = await client.send(command);
    const secret = JSON.parse(response.SecretString);

    tokenCache = secret.token;
    tokenExpiry = now + TOKEN_CACHE_DURATION;

    return tokenCache;
  } catch (error) {
    console.error('[tokenManager] Failed to fetch token:', error);

    // Fallback to environment variable (for development)
    if (process.env.NODE_ENV !== 'production') {
      console.warn('[tokenManager] Using fallback env token');
      return process.env.YNAB_ACCESS_TOKEN;
    }

    throw new Error('Failed to retrieve YNAB token');
  }
}

/**
 * Invalidate token cache (call after rotation)
 */
export function invalidateTokenCache() {
  tokenCache = null;
  tokenExpiry = null;
}
```

**File**: `server/ynabProxy.js` (MODIFY)

```javascript
import { getYnabToken } from './tokenManager.js';

export async function proxyRequest(requestUrl, method, headers) {
  // ... existing checks ...

  // Fetch token securely
  const accessToken = await getYnabToken();

  // ... rest of proxy logic ...
}
```

**Solution 2: Audit Token Usage**

**File**: `server/tokenAudit.js` (NEW)

```javascript
/**
 * Log all API token usage for security auditing
 */
export function auditTokenUsage(userId, endpoint, ipAddress) {
  const auditLog = {
    timestamp: new Date().toISOString(),
    userId: userId || 'unauthenticated',
    endpoint,
    ipAddress,
    userAgent: req.headers['user-agent'],
  };

  // Send to logging service (e.g., CloudWatch, Datadog)
  console.log('[AUDIT]', JSON.stringify(auditLog));

  // Optional: Send to SIEM or security monitoring
  // await sendToSIEM(auditLog);
}
```

**Solution 3: Environment Variable Validation**

**File**: `server/validateEnv.js` (NEW)

```javascript
/**
 * Validate environment variables at startup
 * Prevent insecure configurations from running
 */
export function validateEnvironment() {
  const errors = [];

  // Check for VITE_ prefixed secrets (these get embedded in client!)
  const viteSecrets = Object.keys(process.env)
    .filter(key => key.startsWith('VITE_') &&
                   (key.includes('SECRET') || key.includes('TOKEN') || key.includes('KEY')));

  if (viteSecrets.length > 0) {
    errors.push(`SECURITY ERROR: Secrets with VITE_ prefix will be exposed to client: ${viteSecrets.join(', ')}`);
  }

  // Check for required secrets
  if (process.env.NODE_ENV === 'production') {
    if (!process.env.YNAB_SECRET_NAME && !process.env.YNAB_ACCESS_TOKEN) {
      errors.push('YNAB_SECRET_NAME or YNAB_ACCESS_TOKEN must be set in production');
    }
  }

  // Log warnings
  if (process.env.NODE_ENV !== 'production' && process.env.YNAB_ACCESS_TOKEN) {
    console.warn('[validateEnv] Using YNAB_ACCESS_TOKEN from environment. Consider using secret manager in production.');
  }

  if (errors.length > 0) {
    console.error('[validateEnv] Environment validation failed:');
    errors.forEach(err => console.error(`  - ${err}`));
    process.exit(1);
  }

  console.log('[validateEnv] Environment validation passed');
}
```

**File**: `server/index.js` (ADD at startup)

```javascript
import { validateEnvironment } from './validateEnv.js';

// Validate environment before starting server
validateEnvironment();

const server = createServer(/* ... */);
```

#### Testing & Verification

**Task Checklist**:
- [ ] Implement token manager with secret store integration
- [ ] Add environment validation at startup
- [ ] Implement audit logging for token usage
- [ ] Test: Tokens fetched from secret manager
- [ ] Test: Cache invalidation works correctly
- [ ] Test: VITE_ secrets trigger validation error
- [ ] Set up token rotation schedule (e.g., every 90 days)
- [ ] Document token rotation procedure
- [ ] Configure alerts for token access anomalies
- [ ] Test fallback to env vars in development

**Time Estimate**: 3-4 hours

---

## Medium Priority Issues

### 🟡 MEDIUM #1: Insufficient Logging & Monitoring

**Severity**: Medium (CVSS 5.3)
**Effort**: 4-6 hours
**Files Affected**: `server/ynabProxy.js`, `services/ynabService.ts`

#### What is this vulnerability?

The application uses ad-hoc `console.log` and `console.error` for logging, with no structured format, no log levels, and no centralized monitoring. This makes it difficult to:

- Detect security incidents
- Debug production issues
- Track API usage patterns
- Meet compliance requirements

**Problems**:
- Logs may contain sensitive data (line 149 in ynabProxy.js)
- No log aggregation or search
- No alerting on suspicious activity
- Client-side errors logged with full API responses (lines 146-152 in ynabService.ts)

#### How to Fix

**Solution: Implement Structured Logging**

**File**: `server/logger.js` (NEW)

```javascript
import winston from 'winston';

// Redact sensitive fields from logs
const sensitiveFields = ['password', 'token', 'authorization', 'cookie', 'secret'];

function redactSensitive(obj) {
  if (typeof obj !== 'object' || obj === null) return obj;

  const redacted = Array.isArray(obj) ? [...obj] : { ...obj };

  for (const key in redacted) {
    if (sensitiveFields.some(field => key.toLowerCase().includes(field))) {
      redacted[key] = '[REDACTED]';
    } else if (typeof redacted[key] === 'object') {
      redacted[key] = redactSensitive(redacted[key]);
    }
  }

  return redacted;
}

// Create Winston logger
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: {
    service: 'harcama-takip',
    environment: process.env.NODE_ENV || 'development'
  },
  transports: [
    // Console for development
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    }),

    // File for production
    new winston.transports.File({
      filename: 'logs/error.log',
      level: 'error'
    }),
    new winston.transports.File({
      filename: 'logs/combined.log'
    })
  ]
});

// Add CloudWatch transport for production
if (process.env.NODE_ENV === 'production' && process.env.AWS_CLOUDWATCH_GROUP) {
  const CloudWatchTransport = require('winston-cloudwatch');
  logger.add(new CloudWatchTransport({
    logGroupName: process.env.AWS_CLOUDWATCH_GROUP,
    logStreamName: `${process.env.HOSTNAME}-${new Date().toISOString().split('T')[0]}`,
    awsRegion: process.env.AWS_REGION
  }));
}

// Wrapper functions that redact sensitive data
export const log = {
  error: (message, meta = {}) => {
    logger.error(message, redactSensitive(meta));
  },

  warn: (message, meta = {}) => {
    logger.warn(message, redactSensitive(meta));
  },

  info: (message, meta = {}) => {
    logger.info(message, redactSensitive(meta));
  },

  debug: (message, meta = {}) => {
    logger.debug(message, redactSensitive(meta));
  },

  // Special security audit log
  security: (event, details = {}) => {
    logger.info('SECURITY_EVENT', {
      event,
      ...redactSensitive(details),
      severity: 'security'
    });
  }
};
```

**File**: `server/ynabProxy.js` (UPDATE all logging)

**Replace**:
```javascript
console.error('[ynabProxy] Failed to fetch', error);
```

**With**:
```javascript
import { log } from './logger.js';

log.error('[ynabProxy] Failed to fetch', {
  error: error.message,
  stack: error.stack,
  endpoint: targetUrl,
  method,
  statusCode: error.response?.status
});
```

**File**: `services/ynabService.ts` (UPDATE error logging)

**Replace**:
```typescript
const errorMessage = `${response.status}: ${errorData?.error?.detail || 'Unknown error'}`;
console.error(errorMessage);
```

**With**:
```typescript
// Don't log full response in production
if (import.meta.env.DEV) {
  console.error('YNAB API Error:', {
    status: response.status,
    error: errorData?.error?.detail
  });
}

// Send structured error to monitoring service
logError('ynab_api_error', {
  endpoint: url,
  status: response.status,
  errorType: errorData?.error?.name
  // Don't include full response
});
```

**Add monitoring integration**:

**File**: `server/monitoring.js` (NEW)

```javascript
import { log } from './logger.js';

// Track metrics
const metrics = {
  requests: 0,
  errors: 0,
  latencies: []
};

export function trackRequest(endpoint, duration, success) {
  metrics.requests++;
  if (!success) metrics.errors++;
  metrics.latencies.push(duration);

  log.info('api_request', {
    endpoint,
    duration,
    success,
    errorRate: (metrics.errors / metrics.requests * 100).toFixed(2)
  });

  // Send to monitoring service (e.g., Datadog, New Relic)
  // statsd.increment('api.requests');
  // statsd.timing('api.latency', duration);
}

// Alert on anomalies
export function checkAnomalies() {
  const errorRate = metrics.errors / metrics.requests;

  if (errorRate > 0.1) { // 10% error rate
    log.security('high_error_rate', {
      errorRate: (errorRate * 100).toFixed(2),
      totalRequests: metrics.requests,
      totalErrors: metrics.errors
    });

    // Send alert (e.g., PagerDuty, Slack)
    // await alertTeam('High error rate detected');
  }
}

// Run anomaly checks every minute
setInterval(checkAnomalies, 60000);
```

#### Testing & Verification

**Task Checklist**:
- [ ] Install winston: `npm install winston winston-cloudwatch`
- [ ] Implement structured logger with redaction
- [ ] Replace all console.log/error with structured logging
- [ ] Add log aggregation (CloudWatch, Datadog, etc.)
- [ ] Set up log alerts for security events
- [ ] Test: Sensitive data is redacted from logs
- [ ] Test: Logs are searchable in aggregation tool
- [ ] Create dashboard for key metrics
- [ ] Document logging conventions for team
- [ ] Set up alerts for: high error rate, auth failures, unusual patterns

**Time Estimate**: 4-6 hours

---

### 🟡 MEDIUM #2: PII Exposure in Logs and LocalStorage

**Severity**: Medium (CVSS 5.1)
**Effort**: 2-3 hours
**Files Affected**: `utils.ts` (lines 32-46), `services/ynabService.ts` (lines 146-152)

#### What is this vulnerability?

The application persists potentially sensitive error messages to localStorage and logs API response data that may contain PII (personally identifiable information) like transaction details, payee names, and account information.

**Affected Functions**:
- `persistStartupFatalDiagnostic` - Stores errors in localStorage
- Error handling in `ynabService.ts` - Logs full API responses

**GDPR/Privacy Risks**:
- User financial data in logs
- Error messages persisted indefinitely
- No user consent for data storage
- Difficult to comply with data deletion requests

#### How to Fix

**Solution 1: Sanitize LocalStorage Writes**

**File**: `utils.ts` (MODIFY lines 32-46)

**Current**:
```typescript
export function persistStartupFatalDiagnostic(message: string) {
  try {
    localStorage.setItem('startup_fatal_diagnostic', message);
  } catch (e) {
    console.error('Failed to persist diagnostic', e);
  }
}
```

**Fixed**:
```typescript
// PII detection regex
const PII_PATTERNS = [
  /\b\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}\b/g,  // Credit card
  /\b\d{3}-\d{2}-\d{4}\b/g,                        // SSN
  /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g,  // Email
  /\$?\d+\.\d{2}/g,                                 // Currency amounts
];

function sanitizeForStorage(message: string): string {
  let sanitized = message;

  // Replace PII patterns
  PII_PATTERNS.forEach(pattern => {
    sanitized = sanitized.replace(pattern, '[REDACTED]');
  });

  // Truncate to prevent storage abuse
  if (sanitized.length > 500) {
    sanitized = sanitized.substring(0, 500) + '... (truncated)';
  }

  return sanitized;
}

export function persistStartupFatalDiagnostic(message: string) {
  try {
    const sanitized = sanitizeForStorage(message);
    const timestamp = Date.now();

    // Store with expiration
    const diagnostic = {
      message: sanitized,
      timestamp,
      expiresAt: timestamp + (24 * 60 * 60 * 1000) // 24 hours
    };

    localStorage.setItem('startup_fatal_diagnostic', JSON.stringify(diagnostic));

    // Clean up expired diagnostics
    cleanupExpiredDiagnostics();
  } catch (e) {
    console.error('Failed to persist diagnostic', e);
  }
}

function cleanupExpiredDiagnostics() {
  try {
    const stored = localStorage.getItem('startup_fatal_diagnostic');
    if (!stored) return;

    const diagnostic = JSON.parse(stored);
    if (Date.now() > diagnostic.expiresAt) {
      localStorage.removeItem('startup_fatal_diagnostic');
    }
  } catch (e) {
    // Invalid format, remove it
    localStorage.removeItem('startup_fatal_diagnostic');
  }
}
```

**Solution 2: Redact PII from Logs**

**File**: `services/ynabService.ts` (MODIFY error handling)

**Current**:
```typescript
const errorData = await response.json();
const errorMessage = `${response.status}: ${errorData?.error?.detail || 'Unknown error'}`;
console.error(errorMessage);
```

**Fixed**:
```typescript
const errorData = await response.json();

// Redact sensitive fields before logging
const safeErrorData = {
  status: response.status,
  errorName: errorData?.error?.name,
  errorId: errorData?.error?.id,
  // DO NOT log: detail, description (may contain PII)
};

if (import.meta.env.DEV) {
  // In development, log more details
  console.error('YNAB API Error:', {
    ...safeErrorData,
    detail: errorData?.error?.detail
  });
} else {
  // In production, minimal logging
  console.error('YNAB API Error:', safeErrorData);
}
```

**Solution 3: Implement Data Minimization**

**File**: `utils.ts` (NEW function)

```typescript
/**
 * Minimize data in share links - remove unnecessary PII
 */
export function minimizeShareData(data: ReportData): ReportData {
  return {
    // Include only aggregate/summary data
    totalSpent: data.totalSpent,
    categoryBreakdown: data.categoryBreakdown,
    dateRange: data.dateRange,
    currencySymbol: sanitizeCurrencySymbol(data.currencySymbol),
    currencyCode: data.currencyCode,

    // Exclude PII fields
    // transactions: removed (contains payee names, memos)
    // accountDetails: removed (contains account names)
  };
}

/**
 * Create privacy-preserving share link
 */
export function createPrivacyAwareShareLink(data: ReportData): string {
  const minimized = minimizeShareData(data);
  const compressed = compressData(minimized);
  return `${window.location.origin}/?data=${compressed}&privacy=minimal`;
}
```

#### Testing & Verification

**Task Checklist**:
- [ ] Implement PII sanitization for localStorage
- [ ] Add expiration to stored diagnostics
- [ ] Redact sensitive fields from error logs
- [ ] Implement data minimization for share links
- [ ] Test: Credit card numbers are redacted
- [ ] Test: Email addresses are redacted
- [ ] Test: Expired diagnostics are cleaned up
- [ ] Test: Share links don't include transaction details
- [ ] Document data handling in privacy policy
- [ ] Add user control for data sharing preferences

**Time Estimate**: 2-3 hours

---

### 🟡 MEDIUM #3: Supply Chain Security Gaps

**Severity**: Medium (CVSS 4.8)
**Effort**: 3-4 hours
**Files Affected**: `package.json`, CI/CD pipeline

#### What is this vulnerability?

The application doesn't verify package integrity, audit dependencies regularly, or scan for known vulnerabilities. This exposes the app to supply chain attacks.

**Risks**:
- Malicious packages in dependency tree
- Known vulnerabilities in outdated packages
- No SRI (Subresource Integrity) for CDN resources
- No automated security scanning

#### How to Fix

**Solution 1: Enable Dependency Auditing**

**File**: `package.json` (ADD scripts)

```json
{
  "scripts": {
    "audit": "npm audit --audit-level=moderate",
    "audit:fix": "npm audit fix",
    "audit:prod": "npm audit --production --audit-level=high",
    "outdated": "npm outdated",
    "update:check": "npx npm-check-updates",
    "update:minor": "npx npm-check-updates -u --target minor",
    "licenses": "npx license-checker --summary",
    "postinstall": "npm run audit"
  }
}
```

**Solution 2: Implement Automated Scanning**

**File**: `.github/workflows/security.yml` (NEW - if using GitHub Actions)

```yaml
name: Security Scan

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]
  schedule:
    # Run daily at 2 AM
    - cron: '0 2 * * *'

jobs:
  dependency-audit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3

      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '20'
          cache: 'npm'

      - name: Install dependencies
        run: npm ci

      - name: Run npm audit
        run: npm audit --audit-level=high
        continue-on-error: true

      - name: Run Snyk security scan
        uses: snyk/actions/node@master
        env:
          SNYK_TOKEN: ${{ secrets.SNYK_TOKEN }}
        with:
          args: --severity-threshold=high

      - name: Check for outdated packages
        run: npm outdated || true

  license-compliance:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3

      - name: Check licenses
        run: |
          npx license-checker --production \
            --onlyAllow "MIT;Apache-2.0;BSD-2-Clause;BSD-3-Clause;ISC;0BSD" \
            --failOn "GPL;AGPL;LGPL;SSPL"
```

**Solution 3: Add SRI to CDN Resources**

**File**: `index.html` (IF using CDN scripts)

```html
<!-- Without SRI (vulnerable) -->
<script src="https://cdn.example.com/lib.js"></script>

<!-- With SRI (secure) -->
<script
  src="https://cdn.example.com/lib.js"
  integrity="sha384-oqVuAfXRKap7fdgcCY5uykM6+R9GqQ8K/uxy9rx7HNQlGYl1kPzQho1wx4JwY8wC"
  crossorigin="anonymous">
</script>
```

Generate SRI hashes:
```bash
# Generate SRI hash for a file
curl -s https://cdn.example.com/lib.js | openssl dgst -sha384 -binary | openssl base64 -A
```

**Solution 4: Lockfile Integrity**

**File**: `.npmrc` (NEW)

```
# Enforce lockfile integrity
package-lock=true

# Don't allow updates without explicit permission
save-exact=true

# Audit on install
audit=true
audit-level=moderate

# Use npm registry only (prevent typosquatting)
registry=https://registry.npmjs.org/
```

**File**: `scripts/verify-lockfile.js` (NEW)

```javascript
import { readFileSync } from 'fs';
import { createHash } from 'crypto';

/**
 * Verify package-lock.json hasn't been tampered with
 * Run this in CI to detect malicious modifications
 */
function verifyLockfile() {
  const lockfile = readFileSync('package-lock.json', 'utf8');
  const hash = createHash('sha256').update(lockfile).digest('hex');

  // Store expected hash in secure location (e.g., GitHub Secrets)
  const expectedHash = process.env.LOCKFILE_HASH;

  if (expectedHash && hash !== expectedHash) {
    console.error('❌ SECURITY: package-lock.json has been modified!');
    console.error(`Expected: ${expectedHash}`);
    console.error(`Got:      ${hash}`);
    process.exit(1);
  }

  console.log('✅ Lockfile integrity verified');
  console.log(`Hash: ${hash}`);
}

verifyLockfile();
```

#### Testing & Verification

**Task Checklist**:
- [ ] Add npm audit scripts to package.json
- [ ] Set up automated security scanning (Snyk, GitHub Dependabot)
- [ ] Configure license compliance checks
- [ ] Add SRI to all CDN resources
- [ ] Enable npm lockfile verification
- [ ] Set up automated updates (Renovate, Dependabot)
- [ ] Test: CI fails on high-severity vulnerabilities
- [ ] Test: License violations are detected
- [ ] Schedule weekly dependency updates
- [ ] Document dependency update process

**Time Estimate**: 3-4 hours

---

### 🟡 MEDIUM #4: No Rate Limiting by Default

**Severity**: Medium (CVSS 4.5)
**Effort**: 1 hour (already partially implemented)
**Files Affected**: `server/ynabProxy.js` (line 3)

#### What is this vulnerability?

Rate limiting is implemented but **disabled by default**. An attacker can overwhelm the server or abuse the YNAB API quota.

**Current Code**:
```javascript
const ENABLE_RATE_LIMIT = process.env.YNAB_PROXY_RATE_LIMIT === 'true';
```

#### How to Fix

**File**: `server/ynabProxy.js` (line 3)

**Change**:
```javascript
// Enable by default, allow opt-out for local development
const ENABLE_RATE_LIMIT = process.env.YNAB_PROXY_RATE_LIMIT !== 'false';
```

**Improve rate limit configuration**:

```javascript
const RATE_LIMIT_CONFIG = {
  // Per-IP limits
  perIP: {
    windowMs: 60 * 1000,      // 1 minute
    maxRequests: 30,           // 30 requests/minute
  },

  // Per-user limits (if authenticated)
  perUser: {
    windowMs: 60 * 1000,
    maxRequests: 60,           // Higher limit for authenticated users
  },

  // Global limits (protect YNAB API quota)
  global: {
    windowMs: 60 * 1000,
    maxRequests: 500,          // Total requests across all users
  }
};
```

**Add rate limit headers**:

```javascript
function setRateLimitHeaders(res, limit, remaining, resetTime) {
  res.setHeader('X-RateLimit-Limit', limit);
  res.setHeader('X-RateLimit-Remaining', remaining);
  res.setHeader('X-RateLimit-Reset', resetTime);
  res.setHeader('Retry-After', Math.ceil((resetTime - Date.now()) / 1000));
}
```

#### Testing & Verification

**Task Checklist**:
- [ ] Enable rate limiting by default
- [ ] Add rate limit headers to responses
- [ ] Implement per-user and per-IP limits
- [ ] Test: Rate limit triggers after threshold
- [ ] Test: 429 response includes Retry-After header
- [ ] Test: Legitimate traffic not affected
- [ ] Load test: Verify limits under high traffic
- [ ] Document rate limits in API docs

**Time Estimate**: 1 hour

---

## Low Priority Issues

### ⚪ LOW #1: Missing Server TLS Configuration

**Severity**: Low (CVSS 3.1)
**Effort**: 1 hour
**Files Affected**: `server/index.js`

#### What is this vulnerability?

The Node.js server uses plain HTTP. While the deployment platform (Vercel/Netlify) handles TLS termination, the application doesn't verify this or enforce HTTPS.

#### How to Fix

**Document TLS requirements**:

**File**: `docs/DEPLOYMENT.md` (NEW)

```markdown
# Deployment Security Requirements

## TLS/HTTPS

The application MUST be deployed behind a TLS-terminating reverse proxy or platform load balancer.

### Required Configuration:

1. **Force HTTPS**: Configure platform to redirect HTTP → HTTPS
2. **HSTS Header**: Set `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`
3. **TLS Version**: Minimum TLS 1.2 (prefer TLS 1.3)
4. **Certificate**: Use valid certificate from trusted CA

### Vercel Configuration:

Already handled automatically. Verify in `vercel.json`:

\`\`\`json
{
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        { "key": "Strict-Transport-Security", "value": "max-age=31536000; includeSubDomains; preload" }
      ]
    }
  ]
}
\`\`\`

### Netlify Configuration:

Add to `netlify.toml`:

\`\`\`toml
[build.environment]
  TLS_REQUIRED = "true"

[[headers]]
  for = "/*"
  [headers.values]
    Strict-Transport-Security = "max-age=31536000; includeSubDomains; preload"
\`\`\`
```

**Add HTTPS verification** (optional):

**File**: `server/index.js`

```javascript
// Verify HTTPS is being used (in production)
function verifyHTTPS(req) {
  if (process.env.NODE_ENV === 'production') {
    const proto = req.headers['x-forwarded-proto'] ||
                  req.headers['x-forwarded-protocol'] ||
                  req.connection.encrypted ? 'https' : 'http';

    if (proto !== 'https') {
      console.warn('[SECURITY] Non-HTTPS request detected in production', {
        url: req.url,
        ip: req.socket.remoteAddress,
        proto
      });
    }
  }
}
```

#### Testing & Verification

**Task Checklist**:
- [ ] Document TLS requirements
- [ ] Verify HSTS header is set
- [ ] Test: HTTP redirects to HTTPS
- [ ] Test: App accessible only via HTTPS
- [ ] Submit to HSTS preload list
- [ ] Run SSL Labs test: https://www.ssllabs.com/ssltest/

**Time Estimate**: 1 hour

---

### ⚪ LOW #2: No Monitoring Dashboards

**Severity**: Low (CVSS 2.8)
**Effort**: 4-6 hours
**Files Affected**: N/A (infrastructure)

#### What is this vulnerability?

There's no visibility into application health, security events, or anomalies. This delays incident detection and response.

#### How to Fix

**Set up monitoring dashboard**:

**Option 1: CloudWatch Dashboard** (if on AWS)

```javascript
// metrics.js
import { CloudWatch } from '@aws-sdk/client-cloudwatch';

const cloudwatch = new CloudWatch({ region: process.env.AWS_REGION });

export async function publishMetric(name, value, unit = 'Count') {
  await cloudwatch.putMetricData({
    Namespace: 'HarcamaTakip',
    MetricData: [{
      MetricName: name,
      Value: value,
      Unit: unit,
      Timestamp: new Date()
    }]
  });
}

// Track key metrics
publishMetric('APIRequests', 1);
publishMetric('AuthFailures', 1);
publishMetric('ProxyLatency', duration, 'Milliseconds');
```

**Option 2: Datadog Integration**

```javascript
// Install: npm install hot-shots
import StatsD from 'hot-shots';

const statsd = new StatsD({
  host: process.env.DATADOG_HOST,
  port: 8125,
  prefix: 'harcamatakip.'
});

// Track metrics
statsd.increment('api.requests');
statsd.timing('api.latency', duration);
statsd.gauge('api.active_users', userCount);
```

**Create dashboard monitoring**:

- API request volume
- Error rate
- Response latency (p50, p95, p99)
- Authentication failures
- Rate limit hits
- Cache hit rate

**Set up alerts**:

- Error rate > 5%
- Latency > 2s (p95)
- Authentication failures > 10/minute
- Rate limit hits > 100/minute
- Server unavailable

#### Testing & Verification

**Task Checklist**:
- [ ] Set up monitoring service (CloudWatch, Datadog, etc.)
- [ ] Create dashboard with key metrics
- [ ] Configure alerts for anomalies
- [ ] Test: Metrics appear in dashboard
- [ ] Test: Alerts trigger correctly
- [ ] Document dashboard access for team
- [ ] Set up on-call rotation

**Time Estimate**: 4-6 hours

---

## Implementation Roadmap

### Sprint 1: Critical Issues (Week 1)
**Total Effort**: 16-20 hours

| Priority | Issue | Effort | Owner |
|----------|-------|--------|-------|
| 🔴 Critical | XSS in HTML Generator | 3-4h | Backend Dev |
| 🔴 Critical | Unauth API Proxy | 12-16h | Backend + Auth Dev |

**Deliverables**:
- XSS vulnerability patched and tested
- Authentication middleware implemented
- Path allowlisting enforced
- Rate limiting enabled by default

---

### Sprint 2: High Priority (Week 2)
**Total Effort**: 8-12 hours

| Priority | Issue | Effort | Owner |
|----------|-------|--------|-------|
| 🟠 High | CORS Misconfiguration | 1-2h | Backend Dev |
| 🟠 High | Weak CSP | 3-4h | Frontend Dev |
| 🟠 High | Missing Security Headers | 1h | DevOps |
| 🟠 High | Secrets Management | 3-4h | DevOps |

**Deliverables**:
- CORS properly configured
- CSP using nonces (no unsafe-inline)
- All security headers present
- Secrets moved to secret manager

---

### Sprint 3: Medium Priority (Week 3)
**Total Effort**: 11-16 hours

| Priority | Issue | Effort | Owner |
|----------|-------|--------|-------|
| 🟡 Medium | Logging & Monitoring | 4-6h | DevOps |
| 🟡 Medium | PII in Logs/Storage | 2-3h | Backend Dev |
| 🟡 Medium | Supply Chain Security | 3-4h | DevOps |
| 🟡 Medium | Rate Limiting | 1h | Backend Dev |

**Deliverables**:
- Structured logging implemented
- PII redaction in place
- Automated dependency scanning
- Rate limiting optimized

---

### Sprint 4: Low Priority & Hardening (Week 4)
**Total Effort**: 5-7 hours

| Priority | Issue | Effort | Owner |
|----------|-------|--------|-------|
| ⚪ Low | TLS Documentation | 1h | DevOps |
| ⚪ Low | Monitoring Dashboards | 4-6h | DevOps |

**Deliverables**:
- Deployment security documented
- Monitoring dashboards live
- Alerts configured

---

## Verification & Testing

### Security Testing Checklist

After implementing fixes, perform these verification steps:

**Automated Testing**:
- [ ] Run npm audit (no high/critical vulnerabilities)
- [ ] Run ESLint security rules
- [ ] Run Snyk security scan
- [ ] Execute unit tests for all security fixes
- [ ] Run integration tests with security scenarios

**Manual Testing**:
- [ ] Test XSS payloads are escaped
- [ ] Test unauthenticated API access is blocked
- [ ] Test CORS policies with different origins
- [ ] Test CSP blocks inline scripts
- [ ] Test rate limiting with high traffic
- [ ] Test authentication bypass attempts
- [ ] Test path traversal attacks
- [ ] Test SQL injection (if applicable)

**External Scanning**:
- [ ] Run OWASP ZAP scan
- [ ] Run Burp Suite security scan
- [ ] Use Security Headers checker: https://securityheaders.com/
- [ ] Use SSL Labs test: https://www.ssllabs.com/ssltest/
- [ ] Run Mozilla Observatory: https://observatory.mozilla.org/

**Compliance**:
- [ ] GDPR compliance review
- [ ] OWASP Top 10 checklist
- [ ] Security audit documentation

---

## Maintenance & Continuous Security

### Ongoing Activities

**Daily**:
- Monitor security alerts from automated scans
- Review authentication failure logs

**Weekly**:
- Review dependency updates (Dependabot/Renovate)
- Check for new CVEs affecting dependencies
- Review rate limiting and unusual traffic patterns

**Monthly**:
- Update dependencies (npm update)
- Review and rotate secrets
- Security audit of new features
- Review access logs for anomalies

**Quarterly**:
- Penetration testing
- Security training for team
- Review and update security policies
- Compliance audit

---

## Cost Summary

**One-Time Costs**:
- Development time: 40-55 hours (~$4,000-$6,500 at $100/hr)
- Security scanning tools: $50-200/month
- Secret management: $0-50/month (AWS Secrets Manager)
- Monitoring: $0-100/month (CloudWatch/Datadog)

**Annual Costs**:
- Ongoing security maintenance: ~10 hours/month
- Tooling subscriptions: ~$1,200/year

**ROI**:
- Prevented data breach: Priceless
- Compliance (GDPR): Required
- User trust: Invaluable

---

## Appendix: Quick Reference

### Security Contacts
- Security Lead: [Name]
- On-Call Engineer: [PagerDuty]
- Security Team Email: security@yourdomain.com

### Emergency Response
If you discover a security vulnerability in production:

1. **Do NOT** disclose publicly
2. Contact security team immediately
3. Document: what, when, who, scope
4. Follow incident response plan
5. Post-mortem after resolution

### Useful Resources
- OWASP Top 10: https://owasp.org/www-project-top-ten/
- OWASP Cheat Sheets: https://cheatsheetseries.owasp.org/
- CWE Top 25: https://cwe.mitre.org/top25/
- NIST Cybersecurity Framework: https://www.nist.gov/cyberframework

---

**Document Version**: 1.0
**Last Updated**: February 9, 2026
**Next Review**: March 9, 2026
