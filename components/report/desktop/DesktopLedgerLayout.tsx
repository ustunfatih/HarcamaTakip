import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from 'framer-motion';
import { PieChart, Clock, Beaker, FileText, Sparkles, Search, Bell, RefreshCw, ChevronDown, ChevronUp, Settings } from 'lucide-react';
import { ReportBrief, ReportBriefHighlight, ReportData } from '../../../types';
import { useEffectiveBudget } from '../../../hooks/useEffectiveBudget';
import { useStatementDays } from '../../../hooks/useStatementDays';
import { prorateMonthlyTarget } from '../../../utils/budgets/prorateBudget';
import { statementWindow, daysUntilCutoff } from '../../../utils/statementWindow';
import { formatCurrency, formatDateRange } from '../../../utils';
import { DayOfWeekChart } from '../../DayOfWeekChart';
import { ReportBriefEntryCard } from '../../ReportBriefEntryCard';
import { MonthlyIntelligencePanel } from '../../MonthlyIntelligencePanel';
import { MissingPayeeCard } from '../../MissingPayeeCard';
import { MissingPayeeSheet } from '../../MissingPayeeSheet';
import { useMissingPayeeTransactions } from '../../../hooks/useMissingPayeeTransactions';
import { LedgerMobileSearchPanel } from '../mobile/LedgerMobileSearchPanel';
import { getCategoryIcon } from '../mobile/getCategoryIcon';
import { REPORT_TABS } from '../mobile/constants';
import { DesktopThemeMenu } from './DesktopThemeMenu';
import { DesktopCategoryDrawer } from './DesktopCategoryDrawer';
import { DesktopAsistanView, DesktopContentColumn, DesktopGelecekView, DesktopNabizView } from './DesktopTabViews';
import { MobileTopPayeesCard } from '../mobile/MobileTopPayeesCard';
import { MobileComparisonCard } from '../mobile/MobileComparisonCard';
import { MobileBudgetStatusCard } from '../mobile/MobileBudgetStatusCard';
import { MobileDonutChartCard } from '../mobile/MobileDonutChartCard';
import { buildOzetNarrative } from '../../../utils/summaryInsights';
import { ThemeMode, type FontPairingId } from '../../../utils/themes';
import { ledgerItem, ledgerItemStagger, ledgerStagger, ledgerSubItem, ledgerViewExit, useCountUp } from './ledgerMotion';
import { HeroTrendCard, type LedgerKpiId } from './HeroTrendCard';

// ─── Design tokens ────────────────────────────────────────────────────────────
const DL = {
  bg:       'var(--ledger-bg)',
  sidebar:  'var(--ledger-sunken)',
  surface:  'var(--ledger-surface)',
  sunken:   'var(--ledger-sunken)',
  hl:       'var(--ledger-hairline)',
  hl2:      'var(--ledger-hairline)',
  ink:      'var(--ledger-ink-1)',
  ink2:     'var(--ledger-ink-2)',
  ink3:     'var(--ledger-ink-3)',
  ink4:     'var(--ledger-ink-3)',
  bar:      'var(--ledger-bar)',
  pos:      'var(--ledger-pos)',
  neg:      'var(--ledger-neg)',
  warn:     'var(--ledger-warn)',
} as const;

const MUTED_PALETTE = ['#7C8C74','#B07A6B','#8C7A9A','#C8A36F','#6B8C94','#9A8476','#7689A8','#A8856B','#748C84','#9A7A7A','#8C9474','#6B7A8C'];

const calendarDayOrdinal = (value: string): number | null => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const [, yearText, monthText, dayText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const timestamp = Date.UTC(year, month - 1, day);
  const parsed = new Date(timestamp);
  if (parsed.getUTCFullYear() !== year || parsed.getUTCMonth() !== month - 1 || parsed.getUTCDate() !== day) return null;
  return timestamp / 86_400_000;
};

const dateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

const DATE_OPTIONS = [
  { id: 'thisMonth', label: 'Bu Ay' },
  { id: 'prevMonth', label: 'Geçen Ay' },
  { id: 'thisYear',  label: 'Bu Yıl' },
  { id: 'lastYear',  label: '12 Ay' },
  { id: 'ekstre',    label: 'Ekstre Dönemi' },
  { id: 'custom',    label: 'Özel' },
] as const;

const useDateOptions = (selectedFlag: string) => {
  const statementDays = useStatementDays();
  const statementDay = selectedFlag ? statementDays[selectedFlag] : undefined;
  const options = useMemo(
    () => DATE_OPTIONS.filter(opt => opt.id !== 'ekstre' || statementDay !== undefined),
    [statementDay]
  );
  const onSelect = (id: string, handleDatePreset: (preset: string, customRange?: { start: string; end: string }) => void) => {
    if (id === 'ekstre' && statementDay !== undefined) {
      handleDatePreset('ekstre', statementWindow(statementDay));
      return;
    }
    handleDatePreset(id);
  };
  return { options, onSelect, statementDay };
};

// ─── Primitive components ─────────────────────────────────────────────────────
const DNum: React.FC<{ value: number; size?: number; color?: string; dec?: boolean; countUp?: boolean; currencySymbol?: string }> = ({
  value, size = 20, color = DL.ink, dec = true, countUp = false, currencySymbol = '₺',
}) => {
  const shown = useCountUp(value, { enabled: countUp, delay: 250 });
  const abs = Math.abs(shown);
  const str = abs.toLocaleString('tr-TR', {
    minimumFractionDigits: dec ? 2 : 0,
    maximumFractionDigits: dec ? 2 : 0,
  });
  const [whole, cents] = dec ? str.split(',') : [str, null];
  return (
    <span style={{ fontFamily: 'var(--font-financial)', fontVariantNumeric: 'tabular-nums', fontSize: size, color, letterSpacing: -0.4, lineHeight: 1, whiteSpace: 'nowrap' }}>
      {shown < 0 && '−'}
      <span style={{ fontSize: size * 0.62, opacity: 0.55, marginRight: 1 }}>{currencySymbol}</span>
      {whole}
      {dec && cents && <span style={{ opacity: 0.4, fontSize: size * 0.62 }}>,{cents}</span>}
    </span>
  );
};

const DLabel: React.FC<{ children: React.ReactNode; color?: string; size?: number }> = ({
  children, color = DL.ink3, size = 10,
}) => (
  <span style={{ fontFamily: 'var(--font-body)', fontSize: size, fontWeight: 700, color, textTransform: 'uppercase', letterSpacing: 0.7 }}>
    {children}
  </span>
);

// Filled delta pill (reference style): soft green/red wash, bold percentage.
// For spending, an increase is bad → red; a decrease is good → green.
const DPill: React.FC<{ pct: number }> = ({ pct }) => {
  const improved = pct <= 0;
  const tone = improved ? DL.pos : DL.neg;
  return (
    <span
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 3,
        padding: '3px 8px', borderRadius: 999,
        background: `color-mix(in srgb, ${tone} 13%, transparent)`,
        color: tone,
        fontFamily: 'var(--font-financial)', fontSize: 11, fontWeight: 700,
        whiteSpace: 'nowrap',
      }}
    >
      {improved ? '▼' : '▲'} {Math.abs(pct).toFixed(1)}%
    </span>
  );
};

const DTrend: React.FC<{ pct?: number }> = ({ pct }) => {
  if (!pct) return <span style={{ fontFamily: 'var(--font-financial)', fontSize: 10, color: DL.ink4 }}>—</span>;
  const up = pct > 0;
  return (
    <span style={{ fontFamily: 'var(--font-financial)', fontSize: 10.5, fontWeight: 600, color: up ? DL.neg : DL.pos, display: 'inline-flex', alignItems: 'center', gap: 2 }}>
      <span style={{ fontSize: 9 }}>{up ? '▲' : '▼'}</span>{Math.abs(pct).toFixed(1)}%
    </span>
  );
};

