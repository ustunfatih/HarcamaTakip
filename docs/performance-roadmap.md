# Performance Roadmap (Phase 0-5)

Status and acceptance gates for performance guardrails.

## Phase 0 - Baseline Instrumentation

Status: Completed

Scope:

- Add reproducible baseline capture from built `dist` assets
- Store timestamped JSON reports in `deliverables/perf/`

Acceptance gate:

- `npm run build` succeeds
- `npm run perf:baseline` produces `deliverables/perf/baseline-*.json`
- Report includes chunk-level sizes and summary totals

## Phase 1 - Compare Guardrail

Status: Completed

Scope:

- Compare latest two baseline reports
- Fail on regression beyond configurable thresholds

Acceptance gate:

- `npm run perf:compare` prints metric deltas
- Exits non-zero when thresholds are exceeded
- Thresholds are configurable with env vars

## Phase 2 - CI Wiring

Status: Completed

Scope:

- Single command to run build + baseline + compare + bundle budget

Acceptance gate:

- `npm run perf:ci` executes:
  - build
  - baseline capture
  - baseline compare
  - budget check

## Phase 3 - Baseline Governance

Status: Planned

Scope:

- Define baseline retention policy (how many to keep, cadence)
- Decide PR/CI behavior for first-run or missing historical baselines

Acceptance gate:

- Team-agreed policy documented
- CI policy for missing baselines documented and applied

## Phase 4 - Trend Visibility

Status: Planned

Scope:

- Add simple trend summary over recent baselines (rolling deltas)
- Expose top regressions by chunk over time

Acceptance gate:

- Documented trend view available from baseline files
- Regressions are attributable to specific chunks/areas

## Phase 5 - Release Guardrail Hardening

Status: In Progress

Scope:

- Tighten thresholds based on observed variance
- Integrate guardrail result into release quality checklist

Acceptance gate:

- Stable thresholds with low false positives
- Release checklist explicitly includes `perf:ci` outcome
