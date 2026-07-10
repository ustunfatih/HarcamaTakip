import React from 'react';
import { ReportTabId } from './types';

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

  const tabs: Array<{ id: ReportTabId; label: string }> = [
    { id: 'ana', label: 'Özet' },
    { id: 'rapor', label: 'Rapor' },
    { id: 'analiz', label: 'Analiz' },
    { id: 'plan', label: 'Plan' },
    { id: 'zeka', label: 'Zeka' },
  ];

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-50 flex"
      style={{
        background: 'var(--ledger-bg)',
        paddingTop: 6,
        paddingBottom: 'max(22px, env(safe-area-inset-bottom))',
        boxShadow: '0 -1px 0 var(--ledger-hairline)',
      }}
    >
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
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
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 5,
              padding: '12px 0',
              background: 'transparent',
              color: isActive ? 'var(--theme-accent)' : 'var(--ledger-ink-3)',
            }}
          >
            {isActive ? (
              <span
                aria-hidden="true"
                style={{ width: 5, height: 5, borderRadius: '50%', background: 'var(--theme-accent)' }}
              />
            ) : null}
            <span className="label-caps" style={{ fontSize: 11 }}>
              {tab.label}
            </span>
          </button>
        );
      })}
    </div>
  );
};
