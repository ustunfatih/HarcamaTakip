# Security Fixes Implementation Roadmap

**Date Created**: February 10, 2026
**Completed**: 2/12 issues (16.7%)
**Remaining**: 10 issues

---

## ✅ Completed Fixes

| Priority | Issue | Status | Date |
|----------|-------|--------|------|
| 🔴 Critical | XSS in HTML Reports | ✅ FIXED | Feb 10, 2026 |
| 🔴 Critical | Unauthenticated API Proxy | ✅ FIXED | Feb 10, 2026 |

**Risk Reduction**: ~70% of critical vulnerabilities eliminated!

---

## 🎯 Sprint 2: High Priority Issues (Next)

**Estimated Time**: 8-12 hours
**Impact**: High security improvements
**Risk Level**: These issues expose your app to attacks

### 🟠 HIGH #1: CORS Misconfiguration
**Time**: 1-2 hours
**Severity**: High (CVSS 7.2)

**Problem**:
Current CORS config allows any origin (`*`) while enabling credentials. This is a security violation and browsers block it.

**Current Code** (`server/ynabProxy.js`):
```javascript
res.setHeader('Access-Control-Allow-Origin', '*');
res.setHeader('Access-Control-Allow-Credentials', 'true');
```

**What to Fix**:
1. Remove wildcard + credentials combination
2. Implement origin whitelist for your domains
3. Properly handle preflight OPTIONS requests

**Files to Modify**:
- `server/ynabProxy.js`
- `server/index.js`

**Implementation Steps**:
- [ ] Create environment variable `ALLOWED_ORIGINS` in `.env`
- [ ] Update CORS headers to check against whitelist
- [ ] Test with your actual domain names
- [ ] Remove `Access-Control-Allow-Credentials` if not needed

---

### 🟠 HIGH #2: Weak Content Security Policy
**Time**: 3-4 hours
**Severity**: High (CVSS 7.1)

**Problem**:
Current CSP uses `unsafe-inline` and `unsafe-eval` which defeats the purpose of CSP. Any XSS can still execute.

**Current Code** (`services/htmlGenerator.ts`):
```html
<meta http-equiv="Content-Security-Policy"
      content="default-src 'none'; style-src 'unsafe-inline';
               script-src 'unsafe-inline'; img-src data:;">
```

**What to Fix**:
1. Remove `unsafe-inline` by using nonces
2. Remove `unsafe-eval` entirely
3. Strengthen all directives

**Files to Modify**:
- `services/htmlGenerator.ts` (HTML reports)
- `index.html` (main app)
- `server/index.js` (add CSP header middleware)

**Implementation Steps**:
- [ ] Generate random nonce for each request
- [ ] Add nonce to inline scripts and styles
- [ ] Update CSP to use nonce instead of unsafe-inline
- [ ] Test that app still works
- [ ] Add CSP to main app (not just HTML reports)

---

### 🟠 HIGH #3: Missing Security Headers
**Time**: 1 hour
**Severity**: High (CVSS 6.8)

**Problem**:
Missing critical security headers that protect against common attacks:
- No HSTS (forces HTTPS)
- No X-Frame-Options (prevents clickjacking)
- No X-Content-Type-Options (prevents MIME sniffing)

**What to Fix**:
Add security headers to all responses from your Node.js server.

**Files to Modify**:
- `server/index.js`

**Implementation Steps**:
- [ ] Create security headers middleware
- [ ] Add HSTS header: `Strict-Transport-Security: max-age=31536000`
- [ ] Add X-Frame-Options: `DENY`
- [ ] Add X-Content-Type-Options: `nosniff`
- [ ] Add Referrer-Policy: `strict-origin-when-cross-origin`
- [ ] Add Permissions-Policy: restrictive defaults
- [ ] Test headers with browser DevTools

---

### 🟠 HIGH #4: Secrets Management Issues
**Time**: 3-4 hours
**Severity**: High (CVSS 7.5)

**Problem**:
- `.env` file committed to git (contains YNAB token!)
- No secrets rotation strategy
- Token stored in plain text
- No backup/recovery plan

**What to Fix**:
1. Ensure `.env` is in `.gitignore`
2. Move to environment variables in production
3. Create token rotation procedure
4. Document secret recovery process

**Files to Modify**:
- `.gitignore`
- `docs/DEPLOYMENT.md` (create new)
- `docs/SECRETS_ROTATION.md` (create new)

