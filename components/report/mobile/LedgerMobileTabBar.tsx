import React from 'react';
import { Beaker, FileText, Lightbulb, Sparkles, WalletCards } from 'lucide-react';
import { ReportTabId } from './types';
import { playUISound } from '../../../utils/uiSound';

interface LedgerMobileTabBarProps {
  isSharedView: boolean;
  activeTab: ReportTabId;
  setActiveTab: (tab: ReportTabId) => void;
  isLiteMode: boolean;
}

export const LedgerMobileTabBar: React.FC<LedgerMobileTabBarProps> = ({
  isSharedView,
  activeTab,
  setActiveTab,
  isLiteMode,
}) => {
  if (isSharedView) {
    return null;
  }

  return (
    <div className="fixed bottom-[max(1.5rem,calc(0.5rem+env(safe-area-inset-bottom)))] left-0 right-0 z-50 px-4 md:hidden">
      <nav
        className="relative max-w-[min(400px,calc(100vw-2rem))] mx-auto bg-white/40 dark:bg-black/60 backdrop-blur-2xl rounded-[32px] p-1.5 flex justify-between shadow-2xl shadow-black/15 dark:shadow-black/50 border border-white/50 dark:border-white/8"
        role="tablist"
        aria-label="Ana sekmeler"
      >
        {([
          { id: 'ana', Icon: Lightbulb, label: 'Özet' },
          { id: 'rapor', Icon: FileText, label: 'Rapor' },
          { id: 'analiz', Icon: Beaker, label: 'Analiz' },
          { id: 'plan', Icon: WalletCards, label: 'Plan' },
          { id: 'zeka', Icon: Sparkles, label: 'Zeka' },
        ] as const).map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => {
                if ('vibrate' in navigator) navigator.vibrate(10);
                if (!isActive) playUISound('select');
                setActiveTab(tab.id);
                window.scrollTo({ top: 0, behavior: isLiteMode ? 'auto' : 'smooth' });
              }}
              id={`tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={`panel-${tab.id}`}
              className={`relative z-10 flex-1 flex flex-col items-center justify-center py-2 rounded-[26px] transition-all duration-200 border ${
                isActive
                  ? 'border-transparent shadow-lg scale-105 text-white'
                  : 'text-gray-400 dark:text-gray-500 border-transparent hover:text-gray-600 dark:hover:text-gray-400'
              }`}
              style={isActive ? {
                background: 'var(--theme-accent)',
                boxShadow: '0 4px 16px color-mix(in srgb, var(--theme-accent) 40%, transparent)',
              } : {}}
            >
              <tab.Icon size={16} className="transition-all duration-200" strokeWidth={isActive ? 2.5 : 2} />
              <span className="text-[9px] font-bold mt-0.5 uppercase tracking-wide leading-none">{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
