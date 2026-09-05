import React, { useRef } from 'react';
import { createPortal } from 'react-dom';
import { ReportTabId } from './types';
import { REPORT_TABS } from './constants';
import { playUISound } from '../../../utils/uiSound';

interface MobileTabBarProps {
  activeTab: ReportTabId;
  setActiveTab: (tab: ReportTabId) => void;
  isSharedView: boolean;
}

export const MobileTabBar: React.FC<MobileTabBarProps> = ({
  activeTab,
  setActiveTab,
  isSharedView,
}) => {
  if (isSharedView) {
    return null;
  }

  const activeIndex = Math.max(0, REPORT_TABS.findIndex((tab) => tab.id === activeTab));
  const pillWidthPct = 100 / REPORT_TABS.length;
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  // Roving-tabindex arrow-key navigation, per the WAI-ARIA tablist pattern:
  // Left/Right move (and activate) the adjacent tab, Home/End jump to the ends.
  const handleTabKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % REPORT_TABS.length;
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + REPORT_TABS.length) % REPORT_TABS.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = REPORT_TABS.length - 1;
    if (nextIndex === null) return;
    event.preventDefault();
    const nextTab = REPORT_TABS[nextIndex];
    if (nextTab.id !== activeTab) playUISound('select');
    setActiveTab(nextTab.id);
    buttonRefs.current[nextIndex]?.focus();
  };

  const tabBar = (
    <nav
      className="ledger-tab-bar fixed inset-x-0 bottom-0 z-50 flex"
      role="tablist"
      aria-label="Rapor bölümleri"
      style={{
        position: 'fixed',
        left: 0,
        right: 0,
        bottom: 0,
        background: 'var(--ledger-bg)',
        paddingTop: 'var(--ledger-space-2)',
        paddingBottom: 'max(22px, env(safe-area-inset-bottom, 0px))',
        boxShadow: '0 -1px 0 var(--ledger-hairline)',
      }}
    >
      {/* Sliding accent pill — travels to the active tab instead of popping.
          D8c: animates via transform (compositor-only) instead of `left`,
          which forces layout every frame. The outer span is one full tab
          slot that translates by whole slots; the inner span reproduces the
          original 6px/2px inset so the visible pill's geometry is unchanged.
          Transition lives in index.css so :root[data-lite] and
          prefers-reduced-motion both govern it uniformly. */}
      <span
        aria-hidden="true"
        className="ledger-tab-pill"
        style={{
          position: 'absolute',
          top: 'var(--ledger-space-2)',
          bottom: 'max(22px, env(safe-area-inset-bottom, 0px))',
          left: 0,
          width: `${pillWidthPct}%`,
          pointerEvents: 'none',
          // translateX is relative to this element's own width, which equals
          // one full tab slot — so N slots over is exactly N * 100%, with no
          // dependency on the tab bar's actual pixel width.
          transform: `translateX(${activeIndex * 100}%)`,
        }}
      >
        <span
          style={{
            position: 'absolute',
            inset: '0 2px 0 6px',
            borderRadius: 'var(--ledger-radius-md)',
            background: 'color-mix(in srgb, var(--theme-accent) 12%, transparent)',
          }}
        />
      </span>
      {REPORT_TABS.map((tab, index) => {
        const isActive = activeTab === tab.id;
        const Icon = tab.Icon;
        return (
          <button
            key={tab.id}
            ref={(el) => { buttonRefs.current[index] = el; }}
            type="button"
            id={`tab-${tab.id}`}
            role="tab"
            aria-selected={isActive}
            aria-controls={`panel-${tab.id}`}
            tabIndex={isActive ? 0 : -1}
            onClick={() => {
              if (!isActive) playUISound('select');
              setActiveTab(tab.id);
            }}
            className="ledger-mobile-tab-target"
            onKeyDown={(event) => handleTabKeyDown(event, index)}
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 5,
              padding: '7px 2px',
              background: 'transparent',
              color: isActive ? 'var(--theme-accent)' : 'var(--ledger-ink-3)',
              borderRadius: 'var(--ledger-radius-md)',
              margin: '0 2px',
              position: 'relative',
              zIndex: 1,
              transition: 'transform 180ms ease, color 180ms ease',
            }}
          >
            <Icon size={19} strokeWidth={isActive ? 2.4 : 1.8} aria-hidden="true" />
            <span style={{ fontSize: 11, fontWeight: isActive ? 700 : 600, lineHeight: 1.1 }}>
              {tab.label}
            </span>
          </button>
        );
      })}
    </nav>
  );

  return typeof document === 'undefined' ? tabBar : createPortal(tabBar, document.body);
};
