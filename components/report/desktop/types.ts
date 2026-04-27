import type { ComponentType, ReactNode } from 'react';

export type DesktopReportMode = 'ledger' | 'vault';

export interface DesktopReportTabItem<TTabId extends string = string> {
    id: TTabId;
    label: string;
    subtitle?: string;
    Icon?: ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
}

export interface DesktopReportFlagItem<TFlagId extends string = string> {
    value: TFlagId;
    label: string;
    icon?: ReactNode;
}

export interface DesktopReportDateOption<TDateId extends string = string> {
    id: TDateId;
    label: string;
    helperText?: string;
}
