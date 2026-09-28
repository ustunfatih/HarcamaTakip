const fs = require('fs');
const path = require('path');

const distDir = path.join(process.cwd(), 'dist');
const distAssetsDir = path.join(distDir, 'assets');
const distFontsDir = path.join(distDir, 'fonts');
const reportsDir = path.join(process.cwd(), 'deliverables', 'perf');

const toIsoStamp = (date = new Date()) => date.toISOString().replace(/[:.]/g, '-');

const listFiles = (dir) => {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => {
      const fullPath = path.join(dir, entry.name);
      const sizeBytes = fs.statSync(fullPath).size;
      return {
        name: entry.name,
        relativePath: path.relative(process.cwd(), fullPath),
        sizeBytes,
        sizeKb: Number((sizeBytes / 1024).toFixed(2)),
      };
    });
};

if (!fs.existsSync(distAssetsDir)) {
  console.error('dist/assets not found. Run `npm run build` first.');
  process.exit(1);
}

fs.mkdirSync(reportsDir, { recursive: true });

const assetChunks = listFiles(distAssetsDir).sort((a, b) => b.sizeBytes - a.sizeBytes);
const fontFiles = listFiles(distFontsDir).sort((a, b) => b.sizeBytes - a.sizeBytes);

const jsChunks = assetChunks.filter((chunk) => chunk.name.endsWith('.js'));
const cssChunks = assetChunks.filter((chunk) => chunk.name.endsWith('.css'));
const chartChunks = jsChunks.filter((chunk) => /^charts(?:-|\.)/.test(chunk.name));

const sumBytes = (items) => items.reduce((total, item) => total + item.sizeBytes, 0);

const totals = {
  assetCount: assetChunks.length,
  fontCount: fontFiles.length,
  jsChunkCount: jsChunks.length,
  chartChunkCount: chartChunks.length,
  cssChunkCount: cssChunks.length,
  totalAssetBytes: sumBytes(assetChunks),
  totalJsBytes: sumBytes(jsChunks),
  totalChartBytes: sumBytes(chartChunks),
  totalCssBytes: sumBytes(cssChunks),
  totalFontBytes: sumBytes(fontFiles),
};
totals.totalDistBytes = totals.totalAssetBytes + totals.totalFontBytes;

const report = {
  schemaVersion: 2,
  generatedAt: new Date().toISOString(),
  source: {
    distDir: path.relative(process.cwd(), distDir),
    assetsDir: path.relative(process.cwd(), distAssetsDir),
    fontsDir: path.relative(process.cwd(), distFontsDir),
  },
  thresholdsReference: {
    note: 'Use scripts/perf-compare.cjs for regression checks against previous baselines.',
  },
  totals,
  chunks: {
    assets: assetChunks,
    js: jsChunks,
    charts: chartChunks,
    css: cssChunks,
    fonts: fontFiles,
  },
};

const fileName = `baseline-${toIsoStamp()}.json`;
const reportPath = path.join(reportsDir, fileName);
fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');

console.log('Performance baseline captured.');
console.log(`Report: ${path.relative(process.cwd(), reportPath)}`);
console.log(`Assets: ${totals.assetCount} files, ${(totals.totalAssetBytes / 1024).toFixed(2)} KB`);
console.log(`JS total: ${(totals.totalJsBytes / 1024).toFixed(2)} KB`);
console.log(`Chart JS total: ${(totals.totalChartBytes / 1024).toFixed(2)} KB across ${totals.chartChunkCount} chunks`);
console.log(`CSS total: ${(totals.totalCssBytes / 1024).toFixed(2)} KB`);
console.log(`Fonts total: ${(totals.totalFontBytes / 1024).toFixed(2)} KB`);
console.log(`Dist total (assets + fonts): ${(totals.totalDistBytes / 1024).toFixed(2)} KB`);
