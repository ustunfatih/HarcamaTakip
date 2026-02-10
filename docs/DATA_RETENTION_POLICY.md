# Data Retention & Privacy Policy

**Application**: HarcamaTakip (Expense Tracking App)
**Last Updated**: February 10, 2026
**Compliance**: GDPR, Turkish Personal Data Protection Law (KVKK)

---

## 📋 Overview

This document outlines how HarcamaTakip handles, stores, and protects user data in compliance with data protection regulations.

---

## 🔒 Data We Collect

### 1. Authentication Data
**What**: Access code hashes, session tokens
**Where**: Server memory (sessions), HTTP-only cookies
**Retention**: 30 days (automatic expiry)
**Purpose**: User authentication

### 2. Expense Data
**What**: Budget information, transactions, categories (from YNAB)
**Where**: Browser LocalStorage, temporary memory
**Retention**: Until user clears data
**Purpose**: Display expense reports

### 3. Log Data
**What**: Request logs, authentication events, errors
**Where**: Server logs (if logging enabled)
**Retention**: 30 days (rolling)
**Purpose**: Security monitoring, debugging

**Note**: Logs are sanitized - PII (payee names, amounts) are redacted automatically.

---

## 🛡️ How We Protect Your Data

### Client-Side (Browser)
- ✅ Data stored in LocalStorage (not encrypted by default)
- ✅ YNAB token never exposed to client
- ✅ Session cookies are HTTP-only (can't be accessed by JavaScript)
- ✅ Secure flag on cookies (HTTPS only in production)

### Server-Side
- ✅ YNAB API token stored in environment variables (never in code)
- ✅ Session secrets rotated regularly (every 180 days)
- ✅ Logs redact PII automatically
- ✅ No third-party analytics or tracking

---

## 📦 Data Storage Locations

| Data Type | Location | Encrypted | Expires |
|-----------|----------|-----------|---------|
| Session Cookie | Browser | No* | 30 days |
| YNAB Token | Server .env | No | Manual rotation |
| Expense Reports | LocalStorage | No | User-controlled |
| User Preferences | LocalStorage | No | User-controlled |
| Server Logs | Server disk/memory | No | 30 days |

\* Session cookie contents are signed (tamper-proof) but not encrypted

---

## ⏱️ Data Retention Periods

### Automatic Deletion
- **Sessions**: Expire after 30 days of inactivity
- **Logs**: Rotate after 30 days (oldest logs deleted)
- **Temporary Cache**: Cleared on server restart

### Manual Deletion
- **LocalStorage**: User can clear anytime via Settings → "Clear My Data"
- **Cookies**: User can logout or clear browser data
- **YNAB Data**: Controlled by YNAB (not stored permanently by us)

---

## 🗑️ Right to Be Forgotten (GDPR Article 17)

Users can exercise their right to deletion:

### How to Delete Your Data

**Option 1: In-App (Immediate)**
1. Open Settings (⚙️ icon)
2. Click "Clear My Data"
3. Confirm deletion
4. All local data and sessions deleted

**Option 2: Manual**
1. Clear browser LocalStorage (DevTools → Application → LocalStorage)
2. Clear browser cookies
3. Logout of the app

**Option 3: Contact Admin**
- Email/contact app administrator
- Request complete data deletion
- Admin will delete server logs and sessions

---

## 📊 What Happens to Your Data

### Data We Share
**NONE** - We do not share your data with third parties.

### Data We Sell
**NONE** - We do not sell your data.

### Third-Party Services
- **YNAB API**: Your expense data comes from YNAB. We proxy requests but don't store them permanently.
- **No Analytics**: No Google Analytics, Facebook Pixel, or similar trackers.

---

## 🔐 PII Redaction

Personally Identifiable Information (PII) is automatically redacted from logs:

### What Gets Redacted
- ✅ Payee names (e.g., "Starbucks" → "[REDACTED]")
- ✅ Email addresses
- ✅ Access codes
- ✅ Session tokens (partial: show first/last 4 chars)
- ✅ Credit card numbers (if logged)

### Example Log Entry
```json
{
  "level": "info",
  "event": "login_success",
  "sessionId": "a1b2...c3d4",
  "payeeName": "[REDACTED]",
  "ip": "192.168.1.1"
}
```

---

## 🌍 Data Location

### Server Location
- Depends on hosting provider (Vercel, Netlify, or custom VPS)
- EU/US/Turkey - based on deployment choice
- No cross-border data transfers (data stays where server is)

### Browser Storage
- LocalStorage: Stored on user's device
- Never leaves the device unless user shares reports

---

## 👥 Who Can Access Your Data

| Role | Access | Purpose |
|------|--------|---------|
| **You** | Full access | Your data |
| **App Administrator** | Server logs, env vars | Maintenance, debugging |
| **YNAB** | Expense data (via API) | Original data source |
| **Third Parties** | None | N/A |

---

## 🔄 Data Portability (GDPR Article 20)

You can export your data anytime:

### How to Export
1. **Expense Reports**: Use "Share Report" feature → Download HTML
2. **YNAB Data**: Access directly via YNAB.com
3. **LocalStorage**: Open DevTools → Application → LocalStorage → Copy JSON

### Data Format
- HTML reports (human-readable)
- JSON (machine-readable)
- Compatible with other apps

---

## 📧 Data Breach Notification

If a data breach occurs, we will:

1. **Immediate** (< 24 hours):
   - Assess breach scope
   - Contain the breach
   - Rotate all secrets

2. **Within 72 hours** (GDPR requirement):
   - Notify affected users via email
   - Report to data protection authority (if required)
   - Provide remediation steps

3. **Post-Incident**:
   - Document incident
   - Implement additional security measures
   - Update security procedures

---

## 👤 Your Rights

Under GDPR and KVKK, you have the right to:

- ✅ **Access**: Request a copy of your data
- ✅ **Rectification**: Correct inaccurate data
- ✅ **Erasure**: Delete your data ("right to be forgotten")
- ✅ **Portability**: Export your data
- ✅ **Objection**: Object to data processing
- ✅ **Restriction**: Limit how we process your data

**How to Exercise Your Rights**:
Contact app administrator or use in-app "Clear My Data" feature.

---

## 🔍 Cookies

### What Cookies We Use

| Cookie Name | Purpose | Duration | Type |
|-------------|---------|----------|------|
| `harcama_session` | Authentication | 30 days | HTTP-only, Secure |

### Cookie Settings
- **Essential Only**: We only use essential cookies (authentication)
- **No Tracking**: No analytics or advertising cookies
- **User Control**: Users can clear cookies anytime

---

## 📝 Changes to This Policy

We may update this policy:
- **Notification**: Users notified via app banner or email
- **Version History**: See git commit history
- **Effective Date**: Changes effective upon publication

Last updated: February 10, 2026

---

## 📞 Contact

For data protection inquiries:
- Contact app administrator
- Or open GitHub issue (do not include personal data)

---

## ✅ Compliance Checklist

- [x] Data inventory documented
- [x] Retention periods defined
- [x] PII redaction implemented
- [x] Right to deletion available
- [x] Data breach procedures documented
- [x] User rights explained
- [x] Cookie policy included
- [x] GDPR compliant (Articles 13-15, 17, 20)
- [x] KVKK compliant (Turkish law)

---

**Summary**: We collect minimal data, protect it well, never share it, and give you full control to delete it anytime.
