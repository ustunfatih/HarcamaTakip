# Authentication Mode Guide

## Overview

The app supports two modes controlled by `ENABLE_ACCESS_GATE`:

- `false` (default): users access the app immediately, no login prompt.
- `true`: access-code login and 30-day signed session cookie are enabled.

## Environment Setup

Use `.env.example` as baseline.

```bash
ENABLE_ACCESS_GATE=false
YNAB_ACCESS_TOKEN=your-ynab-token
```

If you want to re-enable the gate:

```bash
ENABLE_ACCESS_GATE=true
ACCESS_CODE=YourSharedCodeHere
SESSION_SECRET=<32-byte-random-hex>
YNAB_ACCESS_TOKEN=your-ynab-token
```

Generate `SESSION_SECRET` with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## Runtime Behavior

### When `ENABLE_ACCESS_GATE=false`

- `GET /api/auth/status` returns:
  - `authenticated: true`
  - `authMode: "disabled"`
- `POST /api/auth/login` and `POST /api/auth/logout` are no-op success responses.
- `/api/ynab/*` requests do not require a session cookie.
- Login UI is not shown in the startup path.

### When `ENABLE_ACCESS_GATE=true`

- Login screen appears for unauthenticated users.
- `POST /api/auth/login` validates `ACCESS_CODE`.
- Server issues a signed `harcama_session` cookie.
- Session lifetime remains 30 days.
- `/api/ynab/*` routes require a valid session cookie.

## Quick Verification

1. Set `ENABLE_ACCESS_GATE=false`, restart server, open app.
   - App should load directly with no login prompt.
2. Call `GET /api/auth/status`.
   - Should return `authenticated: true`, `authMode: "disabled"`.
3. Set `ENABLE_ACCESS_GATE=true` with valid `ACCESS_CODE` and `SESSION_SECRET`.
   - Login screen should return.
4. After login, call `/api/ynab/budgets`.
   - Should work only with valid session cookie.

## Notes

- `ACCESS_CODE` and `SESSION_SECRET` are only required when the gate is enabled.
- Keep `YNAB_ACCESS_TOKEN` configured in all modes.