// ─── Topbar ───────────────────────────────────────────────────────────────────
const Topbar: React.FC<{
  accent: string;
  theme: string;
  themeMode: ThemeMode;
  toggleTheme: (themeId: string) => void;
  setThemeMode: (mode: ThemeMode) => void;
  fontPairingId: FontPairingId;
  setFontPairingId: (fontPairingId: FontPairingId) => void;
  onOpenBudgetSettings?: () => void;
  onOpenCommandPalette?: () => void;
  onOpenAlerts?: () => void;
  alertCount?: number;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}> = ({ accent, theme, themeMode, toggleTheme, setThemeMode, fontPairingId, setFontPairingId, onOpenBudgetSettings, onOpenCommandPalette, onOpenAlerts, alertCount = 0, onRefresh, isRefreshing }) => (
  <div className="ledger-desktop-topbar" style={{ height: 'var(--ledger-desktop-topbar-height)', display: 'flex', alignItems: 'center', gap: 'var(--ledger-desktop-topbar-gap)', padding: '0 var(--ledger-desktop-gutter)', borderBottom: `0.5px solid ${DL.hl}`, background: DL.bg, flexShrink: 0 }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <div style={{ width: 22, height: 22, borderRadius: 2, background: accent, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-title)', fontSize: 14, color: '#fff', fontStyle: 'italic' }}>H</div>
      <span style={{ fontFamily: 'var(--font-title)', fontSize: 18, color: DL.ink, letterSpacing: -0.2 }}>HarcamaTakip</span>
    </div>
    <div style={{ width: 1, height: 16, background: DL.hl2 }} />
    <span className="ledger-desktop-context" style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: DL.ink3, whiteSpace: 'nowrap' }}>Aile · <span style={{ color: DL.ink, fontWeight: 600 }}>Ev Hesabı</span></span>
    <div style={{ flex: 1 }} />
    <button type="button" onClick={onOpenCommandPalette} aria-label="Genel arama ve komutlar" className="ledger-desktop-search" style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '5px 11px', background: DL.surface, border: `0.5px solid ${DL.hl}`, borderRadius: 2, width: 'var(--ledger-desktop-search-width)', color: DL.ink4, cursor: 'pointer', textAlign: 'left' }}>
      <Search size={13} color={DL.ink4} />
      <span style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: DL.ink4, flex: 1 }}>İşlem, satıcı, kategori…</span>
      <span style={{ fontFamily: 'var(--font-financial)', fontSize: 10, color: DL.ink4, padding: '1px 5px', border: `0.5px solid ${DL.hl2}`, borderRadius: 2 }}>⌘K</span>
    </button>
    {onRefresh && (
      <button
        onClick={onRefresh}
        disabled={isRefreshing}
        aria-label="Verileri yenile"
        title="Yenile"
        style={{ width: 30, height: 30, borderRadius: 15, background: 'transparent', border: `0.5px solid ${DL.hl}`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: DL.ink2, cursor: isRefreshing ? 'default' : 'pointer', opacity: isRefreshing ? 0.5 : 1 }}
      >
        <RefreshCw size={13} className={isRefreshing ? 'animate-spin' : ''} />
      </button>
    )}
    {onOpenBudgetSettings && (
      <button
        onClick={onOpenBudgetSettings}
        aria-label="Bütçe ayarları"
        title="Bütçe Ayarları"
        style={{ width: 30, height: 30, borderRadius: 15, background: 'transparent', border: `0.5px solid ${DL.hl}`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: DL.ink2, cursor: 'pointer' }}
      >
        <Settings size={13} />
      </button>
    )}
    <DesktopThemeMenu theme={theme} themeMode={themeMode} toggleTheme={toggleTheme} setThemeMode={setThemeMode} fontPairingId={fontPairingId} setFontPairingId={setFontPairingId} />
    <button type="button" onClick={onOpenAlerts} aria-label={alertCount > 0 ? `${alertCount} bildirim` : 'Bildirimler'} style={{ width: 30, height: 30, borderRadius: 15, background: 'transparent', border: `0.5px solid ${DL.hl}`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: DL.ink2, cursor: 'pointer', position: 'relative' }}>
      <Bell size={13} />
      {alertCount > 0 && <span aria-hidden="true" style={{ position: 'absolute', right: -4, top: -4, minWidth: 14, height: 14, padding: '0 3px', borderRadius: 999, background: DL.neg, color: DL.bg, fontFamily: 'var(--font-financial)', fontSize: 8, fontWeight: 800, display: 'grid', placeItems: 'center' }}>{alertCount > 9 ? '9+' : alertCount}</span>}
    </button>
    <div style={{ width: 28, height: 28, borderRadius: 14, background: accent, color: '#fff', fontFamily: 'var(--font-body)', fontWeight: 700, fontSize: 11, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>B</div>
  </div>
);

// ─── Sidebar ──────────────────────────────────────────────────────────────────
type TabId = 'ana' | 'rapor' | 'analiz' | 'plan' | 'zeka';

const Sidebar: React.FC<{
  accent: string;
  activeTab: TabId;
  setActiveTab: (t: TabId) => void;
  selectedFlag: string;
  handleFlagChange: (f: string) => void;
  selectedDatePreset: string;
  handleDatePreset: (p: string, customRange?: { start: string; end: string }) => void;
  FLAGS: Array<{ value: string; label: string; icon: string }>;
  reportData: ReportData;
}> = ({ accent, activeTab, setActiveTab, selectedFlag, handleFlagChange, selectedDatePreset, handleDatePreset, FLAGS, reportData }) => {
  const { options: dateOptions, onSelect: onSelectDate } = useDateOptions(selectedFlag);
  return (
  <div className="ledger-desktop-sidebar" style={{ width: 'var(--ledger-desktop-sidebar-width)', background: DL.sidebar, borderRight: `0.5px solid ${DL.hl}`, display: 'flex', flexDirection: 'column', padding: '14px 0', flexShrink: 0, overflowY: 'auto' }}>
    <div style={{ padding: '0 18px 8px' }}><DLabel>Görünüm</DLabel></div>
    {REPORT_TABS.map(({ id, label, subtitle, Icon }) => {
      const active = activeTab === id;
      return (
        <button type="button" key={id} onClick={() => setActiveTab(id)} aria-current={active ? 'page' : undefined} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: 'var(--ledger-desktop-nav-item-pad-y) 18px', background: 'transparent', border: 'none', cursor: 'pointer', borderLeft: `2px solid ${active ? accent : 'transparent'}`, textAlign: 'left' }}>
          <Icon size={14} color={active ? DL.ink : DL.ink3} />
          <div>
            <div style={{ fontFamily: 'var(--font-body)', fontSize: 12.5, fontWeight: active ? 700 : 500, color: active ? DL.ink : DL.ink2 }}>{label}</div>
            <div style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: DL.ink4 }}>{subtitle}</div>
          </div>
        </button>
      );
    })}
    <div style={{ padding: '16px 18px 8px', marginTop: 6, borderTop: `0.5px solid ${DL.hl}` }}><DLabel>Kişiler</DLabel></div>
    {FLAGS.map(f => ({ ...f, icon: f.label[0] })).map(f => {
      const active = selectedFlag === f.value;
      return (
        <button type="button" key={f.value} onClick={() => handleFlagChange(f.value)} aria-pressed={active} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '7px 18px', background: active ? 'rgba(17,17,17,0.04)' : 'transparent', border: 'none', cursor: 'pointer', textAlign: 'left' }}>
          <div style={{ width: 20, height: 20, borderRadius: 6, background: active ? accent : DL.bar, color: active ? '#fff' : DL.ink2, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-body)', fontSize: 10, fontWeight: 700, flexShrink: 0 }}>{f.icon}</div>
          <span style={{ flex: 1, fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: active ? 700 : 500, color: DL.ink }}>{f.label}</span>
        </button>
      );
    })}
    <div style={{ padding: '16px 18px 8px', marginTop: 6, borderTop: `0.5px solid ${DL.hl}` }}><DLabel>Tarih Aralığı</DLabel></div>
    {dateOptions.map(opt => {
      const active = selectedDatePreset === opt.id;
      return (
        <button type="button" key={opt.id} onClick={() => onSelectDate(opt.id, handleDatePreset)} aria-pressed={active} style={{ display: 'flex', alignItems: 'center', padding: '7px 18px', background: 'transparent', border: 'none', cursor: 'pointer', borderLeft: `2px solid ${active ? accent : 'transparent'}` }}>
          <span style={{ fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: active ? 700 : 500, color: active ? DL.ink : DL.ink3 }}>{opt.label}</span>
        </button>
      );
    })}
    <div style={{ flex: 1 }} />
    <div style={{ padding: '12px 18px', borderTop: `0.5px solid ${DL.hl}`, display: 'flex', gap: 8, alignItems: 'center' }}>
      <div style={{ width: 6, height: 6, borderRadius: 3, background: DL.pos }} />
      <div style={{ fontFamily: 'var(--font-body)', fontSize: 10, color: DL.ink3, lineHeight: 1.5, flex: 1 }}>Senkronize</div>
      <button type="button" aria-label="Senkronizasyonu yenile" style={{ width: 22, height: 22, borderRadius: 11, border: `0.5px solid ${DL.hl2}`, background: 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: DL.ink3 }}>
        <RefreshCw size={11} />
      </button>
    </div>
  </div>
  );
};

