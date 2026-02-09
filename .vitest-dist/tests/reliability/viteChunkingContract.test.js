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
    (0, vitest_lite_cjs_1.it)('pins node_modules to a single vendor chunk', () => {
        assertContains("if (id.includes('node_modules')) {");
        assertContains("return 'vendor'");
    });
    (0, vitest_lite_cjs_1.it)('keeps lazy tab chunks on stable names', () => {
        assertContains("if (id.includes('/components/DeneyselTab')) return 'tab-deneysel'");
        assertContains("if (id.includes('/components/GelecekTab')) return 'tab-gelecek'");
        assertContains('return undefined');
    });
});
