import type { ReactNode } from 'react';

interface DesktopShellSectionProps {
    title: string;
    children: ReactNode;
    className?: string;
}

export const DesktopShellSection = ({ title, children, className }: DesktopShellSectionProps) => (
    <div className={['dashboard-panel p-3', className].filter(Boolean).join(' ')}>
        <div className="text-hig-caption2 font-black uppercase tracking-[0.24em] text-gray-400 px-2 pb-2">{title}</div>
        {children}
    </div>
);

interface DesktopPanelStackProps {
    children: ReactNode;
    className?: string;
}

export const DesktopPanelStack = ({ children, className }: DesktopPanelStackProps) => (
    <div className={['dashboard-panel-stack', className].filter(Boolean).join(' ')}>
        {children}
    </div>
);

