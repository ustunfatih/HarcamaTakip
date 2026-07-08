declare const require: any;
declare const process: any;

const { describe, it } = require('../../scripts/vitest-lite.cjs');
const fs = require('fs');
const path = require('path');

const viteConfigPath = path.join(process.cwd(), 'vite.config.ts');
const viteConfigSource = fs.readFileSync(viteConfigPath, 'utf8');

const assertContains = (needle: string) => {
  if (!viteConfigSource.includes(needle)) {
    throw new Error(`Expected Vite dev API contract to include: ${needle}`);
  }
};

describe('Vite dev API reliability contract', () => {
  it('handles YNAB API requests before the SPA fallback in local development', () => {
    assertContains("name: 'harcama-takip-dev-api'");
    assertContains("apply: 'serve' as const");
    assertContains("req.url?.startsWith('/api/ynab')");
    assertContains("pathToFileURL(join(process.cwd(), 'server', 'ynabProxy.js')).href");
    assertContains('proxyRequest({');
    assertContains('writeNodeResponse(res, response)');
    assertContains('ynabApiDevMiddleware()');
  });
});

export {};
