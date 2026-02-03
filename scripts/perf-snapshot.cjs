const fs = require('fs');
const path = require('path');

const distDir = path.join(process.cwd(), 'dist');

const formatBytes = (bytes) => {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
};

const walk = (dir, list = []) => {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  entries.forEach((entry) => {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(fullPath, list);
    } else {
      const stat = fs.statSync(fullPath);
      list.push({ path: fullPath, size: stat.size });
    }
  });
  return list;
};

if (!fs.existsSync(distDir)) {
  console.log('dist/ not found. Run `npm run build` before taking a snapshot.');
  process.exit(0);
}

const files = walk(distDir);
const totalSize = files.reduce((sum, file) => sum + file.size, 0);

const topFiles = [...files]
  .sort((a, b) => b.size - a.size)
  .slice(0, 10)
  .map((file) => ({
    file: path.relative(process.cwd(), file.path),
    size: formatBytes(file.size),
  }));

console.log('Performance Snapshot');
console.log('====================');
console.log(`Total dist size: ${formatBytes(totalSize)}`);
console.log('Top 10 largest files:');

for (const file of topFiles) {
  console.log(`- ${file.file} (${file.size})`);
}
