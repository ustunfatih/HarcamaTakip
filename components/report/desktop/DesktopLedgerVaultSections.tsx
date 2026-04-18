import type { ReactNode } from 'react';
import type { DesktopReportDateOption, DesktopReportFlagItem, DesktopReportTabItem } from './types';

interface DesktopWorkspaceCardProps {
    title: string;
    subtitle: string;
    rightSlot?: ReactNode;
}

export const DesktopWorkspaceCard = ({ title, subtitle, rightSlot }: DesktopWorkspaceCardProps) => (
    <div className="dashboard-panel p-4">
        <div className="flex items-center justify-between gap-3">
            <div>
                <div className="text-hig-caption2 font-black uppercase tracking-[0.24em] text-gray-400">Çalışma Alanı</div>
                <div className="mt-1 text-xl font-black tracking-tight text-[#191919] dark:text-white">{title}</div>
                <p className="mt-1 text-sm font-semibold text-gray-500 dark:text-gray-400">{subtitle}</p>
            </div>
            {rightSlot}
        </div>
    </div>
);

interface DesktopTabListProps<TTabId extends string> {
    tabs: DesktopReportTabItem<TTabId>[];
    activeTab: TTabId;
    onTabChange: (tabId: TTabId) => void;
    onBeforeTabChange?: () => void;
}

export const DesktopTabList = <TTabId extends string>({
    tabs,
    activeTab,
    onTabChange,
    onBeforeTabChange,
}: DesktopTabListProps<TTabId>) => (
    <div className="space-y-1.5">
        {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            const Icon = tab.Icon;

            return (
                <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                        onBeforeTabChange?.();
                        onTabChange(tab.id);
                    }}
                    className={`w-full rounded-2xl px-4 py-3 text-left transition-all ${
                        isActive
                            ? 'text-white shadow-lg'
                            : 'text-gray-500 hover:bg-black/5 dark:text-gray-400 dark:hover:bg-white/5'
                    }`}
                    style={isActive
                        ? {
                            background: 'linear-gradient(135deg, var(--theme-accent) 0%, color-mix(in srgb, var(--theme-accent) 70%, white 12%) 100%)',
                            boxShadow: '0 12px 28px color-mix(in srgb, var(--theme-accent) 30%, transparent)',
                        }
                        : undefined}
                >
                    <div className="flex items-center gap-3">
                        {Icon ? <Icon size={18} strokeWidth={isActive ? 2.5 : 2} /> : null}
                        <div className="min-w-0">
                            <div className="text-[12px] font-black uppercase tracking-wider">{tab.label}</div>
                            {tab.subtitle ? (
                                <div className={`text-hig-caption2 font-semibold ${isActive ? 'text-white/70' : 'text-gray-400 dark:text-gray-500'}`}>
                                    {tab.subtitle}
                                </div>
                            ) : null}
                        </div>
                    </div>
                </button>
            );
        })}
    </div>
);

interface DesktopFlagListProps<TFlagId extends string> {
    flags: DesktopReportFlagItem<TFlagId>[];
    selectedFlag: TFlagId;
    onFlagChange: (flagId: TFlagId) => void;
}

export const DesktopFlagList = <TFlagId extends string>({
    flags,
    selectedFlag,
    onFlagChange,
}: DesktopFlagListProps<TFlagId>) => (
    <div className="space-y-1.5">
        {flags.map((flag) => {
            const isActive = selectedFlag === flag.value;
            return (
                <button
                    key={flag.value}
                    type="button"
                    onClick={() => onFlagChange(flag.value)}
                    className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 transition-all ${
                        isActive
                            ? 'text-[color:var(--theme-text-primary)] bg-white/80 dark:bg-white/8 shadow-sm'
                            : 'text-gray-500 hover:bg-black/5 dark:text-gray-400 dark:hover:bg-white/5'
                    }`}
                >
                    {flag.icon ? <span className="text-base leading-none">{flag.icon}</span> : null}
                    <span className="text-[12px] font-black uppercase tracking-wider">{flag.label}</span>
                </button>
            );
        })}
    </div>
);

interface DesktopDateOptionListProps<TDateId extends string> {
    options: DesktopReportDateOption<TDateId>[];
    selectedId: TDateId;
    onSelect: (dateId: TDateId) => void;
}

export const DesktopDateOptionList = <TDateId extends string>({
    options,
    selectedId,
    onSelect,
}: DesktopDateOptionListProps<TDateId>) => (
    <div className="space-y-1.5">
        {options.map((option) => {
            const isActive = selectedId === option.id;
            return (
                <button
                    key={option.id}
                    type="button"
                    onClick={() => onSelect(option.id)}
                    className={`w-full rounded-2xl px-4 py-3 text-left transition-all ${
                        isActive
                            ? 'bg-white/80 dark:bg-white/8 text-blue-600 shadow-sm'
                            : 'text-gray-500 hover:bg-black/5 dark:text-gray-400 dark:hover:bg-white/5'
                    }`}
                >
                    <div className="text-[12px] font-black uppercase tracking-wider">{option.label}</div>
                    {option.helperText ? (
                        <div className="text-hig-caption2 font-semibold text-gray-400 dark:text-gray-500">
                            {option.helperText}
                        </div>
                    ) : null}
                </button>
            );
        })}
    </div>
);

