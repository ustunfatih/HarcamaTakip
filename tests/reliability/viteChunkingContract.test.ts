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
  it('splits node_modules into deterministic vendor buckets', () => {
    assertContains('function getNodeModulePackageName');
    assertContains('function getVendorChunkName');
    assertContains('const packageName = getNodeModulePackageName(id)');
    assertContains('return getVendorChunkName(packageName)');
    assertContains("return 'framework'");
    assertContains("return 'charts'");
    assertContains("return 'motion'");
    assertContains("return 'icons'");
    assertContains("return 'vendor-misc'");
  });

  it('keeps lazy tab chunks on stable names', () => {
    assertContains("if (id.includes('/components/DeneyselTab')) return 'tab-deneysel'");
    assertContains("if (id.includes('/components/GelecekTab')) return 'tab-gelecek'");
    assertContains('return undefined');
  });

  it('keeps lazy tabs out of initial html modulepreload dependencies', () => {
    assertContains('resolveDependencies');
    assertContains("!dep.includes('/tab-deneysel-')");
    assertContains("!dep.includes('/tab-gelecek-')");
    assertContains("!dep.includes('/charts-')");
    assertContains("!dep.includes('/motion-')");
    assertContains("!dep.includes('/ai-')");
    assertContains("!dep.includes('/pdf-')");
  });
});
