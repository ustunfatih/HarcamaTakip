# Security Review Report - Harcama Takip

**Application:** Harcama Takip - YNAB Budget Expense Tracker
**Review Date:** 2025-12-21
**Reviewer:** Claude Security Analysis
**Application Type:** Progressive Web App (PWA) - React/TypeScript

---

## Executive Summary

This security review covers the Harcama Takip application, a client-side expense tracking PWA that integrates with YNAB (You Need A Budget) API and Google Gemini AI. The application processes sensitive financial data and API credentials.

### Risk Summary

| Severity | Count | Status |
|----------|-------|--------|
| 🔴 Critical | 0 | - |
| 🟠 High | 2 | Needs attention |
| 🟡 Medium | 4 | Should be addressed |
| 🟢 Low | 3 | Informational |

---

## Findings

### 🟠 HIGH SEVERITY

#### H1: Sensitive Financial Data Exposed in URL Parameters

**Location:** `App.tsx:196`, `App.tsx:242`, `utils.ts:87-136`

**Description:**
The share functionality compresses financial report data (spending totals, categories, transaction details, payee names) and encodes it directly into URL query parameters.

```typescript
// App.tsx:242
await navigator.clipboard.writeText(`${window.location.origin}${window.location.pathname}?data=${compressData(reportData)}`);

// App.tsx:196
const shared = new URLSearchParams(window.location.search).get('data') || window.location.hash.split('data=')[1];
```

**Risk:**
- URLs are logged in browser history, server logs, and potentially third-party analytics
- Shared links expose personal financial data including payee names and spending amounts
- Data persists in browser history even after session ends
- Third-party services (URL shorteners, messaging platforms) may log the full URL

**Recommendation:**
- Consider server-side storage with time-limited tokens for sharing
- Add clear warning to users about data exposure when sharing
- Implement URL expiration or one-time view links
- Use the hash fragment (`#data=`) consistently as it's not sent to servers (currently supports both `?data=` and `#data=`)

---

#### H2: API Token Stored in Environment Variable - Build-time Exposure Risk

**Location:** `App.tsx:18`, `.env.example:3`

**Description:**
The application supports a default YNAB token via environment variable that gets embedded in the client bundle at build time.

```typescript
// App.tsx:18
const DEFAULT_TOKEN = import.meta.env?.VITE_YNAB_TOKEN || '';
```

**Risk:**
- If `VITE_YNAB_TOKEN` is set, the token is embedded in the JavaScript bundle
- Anyone with access to the built files can extract the token
- Token provides full read access to YNAB budget data
- Build artifacts in CI/CD systems may contain the token

**Recommendation:**
- Remove `VITE_YNAB_TOKEN` support or clearly document it's for development only
- Ensure `.env` files are never committed (currently in `.gitignore`)
- Use runtime token input only for production deployments
- Consider implementing a backend proxy for API calls

---

### 🟡 MEDIUM SEVERITY

#### M1: XSS Vulnerability in HTML Generator

**Location:** `services/htmlGenerator.ts:56-61`

**Description:**
The HTML generator directly interpolates user-controlled data (payee names, category names) into HTML without proper escaping.

```typescript
// htmlGenerator.ts:56-61
const payeesRows = payeeStats.map(p => `
  <div style="...">
    <span style="...">${p.name}</span>  // Direct interpolation
    <span style="...">${formatCurrency(p.total)}</span>
  </div>
`).join('');
```

**Risk:**
- YNAB payee names containing HTML/JavaScript could execute in the downloaded report
- Example: A payee named `<img src=x onerror=alert(1)>` would execute JavaScript
- Affects downloaded standalone HTML files

**Recommendation:**
- Implement HTML entity encoding for all user-controlled strings:
```typescript
const escapeHtml = (str: string) => str
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#039;');
```

---

#### M2: Dependency Vulnerabilities

**Location:** `package.json`, `package-lock.json`

**Description:**
npm audit reports 2 moderate severity vulnerabilities:

```
esbuild  <=0.24.2
Severity: moderate
esbuild enables any website to send any requests to the development server
and read the response - https://github.com/advisories/GHSA-67mh-4wv8-2f99

vite  0.11.0 - 6.1.6
Depends on vulnerable versions of esbuild
```

**Risk:**
- Development server could be exploited to leak source code or configuration
- CORS bypass in development mode

**Recommendation:**
- Update Vite to version 7.0.0 or later: `npm update vite@latest`
- Regularly run `npm audit` and address findings
- Consider using `npm audit --audit-level=moderate` in CI/CD

---

#### M3: Third-Party CDN Dependencies Without Subresource Integrity

**Location:** `index.html:42`, `index.html:154-168`

**Description:**
The application loads Tailwind CSS and import maps from external CDNs without Subresource Integrity (SRI) hashes.

```html
<!-- index.html:42 -->
<script src="https://cdn.tailwindcss.com"></script>

<!-- index.html:154-168 -->
<script type="importmap">
{
  "imports": {
    "react-dom/": "https://aistudiocdn.com/react-dom@^19.2.1/",
    "recharts": "https://aistudiocdn.com/recharts@^3.5.1",
    ...
  }
}
</script>
```

**Risk:**
- CDN compromise could inject malicious code
- Man-in-the-middle attacks could modify scripts
- No verification that scripts haven't been tampered with

**Recommendation:**
- Add SRI hashes to external scripts: `<script src="..." integrity="sha384-..." crossorigin="anonymous">`
- Consider bundling dependencies instead of relying on CDNs
- Use a Content Security Policy to restrict script sources

---

#### M4: No Content Security Policy (CSP)