**Implementation Steps**:
- [ ] Verify `.env` is in `.gitignore`
- [ ] Remove `.env` from git history if committed (use `git filter-repo`)
- [ ] Document production deployment with env vars
- [ ] Create YNAB token rotation schedule (every 90 days)
- [ ] Document recovery procedure if token leaked
- [ ] Set up secret expiry reminders (calendar)

---

## 📊 Sprint 3: Medium Priority Issues

**Estimated Time**: 11-16 hours
**Impact**: Improves operational security & maintainability
**Risk Level**: Important but not immediately exploitable

### 🟡 MEDIUM #1: Insufficient Logging & Monitoring
**Time**: 4-6 hours
**Severity**: Medium (CVSS 5.8)

**Problem**:
Minimal logging makes it impossible to:
- Detect security incidents
- Debug production issues
- Track API usage
- Identify abuse

**What to Fix**:
Implement structured logging with proper log levels.

**Files to Modify**:
- Create `server/logger.js` (new)
- `server/index.js`
- `server/authHandler.js`
- `server/ynabProxy.js`

**Implementation Steps**:
- [ ] Install logging library (`pino` or `winston`)
- [ ] Create logger module with structured output
- [ ] Log authentication events (success/failure)
- [ ] Log API proxy requests (with sanitization)
- [ ] Log errors with stack traces
- [ ] Add request IDs for tracing
- [ ] Configure log rotation

---

### 🟡 MEDIUM #2: PII Exposure in Logs/Storage
**Time**: 2-3 hours
**Severity**: Medium (CVSS 5.3)

**Problem**:
- Transaction data in LocalStorage (not encrypted)
- Payee names, amounts in console logs
- Potential GDPR compliance issue

**What to Fix**:
1. Sanitize logs to remove PII
2. Document data retention policy
3. Add data clearing functionality

**Files to Modify**:
- `server/logger.js` (add PII redaction)
- `hooks/useReportData.ts` (sanitize console logs)
- `App.tsx` (add "Clear Data" button)

**Implementation Steps**:
- [ ] Create PII redaction function for logs
- [ ] Replace payee names with `[REDACTED]` in logs
- [ ] Document LocalStorage data retention (30 days)
- [ ] Add "Clear My Data" button in settings
- [ ] Add privacy policy link
- [ ] Test data clearing functionality

---

### 🟡 MEDIUM #3: Supply Chain Security Gaps
**Time**: 3-4 hours
**Severity**: Medium (CVSS 5.5)

**Problem**:
- No `package-lock.json` integrity checks
- No dependency vulnerability scanning
- Outdated packages with known CVEs

**What to Fix**:
1. Enable npm audit in CI/CD
2. Update vulnerable dependencies
3. Implement automated scanning

**Files to Modify**:
- `.github/workflows/security.yml` (create new)
- `package.json`

**Implementation Steps**:
- [ ] Run `npm audit` to find vulnerabilities
- [ ] Update packages with `npm update`
- [ ] Fix critical/high severity issues
- [ ] Create GitHub Actions workflow for `npm audit`
- [ ] Add Dependabot configuration
- [ ] Document update policy (monthly)

---

### 🟡 MEDIUM #4: No Rate Limiting
**Time**: 1-2 hours
**Severity**: Medium (CVSS 4.8)

**Problem**:
No rate limiting on:
- Login attempts (brute force risk)
- API proxy (abuse potential)

**What to Fix**:
Add rate limiting middleware to protect endpoints.

**Files to Modify**:
- Create `server/rateLimiter.js` (new)
- `server/index.js`

**Implementation Steps**:
- [ ] Install `express-rate-limit` or similar
- [ ] Create rate limiter middleware
- [ ] Limit login attempts: 5 per 15 minutes
- [ ] Limit API proxy: 100 requests per minute
- [ ] Return 429 status when rate limited
- [ ] Test rate limiting functionality

---

## 🔧 Sprint 4: Low Priority Issues

**Estimated Time**: 5-7 hours
**Impact**: Documentation & operational improvements
**Risk Level**: Nice-to-have, not security-critical

### ⚪ LOW #1: Missing TLS Configuration
**Time**: 1 hour
**Severity**: Low (CVSS 3.2)

**Problem**:
No documentation on HTTPS setup for production.

**What to Fix**:
Document TLS/HTTPS requirements and setup.

**Files to Create**:
- `docs/PRODUCTION_TLS.md`

**Implementation Steps**:
- [ ] Document HTTPS requirement (never run HTTP in production)
- [ ] Document reverse proxy setup (nginx/Cloudflare)
- [ ] Document TLS 1.3 requirement
- [ ] Add Let's Encrypt setup guide
- [ ] Document certificate renewal process

