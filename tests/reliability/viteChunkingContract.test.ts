import { describe, it } from '../../scripts/vitest-lite.cjs';

declare const require: any;
declare const process: any;

const fs = require('fs');
const path = require('path');

const viteConfigPath = path.join(process.cwd(), 'vite.config.ts');
const viteConfigSource = fs.readFileSync(viteConfigPath, 'utf8');

const assertContains = (needle: string) => {
  if (!viteConfigSource.includes(needle)) {
    throw new Error(`Expected vite chunking contract to include: ${needle}`);
  }
};

describe('Vite chunking reliability contract', () => {
  it('pins node_modules to a single vendor chunk', () => {
    assertContains("if (id.includes('node_modules')) {");
    assertContains("return 'vendor'");
  });

  it('keeps lazy tab chunks on stable names', () => {
    assertContains("if (id.includes('/components/DeneyselTab')) return 'tab-deneysel'");
    assertContains("if (id.includes('/components/GelecekTab')) return 'tab-gelecek'");
    assertContains('return undefined');
  });
});
