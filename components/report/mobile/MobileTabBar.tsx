import React from 'react';
import { BarChart2, FileText, Lightbulb, PieChart, Sparkles, WalletCards } from 'lucide-react';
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

  const tabs: Array<{ id: ReportTabId; label: string; Icon: typeof PieChart }> = [
    { id: 'ana', label: 'Özet', Icon: Lightbulb as typeof PieChart },
    { id: 'rapor', label: 'Rapor', Icon: FileText as typeof PieChart },
    { id: 'analiz', label: 'Analiz', Icon: BarChart2 as typeof PieChart },
    { id: 'plan', label: 'Plan', Icon: WalletCards as typeof PieChart },
    { id: 'zeka', label: 'Zeka', Icon: Sparkles as typeof PieChart },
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
              flexDirection: 'column',
              alignItems: 'center',
              gap: 3,
              padding: '8px 0',
              background: 'transparent',
              color: isActive ? 'var(--theme-accent)' : 'var(--ledger-ink-3)',
            }}
          >
            <tab.Icon size={20} strokeWidth={isActive ? 2.25 : 1.75} />
            <span
              style={{
                fontFamily: 'var(--font-body)',
                fontSize: 10,
                fontWeight: isActive ? 700 : 500,
                letterSpacing: 0.3,
              }}
            >
              {tab.label}
            </span>
          </button>
        );
      })}
    </div>
  );
};
