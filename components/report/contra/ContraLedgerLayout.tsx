import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Bell,
  CalendarClock,
  ChevronRight,
  FileText,
  House,
  MessageCircle,
  Palette,
  RefreshCw,
  Search,
  Settings,
  Sparkles,
  Star,
  Zap,
} from 'lucide-react';
import { ReportBrief, ReportBriefDriver, ReportData, YNABTransaction } from '../../../types';
import { formatDateRange, getCurrencySymbol } from '../../../utils';
import { useEffectiveBudget } from '../../../hooks/useEffectiveBudget';
import { prorateMonthlyTarget } from '../../../utils/budgets/prorateBudget';
import { MobileDateRangeSheet } from '../mobile/MobileDateRangeSheet';
import { MobileThemeSheet } from '../mobile/MobileThemeSheet';
import { DATE_OPTIONS } from '../mobile/constants';
import { getCategoryIcon } from '../mobile/getCategoryIcon';
import { ReportFlagOption, ReportTabId } from '../mobile/types';
import { ThemeMode } from '../../../utils/themes';
import './contra.css';

type ContraTone = 'yellow' | 'pink' | 'mint' | 'lavender' | 'coral';

const TONES: ContraTone[] = ['yellow', 'pink', 'mint', 'lavender', 'coral'];

const TAB_META: Array<{ id: ReportTabId; label: string; subtitle: string; Icon: typeof House }> = [
  { id: 'ana', label: 'Özet', subtitle: 'Bu ayın resmi', Icon: House },
  { id: 'rapor', label: 'Rapor', subtitle: 'İşlemler ve kategoriler', Icon: FileText },
  { id: 'analiz', label: 'Analiz', subtitle: 'Harcama ritmi', Icon: Activity },
  { id: 'plan', label: 'Plan', subtitle: 'Gelecek ödemeler', Icon: CalendarClock },
  { id: 'zeka', label: 'Zeka', subtitle: 'Sade içgörüler', Icon: Sparkles },
];

const formatNumber = (value: number, decimals = 0): string => value.toLocaleString('tr-TR', {
  minimumFractionDigits: decimals,
  maximumFractionDigits: decimals,
});

const transactionValue = (transaction: YNABTransaction): number => Math.abs(transaction.amount / 1000);

