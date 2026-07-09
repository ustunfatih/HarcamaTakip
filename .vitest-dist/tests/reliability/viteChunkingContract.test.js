"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const vitest_lite_cjs_1 = require("../../scripts/vitest-lite.cjs");
const fs = require('fs');
const path = require('path');
const viteConfigPath = path.join(process.cwd(), 'vite.config.ts');
const viteConfigSource = fs.readFileSync(viteConfigPath, 'utf8');
const assertContains = (needle) => {
    if (!viteConfigSource.includes(needle)) {
        throw new Error(`Expected vite chunking contract to include: ${needle}`);
    }
};
(0, vitest_lite_cjs_1.describe)('Vite chunking reliability contract', () => {
    (0, vitest_lite_cjs_1.it)('splits node_modules into deterministic vendor buckets', () => {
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
    (0, vitest_lite_cjs_1.it)('keeps lazy tab chunks on stable names', () => {
        assertContains("if (id.includes('/components/DeneyselTab')) return 'tab-deneysel'");
        assertContains("if (id.includes('/components/GelecekTab')) return 'tab-gelecek'");
        assertContains('return undefined');
    });
    (0, vitest_lite_cjs_1.it)('keeps lazy tabs out of initial html modulepreload dependencies', () => {
        assertContains('resolveDependencies');
        assertContains("!dep.includes('/tab-deneysel-')");
        assertContains("!dep.includes('/tab-gelecek-')");
        assertContains("!dep.includes('/charts-')");
        assertContains("!dep.includes('/motion-')");
        assertContains("!dep.includes('/ai-')");
        assertContains("!dep.includes('/pdf-')");
    });
});
