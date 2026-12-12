import { describe, it } from '../../scripts/vitest-lite.cjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p: string) => readFileSync(p, 'utf8');

describe('Cam Liquid Glass integration', () => {
  it('uses official cards with a visible fallback, only for the Cam theme', () => {
    const layout = read('components/report/v2/WebReportLayout.tsx');
    const cam = read('components/ui/glass/CamGlass.tsx');
    assert.match(layout, /camControls = isCam && !isSharedView/);
    assert.match(cam, /lazy\(\(\) => import\('\.\.\/\.\.\/vendor\/onemorethink\/glass-card'\)/);
    assert.match(cam, /if \(!enabled\) return/);
    assert.match(cam, /CamGlassFallback fallback=\{children\}/);
    assert.match(cam, /live=\{false\}/);
    assert.match(read('components/report/v2/SpendingSummary.tsx'), /CamGlassSurface enabled=\{camGlass\}/);
  });
  it('preserves the existing fixed navigation and bypasses private report content in canvas captures', () => {
    const layout = read('components/report/v2/WebReportLayout.tsx');
    const snapshot = read('components/vendor/onemorethink/dom-snapshot.ts');
    assert.match(layout, /data-glass-skip=\{isCam \? '' : undefined\}/);
    assert.match(layout, /<ReportNavigationDock compactOnly>[\s\S]*<LazyGlassTabBar/);
    assert.match(snapshot, /function imageCopy\(src: string\) \{[\s\S]*?if \(!isSameOrigin\(src\)\) return null[\s\S]*?new Image\(\)/);
    assert.doesNotMatch(snapshot, /crossOrigin =/);
    assert.match(read('vite.config.ts'), /startsWith\('@ui-sdk\/'\)\) return undefined/);
  });
});
