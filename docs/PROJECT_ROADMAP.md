# HarcamaTakip Master Roadmap

Last reviewed: 2026-08-15

This file consolidates the active PWA, iOS, family-feature, performance, security,
and future-feature plans. It supersedes stale status notes in older plans; those
files remain useful as implementation specifications.

## Product decisions

- Family use remains account-free. Do not add login, family-settings
  authentication, or any screen that asks a family member to enter or manage a
  token.
- Infrastructure credentials may exist only as deployment configuration and
  must be invisible to family members.
- Apple Foundation Models is the preferred local-AI route on supported Apple
  devices. Ollama is not required for the iOS app.
- The PWA cannot directly call Apple's on-device Foundation Models framework;
  local Apple AI is an iOS/iPadOS/macOS-native capability.
- Email remains the fallback until iMessage delivery has passed a production
  smoke test.
- Phone numbers and other delivery contacts must not be added to tracked files.

## Current state

Already delivered: statement-cycle handling, personal pages, missing-payee
resolution, yearly family report, PDF export, monthly forecast, year-over-year
comparison, the iOS redesign, Live Activities, and the iOS Foundation Models
integration.

Still open: release/QA work, iMessage activation, two orphaned feature surfaces,
alerts, performance phases 3–5, privacy hardening, and the post-TestFlight native
features listed below.

## Phase 0 — Close current pending work

Goal: finish and verify what already exists before starting new product work.

### 0.1 Repository and CI closure

- Review and merge the current `codex/new-ideas` branch when its changes are
  accepted.
- Fix the stale service-worker test that expects cache version `v10` while the
  shipped worker is `v11`.
- Run the existing test, build, accessibility, and performance-budget commands
  once after the fix. Treat a clean run as the phase gate.

### 0.2 PWA redesign verification

- Complete Phase 9 of `PWA_REDESIGN_IMPLEMENTATION_PLAN.md`.
- Run developer QA with representative production data at 390, 768, 1280,
  and 1440 px.
- Cover all five tabs, both themes, long Turkish values, empty/error states,
  offline/background recovery, keyboard use, reduced motion, and shared pages.
- Save screenshot baselines and correct only verified regressions.

### 0.3 iOS device verification and TestFlight

- Test Apple Intelligence, Live Activities, widgets, biometric protection,
  background refresh, notifications, PDF sharing, and offline recovery on real
  hardware.
- Confirm the on-device AI status text is understandable when Apple Intelligence
  is disabled, unsupported, or still downloading.
- Complete the three-person TestFlight rollout. Family members must receive a
  ready-to-use app; no token-entry or technical setup screen is acceptable.
- Close Phase 18 in `apps/ios-native/ROADMAP.md` only after real-device checks.

### 0.4 Activate iMessage delivery

Current status: Fatih's Mac Mini is the selected always-on relay host, Remote
Login is enabled, and the domain transfer to Cloudflare is complete. The
application-side relay hardening, private contact configuration, and expiring
report-link implementation are complete. The managed public route is configured
but currently returns `502` because the Mac Mini relay is not serving on its
local origin yet. The detailed task board is in
[`IMESSAGE_ROLLOUT_PLAN.md`](IMESSAGE_ROLLOUT_PLAN.md).

Rollout order:

1. Audit the Mac Mini and verify its Messages-signed-in session.
2. Install Node.js 18+ and Cloudflare Tunnel on that Mac.
3. Store a generated relay secret in the Mac LaunchAgent and Vercel environment;
   family members never see or enter it.
4. Create/activate a remotely managed Mac Mini tunnel and set Vercel
   `RELAY_URL` and `RELAY_AUTH_TOKEN`; retire the stale local route only after
   the replacement is healthy.
5. Grant the relay process permission to control Messages.
6. Store recipients outside Git, use international phone-number format, and
   redact phone numbers from relay/application logs.
7. Replace public, indefinitely accessible report uploads with unguessable,
   expiring report links before broad rollout.
8. Send one test report to the owner, verify delivery and link expiry, then enable
   one family member at a time.
9. Verify that a relay/tunnel failure automatically falls back to email and is
   visible in logs.

Phase gate: all scheduled recipients receive a test message, no contact details
are committed, expired reports are inaccessible, and email fallback succeeds.

### 0.5 Apple Intelligence validation

- Keep the existing route order: Foundation Models on device, server fallback,
  then deterministic local summary.
- Test Turkish questions and numeric fidelity on an Apple Intelligence-capable
  iPhone with Apple Intelligence enabled and its model downloaded.
- Check `SystemLanguageModel.supportsLocale()` before opening a session and
  handle unsupported-language errors explicitly. Turkish is supported on current
  Apple Intelligence releases, but older OS/model versions may differ.
- Add a small fixed prompt/evaluation set covering budget status, top categories,
  upcoming payments, and missing data; answers must not invent values.
- Decide after device testing whether the server fallback remains enabled. A
  fully local mode can use Foundation Models plus the deterministic fallback,
  with reduced capability on unsupported devices.

Phase gate: supported devices answer locally with no network dependency, and
unsupported/unready devices degrade clearly without breaking the assistant.

