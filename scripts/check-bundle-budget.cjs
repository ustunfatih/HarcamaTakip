const fs = require('fs');
const path = require('path');

const distAssetsDir = path.join(process.cwd(), 'dist', 'assets');
const distFontsDir = path.join(process.cwd(), 'dist', 'fonts');
const distIndexPath = path.join(process.cwd(), 'dist', 'index.html');
const maxInitialJsKb = Number.parseInt(process.env.MAX_INITIAL_JS_KB || '650', 10);
const maxInitialChunkKb = Number.parseInt(process.env.MAX_INITIAL_CHUNK_KB || '260', 10);
const maxChartJsKb = Number.parseInt(process.env.MAX_CHART_JS_KB || '450', 10);
const maxTotalJsKb = Number.parseInt(process.env.MAX_TOTAL_JS_KB || '3500', 10);
const maxTotalCssKb = Number.parseInt(process.env.MAX_TOTAL_CSS_KB || '220', 10);
// Raised from 300 KB for the eight-theme font pairings. This is on-disk total,
// not per-visit cost: each face is split by unicode-range and font-display:swap,
// so a browser only fetches the faces the active theme actually renders.
const maxTotalFontKb = Number.parseInt(process.env.MAX_TOTAL_FONT_KB || '1100', 10);

if (!fs.existsSync(distAssetsDir)) {
  console.error('dist/assets not found. Run `npm run build` first.');
  process.exit(1);
}

const jsFiles = fs
  .readdirSync(distAssetsDir, { withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name.endsWith('.js'))
  .map((entry) => {
    const fullPath = path.join(distAssetsDir, entry.name);
    const size = fs.statSync(fullPath).size;
    return { name: entry.name, size };
  })
  .sort((a, b) => b.size - a.size);

if (jsFiles.length === 0) {
  console.error('No built JS files found in dist/assets.');
  process.exit(1);
}

const largest = jsFiles[0];
const totalJsBytes = jsFiles.reduce((sum, file) => sum + file.size, 0);
const chartFiles = jsFiles.filter((file) => /^charts(?:-|\.)/.test(file.name));
const totalChartBytes = chartFiles.reduce((sum, file) => sum + file.size, 0);
const jsSizeByName = new Map(jsFiles.map((file) => [file.name, file.size]));
const initialAssetNames = fs.existsSync(distIndexPath)
  ? [...fs.readFileSync(distIndexPath, 'utf8').matchAll(/(?:src|href)="\/assets\/([^"]+\.js)"/g)]
    .map((match) => match[1])
  : [];
const initialJsBytes = initialAssetNames.reduce((sum, name) => sum + (jsSizeByName.get(name) || 0), 0);
const largestInitialJsBytes = initialAssetNames.reduce((max, name) => Math.max(max, jsSizeByName.get(name) || 0), 0);
const cssFiles = fs
  .readdirSync(distAssetsDir, { withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name.endsWith('.css'))
  .map((entry) => fs.statSync(path.join(distAssetsDir, entry.name)).size);
const totalCssBytes = cssFiles.reduce((sum, size) => sum + size, 0);
const fontBytes = fs.existsSync(distFontsDir)
  ? fs
    .readdirSync(distFontsDir, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => fs.statSync(path.join(distFontsDir, entry.name)).size)
    .reduce((sum, size) => sum + size, 0)
  : 0;
const largestKb = Math.round(largest.size / 1024);
const initialJsKb = Math.round(initialJsBytes / 1024);
const largestInitialJsKb = Math.round(largestInitialJsBytes / 1024);
const totalChartJsKb = Math.round(totalChartBytes / 1024);
const totalJsKb = Math.round(totalJsBytes / 1024);
const totalCssKb = Math.round(totalCssBytes / 1024);
const totalFontKb = Math.round(fontBytes / 1024);

console.log('Bundle Budget Check');
console.log('===================');
console.log(`Largest JS chunk: ${largest.name} (${largestKb} KB)`);
console.log(`Initial JS payload: ${initialJsKb} KB across ${initialAssetNames.length} startup chunks`);
console.log(`Largest initial JS chunk: ${largestInitialJsKb} KB`);
console.log(`Chart JS total: ${totalChartJsKb} KB across ${chartFiles.length} chunks`);
console.log(`Total JS payload: ${totalJsKb} KB`);
console.log(`Total CSS payload: ${totalCssKb} KB`);
console.log(`Total font payload: ${totalFontKb} KB`);
console.log(`Budget: initial JS <= ${maxInitialJsKb} KB, largest initial JS <= ${maxInitialChunkKb} KB, chart JS <= ${maxChartJsKb} KB, total JS <= ${maxTotalJsKb} KB, total CSS <= ${maxTotalCssKb} KB, total fonts <= ${maxTotalFontKb} KB`);

const initialFailed = initialJsKb > maxInitialJsKb;
const initialChunkFailed = largestInitialJsKb > maxInitialChunkKb;
const chartFailed = totalChartJsKb > maxChartJsKb;
const totalFailed = totalJsKb > maxTotalJsKb;
const cssFailed = totalCssKb > maxTotalCssKb;
const fontFailed = totalFontKb > maxTotalFontKb;

if (initialFailed || initialChunkFailed || chartFailed || totalFailed || cssFailed || fontFailed) {
  console.error('Bundle budget check failed.');
  process.exit(1);
}

console.log('Bundle budget check passed.');
