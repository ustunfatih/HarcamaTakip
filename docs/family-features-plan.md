# Family Features Implementation Plan

**Created:** 2026-07-04. Written for implementation by Claude (one phase per session is fine — each phase is self-contained).

## Context

HarcamaTakip has three users spending on Fatih's credit cards, attributed via YNAB flags
(defined in `App.tsx` as `FLAGS`):

| Person  | Flag value | Matching rule (see `applyFlagFilter` in `hooks/useReportData.ts:97`) |
|---------|-----------|--------------------------------------------------------------------|
| Barış   | `orange`  | `flag_color === 'orange'`                                          |
| Şengül  | `purple`  | `flag_color === 'purple'`                                          |
| Fatih   | `fatih`   | `flag_name` (lowercased) matches — not a color                     |

Relevant existing infrastructure (reuse, do not rebuild):

- **Per-user weekly reports**: `api/reports/weekly.js` (Vercel cron, Mondays) →
  `server/reports/reportData.js` (YNAB fetch + flag filter) → `server/reports/reportBrief.js` →
  `server/reports/htmlReportGenerator.js` → `server/reports/deliveryService.js`
  (uploads HTML to Vercel Blob via `put()`, sends link by iMessage through `mac-relay/`,
  falls back to Resend email). Users configured in `config/users.json`
  (fields: `flag`, `name`, `phone`, `email`, `reportsEnabled`, `deliveryMethod`).
- **Manual-trigger pattern with auth**: `api/reports/preview.js` (`CRON_SECRET` bearer check,
  `?flag=` + optional `?startDate=&endDate=`). Copy this pattern for new report endpoints.
- **YNAB proxy**: `api/ynab.js` accepts GET/POST/PUT/PATCH/DELETE and forwards to YNAB
  (rewrite `/api/ynab/:path*` in `vercel.json`). Writes to YNAB are already possible.
- **Budgets persistence**: `hooks/useUserBudgets.ts` — localStorage first,
  `/api/budgets` (Node server only) as best-effort sync. **Note:** `/api/budgets` does not
  exist as a Vercel function; on Vercel, budget edits are localStorage-only today.
- **Vercel Blob**: already configured (`BLOB_READ_WRITE_TOKEN` present;
  see `server/reports/deliveryService.js`).

## Deployment constraints (important)

- Production is **Vercel**: runtime filesystem is **read-only**. Any user-editable setting
  that the *server* must read (statement days, personal-page tokens) must live in
  **Vercel Blob**, not in `config/users.json` or `data/`.
- `config/users.json` is committed to git → **never** put secrets (tokens) in it.
- `server/index.js` is the self-host/local Node mirror of the `api/` functions. When adding a
  new `api/*.js` endpoint, add the matching route in `server/index.js` if it's needed for
  local dev (check how `/api/ynab` is mirrored via `server/ynabProxy.js` and follow suit).

## Decisions already made — do not relitigate

1. **No settlement/debt tracking.** Family members do not owe money back; never show
   "owes" / "borç" concepts.
2. Statement (ekstre) cut-off day is **manually set per flag** by Fatih, editable in-app,
   because banks change the date. No automatic detection.
3. Missing-payee prompts appear **in both places**: the main app when the flag filter is
   "Tümü" (all), and on each person's personal page (their flag only).
4. All end-user-facing strings are **Turkish**.
5. Personal pages use **secret-link auth** (token in URL). No accounts, no login.
6. Yearly report is a **shared HTML page** (one page for the whole family), delivered via
   the existing iMessage/email pipeline. No PDF.

---

## Phase 0 — Family settings store (shared foundation)

A single Blob-backed JSON settings object that Phases 1–3 read/write.

**Shape** (stored as one JSON blob, e.g. key `family-settings.json`):

```json
{
  "statementDays": { "orange": 26, "purple": 2, "fatih": 15 },
  "personalTokens": { "orange": "<uuid>", "purple": "<uuid>", "fatih": "<uuid>" },
  "updatedAt": "2026-07-04T12:00:00Z"
}
```

**Steps:**