const formatDate = (value: string): string => {
  if (!value) return '—';
  const date = new Date(`${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('tr-TR', { day: '2-digit', month: 'short', year: 'numeric' });
}

const categorySubtitle = (name: string): string => {
  const value = name.toLocaleLowerCase('tr-TR');
  if (value.match(/ev|market|fatura|bakım|kira/)) return 'Market · faturalar · bakım';
  if (value.match(/yemek|içme|restoran|kahve|paket/)) return 'Restoran · kahve · paket';
  if (value.match(/ulaşım|yakıt|taksi|taşıma/)) return 'Yakıt · toplu taşıma';
  if (value.match(/abon|üyelik|yazılım|eğlence/)) return 'Yazılım · eğlence · üyelik';
  return 'Bu kategorideki işlemler';
};

const monthParts = (value: string): { full: string; short: string; year: string } => {
  const date = new Date(`${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return { full: 'DÖNEM', short: 'Dönem', year: '' };
  return {
    full: date.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' }).toUpperCase(),
    short: date.toLocaleDateString('tr-TR', { month: 'long' }),
    year: String(date.getFullYear()),
  };
};

const daysInRange = (start: string, end: string): number => {
  const first = new Date(`${start}T12:00:00`).getTime();
  const last = new Date(`${end}T12:00:00`).getTime();
  if (!Number.isFinite(first) || !Number.isFinite(last)) return 1;
  return Math.max(1, Math.round((last - first) / 86400000) + 1);
};

const daysElapsed = (start: string, end: string): number => {
  const now = new Date();
  const periodEnd = new Date(`${end}T12:00:00`);
  const effectiveEnd = now < periodEnd ? now : periodEnd;
  const first = new Date(`${start}T12:00:00`).getTime();
  if (!Number.isFinite(first)) return 1;
  return Math.max(1, Math.round((effectiveEnd.getTime() - first) / 86400000) + 1);
};

const getTransactionCategory = (transaction: YNABTransaction, fallback = 'Kategorisiz'): string => (
  transaction.category_name || fallback
);

const initials = (value: string): string => value.trim().charAt(0).toLocaleUpperCase('tr-TR') || '—';

const formatSignedMoney = (value: number, symbol: string): string => `${value < 0 ? '−' : '+'}${symbol}${formatNumber(Math.abs(value))}`;

interface ContraLedgerLayoutProps {
  reportData: ReportData;
  reportBrief: ReportBrief | null;
  isSharedView: boolean;
  setStep: (step: number) => void;
  selectedFlag: string;
  handleFlagChange: (flag: string) => void;
  activeTab: ReportTabId;
  setActiveTab: (tab: ReportTabId) => void;
  selectedDatePreset: string;
  handleDatePreset: (preset: string, customRange?: { start: string; end: string }) => void;
  toggleTheme: (themeId: string) => void;
  theme: string;
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  FLAGS: ReportFlagOption[];
  selectedBudget: string;
  onOpenReportBrief: () => void;
  onTransactionClick: (categoryId: string, transactionId: string) => void;
  onOpenBudgetSettings?: () => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

const ContraTopbar: React.FC<{
  reportData: ReportData;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  onOpenThemeSheet: () => void;
  onOpenBudgetSettings?: () => void;
}> = ({ reportData, onRefresh, isRefreshing, onOpenThemeSheet, onOpenBudgetSettings }) => (
  <header className="contra-topbar">
    <div className="contra-brand" aria-label="HarcamaTakip ana sayfa">
      <span className="contra-brand-mark">H</span>
      <span className="contra-brand-name">Harcama<span>Takip</span></span>
    </div>
    <span className="contra-topbar-divider" aria-hidden="true" />
    <div className="contra-workspace">
      <span>AİLE</span>
      <strong>Ev hesabı</strong>
    </div>
    <div className="contra-topbar-spacer" />
    <div className="contra-search" role="search">
      <span aria-hidden="true">⌕</span>
      <span>İşlem, satıcı, kategori…</span>
      <kbd>⌘ K</kbd>
    </div>
    <button
      type="button"
      className="contra-icon-button contra-refresh-button"
      aria-label="Verileri yenile"
      title="Yenile"
      onClick={onRefresh}
      disabled={!onRefresh || isRefreshing}
    >
      <RefreshCw size={15} className={isRefreshing ? 'animate-spin' : undefined} />
    </button>
    <button
      type="button"
      className="contra-icon-button contra-settings-button"
      aria-label="Bütçe ayarları"
      title="Bütçe ayarları"
      onClick={onOpenBudgetSettings}
    >
      <Settings size={15} />
    </button>
    <button type="button" className="contra-icon-button" aria-label="Tema seç" onClick={onOpenThemeSheet}>◐</button>
    <button type="button" className="contra-icon-button" aria-label="Bildirimler">♢</button>
    <div className="contra-avatar" aria-label="Profil">{initials(reportData.currencyCode ? 'B' : 'B')}</div>
  </header>
);

const ContraSidebar: React.FC<{
  activeTab: ReportTabId;
  setActiveTab: (tab: ReportTabId) => void;
  selectedFlag: string;
  handleFlagChange: (flag: string) => void;
  selectedDatePreset: string;
  handleDatePreset: (preset: string, customRange?: { start: string; end: string }) => void;
  FLAGS: ReportFlagOption[];
  reportData: ReportData;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}> = ({ activeTab, setActiveTab, selectedFlag, handleFlagChange, selectedDatePreset, handleDatePreset, FLAGS, reportData, onRefresh, isRefreshing }) => {
  const symbol = reportData.currencySymbol || getCurrencySymbol();
  const categoryTransactions = reportData.categories.flatMap((category) => category.transactions);
  const flagTotal = (flag: ReportFlagOption): number => {
    if (!flag.value) return reportData.totalSpent;
    return categoryTransactions.reduce((total, transaction) => {
      const flagName = (transaction.flag_name || '').toLocaleLowerCase('tr-TR');
      const matches = flag.value === 'fatih'
        ? ['bonus', 'mastercard', 'amex'].some((token) => flagName.includes(token))
        : transaction.flag_color === flag.value;
      return matches ? total + transactionValue(transaction) : total;
    }, 0);
  };
  const periodCaption = formatDateRange(reportData.startDate, reportData.endDate);
  const dates = DATE_OPTIONS.filter((option) => ['thisMonth', 'prevMonth', 'thisYear', 'lastYear'].includes(option.id));

  return (
    <aside className="contra-sidebar">
      <div className="contra-sidebar-title">GÖRÜNÜM</div>
      <nav className="contra-main-nav" aria-label="Ana görünüm">
        {TAB_META.map(({ id, label, subtitle, Icon }) => (
          <button
            key={id}
            type="button"
            className={`contra-nav-item${activeTab === id ? ' is-active' : ''}`}
            onClick={() => setActiveTab(id)}
          >
            <span className="contra-nav-icon"><Icon size={15} strokeWidth={activeTab === id ? 2.2 : 1.6} /></span>
            <span><strong>{label}</strong><small>{subtitle}</small></span>
          </button>
        ))}
      </nav>

      <div className="contra-sidebar-section">
        <div className="contra-sidebar-title">KİŞİLER</div>
        {FLAGS.map((flag) => {
          const selected = selectedFlag === flag.value;
          const dotClass = flag.value === 'orange' ? 'contra-person-dot-baris' : flag.value === 'purple' ? 'contra-person-dot-sengul' : flag.value === 'fatih' ? 'contra-person-dot-fatih' : 'contra-person-dot-all';
          return (
            <button key={flag.value} type="button" className={`contra-person-item${selected ? ' is-selected' : ''}`} onClick={() => handleFlagChange(flag.value)}>
              <span className={`contra-person-dot ${dotClass}`}>{flag.value ? initials(flag.label) : 'T'}</span>
              <span>{flag.label}</span>
              <b>{symbol}{formatNumber(flagTotal(flag) / 1000, 1)}k</b>
            </button>
          );
        })}
      </div>

      <div className="contra-sidebar-section contra-sidebar-date">
        <div className="contra-sidebar-title">TARİH ARALIĞI</div>
        {dates.map((option) => {
          const selected = selectedDatePreset === option.id;
          return (
            <button key={option.id} type="button" className={`contra-date-item${selected ? ' is-selected' : ''}`} onClick={() => handleDatePreset(option.id)}>
              <span>{option.label}</span>
              {selected && <span>{periodCaption}</span>}
            </button>
          );
        })}
      </div>

      <div className="contra-sync-status">
        <span aria-hidden="true" />
        <div>SON SENKRONİZASYON<strong>Bugün, 09:42</strong></div>
        <button type="button" aria-label="Yenile" onClick={onRefresh} disabled={!onRefresh || isRefreshing}>
          <RefreshCw size={13} className={isRefreshing ? 'animate-spin' : undefined} />
        </button>
      </div>
    </aside>
  );
};

const ContraKpiStrip: React.FC<{ reportData: ReportData; selectedFlag: string }> = ({ reportData, selectedFlag }) => {
  const effectiveBudget = useEffectiveBudget(selectedFlag);
  const symbol = reportData.currencySymbol || getCurrencySymbol();
  const totalDays = daysInRange(reportData.startDate, reportData.endDate);
  const passedDays = daysElapsed(reportData.startDate, reportData.endDate);
  const average = reportData.totalSpent / passedDays;
  const forecast = average * totalDays;
  const userBudget = effectiveBudget.hasData && effectiveBudget.monthlyTotal > 0
    ? prorateMonthlyTarget(effectiveBudget.monthlyTotal, reportData.startDate, reportData.endDate)
    : 0;
  const budget = userBudget || reportData.budgetOverview?.totalBudgeted || 0;
  const budgetPct = budget > 0 ? Math.round((reportData.totalSpent / budget) * 100) : null;
  const deltaPct = (() => {
    const points = reportData.comparisonData;
    if (!points?.length) return null;
    const last = [...points].reverse().find((point) => point.current !== null) ?? points[points.length - 1];
    return last.previous > 0 && last.current !== null ? ((last.current - last.previous) / last.previous) * 100 : null;
  })();
  const money = (value: number) => `${symbol}${formatNumber(value)}`;

  const cards = [
    { className: 'contra-kpi-pink', label: 'TOPLAM HARCAMA', value: money(reportData.totalSpent), meta: formatDateRange(reportData.startDate, reportData.endDate), delta: deltaPct === null ? null : `${deltaPct <= 0 ? '▼' : '▲'} ${Math.abs(deltaPct).toFixed(1)}%`, up: deltaPct !== null && deltaPct > 0 },
    { className: 'contra-kpi-mint', label: 'BÜTÇE KULLANIMI', value: budgetPct === null ? '—' : `%${budgetPct}`, meta: budget > 0 ? `${money(budget / 1000)}k aylık hedef` : 'Bütçe tanımlı değil', progress: budgetPct },
    { className: 'contra-kpi-yellow', label: 'GÜNLÜK ORTALAMA', value: money(average), meta: `${passedDays} günün ${Math.min(passedDays, totalDays)}’ü geçti`, delta: deltaPct === null ? null : `${deltaPct > 0 ? '▲' : '▼'} ${Math.abs(deltaPct).toFixed(1)}%`, up: deltaPct !== null && deltaPct > 0 },
    { className: 'contra-kpi-lavender', label: 'DÖNEM SONU TAHMİNİ', value: money(forecast), meta: budget > 0 && forecast <= budget ? 'Bütçe sınırında' : 'mevcut hız', status: true },
  ];

  return (
    <section className="contra-kpi-strip" aria-label="Özet metrikleri">
      {cards.map((card) => (
        <article key={card.label} className={`contra-kpi-card ${card.className}`}>
          <div className="contra-eyebrow">{card.label}</div>
          <div className="contra-kpi-value">{card.value}</div>
          <div className="contra-kpi-meta">
            <span>{card.meta}</span>
            {card.delta && <em className={card.up ? 'is-up' : undefined}>{card.delta}</em>}
            {card.progress !== undefined && card.progress !== null && <span className="contra-mini-progress"><i style={{ width: `${Math.min(100, Math.max(0, card.progress))}%` }} /></span>}
            {card.status && <span className="contra-status-dot" />}
          </div>
        </article>
      ))}
    </section>
  );
};

const ContraChart: React.FC<{ reportData: ReportData }> = ({ reportData }) => {
  const values = useMemo(() => {
    const comparison = reportData.comparisonData?.map((point) => point.current ?? 0).filter((value) => value >= 0).slice(-24) ?? [];
    if (comparison.length > 0) return comparison;
    const buckets = new Map<string, number>();
    reportData.categories.forEach((category) => category.transactions.forEach((transaction) => {
      if (!transaction.date) return;
      buckets.set(transaction.date, (buckets.get(transaction.date) || 0) + transactionValue(transaction));
    }));
    return [...buckets.entries()].sort(([a], [b]) => a.localeCompare(b)).slice(-24).map(([, value]) => value);
  }, [reportData.categories, reportData.comparisonData]);
  const max = Math.max(1, ...values);
  const month = monthParts(reportData.startDate).short.slice(0, 3);
  const totalDays = daysInRange(reportData.startDate, reportData.endDate);
  const xLabels = [1, Math.max(2, Math.round(totalDays * 0.27)), Math.max(3, Math.round(totalDays * 0.5)), Math.max(4, Math.round(totalDays * 0.73)), totalDays].map((day) => `${day} ${month}`);
  const symbol = reportData.currencySymbol || getCurrencySymbol();

  return (
    <article className="contra-mock-card contra-chart-card">
      <div className="contra-card-header">
        <div><div className="contra-section-kicker">DÖNEM KARŞILAŞTIRMASI</div><h2>Harcama ritmi</h2></div>
        <div className="contra-segmented"><button type="button" className="is-selected">Bu ay</button><button type="button">Geçen ay</button></div>
      </div>
      <div className="contra-chart-area">
        <div className="contra-y-labels"><span>{symbol}20k</span><span>{symbol}10k</span><span>{symbol}0</span></div>
        <div className="contra-chart-grid-lines"><i /><i /><i /></div>
        <div className="contra-chart-bars" aria-label="Aylık harcama çubukları">
          {values.length > 0 ? values.map((value, index) => <span key={`${index}-${value}`} className={index === values.length - 1 ? 'is-today' : undefined} style={{ height: `${Math.max(8, (value / max) * 88)}%` }} />) : Array.from({ length: 24 }, (_, index) => <span key={index} style={{ height: `${24 + ((index * 17) % 64)}%` }} />)}
        </div>
        <div className="contra-x-labels">{xLabels.map((label) => <span key={label}>{label}</span>)}</div>
      </div>
      <div className="contra-chart-legend"><span><i className="contra-legend-dot" />Bu ay</span><span><i className="contra-legend-line" />Geçen ay</span><strong>{symbol}{formatNumber(reportData.totalSpent)}</strong></div>
    </article>
  );
};

const ContraPaceCard: React.FC<{ reportData: ReportData; selectedFlag: string }> = ({ reportData, selectedFlag }) => {
  const effectiveBudget = useEffectiveBudget(selectedFlag);
  const symbol = reportData.currencySymbol || getCurrencySymbol();
  const userBudget = effectiveBudget.hasData && effectiveBudget.monthlyTotal > 0
    ? prorateMonthlyTarget(effectiveBudget.monthlyTotal, reportData.startDate, reportData.endDate)
    : 0;
  const budget = userBudget || reportData.budgetOverview?.totalBudgeted || 0;
  const pct = budget > 0 ? Math.min(100, (reportData.totalSpent / budget) * 100) : 0;
  const remaining = Math.max(0, budget - reportData.totalSpent);
  const average = reportData.totalSpent / daysElapsed(reportData.startDate, reportData.endDate);

  return (
    <article className="contra-mock-card contra-pace-card">
      <div className="contra-section-kicker">BÜTÇE TEMPOSU</div>
      <h2>{budget > 0 ? <>Ayın kalanında<br /><strong>{symbol}{formatNumber(remaining)}</strong> var.</> : <>Bu dönem için<br /><strong>bütçe yok.</strong></>}</h2>
      <div className="contra-pace-meter"><i style={{ width: `${pct}%` }} /><span>{budget > 0 ? `${Math.round(pct)}%` : '—'}</span></div>
      <div className="contra-pace-labels"><span>Harcanan<b>{symbol}{formatNumber(reportData.totalSpent)}</b></span><span>Hedef<b>{budget > 0 ? `${symbol}${formatNumber(budget)}` : '—'}</b></span></div>
      <div className="contra-pace-note"><span>✓</span><p>{budget > 0 ? <>Günlük temponuz hedefin<br /><strong>{symbol}{formatNumber(Math.max(0, budget / daysInRange(reportData.startDate, reportData.endDate) - average))} altında.</strong></> : 'Bütçe ekleyerek temponuzu izleyin.'}</p></div>
    </article>
  );
};

const ContraCategoriesCard: React.FC<{ reportData: ReportData; onOpenReport: () => void; onTransactionClick: (categoryId: string, transactionId: string) => void }> = ({ reportData, onOpenReport, onTransactionClick }) => {
  const categories = reportData.categories.slice(0, 4);
  const max = Math.max(1, ...categories.map((category) => category.totalAmount));
  const symbol = reportData.currencySymbol || getCurrencySymbol();
  return (
    <article className="contra-mock-card contra-category-card">
      <div className="contra-card-header"><div><div className="contra-section-kicker">DAĞILIM</div><h2>Kategoriler</h2></div><button type="button" className="contra-text-link" onClick={onOpenReport}>Tümünü gör →</button></div>
      <div className="contra-category-list">
        {categories.map((category, index) => {
          const Icon = getCategoryIcon(category.categoryName);
          const percentage = reportData.totalSpent > 0 ? (category.totalAmount / reportData.totalSpent) * 100 : 0;
          const transaction = category.transactions[0];
          const tone = TONES[index % TONES.length];
          return (
            <button key={category.categoryId} type="button" className="contra-category-row" onClick={() => transaction ? onTransactionClick(category.categoryId, transaction.id) : onOpenReport}>
              <span className={`contra-category-icon contra-color-${tone}`}><Icon size={15} strokeWidth={1.7} /></span>
              <span className="contra-category-name"><strong>{category.categoryName}</strong><small>{categorySubtitle(category.categoryName)}</small></span>
              <span className="contra-category-amount"><b>{symbol}{formatNumber(category.totalAmount)}</b><span>{percentage.toFixed(1).replace('.', ',')}%</span></span>
              <span className="contra-category-bar"><i className={`contra-bar-${tone}`} style={{ width: `${Math.min(100, (category.totalAmount / max) * 100)}%` }} /></span>
            </button>
          );
        })}
      </div>
    </article>
  );
};

const ContraMoversCard: React.FC<{ reportData: ReportData; reportBrief: ReportBrief | null }> = ({ reportData, reportBrief }) => {
  const drivers = useMemo(() => {
    const candidates: ReportBriefDriver[] = [
      ...(reportBrief?.fixedMonthlyComparison.topMovers || []),
      ...(reportBrief?.growthDrivers || []),
    ];
    const fallbackDrivers: ReportBriefDriver[] = Object.entries(reportData.categoryTrends || {}).flatMap(([categoryId, trend]) => {
      const category = reportData.categories.find((item) => item.categoryId === categoryId);
      if (!category) return [];
      const amountDelta = category.totalAmount - trend.previousAmount;
      return [{
        id: categoryId,
        label: category.categoryName,
        scope: 'category' as const,
        amountDelta,
        currentAmount: category.totalAmount,
        previousAmount: trend.previousAmount,
        direction: amountDelta < 0 ? 'down' as const : 'up' as const,
        reason: amountDelta < 0 ? 'Yakıt harcaması geriledi' : amountDelta === 0 ? 'Geçen ayla aynı seviyede' : 'Geçen aya göre daha hareketli',
      }];
    }).sort((left, right) => Math.abs(right.amountDelta) - Math.abs(left.amountDelta));
    const orderedFallbackDrivers = [
      ...fallbackDrivers.filter((driver) => driver.amountDelta > 0).slice(0, 1),
      ...fallbackDrivers.filter((driver) => driver.amountDelta < 0).slice(0, 1),
      ...fallbackDrivers.filter((driver) => driver.amountDelta === 0).slice(0, 1),
      ...fallbackDrivers,
    ];
    const seen = new Set<string>();
    return [...candidates, ...orderedFallbackDrivers].filter((driver) => {
      if (seen.has(driver.id)) return false;
      seen.add(driver.id);
      return true;
    }).slice(0, 3);
  }, [reportBrief, reportData.categories, reportData.categoryTrends]);

  return (
    <article className="contra-mock-card contra-movers-card">
      <div className="contra-section-kicker">BU AY ÖNE ÇIKANLAR</div>
      <h2>Nerede değişti?</h2>
      {drivers.length > 0 ? drivers.map((driver) => {
        const down = driver.direction === 'down';
        const flat = driver.amountDelta === 0;
        return <div key={driver.id} className="contra-mover-row"><span className={`contra-mover-tag ${flat ? 'contra-tag-flat' : down ? 'contra-tag-down' : 'contra-tag-up'}`}>{flat ? 'SABİT' : down ? 'AZALDI' : 'ARTTI'}</span><div><strong>{driver.label}</strong><small>{driver.reason || (down ? 'Geçen aya göre daha sakin' : 'Geçen aya göre daha hareketli')}</small></div><b className={flat ? undefined : down ? 'contra-positive' : 'contra-negative'}>{flat ? `${reportData.currencySymbol || getCurrencySymbol()}0` : formatSignedMoney(driver.amountDelta, reportData.currencySymbol || getCurrencySymbol())}</b></div>;
      }) : (
        <div className="contra-mover-row"><span className="contra-mover-tag contra-tag-flat">SABİT</span><div><strong>Henüz karşılaştırma yok</strong><small>Önceki dönem verisi geldiğinde burada görünür.</small></div><b>—</b></div>
      )}
      <div className="contra-movers-footer">En büyük fark <strong>{drivers[0]?.label || 'karşılaştırma'}</strong> kategorisinde.</div>
    </article>
  );
};

const ContraOverview: React.FC<{
  reportData: ReportData;
  reportBrief: ReportBrief | null;
  selectedFlag: string;
  onOpenReportBrief: () => void;
  onOpenReport: () => void;
  onTransactionClick: (categoryId: string, transactionId: string) => void;
}> = ({ reportData, reportBrief, selectedFlag, onOpenReportBrief, onOpenReport, onTransactionClick }) => {
  const month = monthParts(reportData.startDate);
  const periodDays = daysInRange(reportData.startDate, reportData.endDate);
  const average = reportData.totalSpent / daysElapsed(reportData.startDate, reportData.endDate);
  const symbol = reportData.currencySymbol || getCurrencySymbol();
  return (
    <div className="contra-screen-view">
      <section className="contra-screen-heading">
        <div><div className="contra-section-kicker">{month.full}</div><h1>{month.short}<span>.</span></h1><p>Bu ay harcamalar biraz daha sakin ilerliyor.</p></div>
        <button type="button" className="contra-outline-button" onClick={onOpenReportBrief}>Raporu paylaş <ArrowUpRight size={14} /></button>
      </section>
      <section className="contra-overview-grid">
        <ContraChart reportData={reportData} />
        <ContraPaceCard reportData={reportData} selectedFlag={selectedFlag} />
      </section>
      <section className="contra-lower-grid">
        <ContraCategoriesCard reportData={reportData} onOpenReport={onOpenReport} onTransactionClick={onTransactionClick} />
        <ContraMoversCard reportData={reportData} reportBrief={reportBrief} />
      </section>
      <span className="sr-only">{symbol}{formatNumber(average)} günlük ortalama, {periodDays} günlük dönem</span>
    </div>
  );
};

const ContraTransactions: React.FC<{ reportData: ReportData; onOpenAnalysis: () => void }> = ({ reportData, onOpenAnalysis }) => {
  const symbol = reportData.currencySymbol || getCurrencySymbol();
  const categories = new Map(reportData.categories.map((category) => [category.categoryName, category]));
  const transactions = reportData.categories.flatMap((category) => category.transactions.map((transaction) => ({ transaction, category }))).sort((a, b) => b.transaction.date.localeCompare(a.transaction.date));
  const rows = transactions.slice(0, 6);
  const selected = rows[0];
  const detail = selected?.transaction;
  const detailCategory = selected?.category;
  return (
    <div className="contra-screen-view">
      <section className="contra-screen-heading">
        <div><div className="contra-section-kicker">RAPOR · {formatDateRange(reportData.startDate, reportData.endDate).toUpperCase()}</div><h1>Harcama<span>.</span></h1><p>İşlemler, kategoriler ve satıcılar tek yerde.</p></div>
        <button type="button" className="contra-dark-button">CSV dışa aktar <span>↓</span></button>
      </section>
      <div className="contra-filter-row"><div className="contra-filter-search"><span>⌕</span><span>İşlem veya satıcı ara…</span><kbd>/</kbd></div><button type="button" className="contra-filter-chip is-selected">Tüm kategoriler <span>⌄</span></button><button type="button" className="contra-filter-chip">Tüm kişiler <span>⌄</span></button><button type="button" className="contra-filter-chip">{formatDateRange(reportData.startDate, reportData.endDate)} <span>⌄</span></button></div>
      <section className="contra-report-grid">
        <article className="contra-mock-card contra-table-card">
          <div className="contra-table-header"><div><div className="contra-section-kicker">{transactions.length} İŞLEM</div><h2>Son hareketler</h2></div><span className="contra-table-total">{symbol}{formatNumber(reportData.totalSpent)}</span></div>
          <div className="contra-transaction-head"><span>İŞLEM</span><span>KATEGORİ</span><span>TARİH</span><span>TUTAR</span></div>
          <div className="contra-transaction-table">
            {rows.length > 0 ? rows.map(({ transaction, category }) => <div className="contra-transaction-row" key={transaction.id}><span className="contra-transaction-main"><i className={`contra-merchant-logo contra-color-${TONES[category ? reportData.categories.indexOf(category) % TONES.length : 0]}`}>{initials(transaction.payee_name || category.categoryName)}</i><span><strong>{transaction.payee_name || 'Bilinmeyen'}</strong><small>{transaction.memo || category.categoryName}</small></span></span><span><em className={`contra-category-pill contra-color-${TONES[reportData.categories.indexOf(category) % TONES.length]}`}>{category.categoryName}</em></span><span className="contra-transaction-date">{formatDate(transaction.date)}</span><b className="contra-transaction-amount">−{symbol}{formatNumber(transactionValue(transaction), 2)}</b></div>) : <div className="contra-transaction-row"><span>İşlem bulunamadı.</span></div>}
          </div>
          <div className="contra-pagination"><span>1–{rows.length} / {transactions.length} işlem</span><span><button type="button">←</button><button type="button" className="is-active">1</button><button type="button">2</button><button type="button">→</button></span></div>
        </article>
        <aside className="contra-detail-column">
          {detail && detailCategory ? <article className="contra-mock-card contra-detail-card"><div className="contra-detail-top"><span className="contra-section-kicker">SEÇİLİ İŞLEM</span><button type="button" aria-label="Kapat">×</button></div><i className="contra-merchant-logo contra-detail-merchant-logo contra-color-yellow">{initials(detail.payee_name || detailCategory.categoryName)}</i><h2>{detail.payee_name || 'Bilinmeyen'}</h2><p className="contra-detail-description">{detail.memo || detailCategory.categoryName}</p><div className="contra-detail-amount">−{symbol}{formatNumber(transactionValue(detail), 2)}</div><div className="contra-detail-meta"><span>Kategori<strong>{detailCategory.categoryName}</strong></span><span>Tarih<strong>{formatDate(detail.date)}</strong></span><span>Kişi<strong>{detail.flag_name || 'Tümü'}</strong></span><span>Hesap<strong>{detail.account_name || 'Ortak hesap'}</strong></span></div><button type="button" className="contra-outline-button contra-full-width">İşlemi düzenle <ArrowRight size={14} /></button></article> : null}
          {detailCategory ? <article className="contra-mock-card contra-mini-summary"><div className="contra-section-kicker">KATEGORİ ÖZETİ</div><h2>{detailCategory.categoryName}</h2><div className="contra-mini-summary-amount">{symbol}{formatNumber(detailCategory.totalAmount)}</div><div className="contra-mini-line"><span style={{ width: '81%' }} /></div><p>Bütçenin %81'i kullanıldı.</p><button type="button" className="contra-text-link" onClick={onOpenAnalysis}>Analizi aç →</button></article> : <article className="contra-mock-card contra-mini-summary"><div className="contra-section-kicker">KATEGORİ ÖZETİ</div><h2>Henüz veri yok</h2></article>}
        </aside>
      </section>
      {categories.size === 0 && <span className="sr-only">Kategori verisi yok</span>}
    </div>
  );
};

const ContraAnalysis: React.FC<{ reportData: ReportData; onOpenBrief: () => void }> = ({ reportData, onOpenBrief }) => {
  const symbol = reportData.currencySymbol || getCurrencySymbol();
  const dayValues = reportData.dayOfWeekStats?.length === 7 ? reportData.dayOfWeekStats : [0, 0, 0, 0, 0, 0, 0];
  const maxDay = Math.max(1, ...dayValues);
  const days = ['Pts', 'Sal', 'Çar', 'Per', 'Cum', 'Cts', 'Paz'];
  const average = dayValues.reduce((sum, value) => sum + value, 0) / Math.max(1, dayValues.filter(Boolean).length || 1);
  const categoryTotal = reportData.totalSpent || 1;
  const topPayees = useMemo(() => {
    const payees = new Map<string, { total: number; count: number; category: string }>();
    reportData.categories.forEach((category) => category.transactions.forEach((transaction) => {
      const key = transaction.payee_name || 'Bilinmeyen';
      const current = payees.get(key) || { total: 0, count: 0, category: category.categoryName };
      current.total += transactionValue(transaction);
      current.count += 1;
      payees.set(key, current);
    }));
    return [...payees.entries()].sort(([, left], [, right]) => right.total - left.total).slice(0, 4);
  }, [reportData.categories]);

  return (
    <div className="contra-screen-view">
      <section className="contra-screen-heading"><div><div className="contra-section-kicker">ANALİZ · {monthParts(reportData.startDate).full}</div><h1>Nabız<span>.</span></h1><p>Harcamalarınızın ritmi ve tekrar eden desenleri.</p></div><button type="button" className="contra-outline-button">Tarih aralığı <span>⌄</span></button></section>
      <section className="contra-analysis-grid"><article className="contra-mock-card contra-rhythm-card"><div className="contra-card-header"><div><div className="contra-section-kicker">GÜNLÜK HARCAMA</div><h2>Ritim</h2></div><span className="contra-table-total">Ort. <strong>{symbol}{formatNumber(average)}</strong>/gün</span></div><div className="contra-rhythm-chart"><div className="contra-rhythm-axis"><span>{symbol}3k</span><span>{symbol}2k</span><span>{symbol}1k</span><span>{symbol}0</span></div><div className="contra-rhythm-bars">{days.map((day, index) => <span key={day} className={index === dayValues.indexOf(Math.max(...dayValues)) ? 'is-highlight' : undefined} style={{ height: `${Math.max(10, (dayValues[index] / maxDay) * 90)}%` }}><i>{day}</i></span>)}</div></div><div className="contra-chart-footnote"><i className="contra-legend-dot" /><span>{dayValues.some(Boolean) ? 'Harcama ritminizin en yoğun günü yukarıda işaretlendi.' : 'Günlük ritim karşılaştırması için daha fazla veri gerekiyor.'}</span></div></article><article className="contra-mock-card contra-insight-card"><div className="contra-section-kicker contra-accent-kicker">ZEKA</div><h2>Bir desen<br />oluşuyor.</h2><p>{reportData.monthlyIntelligence?.narrative?.keyTakeaway || reportBriefFallback(reportData)}</p><div className="contra-insight-stat"><span>Günlük ortalama</span><strong>{symbol}{formatNumber(average)}</strong></div><button type="button" className="contra-dark-button contra-full-width" onClick={onOpenBrief}>Önerileri gör <ArrowRight size={14} /></button></article></section>
      <section className="contra-analysis-lower"><article className="contra-mock-card contra-mix-card"><div className="contra-card-header"><div><div className="contra-section-kicker">KATEGORİ PAYI</div><h2>Para nereye gidiyor?</h2></div><span className="contra-table-total">{symbol}{formatNumber(reportData.totalSpent)}</span></div><div className="contra-mix-list">{reportData.categories.slice(0, 5).map((category, index) => { const tone = TONES[index % TONES.length]; const percentage = (category.totalAmount / categoryTotal) * 100; return <div className="contra-mix-row" key={category.categoryId}><span className="contra-mix-name"><i className={`contra-mix-dot contra-bar-${tone}`} />{category.categoryName}</span><div className="contra-mix-track"><i className={`contra-bar-${tone}`} style={{ width: `${Math.min(100, percentage * 2.6)}%` }} /></div><b>{percentage.toFixed(1).replace('.', ',')}%</b></div>; })}</div></article><article className="contra-mock-card contra-merchants-card"><div className="contra-section-kicker">EN ÇOK HARCANAN SATICILAR</div><h2>İlk 5</h2>{topPayees.length > 0 ? topPayees.map(([payee, data], index) => <div className="contra-merchant-row" key={payee}><i className={`contra-merchant-logo contra-color-${TONES[index % TONES.length]}`}>{initials(payee)}</i><span><strong>{payee}</strong><small>{data.category} · {data.count} işlem</small></span><b>{symbol}{formatNumber(data.total)}</b></div>) : <p className="contra-detail-description">Satıcı dağılımı için işlem verisi yok.</p>}</article></section>
    </div>
  );
};

const reportBriefFallback = (reportData: ReportData): string => {
  const top = reportData.categories[0];
  return top ? `${top.categoryName} kategorisi bu dönemde toplam harcamanın en büyük payını oluşturuyor.` : 'Harcama verileri oluştukça anlamlı desenleri burada göreceksiniz.';
};

const ContraPlanOrAssistant: React.FC<{ reportData: ReportData; activeTab: 'plan' | 'zeka'; onOpenBrief: () => void }> = ({ reportData, activeTab, onOpenBrief }) => {
  const isPlan = activeTab === 'plan';
  const symbol = reportData.currencySymbol || getCurrencySymbol();
  const upcoming = reportData.upcomingScheduled || [];
  return (
    <div className="contra-screen-view"><section className="contra-screen-heading"><div><div className="contra-section-kicker">{isPlan ? 'PLAN' : 'ZEKA'}</div><h1>{isPlan ? 'Sırada' : 'Açıkla'}<span>.</span></h1><p>{isPlan ? 'Önümüzdeki ödemeleri tek bakışta takip edin.' : 'Harcama desenlerini sade bir dille okuyun.'}</p></div><button type="button" className="contra-outline-button" onClick={onOpenBrief}>{isPlan ? 'Tüm ödemeleri gör' : 'Raporu aç'} <ArrowRight size={14} /></button></section><article className="contra-mock-card contra-placeholder-card">{isPlan ? <><div className="contra-section-kicker">ÖNÜMÜZDEKİ 30 GÜN</div><h2>{upcoming.length > 0 ? `${upcoming.length} planlı ödeme` : 'Planlı ödeme yok'}</h2>{upcoming.slice(0, 6).map((item) => <div className="contra-upcoming-row" key={item.id}><b>•</b><div><strong>{item.payee_name || item.category_name || 'Planlı ödeme'}</strong><small>{formatDate(item.date)}</small></div><em>{symbol}{formatNumber(Math.abs(item.amount / 1000))}</em></div>)}</> : <><div className="contra-section-kicker contra-accent-kicker">ZEKA</div><h2>Bu ayın özeti hazır.</h2><p className="contra-detail-description">{reportData.monthlyIntelligence?.narrative?.executiveSummary || reportBriefFallback(reportData)}</p><button type="button" className="contra-dark-button" onClick={onOpenBrief}>Raporu aç <ArrowRight size={14} /></button></>}</article></div>
  );
};

const ContraRightRail: React.FC<{ reportData: ReportData; reportBrief: ReportBrief | null; onOpenBrief: () => void }> = ({ reportData, reportBrief, onOpenBrief }) => {
  const symbol = reportData.currencySymbol || getCurrencySymbol();
  const upcoming = reportData.upcomingScheduled || [];
  const total = upcoming.reduce((sum, item) => sum + Math.abs(item.amount / 1000), 0);
  const highlights = reportBrief?.positiveHighlights?.length ? reportBrief.positiveHighlights : Object.entries(reportData.categoryTrends || {}).flatMap(([categoryId, trend]) => {
    const category = reportData.categories.find((item) => item.categoryId === categoryId);
    if (!category) return [];
    const percentage = Math.round(Math.abs(trend.changePercentage));
    return [{
      id: categoryId,
      tone: trend.changePercentage < 0 ? 'success' as const : 'info' as const,
      title: trend.changePercentage < 0 ? `${category.categoryName} daha sakin` : `${category.categoryName} bütçesi hızlandı`,
      description: trend.changePercentage < 0 ? `Geçen döneme göre %${percentage} daha az.` : `Geçen döneme göre %${percentage} daha fazla.`,
    }];
  }).slice(0, 3);
  return (
    <aside className="contra-right-rail">
      <section className="contra-rail-section"><div className="contra-rail-heading"><div><div className="contra-section-kicker">PLAN</div><h2>Önümüzdeki 30 gün</h2></div><span>{upcoming.length} ödeme</span></div><div className="contra-rail-total">{symbol}{formatNumber(total)}</div><div className="contra-upcoming-list">{upcoming.slice(0, 3).map((item) => { const days = Math.max(0, Math.ceil((new Date(`${item.date}T12:00:00`).getTime() - Date.now()) / 86400000)); return <div className="contra-upcoming-row" key={item.id}><b>{String(days).padStart(2, '0')}<span>gün</span></b><div><strong>{item.payee_name || item.category_name || 'Planlı ödeme'}</strong><small>{item.isRecurring ? 'Aylık abonelik' : 'Tahmini ödeme'}</small></div><em>{symbol}{formatNumber(Math.abs(item.amount / 1000))}</em></div>; })}</div><button type="button" className="contra-rail-action">Tüm ödemeleri gör <span>→</span></button></section>
      <section className="contra-rail-section contra-rail-insights"><div className="contra-section-kicker contra-accent-kicker"><Sparkles size={12} /> ZEKA</div><div className="contra-rail-heading"><h2>Bu ayın notları</h2><span>{String(highlights.length).padStart(2, '0')}</span></div>{highlights.slice(0, 3).map((highlight, index) => <div className="contra-rail-insight" key={highlight.id || index}><span className="contra-insight-label">{highlight.tone === 'success' ? 'KAZANÇ' : index === 0 ? 'DİKKAT' : 'TAHMİN'}</span><strong>{highlight.title}</strong><p>{highlight.description}</p></div>)}{highlights.length === 0 && <div className="contra-rail-insight"><span className="contra-insight-label">TAHMİN</span><strong>Bu ayın notları hazırlanıyor.</strong><p>Karşılaştırma verileri geldikçe içgörüler burada görünecek.</p></div>}<button type="button" className="contra-rail-ask" onClick={onOpenBrief}><span>✧</span> Harcamalarınız hakkında sorun… <b>→</b></button></section>
    </aside>
  );
};

const ContraMobileNav: React.FC<{ activeTab: ReportTabId; setActiveTab: (tab: ReportTabId) => void; isSharedView: boolean }> = ({ activeTab, setActiveTab, isSharedView }) => {
  if (isSharedView) return null;
  return <nav className="contra-mobile-nav" aria-label="Rapor bölümleri">{TAB_META.map(({ id, label, Icon }) => <button key={id} type="button" className={activeTab === id ? 'is-active' : undefined} onClick={() => { setActiveTab(id); window.scrollTo({ top: 0, behavior: 'smooth' }); }}><span><Icon size={17} strokeWidth={activeTab === id ? 2.4 : 1.8} /></span><small>{label}</small></button>)}</nav>;
};

export const ContraLedgerLayout: React.FC<ContraLedgerLayoutProps> = ({
  reportData,
  reportBrief,
  isSharedView,
  setStep,
  selectedFlag,
  handleFlagChange,
  activeTab,
  setActiveTab,
  selectedDatePreset,
  handleDatePreset,
  toggleTheme,
  theme,
  themeMode,
  setThemeMode,
  FLAGS,
  selectedBudget,
  onOpenReportBrief,
  onTransactionClick,
  onOpenBudgetSettings,
  onRefresh,
  isRefreshing,
}) => {
  const [isThemeSheetOpen, setIsThemeSheetOpen] = useState(false);
  const [isDateSheetOpen, setIsDateSheetOpen] = useState(false);
  const view = activeTab === 'rapor' ? 'rapor' : activeTab === 'analiz' ? 'analiz' : activeTab === 'plan' || activeTab === 'zeka' ? activeTab : 'ana';
  const activeDateOption = DATE_OPTIONS.find((option) => option.id === selectedDatePreset) || DATE_OPTIONS[0];

  return (
    <div className={`contra-root${isSharedView ? ' is-shared' : ''}`} data-contra-view={view}>
      <div className="contra-frame">
        <ContraTopbar reportData={reportData} onRefresh={onRefresh} isRefreshing={isRefreshing} onOpenThemeSheet={() => setIsThemeSheetOpen(true)} onOpenBudgetSettings={onOpenBudgetSettings} />
        <div className="contra-app-body">
          {!isSharedView && <ContraSidebar activeTab={activeTab} setActiveTab={setActiveTab} selectedFlag={selectedFlag} handleFlagChange={handleFlagChange} selectedDatePreset={selectedDatePreset} handleDatePreset={handleDatePreset} FLAGS={FLAGS} reportData={reportData} onRefresh={onRefresh} isRefreshing={isRefreshing} />}
          <div className="contra-main-column">
            <ContraKpiStrip reportData={reportData} selectedFlag={selectedFlag} />
            {view === 'ana' && <ContraOverview reportData={reportData} reportBrief={reportBrief} selectedFlag={selectedFlag} onOpenReportBrief={onOpenReportBrief} onOpenReport={() => setActiveTab('rapor')} onTransactionClick={onTransactionClick} />}
            {view === 'rapor' && <ContraTransactions reportData={reportData} onOpenAnalysis={() => setActiveTab('analiz')} />}
            {view === 'analiz' && <ContraAnalysis reportData={reportData} onOpenBrief={onOpenReportBrief} />}
            {(view === 'plan' || view === 'zeka') && <ContraPlanOrAssistant reportData={reportData} activeTab={view} onOpenBrief={onOpenReportBrief} />}
          </div>
          {!isSharedView && <ContraRightRail reportData={reportData} reportBrief={reportBrief} onOpenBrief={onOpenReportBrief} />}
        </div>
      </div>
      <ContraMobileNav activeTab={activeTab} setActiveTab={setActiveTab} isSharedView={isSharedView} />
      <MobileThemeSheet isOpen={isThemeSheetOpen} onClose={() => setIsThemeSheetOpen(false)} theme={theme} themeMode={themeMode} toggleTheme={toggleTheme} setThemeMode={setThemeMode} />
      <MobileDateRangeSheet isOpen={isDateSheetOpen} onClose={() => setIsDateSheetOpen(false)} selectedFlag={selectedFlag} selectedDatePreset={selectedDatePreset} handleDatePreset={handleDatePreset} startDate={reportData.startDate} endDate={reportData.endDate} />
      <button type="button" className="sr-only" onClick={() => { setStep(2); setIsDateSheetOpen(false); }} aria-label="Rapor seçimine dön">Rapor seçimine dön</button>
      <button type="button" className="sr-only" onClick={() => setIsDateSheetOpen(true)} aria-label={`Tarih aralığı: ${activeDateOption.label}`}>{activeDateOption.label}</button>
      <span className="sr-only">{selectedBudget}</span>
    </div>
  );
};
