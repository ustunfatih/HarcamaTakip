const fs = require('fs');
const path = require('path');

const componentsDir = path.join(process.cwd(), 'components');
const riskyPattern = /className\s*=\s*["'`][^"'`]*text-white[^"'`]*bg-[^"'`]*\/(10|20|30|40)|className\s*=\s*["'`][^"'`]*bg-[^"'`]*\/(10|20|30|40)[^"'`]*text-white/gi;

const findings = [];

function walk(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(fullPath);
      continue;
    }
    if (!entry.name.endsWith('.tsx') && !entry.name.endsWith('.ts')) continue;
    const content = fs.readFileSync(fullPath, 'utf8');
    riskyPattern.lastIndex = 0;
    if (!riskyPattern.test(content)) continue;
    findings.push(path.relative(process.cwd(), fullPath));
  }
}

if (!fs.existsSync(componentsDir)) {
  console.log('components/ directory not found, contrast audit skipped.');
  process.exit(0);
}

walk(componentsDir);

if (findings.length === 0) {
  console.log('Contrast audit passed: no risky white-on-light utility patterns found.');
  process.exit(0);
}

console.error('Contrast audit found potential white-on-light utility combinations:');
findings.forEach((file) => console.error(`- ${file}`));
process.exit(1);