// ─── KPI Row ──────────────────────────────────────────────────────────────────
const KpiRow: React.FC<{
  reportData: ReportData;
  accent: string;
  selectedFlag?: string;
  selectedDatePreset?: string;
  selectedKpi?: LedgerKpiId;
  onSelectKpi?: (id: LedgerKpiId) => void;
}> = ({ reportData, accent, selectedFlag = '', selectedDatePreset = '', selectedKpi, onSelectKpi }) => {
  const prefersReducedMotion = useReducedMotion();
  const effectiveBudget = useEffectiveBudget(selectedFlag);
  const statementDays = useStatementDays();
  const statementDay = selectedFlag ? statementDays[selectedFlag] : undefined;
  const cutoffCountdown = selectedDatePreset === 'ekstre' && statementDay !== undefined
    ? daysUntilCutoff(statementDay)
    : null;
  const today = new Date();
  const todayKey = dateKey(today);
  const totalDays = useMemo(() => {
    const start = calendarDayOrdinal(reportData.startDate);
    const end = calendarDayOrdinal(reportData.endDate);
    return start === null || end === null || end < start ? 0 : end - start + 1;
  }, [reportData.startDate, reportData.endDate]);
  const daysPassed = useMemo(() => {
    const start = calendarDayOrdinal(reportData.startDate);
    const end = calendarDayOrdinal(reportData.endDate);
    const todayOrdinal = calendarDayOrdinal(todayKey);
    if (start === null || end === null || todayOrdinal === null || end < start) return 0;
    return Math.max(0, Math.min(todayOrdinal - start + 1, totalDays));
  }, [reportData.startDate, reportData.endDate, todayKey, totalDays]);
  const datedTransactions = useMemo(
    () => reportData.categories.flatMap((category) => category.transactions || []),
    [reportData.categories],
  );
  const observedSpending = useMemo(() => {
    if (daysPassed === 0) return null;
    if (daysPassed === totalDays) return reportData.totalSpent;
    const start = calendarDayOrdinal(reportData.startDate);
    if (start === null) return null;
    if (datedTransactions.length === 0) return reportData.totalSpent === 0 ? 0 : null;
    const lastObservedDay = start + daysPassed - 1;
    return datedTransactions.reduce((sum, transaction) => {
      if (!Number.isFinite(transaction.amount) || transaction.amount >= 0 || transaction.deleted || transaction.transfer_account_id) return sum;
      const transactionDay = calendarDayOrdinal(transaction.date);
      if (transactionDay === null || transactionDay < start || transactionDay > lastObservedDay) return sum;
      return sum + Math.abs(transaction.amount) / 1000;
    }, 0);
  }, [daysPassed, totalDays, reportData.totalSpent, reportData.startDate, datedTransactions]);

  const isCurrentMonthToDate = reportData.startDate === `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-01`
    && reportData.endDate === todayKey;
  const monthDays = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const dailyAvg = observedSpending !== null && daysPassed > 0 ? observedSpending / daysPassed : null;
  const hasFuturePeriodDays = daysPassed > 0 && daysPassed < totalDays;
  const forecastHorizon = isCurrentMonthToDate ? monthDays : hasFuturePeriodDays ? totalDays : daysPassed;
  const forecast = dailyAvg === null ? null : Math.round(dailyAvg * forecastHorizon);
  const forecastLabel = forecast === null
    ? 'Tahmin için veri yok'
    : isCurrentMonthToDate ? 'Ay Sonu Tahmini'
      : hasFuturePeriodDays ? 'Dönem Sonu Tahmini' : 'Dönem Toplamı';
  const forecastHint = forecast === null
    ? daysPassed === 0 ? 'işlenmiş gün bulunmuyor' : 'işlem tarihleri projeksiyon için eksik'
    : isCurrentMonthToDate
      ? `mevcut hız · ${Math.max(0, monthDays - daysPassed)} gün kaldı`
      : hasFuturePeriodDays ? `mevcut hız · ${totalDays - daysPassed} gün kaldı` : 'seçili dönemde işlenen harcama';

  // User budget takes precedence over YNAB budget
  const selectedSingleMonth = reportData.startDate.slice(0, 7) === reportData.endDate.slice(0, 7);
  const userProrated = selectedSingleMonth && effectiveBudget.hasData && effectiveBudget.monthlyTotal > 0
    ? prorateMonthlyTarget(effectiveBudget.monthlyTotal, reportData.startDate, reportData.endDate)
    : 0;
  const ynabProrated = selectedSingleMonth && (reportData.budgetOverview?.totalBudgeted ?? 0) > 0
    ? prorateMonthlyTarget(reportData.budgetOverview!.totalBudgeted, reportData.startDate, reportData.endDate)
    : 0;
  const budgetTotal = userProrated > 0 ? userProrated : ynabProrated;
  const budgetPct = budgetTotal > 0 && observedSpending !== null
    ? Math.round((observedSpending / budgetTotal) * 100)
    : null;
  const budgetHint = userProrated > 0
    ? (effectiveBudget.userLabel ?? 'Seçili aralığa uyarlanmış kişi bütçesi')
    : budgetTotal > 0 ? 'Seçili aralığa uyarlanmış aylık bütçe'
      : selectedSingleMonth ? 'Bütçe yok' : 'Tek aylık bütçe bu aralıkta hesaplanmadı';

  // Overall period delta vs the previous comparable period (cumulative series
  // → the last point carries the totals). Powers the reference-style pills.
  const overallDeltaPct = useMemo(() => {
    const points = reportData.comparisonData;
    if (!points?.length) return null;
    const last = [...points].reverse().find(p => p.current !== null) ?? points[points.length - 1];
    const curr = last?.current ?? 0;
    const prev = last?.previous ?? 0;
    return prev > 0 ? ((curr - prev) / prev) * 100 : null;
  }, [reportData.comparisonData]);

  const hasTrendSeries = Boolean(reportData.comparisonData?.length);

  const kpis: Array<{
    id: LedgerKpiId; label: string; value: number | null; hint: string;
    big: boolean; dec: boolean; bar: boolean; suffix?: string | null; pillPct?: number | null; selectable: boolean;
  }> = [
    {
      id: 'total',
      label: 'Brüt Harcama',
      value: reportData.totalSpent,
      hint: `${cutoffCountdown !== null
        ? `${formatDateRange(reportData.startDate, reportData.endDate)} · Ekstre kesimine ${cutoffCountdown} gün`
        : formatDateRange(reportData.startDate, reportData.endDate)} · ${reportData.netSpending !== undefined
          ? `Net ${formatCurrency(reportData.netSpending, reportData.currencySymbol)}`
          : 'Net harcama doğrulanmadı'}`,
      big: true, dec: true, bar: false, pillPct: overallDeltaPct, selectable: hasTrendSeries,
    },
    { id: 'budget', label: 'Bütçe Kullanımı', value: budgetPct, suffix: budgetPct !== null ? '%' : null, hint: budgetHint, bar: budgetPct !== null, dec: false, big: false, selectable: hasTrendSeries && budgetTotal > 0 },
    { id: 'avg', label: 'Günlük Ortalama', value: dailyAvg, hint: dailyAvg === null ? 'günlük veri yok' : `${daysPassed} işlenmiş günde`, big: false, dec: false, bar: false, selectable: hasTrendSeries && dailyAvg !== null },
    { id: 'forecast', label: forecastLabel, value: forecast, hint: forecastHint, big: false, dec: false, bar: false, pillPct: overallDeltaPct, selectable: hasTrendSeries && forecast !== null },
  ];

  return (
    <motion.div variants={ledgerStagger(0.06, 0.05)} initial="hidden" animate="show" style={{ display: 'grid', gridTemplateColumns: 'minmax(170px, 1.6fr) repeat(3, minmax(112px, 1fr))', gap: 'var(--ledger-desktop-kpi-gap)', padding: '16px var(--ledger-desktop-gutter) 4px', background: DL.bg, flexShrink: 0 }}>
      {kpis.map((k) => {
        const active = selectedKpi === k.id;
        const clickable = k.selectable && Boolean(onSelectKpi);
        return (
        <motion.div
          key={k.id}
          variants={ledgerItemStagger()}
          onClick={clickable ? () => onSelectKpi?.(k.id) : undefined}
          whileHover={clickable ? { y: -2 } : undefined}
          whileTap={clickable ? { scale: 0.99 } : undefined}
          role={clickable ? 'button' : undefined}
          tabIndex={clickable ? 0 : undefined}
          onKeyDown={clickable ? (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelectKpi?.(k.id); } } : undefined}
          aria-pressed={clickable ? active : undefined}
          style={{
            padding: '16px 18px',
            background: DL.surface,
            border: `0.5px solid ${active ? `color-mix(in srgb, ${accent} 55%, transparent)` : DL.hl}`,
            borderRadius: 'var(--ledger-desktop-kpi-radius)',
            boxShadow: active ? `0 0 0 1px color-mix(in srgb, ${accent} 45%, transparent), 0 4px 12px rgba(17,17,17,0.06)` : '0 1px 2px rgba(17,17,17,0.04)',
            cursor: clickable ? 'pointer' : 'default',
          }}
        >
          <motion.div variants={ledgerSubItem} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <DLabel color={active ? DL.ink : DL.ink3}>{k.label}</DLabel>
          </motion.div>
          <motion.div variants={ledgerSubItem} style={{ marginTop: 8, display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
            {k.suffix === '%' && k.value !== null ? (
              <span style={{ fontFamily: 'var(--font-financial)', fontSize: k.big ? 38 : 26, fontWeight: 500, color: DL.ink, fontVariantNumeric: 'tabular-nums', letterSpacing: -0.5, lineHeight: 1 }}>%{k.value}</span>
            ) : k.value !== null ? (
              <DNum value={k.value as number} size={k.big ? 36 : 24} color={DL.ink} dec={k.dec} countUp currencySymbol={reportData.currencySymbol} />
            ) : (
              <span style={{ fontFamily: 'var(--font-financial)', fontSize: 24, color: DL.ink4 }}>—</span>
            )}
            {k.pillPct !== null && k.pillPct !== undefined && <DPill pct={k.pillPct} />}
          </motion.div>
          <motion.div variants={ledgerSubItem} style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: DL.ink3, marginTop: 6 }}>{k.hint}</motion.div>
          {k.bar && k.value !== null && (
            <motion.div variants={ledgerSubItem} style={{ marginTop: 10, height: 3, background: DL.bar, borderRadius: 2 }}>
              <motion.div
                initial={prefersReducedMotion ? false : { width: 0 }}
                animate={{ width: `${Math.min(k.value as number, 100)}%` }}
                transition={{ duration: 0.6, ease: 'easeOut', delay: 0.45 }}
                style={{ height: '100%', background: (k.value as number) > 100 ? DL.neg : DL.bar, borderRadius: 2 }}
              />
            </motion.div>
          )}
        </motion.div>
        );
      })}
    </motion.div>
  );
};

