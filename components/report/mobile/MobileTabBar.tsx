import React from 'react';
import { createPortal } from 'react-dom';
import { ReportTabId } from './types';
import { REPORT_TABS } from './constants';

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

  const tabBar = (
    <nav
      className="fixed inset-x-0 bottom-0 z-50 flex"
      aria-label="Rapor bölümleri"
      style={{
        position: 'fixed',
        left: 0,
        right: 0,
        bottom: 0,
        background: 'var(--ledger-bg)',
        paddingTop: 6,
        paddingBottom: 'max(22px, env(safe-area-inset-bottom))',
        boxShadow: '0 -1px 0 var(--ledger-hairline)',
      }}
    >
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
              setActiveTab(tab.id);
              window.scrollTo({ top: 0, behavior: isLiteMode ? 'auto' : 'smooth' });
            }}
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 5,
              minHeight: 52,
              padding: '7px 2px',
              background: isActive ? 'color-mix(in srgb, var(--theme-accent) 12%, transparent)' : 'transparent',
              color: isActive ? 'var(--theme-accent)' : 'var(--ledger-ink-3)',
              borderRadius: 12,
              margin: '0 2px',
              transition: 'transform 180ms ease, background-color 180ms ease, color 180ms ease',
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