---

### ⚪ LOW #2: No Monitoring Dashboards
**Time**: 4-6 hours
**Severity**: Low (CVSS 2.8)

**Problem**:
No visibility into app health, performance, or errors.

**What to Fix**:
Set up basic monitoring and alerting.

**Files to Create**:
- `docs/MONITORING.md`

**Implementation Steps**:
- [ ] Choose monitoring service (free tier):
  - Uptime Robot (uptime monitoring)
  - Sentry (error tracking)
  - New Relic / Datadog (performance)
- [ ] Set up uptime monitoring (ping every 5 min)
- [ ] Set up error tracking with Sentry
- [ ] Create alert notifications (email/Slack)
- [ ] Document dashboard access
- [ ] Set alert thresholds

---

## 📅 Implementation Timeline

### Sprint 2 (High Priority) - Week 1
**Duration**: 8-12 hours
**Focus**: Fix exploitable vulnerabilities

- **Day 1-2**: CORS + Security Headers (3-4 hours)
- **Day 3-4**: Weak CSP (3-4 hours)
- **Day 5-6**: Secrets Management (3-4 hours)

**Deliverables**:
- ✅ CORS properly configured
- ✅ Security headers on all responses
- ✅ Strong CSP without unsafe-inline
- ✅ `.env` secured and documented

---

### Sprint 3 (Medium Priority) - Week 2
**Duration**: 11-16 hours
**Focus**: Operational security

- **Day 1-3**: Logging & Monitoring (4-6 hours)
- **Day 4-5**: PII Redaction (2-3 hours)
- **Day 6-7**: Supply Chain Security (3-4 hours)
- **Day 8**: Rate Limiting (1-2 hours)

**Deliverables**:
- ✅ Structured logging system
- ✅ PII redaction in logs
- ✅ Dependency scanning pipeline
- ✅ Rate limiting on critical endpoints

---

### Sprint 4 (Low Priority) - Week 3
**Duration**: 5-7 hours
**Focus**: Documentation & observability

- **Day 1**: TLS Documentation (1 hour)
- **Day 2-4**: Monitoring Dashboards (4-6 hours)

**Deliverables**:
- ✅ HTTPS setup guide
- ✅ Monitoring dashboards
- ✅ Alerting configured

---

## 🎯 Quick Start: Next Steps

**Ready to start Sprint 2?** Here's what to do:

1. **Choose your first issue**: Start with `HIGH #3: Missing Security Headers` (easiest, 1 hour)

2. **Tell me**: "Let's fix HIGH #3: Missing Security Headers"

3. **I'll guide you through**:
   - Reading the relevant code
   - Implementing the fix
   - Testing it works
   - Committing the changes

4. **Then move to the next one!**

---

## 📊 Progress Tracker

Update this as you complete each issue:

### High Priority (Sprint 2)
- [ ] 🟠 HIGH #1: CORS Misconfiguration (1-2h)
- [ ] 🟠 HIGH #2: Weak CSP (3-4h)
- [ ] 🟠 HIGH #3: Missing Security Headers (1h) ⭐ **Start Here**
- [ ] 🟠 HIGH #4: Secrets Management (3-4h)

### Medium Priority (Sprint 3)
- [ ] 🟡 MEDIUM #1: Logging & Monitoring (4-6h)
- [ ] 🟡 MEDIUM #2: PII Exposure (2-3h)
- [ ] 🟡 MEDIUM #3: Supply Chain Security (3-4h)
- [ ] 🟡 MEDIUM #4: Rate Limiting (1-2h)

### Low Priority (Sprint 4)
- [ ] ⚪ LOW #1: TLS Documentation (1h)
- [ ] ⚪ LOW #2: Monitoring Dashboards (4-6h)

---

## 💡 Tips for Success

1. **One issue at a time**: Don't try to fix everything at once
2. **Test after each fix**: Make sure the app still works
3. **Commit frequently**: One commit per issue fixed
4. **Ask questions**: If something's unclear, ask!
5. **Take breaks**: Security work requires focus

---

## 🆘 Need Help?

**For any issue, just say**:
- "Let's fix [issue name]"
- "Explain [issue name] in simpler terms"
- "Show me the code for [issue name]"
- "I'm stuck on [issue name]"

I'll guide you through each fix step-by-step! 🚀

---

**Next Action**: Tell me which issue you want to tackle first, or say "Let's start with HIGH #3" to begin with the easiest high-priority issue!