**Location:** `index.html` (missing)

**Description:**
The application does not implement a Content Security Policy header or meta tag.

**Risk:**
- No defense-in-depth against XSS attacks
- Inline scripts and styles are unrestricted
- External resources can be loaded without restriction

**Recommendation:**
Add a CSP meta tag to `index.html`:
```html
<meta http-equiv="Content-Security-Policy" content="
  default-src 'self';
  script-src 'self' https://cdn.tailwindcss.com https://aistudiocdn.com 'unsafe-inline';
  style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;
  font-src 'self' https://fonts.gstatic.com;
  connect-src 'self' https://api.ynab.com https://generativelanguage.googleapis.com;
  img-src 'self' data: blob:;
">
```

---

### 🟢 LOW SEVERITY

#### L1: localStorage Used for Theme Preference

**Location:** `App.tsx:41-42`, `App.tsx:211`

**Description:**
Theme preference is stored in localStorage without validation.

```typescript
// App.tsx:41
const saved = localStorage.getItem('theme') as 'light' | 'dark';

// App.tsx:211
localStorage.setItem('theme', theme);
```

**Risk:**
- Minor: localStorage pollution could cause unexpected behavior
- No impact on security as only theme preference is stored

**Recommendation:**
- Add validation when reading from localStorage
- This is a minor issue with no security impact

---

#### L2: API Key Visible in Browser Memory

**Location:** `components/Chatbot.tsx:22`

**Description:**
The Gemini API key is accessible in browser memory during runtime.

```typescript
const API_KEY = import.meta.env?.VITE_GEMINI_API_KEY || '';
```

**Risk:**
- JavaScript can access the API key during the session
- Browser extensions or XSS could potentially extract it
- API key billing could be abused

**Recommendation:**
- Implement a backend proxy for Gemini API calls
- Use rate limiting on the API key
- Monitor API usage for anomalies

---

#### L3: Token Input Type Security

**Location:** `components/TokenInput.tsx:35`

**Description:**
The token input correctly uses `type="password"` which provides appropriate masking.

```typescript
<input type="password" value={token} ... />
```

**Status:** ✅ Correctly implemented

---

## Positive Security Practices

The following security measures are already implemented:

1. **✅ Token Masking:** Password input type for token entry
2. **✅ No Token Persistence:** API token is not stored in localStorage
3. **✅ HTTPS API Calls:** All API calls use HTTPS
4. **✅ Client-Side Processing:** Financial data processed locally
5. **✅ Bearer Token Authentication:** Proper Authorization header usage
6. **✅ Environment Variables for Secrets:** API keys in env vars, not hardcoded
7. **✅ .gitignore for Secrets:** Environment files excluded from git
8. **✅ Error Handling:** API errors don't expose sensitive details
9. **✅ Input Validation:** Token presence checked before API calls

---

## Recommendations Summary

### Immediate Actions (High Priority)
1. Escape HTML in `htmlGenerator.ts` to prevent XSS
2. Add user warnings when sharing financial data via URL
3. Update Vite to fix dependency vulnerabilities

### Short-Term Actions (Medium Priority)
4. Implement Content Security Policy
5. Add SRI hashes to CDN scripts
6. Document that `VITE_YNAB_TOKEN` is for development only

### Long-Term Improvements
7. Consider backend proxy for API calls
8. Implement time-limited sharing tokens
9. Add security headers via server configuration

---

## Technical Details

### Application Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Client (Browser)                         │
├─────────────────────────────────────────────────────────────┤
│  React App (TypeScript)                                      │
│  ├── TokenInput     - Token entry (in-memory only)          │
│  ├── YNABService    - API calls with Bearer auth            │
│  ├── Chatbot        - Gemini AI integration                 │
│  └── htmlGenerator  - Standalone report generation          │
├─────────────────────────────────────────────────────────────┤
│  Data Storage                                                │
│  ├── localStorage   - Theme preference only                 │
│  └── URL parameters - Shared report data (compressed)       │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    External APIs                             │
├─────────────────────────────────────────────────────────────┤
│  YNAB API (api.ynab.com)                                     │
│  └── Bearer token authentication                             │
│                                                              │
│  Google Gemini API (generativelanguage.googleapis.com)       │
│  └── API key authentication                                  │
└─────────────────────────────────────────────────────────────┘
```

### Files Reviewed

| File | Purpose | Security Relevance |
|------|---------|-------------------|
| `App.tsx` | Main application logic | Token handling, URL parsing |
| `utils.ts` | Data compression/sharing | URL data exposure |
| `services/ynabService.ts` | YNAB API client | Authentication |
| `services/htmlGenerator.ts` | HTML report generator | XSS vulnerability |
| `components/Chatbot.tsx` | AI chatbot | API key handling |
| `components/TokenInput.tsx` | Token entry UI | Input security |
| `index.html` | HTML template | CSP, CDN scripts |
| `package.json` | Dependencies | Vulnerability audit |

---

## Conclusion

The Harcama Takip application demonstrates good security practices for a client-side application, including proper token masking, no credential persistence, and HTTPS-only API calls.

The main areas requiring attention are:
1. **XSS in HTML generator** - Direct HTML interpolation without escaping
2. **Sensitive data in URLs** - Financial data exposed in shareable links
3. **Missing CSP** - No defense-in-depth against script injection

None of the findings represent critical vulnerabilities that would allow remote code execution or immediate data breach, but addressing the high and medium severity issues would significantly improve the application's security posture.

---

*This report was generated as part of an automated security review. Manual penetration testing and ongoing security monitoring are recommended for production deployments.*
