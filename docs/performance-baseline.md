# Performance Baseline and Guardrails

This project uses timestamped baseline snapshots under `deliverables/perf/` and compares the latest two snapshots for regressions.

## Commands

```bash
# 1) Build production assets
npm run build

# 2) Capture a baseline JSON report
npm run perf:baseline

# 3) Compare latest two baselines
npm run perf:compare

# 4) CI guardrail flow (build + baseline + compare + budget)
npm run perf:ci
```

## Baseline Report

`npm run perf:baseline` writes:

- `deliverables/perf/baseline-<timestamp>.json`

Each report includes:

- Chunk/file sizes from `dist/assets` and `dist/fonts`
- Summary totals:
  - `totalJsBytes`
  - `totalCssBytes`
  - `totalFontBytes`
  - `totalDistBytes` (assets + fonts)
  - counts for asset/chunk groups

## Compare Behavior

`npm run perf:compare` reads the latest two baseline JSON files and:

- prints deltas for JS/CSS/fonts/dist totals
- checks the worst JS chunk regression
- exits `1` if regression exceeds configured thresholds
- exits `0` when no thresholds are exceeded
- exits `0` with an informational message if fewer than two baselines exist

## Threshold Environment Variables

Defaults are intentionally conservative and can be tuned per CI environment.

- `PERF_MAX_CHUNK_REGRESSION_KB` (default: `25`)
- `PERF_MAX_CHUNK_REGRESSION_PCT` (default: `10`)
- `PERF_MAX_TOTAL_JS_REGRESSION_KB` (default: `40`)
- `PERF_MAX_TOTAL_CSS_REGRESSION_KB` (default: `20`)
- `PERF_MAX_TOTAL_FONT_REGRESSION_KB` (default: `10`)
- `PERF_MAX_TOTAL_DIST_REGRESSION_KB` (default: `60`)
- `PERF_MAX_TOTAL_DIST_REGRESSION_PCT` (default: `8`)

Example:

```bash
PERF_MAX_TOTAL_JS_REGRESSION_KB=25 PERF_MAX_CHUNK_REGRESSION_PCT=6 npm run perf:compare
```
