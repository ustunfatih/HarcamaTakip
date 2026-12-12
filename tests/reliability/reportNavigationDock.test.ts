import { describe, it } from '../../scripts/vitest-lite.cjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p: string) => readFileSync(p, 'utf8');

describe('Mobile report navigation positioning', () => {
  it('portals both glass and fallback to one viewport dock outside the report', () => {
    const portal = read('components/report/v2/ReportNavigationDock.tsx');
    const layout = read('components/report/v2/WebReportLayout.tsx');
    assert.match(portal, /createPortal\([\s\S]*document\.body/);
    assert.match(layout, /<ReportNavigationDock compactOnly>[\s\S]*fallback=\{navigationClassic\}[\s\S]*<LazyGlassTabBar[\s\S]*<\/ReportNavigationDock>/);
  });

  it('keeps desktop navigation and payments out of shared views', () => {
    const layout = read('components/report/v2/WebReportLayout.tsx');
    const styles = read('components/report/v2/desktop-cockpit.css');
    assert.match(layout, /!isSharedView \? \(\s*<nav className='ht4-desktop-nav'/);
    assert.match(layout, /isSharedView \? undefined : \(\) => changeTab\('plan'\)/);
    assert.match(styles, /@media \(min-width: 1000px\)\s*\{\s*\.ht4-compact-dock\s*\{\s*display:\s*none/);
  });

  it('only positions the dock and keeps safe-area spacing and modal behaviour', () => {
    const base = read('components/report/v2/web-v2.css');
    const styles = read('components/report/v2/styles-v3.css');
    const dock = base.match(/\.ht3-navigation-dock\s*\{([^}]+)}/)?.[1] ?? '';
    const glass = styles.match(/\.ht3-glass-tabbar\s*\{([^}]+)}/)?.[1] ?? '';
    assert.match(dock, /position:\s*fixed/);
    assert.match(dock, /inset-block-end:\s*0/);
    assert.doesNotMatch(dock, /transform:/);
    assert.doesNotMatch(glass, /position:\s*fixed|transform:/);
    assert.match(glass, /safe-area-inset-bottom/);
    assert.match(base, /body\[data-modal-open='true'\]\s*\.ht3-navigation-dock\s*\{\s*display:\s*none/);
  });
});