// ─── Filter Bar ───────────────────────────────────────────────────────────────
const FilterBar: React.FC<{ accent: string; selectedFlag: string; selectedDatePreset: string; handleDatePreset: (p: string, customRange?: { start: string; end: string }) => void; reportData: ReportData }> = ({ accent, selectedFlag, selectedDatePreset, handleDatePreset, reportData }) => {
  const { options: dateOptions, onSelect: onSelectDate } = useDateOptions(selectedFlag);
  const comparison = useMemo(() => {
    const points = reportData.comparisonData;
    if (!points?.length) return null;
    // Compare at the last day that has data — trailing future days carry null.
    const last = [...points].reverse().find(p => p.current !== null);
    if (!last) return null;
    const diff = (last.current ?? 0) - (last.previous ?? 0);
    return { diff, better: diff < 0 };
  }, [reportData.comparisonData]);

  return (
    <motion.div variants={ledgerStagger(0, 0.25)} initial="hidden" animate="show" style={{ display: 'flex', alignItems: 'center', height: 38, padding: '0 var(--ledger-desktop-gutter)', borderBottom: `0.5px solid ${DL.hl}`, background: DL.bg, flexShrink: 0, gap: 0 }}>
      <motion.div variants={ledgerItem} style={{ display: 'flex', alignItems: 'center', flex: 1, gap: 0 }}>
      <div style={{ display: 'flex' }}>
        {dateOptions.map(opt => {
          const active = selectedDatePreset === opt.id;
          return (
            <button key={opt.id} onClick={() => onSelectDate(opt.id, handleDatePreset)} style={{ padding: '5px 11px', background: 'transparent', border: 'none', cursor: 'pointer', fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: active ? 700 : 500, color: active ? DL.ink : DL.ink3, borderBottom: `2px solid ${active ? accent : 'transparent'}`, marginTop: 2 }}>
              {opt.label}
            </button>
          );
        })}
      </div>
      <div style={{ flex: 1 }} />
      {comparison && (
        <span style={{ fontFamily: 'var(--font-financial)', fontSize: 11, color: comparison.better ? DL.pos : DL.neg, fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
          {comparison.better ? '▼' : '▲'} {formatCurrency(Math.abs(comparison.diff), reportData.currencySymbol)} geçen döneme göre
        </span>
      )}
      </motion.div>
    </motion.div>
  );
};

// ─── Categories Table ─────────────────────────────────────────────────────────
type SortKey = 'amount' | 'name' | 'trend' | 'count';
const SORT_LABELS: Record<SortKey, string> = {
  amount: 'Tutar',
  name: 'Kategori',
  trend: 'Trend',
  count: 'İşlem',
};

const CategoriesTable: React.FC<{ reportData: ReportData; accent: string; onTransactionClick: (catId: string, txId: string) => void; categoryTargets?: Record<string, number>; onOpenDetail?: (categoryId: string) => void }> = ({ reportData, accent, onTransactionClick, categoryTargets, onOpenDetail }) => {
  const prefersReducedMotion = useReducedMotion();
  const [sort, setSort] = useState<SortKey>('amount');
  const [expanded, setExpanded] = useState<string | null>(null);
  const [group, setGroup] = useState('all');

  const groupMap = useMemo(() => {
    const m = new Map<string, string>();
    reportData.budgetOverview?.categories.forEach(bc => m.set(bc.id, bc.groupName));
    return m;
  }, [reportData.budgetOverview]);

  const groups = useMemo(() => {
    const s = new Set<string>();
    reportData.budgetOverview?.categories.forEach(bc => s.add(bc.groupName));
    return ['all', ...Array.from(s)];
  }, [reportData.budgetOverview]);

  const merchantMap = useMemo(() => {
    const m = new Map<string, Array<{ name: string; amount: number; count: number }>>();
    reportData.categories.forEach(cat => {
      const pm = new Map<string, { amount: number; count: number }>();
      cat.transactions.forEach(tx => {
        const name = tx.payee_name || 'Bilinmeyen';
        const amt = -(tx.amount / 1000);
        const prev = pm.get(name) ?? { amount: 0, count: 0 };
        pm.set(name, { amount: prev.amount + amt, count: prev.count + 1 });
      });
      m.set(cat.categoryId, Array.from(pm.entries()).map(([name, d]) => ({ name, ...d })).filter(x => x.amount > 0).sort((a, b) => b.amount - a.amount).slice(0, 8));
    });
    return m;
  }, [reportData.categories]);

  const sorted = useMemo(() => {
    let cats = [...reportData.categories];
    if (group !== 'all') cats = cats.filter(c => groupMap.get(c.categoryId) === group);
    return cats.sort((a, b) => {
      if (sort === 'amount') return b.totalAmount - a.totalAmount;
      if (sort === 'name') return a.categoryName.localeCompare(b.categoryName, 'tr');
      if (sort === 'trend') return (b.trendPct ?? 0) - (a.trendPct ?? 0);
      if (sort === 'count') return b.transactions.length - a.transactions.length;
      return 0;
    });
  }, [reportData.categories, sort, group, groupMap]);

  const Th: React.FC<{ children?: React.ReactNode; id?: SortKey; align?: 'left' | 'right'; w?: number | string }> = ({ children, id, align = 'left', w }) => (
    <th scope="col" aria-sort={id ? (sort === id ? 'descending' : 'none') : undefined} style={{ padding: 'var(--ledger-desktop-table-cell-pad-y) var(--ledger-desktop-table-cell-pad-x)', textAlign: align, fontFamily: 'var(--font-body)', fontSize: 10, fontWeight: 700, color: DL.ink3, textTransform: 'uppercase', letterSpacing: 0.6, borderBottom: `0.5px solid ${DL.hl2}`, width: w, userSelect: 'none', background: DL.bg, whiteSpace: 'nowrap' }}>
      {id ? (
        <button
          type="button"
          onClick={() => setSort(id)}
          aria-label={`${SORT_LABELS[id]} sütununa göre sırala`}
          style={{ display: 'flex', alignItems: 'center', justifyContent: align === 'right' ? 'flex-end' : 'flex-start', width: '100%', padding: 0, border: 'none', background: 'transparent', color: 'inherit', font: 'inherit', letterSpacing: 'inherit', textTransform: 'inherit', cursor: 'pointer' }}
        >
          {children}{sort === id && <span aria-hidden="true" style={{ marginLeft: 4, color: DL.ink }}>↓</span>}
        </button>
      ) : children}
    </th>
  );

  return (
    <div className="ledger-desktop-table-wrap" style={{ background: DL.surface, border: `0.5px solid ${DL.hl}` }}>
      <div style={{ display: 'flex', alignItems: 'center', padding: '14px var(--ledger-desktop-rail-pad-x)', borderBottom: `0.5px solid ${DL.hl}`, gap: 'var(--ledger-desktop-grid-gap)' }}>
        <div>
          <div style={{ fontFamily: 'var(--font-title)', fontSize: 22, color: DL.ink, letterSpacing: -0.2, lineHeight: 1 }}>Kategoriler</div>
          <div style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: DL.ink3, marginTop: 3 }}>
            {reportData.categories.length} kategori · {reportData.categories.reduce((s, c) => s + c.transactions.length, 0)} işlem
          </div>
        </div>
        <div style={{ flex: 1 }} />
        <div style={{ display: 'flex', gap: 0 }}>
          {groups.map(g => (
            <button type="button" key={g} onClick={() => setGroup(g)} aria-pressed={group === g} style={{ padding: '4px 10px', background: group === g ? DL.ink : 'transparent', color: group === g ? DL.bg : DL.ink2, border: `0.5px solid ${group === g ? DL.ink : DL.hl2}`, borderRadius: 2, cursor: 'pointer', marginLeft: -1, fontFamily: 'var(--font-body)', fontSize: 11, fontWeight: 600 }}>
              {g === 'all' ? 'Tümü' : g}
            </button>
          ))}
        </div>
      </div>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            <Th w={36} />
            <Th id="name">Kategori</Th>
            <Th id="count" align="right" w={70}>İşlem</Th>
            <Th w={220}>Bütçe</Th>
            <Th id="amount" align="right" w={140}>Tutar</Th>
            <Th id="trend" align="right" w={80}>Trend</Th>
            <Th w={40} />
          </tr>
        </thead>
        <tbody>
          {sorted.map((cat, i) => {
            const color = MUTED_PALETTE[i % MUTED_PALETTE.length];
            const userTarget = categoryTargets?.[cat.categoryId];
            const hasUserTarget = userTarget !== undefined && userTarget > 0;
            const effBudget = hasUserTarget ? userTarget : cat.budgetedAmount;
            const rawBPct = effBudget && effBudget > 0 ? (cat.totalAmount / effBudget) * 100 : (cat.budgetUsedPct ?? null);
            const bPct = rawBPct;
            const over = bPct !== null && bPct > 100;
            const isOpen = expanded === cat.categoryId;
            const merchants = merchantMap.get(cat.categoryId) ?? [];
            const Icon = getCategoryIcon(cat.categoryName);
            const gName = groupMap.get(cat.categoryId);
            return (
              <React.Fragment key={cat.categoryId}>
                <tr id={`category-${cat.categoryId}`} className="ledger-deferred-row" tabIndex={0} aria-label={`${cat.categoryName} kategorisini aç`} onClick={() => onTransactionClick(cat.categoryId, '')} onKeyDown={event => {
                  if (event.target !== event.currentTarget) return;
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    onTransactionClick(cat.categoryId, '');
                  }
                }} style={{ background: 'transparent', cursor: 'pointer' }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'rgba(17,17,17,0.02)')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                  <td style={{ padding: 'var(--ledger-desktop-table-cell-pad-y) 0 var(--ledger-desktop-table-cell-pad-y) 20px', borderBottom: `0.5px solid ${DL.hl}` }}>
                    <div style={{ width: 4, height: 22, background: color, borderRadius: 1 }} />
                  </td>
                  <td style={{ padding: 'var(--ledger-desktop-table-cell-pad-y) var(--ledger-desktop-table-cell-pad-x)', borderBottom: `0.5px solid ${DL.hl}` }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <Icon size={16} color={DL.ink2} strokeWidth={1.75} />
                      <div>
                        <div style={{ fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 600, color: DL.ink }}>{cat.categoryName}</div>
                        {gName && <div style={{ fontFamily: 'var(--font-body)', fontSize: 10, color: DL.ink4, marginTop: 1 }}>{gName}</div>}
                      </div>
                    </div>
                  </td>
                  <td style={{ padding: 'var(--ledger-desktop-table-cell-pad-y) var(--ledger-desktop-table-cell-pad-x)', textAlign: 'right', fontFamily: 'var(--font-financial)', fontSize: 12, color: DL.ink2, fontVariantNumeric: 'tabular-nums', borderBottom: `0.5px solid ${DL.hl}` }}>{cat.transactions.length}</td>
                  <td style={{ padding: 'var(--ledger-desktop-table-cell-pad-y) var(--ledger-desktop-table-cell-pad-x)', borderBottom: `0.5px solid ${DL.hl}` }}>
                    {effBudget && effBudget > 0 ? (
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3, alignItems: 'center' }}>
                          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <span style={{ fontFamily: 'var(--font-financial)', fontSize: 10, color: DL.ink3 }}>{formatCurrency(effBudget, reportData.currencySymbol)}</span>
                            {hasUserTarget && <span style={{ padding: '0 3px', borderRadius: 3, background: `${accent}22`, color: accent, fontFamily: 'var(--font-financial)', fontSize: 8, fontWeight: 700 }}>B</span>}
                          </span>
                          <span style={{ fontFamily: 'var(--font-financial)', fontSize: 10, fontWeight: 600, color: over ? DL.neg : DL.ink2 }}>%{Math.round(bPct ?? 0)}</span>
                        </div>
                        <div style={{ height: 3, background: DL.bar, borderRadius: 2, overflow: 'hidden' }}>
                          <motion.div
                            initial={prefersReducedMotion ? false : { width: 0 }}
                            animate={{ width: `${Math.min(bPct ?? 0, 100)}%` }}
                            transition={{ duration: 0.5, ease: 'easeOut', delay: 0.35 + Math.min(i, 10) * 0.04 }}
                            style={{ height: '100%', background: over ? DL.neg : color, borderRadius: 2 }}
                          />
                        </div>
                      </div>
                    ) : <span style={{ fontFamily: 'var(--font-financial)', fontSize: 10, color: DL.ink4 }}>—</span>}
                  </td>
                  <td style={{ padding: 'var(--ledger-desktop-table-cell-pad-y) var(--ledger-desktop-table-cell-pad-x)', textAlign: 'right', borderBottom: `0.5px solid ${DL.hl}` }}>
                    <DNum value={cat.totalAmount} size={13} color={DL.ink} dec={false} currencySymbol={reportData.currencySymbol} />
                  </td>
                  <td style={{ padding: 'var(--ledger-desktop-table-cell-pad-y) var(--ledger-desktop-table-cell-pad-x)', textAlign: 'right', borderBottom: `0.5px solid ${DL.hl}` }}>
                    <DTrend pct={cat.trendPct} />
                  </td>
                  <td style={{ padding: 'var(--ledger-desktop-table-cell-pad-y) var(--ledger-desktop-table-cell-pad-x)', textAlign: 'right', borderBottom: `0.5px solid ${DL.hl}` }}>
                    {merchants.length > 0 && (
                      <button type="button" onClick={e => { e.stopPropagation(); setExpanded(isOpen ? null : cat.categoryId); }} aria-label={`${cat.categoryName} mağazalarını ${isOpen ? 'gizle' : 'göster'}`} aria-expanded={isOpen} aria-controls={`category-merchants-${cat.categoryId}`} style={{ width: 22, height: 22, border: 'none', background: 'transparent', cursor: 'pointer', color: DL.ink3, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {isOpen ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                      </button>
                    )}
                  </td>
                </tr>
                {isOpen && (
                  <tr style={{ background: DL.sunken }}>
                    <td id={`category-merchants-${cat.categoryId}`} colSpan={7} style={{ padding: '10px 20px 14px 64px', borderBottom: `0.5px solid ${DL.hl}` }}>
                      {/* Two-column payee breakdown, per the prototype's desktop Rapor. */}
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', columnGap: 28 }}>
                        {merchants.map((m, j) => (
                          <div key={j} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '7px 0', borderTop: `0.5px solid ${DL.hl}` }}>
                            <span style={{ minWidth: 0 }}>
                              <span style={{ display: 'block', fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 600, color: DL.ink2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.name}</span>
                              <span style={{ fontFamily: 'var(--font-financial)', fontSize: 10, color: DL.ink4 }}>{m.count} işlem</span>
                            </span>
                            <DNum value={m.amount} size={12} color={DL.ink} dec={false} currencySymbol={reportData.currencySymbol} />
                          </div>
                        ))}
                      </div>
                      {onOpenDetail && (
                        <button
                          onClick={e => { e.stopPropagation(); onOpenDetail(cat.categoryId); }}
                          style={{ marginTop: 10, padding: '7px 14px', border: 'none', borderRadius: 10, background: DL.bg, color: accent, fontFamily: 'var(--font-body)', fontSize: 11, fontWeight: 700, cursor: 'pointer' }}
                        >
                          Detay panelini aç →
                        </button>
                      )}
                    </td>
                  </tr>
                )}
              </React.Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

// ─── Right Rail ───────────────────────────────────────────────────────────────
const RightRail: React.FC<{ reportData: ReportData; accent: string; reportBrief: ReportBrief | null; onOpenReportBrief: () => void }> = ({ reportData, accent, reportBrief }) => {
  const upcoming = reportData.upcomingScheduled ?? [];
  const highlights = reportBrief?.positiveHighlights ?? [];

  return (
    <motion.div className="ledger-desktop-right-rail" variants={ledgerStagger(0.1, 0.35)} initial="hidden" animate="show" style={{ width: 'var(--ledger-desktop-right-rail-width)', borderLeft: `0.5px solid ${DL.hl}`, background: DL.bg, display: 'flex', flexDirection: 'column', overflowY: 'auto', flexShrink: 0 }}>
      {upcoming.length > 0 && (
        <motion.div variants={ledgerItem} style={{ padding: 'var(--ledger-desktop-rail-pad-y) var(--ledger-desktop-rail-pad-x)', borderBottom: `0.5px solid ${DL.hl}` }}>
          <div style={{ display: 'flex', alignItems: 'baseline', marginBottom: 10 }}>
            <div style={{ fontFamily: 'var(--font-title)', fontSize: 18, color: DL.ink, letterSpacing: -0.2, lineHeight: 1, flex: 1 }}>Yaklaşan</div>
            <span style={{ fontFamily: 'var(--font-financial)', fontSize: 10, color: DL.ink4 }}>{upcoming.length} ödeme</span>
          </div>
          <DNum value={upcoming.reduce((s, u) => s + Math.abs(u.amount / 1000), 0)} size={22} color={DL.ink} dec={false} currencySymbol={reportData.currencySymbol} />
          <div style={{ marginTop: 12 }}>
            {upcoming.slice(0, 6).map((u, i) => {
              const daysUntil = Math.ceil((new Date(u.date).getTime() - Date.now()) / 86400000);
              return (
                <div key={u.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '7px 0', borderTop: `0.5px solid ${DL.hl}` }}>
                  <div style={{ textAlign: 'center', width: 26, flexShrink: 0 }}>
                    <div style={{ fontFamily: 'var(--font-financial)', fontSize: 13, fontWeight: 600, color: DL.ink, lineHeight: 1 }}>{Math.max(0, daysUntil)}</div>
                    <div style={{ fontFamily: 'var(--font-body)', fontSize: 8, color: DL.ink4, textTransform: 'uppercase', letterSpacing: 0.4, marginTop: 1 }}>gün</div>
                  </div>
                  <div style={{ width: 1, alignSelf: 'stretch', background: DL.hl }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 600, color: DL.ink, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{u.payee_name ?? u.category_name ?? '—'}</div>
                    <div style={{ fontFamily: 'var(--font-financial)', fontSize: 9, color: DL.ink4 }}>{u.isRecurring ? 'aylık' : 'tek seferlik'}</div>
                  </div>
                  <DNum value={Math.abs(u.amount / 1000)} size={12} color={DL.ink} dec={false} currencySymbol={reportData.currencySymbol} />
                </div>
              );
            })}
          </div>
        </motion.div>
      )}
      {highlights.length > 0 && (
        <motion.div variants={ledgerItem} style={{ padding: 'var(--ledger-desktop-rail-pad-y) var(--ledger-desktop-rail-pad-x)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
            <Sparkles size={12} color={accent} strokeWidth={1.75} />
            <DLabel color={accent} size={10}>Zeka</DLabel>
          </div>
          {highlights.slice(0, 4).map((h: ReportBriefHighlight, i: number) => (
            <div key={i} style={{ padding: '10px 12px', background: DL.surface, border: `0.5px solid ${DL.hl}`, borderLeft: `2px solid ${accent}`, marginBottom: 6 }}>
              <div style={{ fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 600, color: DL.ink, marginBottom: 3 }}>{h.title}</div>
              {h.description && <div style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: DL.ink3, lineHeight: 1.45 }}>{h.description}</div>}
            </div>
          ))}
        </motion.div>
      )}
    </motion.div>
  );
};

// ─── Main layout ──────────────────────────────────────────────────────────────
interface DesktopLedgerLayoutProps {
  reportData: ReportData;
  reportBrief: ReportBrief | null;
  selectedFlag: string;
  handleFlagChange: (flag: string) => void;
  activeTab: TabId;
  setActiveTab: (tab: TabId) => void;
  selectedDatePreset: string;
  handleDatePreset: (preset: string, customRange?: { start: string; end: string }) => void;
  toggleTheme: (themeId: string) => void;
  theme: string;
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  fontPairingId: FontPairingId;
  setFontPairingId: (fontPairingId: FontPairingId) => void;
  FLAGS: Array<{ value: string; label: string; color: string; icon: string }>;
  isSharedView: boolean;
  onTransactionClick: (categoryId: string, transactionId: string) => void;
  onOpenReportBrief: () => void;
  onOpenBudgetSettings?: () => void;
  onOpenCommandPalette?: () => void;
  onOpenAlerts?: () => void;
  alertCount?: number;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  selectedBudget?: string;
}

export const DesktopLedgerLayout: React.FC<DesktopLedgerLayoutProps> = ({
  reportData, reportBrief, selectedFlag, handleFlagChange, activeTab, setActiveTab,
  selectedDatePreset, handleDatePreset, FLAGS, isSharedView, onTransactionClick,
  theme, themeMode, toggleTheme, setThemeMode,
  fontPairingId, setFontPairingId,
  onOpenReportBrief, onOpenBudgetSettings, onOpenCommandPalette, onOpenAlerts, alertCount = 0,
  onRefresh, isRefreshing, selectedBudget = '',
}) => {
  const accent = 'var(--theme-accent, #176B5B)';

  const [isMissingPayeeOpen, setIsMissingPayeeOpen] = useState(false);
  const [selectedKpi, setSelectedKpi] = useState<LedgerKpiId>('total');
  const [detailCategoryId, setDetailCategoryId] = useState<string | null>(null);
  const { options: heroDateOptions, onSelect: onSelectHeroDate } = useDateOptions(selectedFlag);
  const [resolvedMissingPayeeIds, setResolvedMissingPayeeIds] = useState<Set<string>>(new Set());
  const { missingTransactions, payeeSuggestions } = useMissingPayeeTransactions(reportData, selectedFlag);
  const visibleMissingTransactions = useMemo(
    () => missingTransactions.filter(t => !resolvedMissingPayeeIds.has(t.id)),
    [missingTransactions, resolvedMissingPayeeIds]
  );

  const desktopEffectiveBudget = useEffectiveBudget(selectedFlag);

  const detailCategory = useMemo(
    () => reportData.categories.find(c => c.categoryId === detailCategoryId) ?? null,
    [detailCategoryId, reportData.categories]
  );
  const periodCaption = useMemo(() => {
    const parse = (value: string) => {
      const [year, month, day] = value.split('-').map(Number);
      return new Date(year, month - 1, day);
    };
    const options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' };
    const fmt = (value: string) => parse(value).toLocaleDateString('tr-TR', options);
    return `${fmt(reportData.startDate)} – ${fmt(reportData.endDate)}`;
  }, [reportData.startDate, reportData.endDate]);

  // Same Özet model the mobile tab uses, so both narratives stay in step.
  const ozetModel = useMemo(
    () => buildOzetNarrative({ reportData, reportBrief, effectiveBudget: desktopEffectiveBudget }),
    [reportData, reportBrief, desktopEffectiveBudget]
  );

  const heroBudgetTotal = useMemo(() => {
    if (reportData.startDate.slice(0, 7) !== reportData.endDate.slice(0, 7)) return null;
    const monthlyTarget = desktopEffectiveBudget.hasData && desktopEffectiveBudget.monthlyTotal > 0
      ? desktopEffectiveBudget.monthlyTotal
      : (reportData.budgetOverview?.totalBudgeted ?? 0);
    if (monthlyTarget <= 0) return null;
    const prorated = prorateMonthlyTarget(monthlyTarget, reportData.startDate, reportData.endDate);
    return prorated > 0 ? prorated : null;
  }, [desktopEffectiveBudget, reportData.startDate, reportData.endDate, reportData.budgetOverview]);

  const heroTotalDays = useMemo(() => {
    const start = new Date(reportData.startDate);
    const end = new Date(reportData.endDate);
    return Math.max(1, Math.round((end.getTime() - start.getTime()) / 86400000) + 1);
  }, [reportData.startDate, reportData.endDate]);

  const desktopCategoryTargets = useMemo(() => {
    if (!desktopEffectiveBudget.hasData || Object.keys(desktopEffectiveBudget.categoryTargets).length === 0) {
      return undefined;
    }
    const result: Record<string, number> = {};
    for (const [catId, monthly] of Object.entries(desktopEffectiveBudget.categoryTargets)) {
      if (monthly > 0) {
        result[catId] = prorateMonthlyTarget(monthly, reportData.startDate, reportData.endDate);
      }
    }
    return result;
  }, [desktopEffectiveBudget, reportData.startDate, reportData.endDate]);

  // Each tab's content is a stagger container: the tree remounts on tab
  // switch, so the entrance wave replays per view but not on data refreshes.
  const mainContent = useMemo(() => {
    const contentStagger = ledgerStagger(0.08, 0.15);
    if (activeTab === 'analiz') {
      return (
        <motion.div key="analiz" variants={contentStagger} initial="hidden" animate="show" exit={ledgerViewExit} style={{ padding: 'var(--ledger-desktop-content-pad)' }}>
          <motion.div variants={ledgerItem}><DesktopNabizView reportData={reportData} FLAGS={FLAGS} selectedFlag={selectedFlag} /></motion.div>
        </motion.div>
      );
    }
    if (activeTab === 'plan') {
      return (
        <motion.div key="plan" variants={contentStagger} initial="hidden" animate="show" exit={ledgerViewExit} style={{ padding: 'var(--ledger-desktop-content-pad)' }}>
          <motion.div variants={ledgerItem}><DesktopGelecekView reportData={reportData} /></motion.div>
        </motion.div>
      );
    }
    if (activeTab === 'zeka') {
      return (
        <motion.div key="zeka" variants={contentStagger} initial="hidden" animate="show" exit={ledgerViewExit} style={{ padding: 'var(--ledger-desktop-content-pad)' }}>
          <motion.div variants={ledgerItem}><DesktopAsistanView reportData={reportData} reportBrief={reportBrief} /></motion.div>
        </motion.div>
      );
    }
    if (activeTab === 'rapor') {
      return (
        <motion.div key="rapor" variants={contentStagger} initial="hidden" animate="show" exit={ledgerViewExit} style={{ padding: 'var(--ledger-desktop-content-pad)' }}>
          <DesktopContentColumn>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--ledger-desktop-stack-gap)' }}>
          {!isSharedView ? (
            <>
              {visibleMissingTransactions.length > 0 && (
                <motion.div variants={ledgerItem}>
                  <MissingPayeeCard count={visibleMissingTransactions.length} onOpen={() => setIsMissingPayeeOpen(true)} />
                </motion.div>
              )}
              <motion.div variants={ledgerItem}>
                <LedgerMobileSearchPanel reportData={reportData} disabled={false} onTransactionClick={onTransactionClick} />
              </motion.div>
              <motion.div variants={ledgerItem} style={{ display: 'grid', gridTemplateColumns: '5fr 7fr', gap: 'var(--ledger-desktop-grid-gap)', alignItems: 'start' }}>
                <MobileDonutChartCard categories={reportData.categories} total={reportData.totalSpent} legendCount={6} currencySymbol={reportData.currencySymbol} />
                <MobileTopPayeesCard categories={reportData.categories} limit={8} />
              </motion.div>
              <motion.div variants={ledgerItem}>
                <CategoriesTable reportData={reportData} accent={accent} onTransactionClick={onTransactionClick} categoryTargets={desktopCategoryTargets} onOpenDetail={setDetailCategoryId} />
              </motion.div>
            </>
          ) : (
            <motion.div variants={ledgerItem} className="rounded-2xl border border-black/5 bg-white/70 px-4 py-3 text-sm font-semibold text-gray-500 dark:border-white/10 dark:bg-zinc-900/60 dark:text-gray-400">
              Bu paylaşım özet modundadır. Rapor ve işlem detayları gizlenmiştir.
            </motion.div>
          )}
          </div>
          </DesktopContentColumn>
        </motion.div>
      );
    }
    // ana — plain-language overview
    const narrativeToneColor: Record<string, string> = {
      muted: 'var(--ink-narrative)',
      strong: 'var(--ledger-ink-1)',
      pos: 'var(--ledger-pos)',
      neg: 'var(--ledger-neg)',
    };
    return (
      <motion.div key="ana" variants={contentStagger} initial="hidden" animate="show" exit={ledgerViewExit} style={{ padding: 'var(--ledger-desktop-content-pad)' }}>
      <DesktopContentColumn>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--ledger-desktop-stack-gap)' }}>
        {/* 7/5: editorial narrative beside budget pace + movers, per the prototype. */}
        <motion.div variants={ledgerItem} style={{ display: 'grid', gridTemplateColumns: '7fr 5fr', gap: 'var(--ledger-desktop-grid-gap)', alignItems: 'start' }}>
          <div style={{ background: DL.surface, borderRadius: 'var(--ledger-desktop-card-radius)', padding: 'var(--ledger-desktop-feature-pad-y) var(--ledger-desktop-feature-pad-x)' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
              <div style={{ fontFamily: 'var(--font-title)', fontSize: 44, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.05, color: DL.ink }}>
                {ozetModel.monthShort}<span style={{ color: accent }}>.</span>
              </div>
              <div style={{ textAlign: 'right', fontSize: 12, fontWeight: 500, lineHeight: 1.5, color: DL.ink3 }}>
                {ozetModel.dateTop}<br />{ozetModel.dateBottom}
              </div>
            </div>
            <p style={{ fontFamily: 'var(--font-title)', fontSize: 24, fontWeight: 700, lineHeight: 1.4, letterSpacing: '-0.01em', margin: '16px 0 0 0' }}>
              {ozetModel.narrative.map((segment, index) => (
                <span key={index} style={{ color: narrativeToneColor[segment.tone] }}>{segment.text}</span>
              ))}
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 18px', marginTop: 16 }}>
              {ozetModel.chips.map(chip => (
                <span key={chip.id} style={{ fontSize: 12, fontWeight: 600, color: DL.ink3 }}>{chip.text}</span>
              ))}
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--ledger-desktop-grid-gap)' }}>
            {ozetModel.budgetPace ? <MobileBudgetStatusCard pace={ozetModel.budgetPace} /> : null}
            <div style={{ background: DL.surface, borderRadius: 'var(--ledger-desktop-card-radius)', padding: 'var(--ledger-desktop-rail-pad-y) var(--ledger-desktop-feature-pad-x)' }}>
              <div className="label-caps" style={{ color: DL.ink3, marginBottom: 2 }}>Bu ay öne çıkanlar</div>
              {ozetModel.movers.length === 0 ? (
                <div style={{ fontSize: 13, fontWeight: 600, color: DL.ink3, padding: '6px 0' }}>Geçen aya göre belirgin bir değişim yok.</div>
              ) : ozetModel.movers.map(mover => (
                <div key={mover.categoryId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '6px 0', borderBottom: `1px dotted ${DL.hl}` }}>
                  <span style={{ fontSize: 13, fontWeight: 600, color: DL.ink, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{mover.label}</span>
                  <span style={{ fontFamily: 'var(--font-financial)', fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap', color: mover.direction === 'up' ? DL.neg : DL.pos }}>
                    {mover.pctText ? `${mover.pctText} · ` : ''}{mover.amountText}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Month-vs-previous line and the year-over-year bars. */}
        <motion.div variants={ledgerItem}>
          <MobileComparisonCard reportData={reportData} ytd={ozetModel.ytd} />
        </motion.div>

        {reportData.comparisonData?.length ? (
          <motion.div variants={ledgerItem}>
            <HeroTrendCard
              data={reportData.comparisonData}
              config={reportData.comparisonConfig}
              metric={selectedKpi}
              budgetTotal={heroBudgetTotal}
              totalDays={heroTotalDays}
              startDate={reportData.startDate}
              endDate={reportData.endDate}
              currencySymbol={reportData.currencySymbol || '₺'}
              accent={accent}
              dateOptions={heroDateOptions}
              selectedDatePreset={selectedDatePreset}
              onSelectDate={(id) => onSelectHeroDate(id, handleDatePreset)}
            />
          </motion.div>
        ) : null}
        {!isSharedView && (
          <motion.div variants={ledgerItem}>
            <ReportBriefEntryCard brief={reportBrief} onOpen={onOpenReportBrief} />
          </motion.div>
        )}
        {!isSharedView && (
          <motion.div variants={ledgerItem}>
            <MonthlyIntelligencePanel intelligence={reportData.monthlyIntelligence} selectedFlag={selectedFlag} currencySymbol={reportData.currencySymbol} />
          </motion.div>
        )}
        <motion.div variants={ledgerItem}>
          <DayOfWeekChart reportData={reportData} />
        </motion.div>
      </div>
      </DesktopContentColumn>
      </motion.div>
    );
  }, [activeTab, FLAGS, ozetModel, reportData, reportBrief, onOpenReportBrief, accent, isSharedView, onTransactionClick, desktopCategoryTargets, visibleMissingTransactions.length, selectedKpi, heroBudgetTotal, heroTotalDays, heroDateOptions, onSelectHeroDate, selectedDatePreset, handleDatePreset]);

  return (
    <MotionConfig reducedMotion="user">
    <div
      className="hidden xl:flex"
      style={{ position: 'fixed', inset: 0, zIndex: 10, justifyContent: 'center', background: DL.sunken, fontFamily: 'var(--font-body)' }}
    >
      {/* Centered shell: caps line lengths on wide monitors so charts keep readable proportions */}
      <div className="ledger-desktop-shell" style={{ width: '100%', maxWidth: 'var(--ledger-desktop-shell-max)', display: 'flex', flexDirection: 'column', background: DL.bg, borderLeft: `0.5px solid ${DL.hl2}`, borderRight: `0.5px solid ${DL.hl2}` }}>
        <Topbar accent={accent} theme={theme} themeMode={themeMode} toggleTheme={toggleTheme} setThemeMode={setThemeMode} fontPairingId={fontPairingId} setFontPairingId={setFontPairingId} onOpenBudgetSettings={onOpenBudgetSettings} onOpenCommandPalette={onOpenCommandPalette} onOpenAlerts={onOpenAlerts} alertCount={alertCount} onRefresh={onRefresh} isRefreshing={isRefreshing} />
        <div style={{ flex: 1, display: 'flex', overflow: 'hidden', position: 'relative' }}>
          {!isSharedView && (
            <Sidebar
              accent={accent}
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              selectedFlag={selectedFlag}
              handleFlagChange={handleFlagChange}
              selectedDatePreset={selectedDatePreset}
              handleDatePreset={handleDatePreset}
              FLAGS={FLAGS}
              reportData={reportData}
            />
          )}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <KpiRow
              reportData={reportData}
              accent={accent}
              selectedFlag={selectedFlag}
              selectedDatePreset={selectedDatePreset}
              selectedKpi={activeTab === 'ana' ? selectedKpi : undefined}
              onSelectKpi={activeTab === 'ana' ? setSelectedKpi : undefined}
            />
            {activeTab !== 'ana' && (
              <FilterBar accent={accent} selectedFlag={selectedFlag} selectedDatePreset={selectedDatePreset} handleDatePreset={handleDatePreset} reportData={reportData} />
            )}
            <div style={{ flex: 1, overflowY: 'auto' }}>
              <AnimatePresence mode="wait">{mainContent}</AnimatePresence>
            </div>
          </div>
          {!isSharedView && (
            <RightRail reportData={reportData} accent={accent} reportBrief={reportBrief} onOpenReportBrief={onOpenReportBrief} />
          )}
          <DesktopCategoryDrawer
            category={detailCategory}
            periodCaption={periodCaption}
            targetAmount={detailCategoryId ? desktopCategoryTargets?.[detailCategoryId] : undefined}
            onClose={() => setDetailCategoryId(null)}
          />
        </div>
      </div>
      <MissingPayeeSheet
        isOpen={isMissingPayeeOpen}
        onClose={() => setIsMissingPayeeOpen(false)}
        transactions={visibleMissingTransactions}
        payeeSuggestions={payeeSuggestions}
        budgetId={selectedBudget}
        FLAGS={FLAGS.filter(f => f.value !== '')}
        onResolved={(id) => setResolvedMissingPayeeIds(prev => new Set(prev).add(id))}
      />
    </div>
    </MotionConfig>
  );
};
