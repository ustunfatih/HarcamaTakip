"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const vitest_lite_cjs_1 = require("../../scripts/vitest-lite.cjs");
const fs = require('fs');
const path = require('path');
const swPath = path.join(process.cwd(), 'public', 'sw.js');
const swSource = fs.readFileSync(swPath, 'utf8');
const assertContains = (needle) => {
    if (!swSource.includes(needle)) {
        throw new Error(`Expected service worker contract to include: ${needle}`);
    }
};
(0, vitest_lite_cjs_1.describe)('Service worker reliability contract', () => {
    (0, vitest_lite_cjs_1.it)('keeps cache namespace and active cache declarations aligned', () => {
        assertContains("const CACHE_PREFIXES = ['harcama-takip-static-', 'harcama-takip-api-'];");
        assertContains('const ACTIVE_CACHES = new Set([STATIC_CACHE_NAME, API_CACHE_NAME]);');
        assertContains('.filter((name) => CACHE_PREFIXES.some((prefix) => name.startsWith(prefix)))');
        assertContains('.filter((name) => !ACTIVE_CACHES.has(name))');
    });
    (0, vitest_lite_cjs_1.it)('uses network-first handling for navigation and startup assets', () => {
        assertContains('if (isNavigationRequest(request)) {');
        assertContains("if (isStaticAsset(url) && isNetworkFirstStaticAsset(request, url)) {");
        assertContains('return buildReloadResponseForMissingScript();');
        assertContains('return buildEmptyStyleResponse();');
    });
    (0, vitest_lite_cjs_1.it)('bounds missing-script recovery without relying solely on sessionStorage', () => {
        assertContains("const CACHE_VERSION = 'v10';");
        assertContains("var SW_RECOVER_PARAM = 'sw-recover';");
        assertContains('url.searchParams.set(SW_RECOVER_PARAM, String(nextAttempts));');
        assertContains('url.searchParams.delete(SW_RECOVER_PARAM);');
        assertContains("root.innerHTML = [");
        if (swSource.includes('window.location.reload();')) {
            throw new Error('Missing-script recovery must not fall back to unbounded location.reload().');
        }
    });
    (0, vitest_lite_cjs_1.it)('applies stale-if-error API fallback only for transient/server failures', () => {
        assertContains('const STALE_IF_ERROR_STATUS_CODES = new Set([408, 429, 500, 502, 503, 504]);');
        assertContains("STALE_IF_ERROR_STATUS_CODES.has(networkResponse.status)");
        assertContains("cloneCachedResponseWithMeta(fallback, 'stale-error-hit')");
    });
    (0, vitest_lite_cjs_1.it)('bypasses the API cache when the client requests fresh data', () => {
        assertContains("request.headers.get('cache-control') || '').includes('no-cache')");
    });
});
