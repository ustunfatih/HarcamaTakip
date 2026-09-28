const fs = require('fs');
const path = require('path');

const reportsDir = path.join(process.cwd(), 'deliverables', 'perf');
const reportPrefix = 'baseline-';

const parseThreshold = (name, fallback) => {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  const parsed = Number(raw);
  if (Number.isNaN(parsed)) {
    console.error(`Invalid numeric env var ${name}="${raw}"`);
    process.exit(1);
  }
  return parsed;
};

const toKb = (bytes) => bytes / 1024;

const thresholds = {
  maxChunkRegressionKb: parseThreshold('PERF_MAX_CHUNK_REGRESSION_KB', 25),
  maxChunkRegressionPct: parseThreshold('PERF_MAX_CHUNK_REGRESSION_PCT', 10),
  maxTotalJsRegressionKb: parseThreshold('PERF_MAX_TOTAL_JS_REGRESSION_KB', 40),
  maxChartJsRegressionKb: parseThreshold('PERF_MAX_CHART_JS_REGRESSION_KB', 25),
  maxChartJsRegressionPct: parseThreshold('PERF_MAX_CHART_JS_REGRESSION_PCT', 10),
  maxTotalCssRegressionKb: parseThreshold('PERF_MAX_TOTAL_CSS_REGRESSION_KB', 20),
  maxTotalFontRegressionKb: parseThreshold('PERF_MAX_TOTAL_FONT_REGRESSION_KB', 10),
  maxTotalDistRegressionKb: parseThreshold('PERF_MAX_TOTAL_DIST_REGRESSION_KB', 60),
  maxTotalDistRegressionPct: parseThreshold('PERF_MAX_TOTAL_DIST_REGRESSION_PCT', 8),
};

const computeRegression = (current, previous) => {
  const delta = current - previous;
  const pct = previous > 0 ? (delta / previous) * 100 : delta > 0 ? 100 : 0;
  return { delta, pct };
};

const sortedBaselinePaths = () => {
  if (!fs.existsSync(reportsDir)) return [];
  return fs
    .readdirSync(reportsDir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.startsWith(reportPrefix) && entry.name.endsWith('.json'))
    .map((entry) => path.join(reportsDir, entry.name))
    .sort((a, b) => fs.statSync(a).mtimeMs - fs.statSync(b).mtimeMs);
};

const reportFiles = sortedBaselinePaths();

if (reportFiles.length < 2) {
  console.log('Not enough baseline reports to compare. Need at least 2 reports in deliverables/perf/.');
  process.exit(0);
}

const previousPath = reportFiles[reportFiles.length - 2];
const currentPath = reportFiles[reportFiles.length - 1];

const previous = JSON.parse(fs.readFileSync(previousPath, 'utf8'));
const current = JSON.parse(fs.readFileSync(currentPath, 'utf8'));

const failures = [];

const checkMetric = (label, currentBytes, previousBytes, maxKb, maxPct) => {
  const { delta, pct } = computeRegression(currentBytes, previousBytes);
  const deltaKb = toKb(delta);
  const regressed = delta > 0;

  console.log(
    `${label}: ${toKb(previousBytes).toFixed(2)} KB -> ${toKb(currentBytes).toFixed(2)} KB (${deltaKb >= 0 ? '+' : ''}${deltaKb.toFixed(2)} KB, ${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%)`
  );

  if (!regressed) return;

  const exceededKb = typeof maxKb === 'number' && deltaKb > maxKb;
  const exceededPct = typeof maxPct === 'number' && pct > maxPct;
  if (exceededKb || exceededPct) {
    const thresholdParts = [];
    if (typeof maxKb === 'number') thresholdParts.push(`<= ${maxKb} KB`);
    if (typeof maxPct === 'number') thresholdParts.push(`<= ${maxPct}%`);
    failures.push(
      `${label} regression ${deltaKb.toFixed(2)} KB (${pct.toFixed(2)}%) exceeded threshold (${thresholdParts.join(', ')})`
    );
  }
};

const getChunkSizeMap = (report) => {
  const jsChunks = report?.chunks?.js || [];
  const map = new Map();
  jsChunks.forEach((chunk) => {
    map.set(chunk.name, chunk.sizeBytes);
  });
  return map;
};

const getChartBytes = (report) => {
  if (Number.isFinite(report?.totals?.totalChartBytes)) return report.totals.totalChartBytes;
  return (report?.chunks?.js || [])
    .filter((chunk) => /^charts(?:-|\.)/.test(chunk.name))
    .reduce((sum, chunk) => sum + chunk.sizeBytes, 0);
};

console.log('Performance Baseline Comparison');
console.log('===============================');
console.log(`Previous: ${path.relative(process.cwd(), previousPath)}`);
console.log(`Current : ${path.relative(process.cwd(), currentPath)}`);

checkMetric(
  'Total JS',
  current.totals.totalJsBytes,
  previous.totals.totalJsBytes,
  thresholds.maxTotalJsRegressionKb
);
checkMetric(
  'Chart JS',
  getChartBytes(current),
  getChartBytes(previous),
  thresholds.maxChartJsRegressionKb,
  thresholds.maxChartJsRegressionPct
);
checkMetric(
  'Total CSS',
  current.totals.totalCssBytes,
  previous.totals.totalCssBytes,
  thresholds.maxTotalCssRegressionKb
);
checkMetric(
  'Total Fonts',
  current.totals.totalFontBytes,
  previous.totals.totalFontBytes,
  thresholds.maxTotalFontRegressionKb
);
checkMetric(
  'Total Dist (assets + fonts)',
  current.totals.totalDistBytes,
  previous.totals.totalDistBytes,
  thresholds.maxTotalDistRegressionKb,
  thresholds.maxTotalDistRegressionPct
);

const currentChunkMap = getChunkSizeMap(current);
const previousChunkMap = getChunkSizeMap(previous);
const commonChunkNames = [...currentChunkMap.keys()].filter((name) => previousChunkMap.has(name));

let worstChunk = null;
commonChunkNames.forEach((name) => {
  const curr = currentChunkMap.get(name);
  const prev = previousChunkMap.get(name);
  const regression = computeRegression(curr, prev);
  if (!worstChunk || regression.delta > worstChunk.regression.delta) {
    worstChunk = { name, curr, prev, regression };
  }
});

if (worstChunk) {
  const deltaKb = toKb(worstChunk.regression.delta);
  const pct = worstChunk.regression.pct;
  console.log(
    `Worst JS chunk delta: ${worstChunk.name} (${toKb(worstChunk.prev).toFixed(2)} KB -> ${toKb(worstChunk.curr).toFixed(2)} KB, ${deltaKb >= 0 ? '+' : ''}${deltaKb.toFixed(2)} KB, ${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%)`
  );

  if (
    worstChunk.regression.delta > 0 &&
    (deltaKb > thresholds.maxChunkRegressionKb || pct > thresholds.maxChunkRegressionPct)
  ) {
    failures.push(
      `Largest JS chunk regression ${deltaKb.toFixed(2)} KB (${pct.toFixed(2)}%) exceeded threshold (<= ${thresholds.maxChunkRegressionKb} KB, <= ${thresholds.maxChunkRegressionPct}%)`
    );
  }
} else {
  console.log('No overlapping JS chunk names across the two reports; skipped per-chunk regression gate.');
}

if (failures.length > 0) {
  console.error('\nPerformance regression guardrail failed:');
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exit(1);
}

console.log('\nPerformance regression guardrail passed.');
