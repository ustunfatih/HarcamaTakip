import type { ReactNode } from 'react';
import type { DesktopReportFlagItem, DesktopReportTabItem } from './types';

interface DesktopReportToolbarProps<TTabId extends string, TFlagId extends string> {
    tabs: DesktopReportTabItem<TTabId>[];
    activeTab: TTabId;
    onTabChange: (tabId: TTabId) => void;
    flags: DesktopReportFlagItem<TFlagId>[];
    selectedFlag: TFlagId;
    onFlagChange: (flagId: TFlagId) => void;
    dateControl: ReactNode;
    className?: string;
    hidden?: boolean;
}

export const DesktopReportToolbar = <TTabId extends string, TFlagId extends string>({
    tabs,
    activeTab,
    onTabChange,
    flags,
    selectedFlag,
    onFlagChange,
    dateControl,
    className,
    hidden = false,
}: DesktopReportToolbarProps<TTabId, TFlagId>) => (
    <div
        className={[
            'hidden md:block xl:hidden transition-all duration-300',
            hidden ? 'pointer-events-none h-0 overflow-hidden opacity-0 -translate-y-3' : 'sticky top-[4.9rem] z-30 opacity-100',
            className,
        ].filter(Boolean).join(' ')}
    >
        <div className="dashboard-panel mt-2 p-3">
            <div className="flex flex-wrap items-center gap-2">
                {tabs.map((tab) => {
                    const isActive = activeTab === tab.id;
                    const Icon = tab.Icon;
                    return (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => onTabChange(tab.id)}
                            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-[12px] font-black uppercase tracking-wider transition-all ${
                                isActive
                                    ? 'text-white shadow-lg'
                                    : 'bg-black/5 text-gray-500 dark:bg-white/5 dark:text-gray-400'
                            }`}
                            style={isActive
                                ? {
                                    background: 'var(--theme-accent)',
                                    boxShadow: '0 10px 24px color-mix(in srgb, var(--theme-accent) 30%, transparent)',
                                }
                                : undefined}
                        >
                            {Icon ? <Icon size={14} strokeWidth={isActive ? 2.5 : 2} /> : null}
                            {tab.label}
                        </button>
                    );
                })}
            </div>
            <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
                <div className="flex gap-2 overflow-x-auto no-scrollbar">
                    {flags.map((flag) => {
                        const isActive = selectedFlag === flag.value;
                        return (
                            <button
                                key={flag.value}
                                type="button"
                                onClick={() => onFlagChange(flag.value)}
                                aria-pressed={isActive}
                                className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-[12px] font-black uppercase tracking-wider transition-all ${
                                    isActive
                                        ? 'text-[color:var(--theme-text-primary)] shadow-sm'
                                        : 'bg-black/5 text-gray-500 dark:bg-white/5 dark:text-gray-400'
                                }`}
                                style={isActive ? { background: 'rgba(255,255,255,0.82)' } : undefined}
                            >
                                {flag.icon}
                                {flag.label}
                            </button>
                        );
                    })}
                </div>
                <div className="rounded-full bg-black/5 p-1 dark:bg-white/5">{dateControl}</div>
            </div>
        </div>
    </div>
);