## Phase 1 — Security and privacy hardening

Goal: reduce data exposure without adding family authentication or user-managed
credentials.

- Mark YNAB-derived API responses private/no-store; financial responses must not
  be reusable from a shared public CDN cache.
- Add production security headers: a tested Content Security Policy, HSTS,
  Referrer-Policy, Permissions-Policy, and MIME sniffing protection.
- Move recipient contact details and other personal deployment data out of
  tracked JSON and into private deployment configuration.
- Make generated report links unguessable and short-lived; delete or expire old
  report artifacts automatically.
- Add expiry and explicit clearing for locally cached report snapshots. Connect
  the existing clear-data/settings capability to a reachable UI.
- Update the privacy notice and data-retention documentation to match actual
  browser, iOS, Vercel Blob, email, and iMessage behavior.
- Add input-size, timeout, and cost/rate guardrails to AI generation. These are
  transparent service protections, not user-facing authentication.
- Add secret/PII scanning and dependency auditing to CI, with findings reviewed
  before release.

Accepted risk: family settings remain unauthenticated by product decision. No
family-settings auth, new login flow, role system, or manual token workflow is
planned here.

## Phase 2 — Performance and reliability

Goal: make refreshes and scheduled delivery faster and more predictable.

- Ensure only the active responsive layout mounts; avoid running duplicate
  mobile and desktop trees, queries, effects, and charts.
- Deduplicate concurrent YNAB requests and cache identical server-side fetches
  for a short, private interval.
- Parallelize independent report generation/delivery with a small concurrency
  limit, per-recipient timeouts, and isolated failures.
- Move heavy report calculations and serialization away from the main browser
  thread where profiling shows visible stalls.
- Load PDF generation only when requested; measure its chunk, fonts, and assets,
  then subset or remove unused font payloads.
- Finish performance-roadmap Phase 3: baseline retention and missing-baseline CI
  policy.
- Finish Phase 4: recent trends and chunk-level regression attribution.
- Finish Phase 5: stable thresholds and a required release-checklist result.

Phase gate: no duplicated layout work, refreshes share in-flight fetches,
scheduled delivery cannot hang on one recipient, and releases have measurable
performance regression gates.

## Phase 3 — Finish partial and orphaned features

Goal: expose useful work that exists but is not reachable in the active product.

- Move merchant-alias management from the orphaned experimental tab into the
  active settings/report flow. Include add, edit, remove, preview, and persistence.
- Move savings goals from the orphaned experimental tab into the Plan experience.
  Define progress, target date, empty state, edit flow, and persistence.
- Add the planned midweek budget alert. Reuse the report scheduler and support
  iMessage with automatic email fallback.
- Resolve the production persistence gap for user budgets so edits are not only
  localStorage-backed on Vercel.
- Re-audit and remove the obsolete experimental surface once every retained
  feature has an active home.

Phase gate: aliases and savings goals are reachable on supported layouts,
survive reload/device changes as designed, and the alert is idempotent and tested.

## Phase 4 — Family communication features

Goal: add low-friction family interactions after outbound iMessage is stable.

- Add PWA push notifications for budget pace, scheduled payments, and report
  availability, with quiet hours and per-alert opt-outs.
- Build the iMessage quick-expense flow as a separate, tightly scoped project:
  parse a message, show the interpreted amount/payee/category, require an explicit
  confirmation, write once, acknowledge, and provide undo/recovery.
- Start with a single sender and a test budget. Add duplicate detection,
  idempotency, audit logging, and strict command limits before family rollout.
- Keep ordinary family use conversational; no account, token, or developer setup
  should appear in the message flow.

Phase gate: notifications are opt-in and non-duplicating; expense capture cannot
write silently or create duplicate transactions.

## Phase 5 — Native Apple expansion

Goal: continue only after Phase 0 TestFlight feedback establishes real demand.

- Control Center action for refresh or a narrowly defined quick action.
- Interactive widgets and StandBy presentation.
- Apple Watch companion focused on glanceable budget pace and upcoming payments.
- Audio Graphs for accessible chart exploration.
- Apply `.privacySensitive()` to financial values in appropriate system surfaces.
- iPad `NavigationSplitView` layout.
- Revisit richer Foundation Models features only where device evaluation shows a
  clear improvement over deterministic calculations.

Phase gate: each surface has a specific family use case, protects financial data,
and passes accessibility/device verification.

## Phase 6 — Separate optional project

The Todoist analytics/dashboard specifications are intentionally parked outside
the HarcamaTakip delivery path. Start them only as a separately prioritized
project; they do not block any phase above.

## Recommended execution order

1. Fix the service-worker test and close the current branch.
2. Prepare the private iMessage delivery path, then activate the relay.
3. Complete PWA and real-device iOS/TestFlight QA, including Apple Intelligence.
4. Complete privacy/security hardening.
5. Complete performance/reliability work.
6. Surface merchant aliases, savings goals, and midweek alerts.
7. Add push and inbound iMessage features.
8. Select native expansion items from actual TestFlight feedback.
