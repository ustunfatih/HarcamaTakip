# Beta channel

The `beta` branch is a long-lived copy of the web app for trying new designs
and features before they reach `main`. Production is untouched: Vercel only
deploys `main` to production, and builds `beta` as a separate preview with its
own URL (the branch alias `harcama-takip-git-beta-…vercel.app`, listed on the
project's Deployments page).

## What is different in beta

- `config/channel.ts` reports `IS_BETA`. It is true only when the build runs on
  the `beta` branch (`VERCEL_GIT_COMMIT_REF`) or with `APP_CHANNEL=beta`.
- A **BETA** badge in the header. The Lab tab now ships in the stable app too (`components/lab/`); new experiments start here first.
- **Read-only.** Preview deployments share the production YNAB and Blob tokens,
  so beta blocks every API write except sign-in and AI summaries, twice:
  `installBetaWriteGuard` in the browser and `middleware.js` (Vercel Routing
  Middleware, also used by `server/index.js`) on the server. On any other
  build both are no-ops.
- Its own origin, so theme choices and other local settings are separate.

## Working on beta

- Local, with the real API: `beta` in `.claude/launch.json` (needs the usual
  YNAB env vars). Local, sample data only: `beta-lab`, then open
  `/lab-demo.html` (`components/lab/labDemo.tsx`; not part of the build).
- Deploy: push to `origin/beta`. Keep it current with `git merge origin/main`.

## Promoting something to main

Never merge `beta` into `main`. Branch from `main`, move over only the finished
feature (cherry-pick or copy), drop the `IS_BETA` gate, and open a PR as usual.