1. Create `server/familySettings.js`: `loadFamilySettings()` / `saveFamilySettings(settings)`
   using `@vercel/blob` `put()` (with `addRandomSuffix: false`, `access: 'public'` is NOT
   acceptable for this file — use `access: 'private'` if available on the plan, otherwise
   store under an unguessable pathname and treat the URL as secret; check what
   `deliveryService.js` does and mirror its access model). Include an in-memory cache with
   a short TTL (60s) so report endpoints don't re-fetch per request.
2. Create `api/family-settings.js`:
   - `GET` → returns `{ statementDays }` **only** (never `personalTokens`) to the client app.
   - `PUT` → accepts `{ statementDays }`, validates each value is an integer 1–28
     (reject 29–31 to avoid short-month edge cases; show that constraint in the UI),
     merges into the stored settings.
   - Auth: reuse whatever guard protects `api/ynab.js` (same
     `applyCredentialCors`/session pattern from `api/_shared/httpSecurity.js` — inspect and
     match it exactly). This endpoint must not be publicly writable.
3. Token generation: add a small script `scripts/generate-personal-tokens.mjs` that
   creates `crypto.randomUUID()` per flag and writes them into the Blob settings
   (run once manually; rotation = run again for one flag).

**Check:** unit test for the 1–28 validation + a curl against local `vite`/node server:
`PUT` then `GET` round-trips `statementDays`.

---

## Phase 1 — Statement-cycle awareness (#3)

Statement period becomes **just another date range**, so all existing aggregation works
unchanged.

**Steps:**

1. `utils/statementWindow.ts` — pure function:
   ```ts
   statementWindow(statementDay: number, today: Date): { start: string; end: string }
   // window = [statementDay+1 of previous month, statementDay of current month]
   // if today’s date > statementDay, shift forward one month (we’re in the next cycle)
   // return ISO dates (YYYY-MM-DD), plus export daysUntilCutoff(statementDay, today): number
   ```
   Handle: December→January wrap; `today` exactly on cut-off day belongs to the closing cycle.
2. Client fetches `statementDays` once via `GET /api/family-settings` (new tiny fetch in the
   same place the app bootstraps budgets — see `hooks/useUserBudgets.ts` mount effect for
   the pattern; a module-level cached fetch is fine, no new context provider).
3. **Settings UI**: in `components/budgets/BudgetSettingsSheet.tsx`, add a section
   "Ekstre Kesim Günü" with one numeric input (1–28) per person (Barış/Şengül/Fatih),
   saving via `PUT /api/family-settings`. Label help text:
   *"Kartın hesap kesim günü. Banka değiştirirse buradan güncelle."*
4. **Date preset**: add "Ekstre Dönemi" as a date preset option (find `selectedDatePreset`
   in `hooks/useReportData.ts` and the preset list in `components/FilterBottomSheet.tsx`).
   Behavior: enabled only when a specific flag is selected AND that flag has a
   `statementDay`; computes range via `statementWindow`. When flag is "Tümü", hide or
   disable the preset (different people have different cut-offs — a combined window is
   meaningless).
5. **Countdown chip**: when the preset is active, show
   *"Ekstre kesimine {n} gün"* near the date range display (smallest reasonable placement;
   `QuickStatsCards.tsx` or wherever the active range renders).

**Check:** `utils/statementWindow.test.ts` covering: mid-cycle, day-after-cutoff,
day-of-cutoff, year wrap. Run with the existing `npm test` runner (`scripts/run-tests.cjs`).

---

## Phase 2 — Personal pages (#4)

A live, personalized, zero-navigation page per person, opened from a secret link.

**Steps:**

1. `api/kisi.js` — `GET` with `?token=`:
   - Look up token in `personalTokens` (Phase 0). Unknown token → plain 404, no detail.
   - Resolve flag → user (via `getUserByFlag` in `server/reports/config.js`).
   - Determine range: if the flag has a `statementDay`, use `statementWindow`
     (implement/import a JS equivalent under `server/`, or port the util so both client
     and server share logic — a plain `.js` copy under `server/reports/` is acceptable);
     otherwise calendar month-to-date.
   - Fetch data by reusing `fetchTransactions` + flag filtering from
     `server/reports/reportData.js` (same calls `api/reports/preview.js` makes).
   - Also compute the **same range shifted one cycle back, truncated to the same
     day-offset** (for "geçen döneme göre" comparison at the same point in the cycle).
   - Render self-contained HTML (new `server/reports/personalPage.js` template — do NOT
     reuse `htmlReportGenerator.js`; this page is a different, simpler layout).
   - Headers: `Cache-Control: private, max-age=300`, `X-Robots-Tag: noindex`,
     and `<meta name="robots" content="noindex">` in the HTML.
   - `export const config = { maxDuration: 60 }` like `preview.js`.
