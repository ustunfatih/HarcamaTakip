import React from 'react';
import { createPortal } from 'react-dom';
import { ReportTabId } from './types';
import { REPORT_TABS } from './constants';
import { playUISound } from '../../../utils/uiSound';

interface MobileTabBarProps {
  activeTab: ReportTabId;
  setActiveTab: (tab: ReportTabId) => void;
  isSharedView: boolean;
  isLiteMode: boolean;
}

export const MobileTabBar: React.FC<MobileTabBarProps> = ({
  activeTab,
  setActiveTab,
  isSharedView,
  isLiteMode,
}) => {
  if (isSharedView) {
    return null;
  }

  const activeIndex = Math.max(0, REPORT_TABS.findIndex((tab) => tab.id === activeTab));
  const pillWidthPct = 100 / REPORT_TABS.length;

  const tabBar = (
    <nav
      className="ledger-tab-bar fixed inset-x-0 bottom-0 z-50 flex"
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
      {/* Sliding accent pill — travels to the active tab instead of popping. */}
      <span
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: 'var(--ledger-space-2)',
          bottom: 'max(22px, env(safe-area-inset-bottom, 0px))',
          left: `calc(${activeIndex * pillWidthPct}% + 6px)`,
          width: `calc(${pillWidthPct}% - 8px)`,
          borderRadius: 'var(--ledger-radius-md)',
          background: 'color-mix(in srgb, var(--theme-accent) 12%, transparent)',
          transition: isLiteMode ? 'none' : 'left 340ms cubic-bezier(0.3, 1.25, 0.5, 1)',
          pointerEvents: 'none',
        }}
      />
      {REPORT_TABS.map((tab) => {
        const isActive = activeTab === tab.id;
        const Icon = tab.Icon;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            aria-controls={`panel-${tab.id}`}
            onClick={() => {
              if (!isActive) playUISound('select');
              setActiveTab(tab.id);
              window.scrollTo({ top: 0, behavior: isLiteMode ? 'auto' : 'smooth' });
            }}
            className="ledger-mobile-tab-target"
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
