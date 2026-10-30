import { ReportBrief, ReportData } from '../../../types';

export type ReportTabId = 'ana' | 'rapor' | 'analiz' | 'plan' | 'zeka' | 'ayarlar' | 'lab';
export type FinancialStatus = 'positive' | 'neutral' | 'warning' | 'negative';
export type PaymentReadiness = 'ready' | 'check' | 'unplanned';

export interface ReportFlagOption {
  value: string;
  label: string;
  color: string;
  icon: string;
}

export interface LedgerMobileShellProps {
  reportData: ReportData;
  reportBrief: ReportBrief | null;
  isBackgroundRefreshing?: boolean;
  isSharedView: boolean;
  isScrolled: boolean;
  setStep: (step: number) => void;
  selectedFlag: string;
  handleFlagChange: (flag: string) => void;
  activeTab: ReportTabId;
  setActiveTab: (tab: ReportTabId) => void;
  selectedDatePreset: string;
  handleDatePreset: (preset: string) => void;
  showCustomDateInput: boolean;
  startDate: string;
  endDate: string;
  setStartDate: (date: string) => void;
  setEndDate: (date: string) => void;
  onGenerateReport: () => void;
  handleRefresh: () => void;
  isRefreshing: boolean;
  toggleTheme: (themeId: string) => void;
  theme: string;
  selectedBudget: string;
  selectedAccount: string;
  FLAGS: ReportFlagOption[];
  onRulesChanged?: () => void;
}