2. **Rewrite**: in `vercel.json`, add `{ "source": "/kisi/:token", "destination": "/api/kisi?token=:token" }`
   **before** the SPA catch-all rewrite.
3. **Page content**, top to bottom, all Turkish, big typography, mobile-first, no nav:
   - Greeting: *"Merhaba {name} 👋"* + period label
     (*"1–26 Haziran ekstre dönemi"* or *"Temmuz ayı"*).
   - **Hero number**: period total so far.
   - Delta vs. previous period at same point: *"Geçen döneme göre %12 daha az ↓"*
     (green when less, red when more).
   - If statementDay set: *"Ekstre kesimine {n} gün"*.
   - Top 3–4 categories with amounts (reuse `aggregateByCategory`).
   - Last 10 transactions (date, payee, amount).
   - Missing-payee section — placeholder in this phase, filled in Phase 3.
   - Footer: *"Otomatik güncellenir · HarcamaTakip"*.
   - `<meta name="apple-mobile-web-app-capable">` + a title of *"Harcamalarım"* so
     Add-to-Home-Screen looks like a native app.
4. **Delivery**: send each person their link once manually (iMessage). Optionally later,
   point the weekly report message at `/kisi/<token>` instead of the Blob snapshot —
   leave `deliveryService.js` unchanged in this phase.

**Check:** with a dev server running: `curl -s localhost:PORT/api/kisi?token=<valid>` →
200 + HTML containing the person's name; `?token=wrong` → 404. Add
`server/reports/personalPage.test` only if the existing test runner covers server files —
otherwise the curl check in the PR description is enough.

---

## Phase 3 — Missing-payee prompt (#5)

**Detection** (shared util `utils/missingPayee.ts`):
`payee_name` is `null`/empty/whitespace-only → missing. **Exclude transfers** — check the
transaction type in `types.ts` for a transfer indicator (`transfer_account_id` or a
payee name starting with `Transfer`) and exclude those; verify against real data before
finalizing the rule.

### 3a — Main app (Tümü view)

1. When `selectedFlag === ''` (Tümü) and missing-payee transactions exist in the loaded
   range, render a compact card: *"{n} işlemin satıcı bilgisi eksik"* with a chevron.
   Placement: with the other summary cards (look at where `QuickStatsCards.tsx` /
   `SpendingAlerts.tsx` render in `App.tsx` and slot it alongside).
2. Tap → bottom sheet (follow the pattern of `components/FilterBottomSheet.tsx` /
   `ReportBriefSheet.tsx` for the sheet mechanics) listing each transaction:
   date, amount, account, flag person icon, and a text input with placeholder
   *"Bu harcama nereden? (ör. Migros, taksi…)"*.
3. Autocomplete: `<datalist>` populated from distinct `payee_name` values already in the
   loaded transaction superset (the cache in `hooks/useReportData.ts` holds the unfiltered
   set). Native datalist — no autocomplete library.
4. Save → `PUT /api/ynab/budgets/{budget_id}/transactions/{transaction_id}` with body
   `{ "transaction": { "payee_name": "<value>" } }` (YNAB API v1 semantics; the proxy
   already forwards PUT). On success: optimistically update the in-memory transaction so
   the card count drops without a refetch; on failure show the existing retryable-error
   pattern (`components/RetryableError.tsx`).

### 3b — Personal page

1. In `api/kisi.js` data pass, filter that person's transactions with the same
   `missingPayee` rule (port/share the util server-side as in Phase 2).
