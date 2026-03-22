const fs = require('fs');
const path = require('path');

const distAssetsDir = path.join(process.cwd(), 'dist', 'assets');
const distFontsDir = path.join(process.cwd(), 'dist', 'fonts');
const maxEntryKb = Number.parseInt(process.env.MAX_ENTRY_KB || '700', 10);
const maxTotalJsKb = Number.parseInt(process.env.MAX_TOTAL_JS_KB || '1400', 10);
const maxTotalCssKb = Number.parseInt(process.env.MAX_TOTAL_CSS_KB || '220', 10);
const maxTotalFontKb = Number.parseInt(process.env.MAX_TOTAL_FONT_KB || '300', 10);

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
const totalJsKb = Math.round(totalJsBytes / 1024);
const totalCssKb = Math.round(totalCssBytes / 1024);
const totalFontKb = Math.round(fontBytes / 1024);

console.log('Bundle Budget Check');
console.log('===================');
console.log(`Largest JS chunk: ${largest.name} (${largestKb} KB)`);
console.log(`Total JS payload: ${totalJsKb} KB`);
console.log(`Total CSS payload: ${totalCssKb} KB`);
console.log(`Total font payload: ${totalFontKb} KB`);
console.log(`Budget: largest JS <= ${maxEntryKb} KB, total JS <= ${maxTotalJsKb} KB, total CSS <= ${maxTotalCssKb} KB, total fonts <= ${maxTotalFontKb} KB`);

const entryFailed = largestKb > maxEntryKb;
const totalFailed = totalJsKb > maxTotalJsKb;
const cssFailed = totalCssKb > maxTotalCssKb;
const fontFailed = totalFontKb > maxTotalFontKb;

if (entryFailed || totalFailed || cssFailed || fontFailed) {
  console.error('Bundle budget check failed.');
  process.exit(1);
}

console.log('Bundle budget check passed.');