2. Render a section *"Bunlar neydi? 🤔"* with one plain HTML `<form>` per transaction
   (no client framework on this page): text input + *"Kaydet"* button, POSTing to
   `api/kisi.js` itself (`POST` with `token`, `transactionId`, `payeeName` fields).
3. `POST` handler in `api/kisi.js`: validate token → verify the transaction ID belongs to
   that person's flag (fetch and check — never trust the ID alone, otherwise one family
   member could rename another's transactions) → forward the YNAB PUT server-side using
   the same YNAB credentials the report pipeline uses → redirect 303 back to
   `/kisi/<token>` so the page re-renders updated.

**Check:** unit test for `missingPayee` (null, empty, whitespace, transfer exclusion).
For the write path, one manual verification against real YNAB with a test transaction,
documented in the PR description.

---

## Phase 4 — Yearly family report (#6)

Target: shipped by December 2026. One shared Wrapped-style HTML page.

**Steps:**

1. `server/reports/yearlyStats.js` — pure aggregation over a year of transactions
   (input: transactions + the FLAGS mapping; output: plain object). Per person:
   - total spent; most expensive month
   - top 5 payees by total (visits + amount)
   - signature category: the category whose share of that person's spending most exceeds
     the family-average share
   - superlatives: single largest transaction; busiest day (most transactions);
     distinct payee count; longest streak of consecutive no-spend days
   Family-wide:
   - total by month (12 bars); peak month
   - "ortak favori": payee visited by all three people
   - per-person share of family total
2. `server/reports/yearlyHtml.js` — standalone template, one stat per scroll-section,
   large display typography, festive but self-contained (inline CSS, no external assets).
   All Turkish: *"2026 Aile Raporu"*, *"Yılın markası"*, *"En pahalı tek harcama"*, etc.
3. Optional AI blurb: one call per person through the existing Gemini path
   (`server/reports/analyzer.js`) with a dedicated short prompt producing 2–3 playful
   Turkish sentences. Feature-flag it behind `?ai=1` initially.
4. `api/reports/yearly.js` — clone the structure of `api/reports/weekly.js` +
   `preview.js`: `CRON_SECRET` auth, `?year=` param (default: previous year),
   `?preview=1` returns HTML directly, otherwise uploads to Blob and delivers the link to
   all `getEnabledUsers()` via `deliverReport`. `maxDuration: 60`; verify a full year of
   transactions fits (the YNAB fetch in `reportData.js` takes a date range — confirm it
   paginates or that one request covers a year; if payload is too big, fetch per quarter
   and concatenate).
5. Cron in `vercel.json`: `{ "path": "/api/reports/yearly", "schedule": "0 9 1 1 *" }`
   (Jan 1, 12:00 TR).

**Check:** fixture-based test for `yearlyStats.js` (a dozen synthetic transactions with
known expected outputs — totals, top payee, streak). Preview via
`curl -H "Authorization: Bearer $CRON_SECRET" ".../api/reports/yearly?year=2026&preview=1"`.

---

## Build order & session plan

1. **Session 1:** Phase 0 + Phase 1 (settings store, statement windows, settings UI, preset).
2. **Session 2:** Phase 2 (personal pages).
3. **Session 3:** Phase 3 (missing-payee, both surfaces).
4. **Session 4:** Phase 4 (yearly report — anytime before December).

Each session: read this file, read the referenced existing files before writing code,
keep diffs minimal, reuse the report pipeline instead of duplicating it, and leave the
one runnable check listed per phase.

## Open items for the implementer to verify (don't assume)

- Exact auth guard used by `api/ynab.js` / `api/family-settings.js` parity
  (`api/_shared/httpSecurity.js` — match the existing pattern).
- Vercel Blob access model for a private JSON file (mirror `deliveryService.js`).
- Transfer-transaction detection field in `types.ts` for the missing-payee exclusion.
- Whether `server/index.js` (local/self-host mirror) needs routes for the new endpoints
  to keep `npm start` parity — follow how existing api/ endpoints are mirrored.
- YNAB rate limits: the personal page adds live fetches; `Cache-Control: private,
  max-age=300` plus the existing request caching should suffice for 3 users, but confirm
  no per-request YNAB call explosion (one YNAB call per page load is the budget).
