import React, { useMemo } from 'react';
import { ArrowRight, CalendarDays } from 'lucide-react';
import { ReportBrief, ReportData } from '../../../types';
import { buildOzetNarrative } from '../../../utils/summaryInsights';
import { useEffectiveBudget } from '../../../hooks/useEffectiveBudget';
import { MobileBudgetStatusCard } from './MobileBudgetStatusCard';
import { MobileComparisonCard } from './MobileComparisonCard';
import { ReportTabId } from './types';

interface MobileSummaryInsightsTabProps {
  reportData: ReportData;
  reportBrief: ReportBrief | null;
  selectedFlag: string;
  setActiveTab: (tab: ReportTabId) => void;
}

const formatSummaryMoney = (value: number, symbol: string) =>
  `${symbol}${Math.round(value).toLocaleString('tr-TR', { maximumFractionDigits: 0 })}`;

const formatPeriodLabel = (startDate: string, endDate: string) => {
  const parse = (value: string) => {
    const [year, month, day] = value.split('-').map(Number);
    return new Date(year, (month || 1) - 1, day || 1);
  };
  const start = parse(startDate);
  const end = parse(endDate);
  const startMonth = start.toLocaleDateString('tr-TR', { month: 'long' });
  const endMonth = end.toLocaleDateString('tr-TR', { month: 'long' });
  const startYear = start.getFullYear();
  const endYear = end.getFullYear();
  if (startYear === endYear && start.getMonth() === end.getMonth()) {
    return `${start.getDate()}–${end.getDate()} ${endMonth} ${endYear}`;
  }
  return `${start.getDate()} ${startMonth} ${startYear} – ${end.getDate()} ${endMonth} ${endYear}`;
};

export const MobileSummaryInsightsTab: React.FC<MobileSummaryInsightsTabProps> = ({
  reportData,
  reportBrief,
  selectedFlag,
  setActiveTab,
}) => {
  const effectiveBudget = useEffectiveBudget(selectedFlag);
  const model = useMemo(
    () => buildOzetNarrative({ reportData, reportBrief, effectiveBudget }),
    [reportBrief, reportData, effectiveBudget]
  );
  const symbol = reportData.currencySymbol || '₺';
  const categorizedInflow = reportData.categorizedInflow ?? reportData.totalRefund ?? 0;
  const unclassifiedInflow = reportData.unclassifiedInflow ?? 0;
  const periodLabel = formatPeriodLabel(reportData.startDate, reportData.endDate);
  const monthlyComparison = reportBrief?.fixedMonthlyComparison;
  const selectedRangeComparison = reportBrief?.selectedRangeSummary;
  const now = new Date();
  const isCurrentMonthToDate = (() => {
    const [startYear, startMonth, startDay] = reportData.startDate.split('-').map(Number);
    const [endYear, endMonth, endDay] = reportData.endDate.split('-').map(Number);
    return startYear === now.getFullYear()
      && startMonth === now.getMonth() + 1
      && startDay === 1
      && endYear === now.getFullYear()
      && endMonth === now.getMonth() + 1
      && endDay === now.getDate();
  })();
  const comparisonDelta = isCurrentMonthToDate
    ? monthlyComparison?.deltaAmount ?? null
    : selectedRangeComparison?.comparisonAmount ?? null;
  const comparisonPct = isCurrentMonthToDate
    ? monthlyComparison?.deltaPct
    : selectedRangeComparison?.comparisonPct;
  const comparisonIsAvailable = isCurrentMonthToDate
    ? Boolean(monthlyComparison && Number.isFinite(monthlyComparison.currentTotal) && Number.isFinite(monthlyComparison.previousTotal) && monthlyComparison.previousTotal > 0)
    : Boolean(selectedRangeComparison && Number.isFinite(selectedRangeComparison.comparisonAmount));
  const comparisonLabel = isCurrentMonthToDate
    ? monthlyComparison?.comparisonLabel || 'Geçen ayın aynı günleriyle karşılaştırma'
    : 'Önceki eş uzunluktaki dönemle karşılaştırma';
  const primaryDriver = isCurrentMonthToDate
    ? monthlyComparison?.topDrivers?.[0] ?? model.movers[0]
    : model.movers[0];
  const comparisonReason = primaryDriver
    ? comparisonDelta !== null && comparisonDelta > 0
      ? `Artışın en büyük payı ${primaryDriver.label.toLocaleLowerCase('tr-TR')} kategorisinde.`
      : comparisonDelta !== null && comparisonDelta < 0
        ? `Düşüşün en büyük payı ${primaryDriver.label.toLocaleLowerCase('tr-TR')} kategorisinde.`
        : `${primaryDriver.label} bu dönemde en çok değişen kategori oldu.`
    : selectedRangeComparison?.comparisonDirection === 'new' && !isCurrentMonthToDate
      ? 'Önceki eş dönemde harcama yoktu; bu dönemde yeni harcama oluştu.'
      : 'Harcamalarında belirgin bir kategori değişimi yok.';
  const comparisonColor = comparisonDelta === null || comparisonDelta === 0
    ? 'var(--ledger-ink-2)'
    : comparisonDelta > 0
      ? 'var(--ledger-warn)'
      : 'var(--ledger-ink-2)';

  return (
    <div className="ledger-rise flex flex-col pb-24">
      <section className="px-5 pt-4" aria-label="Harcama özeti">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="label-caps" style={{ color: 'var(--ledger-ink-3)' }}>Seçili dönem</div>
            <div className="mt-1 text-[15px] font-bold" style={{ color: 'var(--ledger-ink-1)' }}>{periodLabel}</div>
          </div>
          <CalendarDays size={20} color="var(--theme-accent)" aria-hidden="true" />
        </div>

        <div
          className="ledger-mobile-card mt-3 px-5 py-5"
          style={{ background: 'var(--ledger-surface)', borderColor: 'color-mix(in srgb, var(--theme-accent) 24%, var(--ledger-hairline))' }}
        >
          <div className="text-[14px] font-bold" style={{ color: 'var(--ledger-ink-2)' }}>Brüt harcama</div>
          <div className="mt-1 text-[38px] font-bold leading-none" style={{ color: 'var(--ledger-ink-1)', letterSpacing: -1.3, fontFamily: 'var(--mobile-display-font, var(--font-title))' }}>
            {formatSummaryMoney(reportData.totalSpent, symbol)}
          </div>
          <div className="mt-2 text-[11px] leading-4" style={{ color: 'var(--ledger-ink-3)' }}>
            {typeof reportData.netSpending === 'number' && Number.isFinite(reportData.netSpending)
              ? `Doğrulanmış pozitif düzeltme olmadığı için net harcama brüt harcamaya eşit: ${formatSummaryMoney(reportData.netSpending, symbol)}.`
              : `Kategoriye yazılan ${formatSummaryMoney(categorizedInflow, symbol)} ve sınıflandırılamayan ${formatSummaryMoney(unclassifiedInflow, symbol)} pozitif hareketlerin iade veya mahsup olduğu kaynakta doğrulanmadı; net harcama hesaplanmıyor.`}
          </div>
          <div className="mt-4 flex items-start justify-between gap-3 border-t pt-3" style={{ borderColor: 'var(--ledger-hairline)' }}>
            <div className="min-w-0">
              <div className="text-[12px] font-bold" style={{ color: 'var(--ledger-ink-3)' }}>
              {comparisonLabel}
            </div>
            <div className="mt-1 text-[15px] font-extrabold" style={{ color: comparisonColor }}>
              {comparisonIsAvailable && comparisonDelta !== null
                  ? selectedRangeComparison?.comparisonDirection === 'new' && !isCurrentMonthToDate
                    ? `${formatSummaryMoney(Math.abs(comparisonDelta), symbol)} yeni harcama`
                    : `${comparisonDelta > 0 ? '↑' : comparisonDelta < 0 ? '↓' : '→'} ${formatSummaryMoney(Math.abs(comparisonDelta), symbol)} ${comparisonDelta > 0 ? 'fazla' : comparisonDelta < 0 ? 'az' : 'aynı'}`
                  : 'Karşılaştırma bekleniyor'}
              </div>
            </div>
            {comparisonIsAvailable && comparisonPct !== null && comparisonPct !== undefined ? (
              <span className="shrink-0 rounded-full px-2.5 py-1 text-[12px] font-bold" style={{ background: `color-mix(in srgb, ${comparisonColor} 13%, transparent)`, color: comparisonColor }}>
                %{Math.abs(comparisonPct).toLocaleString('tr-TR', { maximumFractionDigits: 1 })}
              </span>
            ) : null}
          </div>
          <p className="mt-3 text-[14px] font-semibold leading-5" style={{ color: 'var(--ledger-ink-2)' }}>
            {comparisonIsAvailable ? comparisonReason : 'Geçmiş dönem verisi oluştuğunda burada anlamlı bir karşılaştırma göreceksin.'}
          </p>
        </div>
      </section>

      <div className="mt-3.5 flex flex-col px-4" style={{ gap: 'var(--ledger-mobile-card-gap)' }}>
        <section className="ledger-mobile-card px-[18px] py-4" style={{ background: 'var(--ledger-surface)' }} aria-label="En çok harcanan kategoriler">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="label-caps" style={{ color: 'var(--ledger-ink-3)' }}>Önce buraya bak</div>
              <div className="mt-1 text-[15px] font-extrabold" style={{ color: 'var(--ledger-ink-1)' }}>En çok harcanan 3 kategori</div>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('rapor')}
              className="ledger-mobile-hit inline-flex items-center gap-1 rounded-full px-3 text-[12px] font-bold"
              style={{ color: 'var(--theme-accent)', background: 'color-mix(in srgb, var(--theme-accent) 10%, transparent)' }}
            >
              Tümü <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
          <div className="mt-3 space-y-3">
            {reportData.categories.slice(0, 3).map((category) => {
              const share = reportData.totalSpent > 0 ? (category.totalAmount / reportData.totalSpent) * 100 : 0;
              return (
                <div key={category.categoryId}>
                  <div className="flex items-center justify-between gap-3 text-[13px] font-bold">
                    <span className="truncate" style={{ color: 'var(--ledger-ink-1)' }}>{category.categoryName}</span>
                    <span className="shrink-0 font-ledger-mono" style={{ color: 'var(--ledger-ink-2)' }}>{formatSummaryMoney(category.totalAmount, symbol)}</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full" style={{ background: 'var(--ledger-sunken)' }}>
                    <div style={{ width: `${Math.max(share > 0 ? 5 : 0, Math.min(100, share))}%`, height: '100%', borderRadius: 999, background: category.color || 'var(--theme-accent)' }} />
                  </div>
                </div>
              );
            })}
            {reportData.categories.length === 0 ? <div className="text-[14px] font-semibold" style={{ color: 'var(--ledger-ink-2)' }}>Bu dönemde kategorili harcama yok.</div> : null}
          </div>
        </section>

        <div className="grid grid-cols-2 gap-2" aria-label="Dönem göstergeleri">
          <section className="ledger-mobile-card min-w-0 px-4 py-3.5" style={{ background: 'var(--ledger-surface)' }}>
            <div className="label-caps" style={{ color: 'var(--ledger-ink-3)' }}>{model.projectedTotalText ? 'Ay sonu tahmini' : 'Dönem toplamı'}</div>
          <div className="mt-1 text-[17px] font-extrabold" style={{ color: 'var(--ledger-ink-1)', fontFamily: 'var(--mobile-display-font, var(--font-title))' }}>
              {model.projectedTotalText || formatSummaryMoney(reportData.totalSpent, symbol)}
            </div>
            <div className="mt-1 text-[12px] font-semibold" style={{ color: 'var(--ledger-ink-2)' }}>
              {model.projectedTotalText ? `${model.dailyAverageText}/gün · ${model.daysLeft} gün kaldı` : `${periodLabel} için işlenen harcama`}
            </div>
          </section>
          <section className="ledger-mobile-card min-w-0 px-4 py-3.5" style={{ background: 'var(--ledger-surface)' }}>
            <div className="label-caps" style={{ color: 'var(--ledger-ink-3)' }}>Son 7 gün</div>
            <div className="mt-1 text-[17px] font-extrabold" style={{ color: 'var(--ledger-ink-1)' }}>
              {reportBrief?.fixedWeeklyComparison ? formatSummaryMoney(reportBrief.fixedWeeklyComparison.currentTotal, symbol) : '—'}
            </div>
            <div className="mt-1 truncate text-[12px] font-semibold" style={{ color: reportBrief?.fixedWeeklyComparison && reportBrief.fixedWeeklyComparison.deltaAmount > 0 ? 'var(--ledger-warn)' : 'var(--ledger-ink-2)' }}>
              {reportBrief?.fixedWeeklyComparison?.summaryText || 'Haftalık karşılaştırma yok'}
            </div>
          </section>
        </div>

        {model.budgetPace ? <MobileBudgetStatusCard pace={model.budgetPace} currencySymbol={symbol} /> : null}

        <MobileComparisonCard reportData={reportData} ytd={model.ytd} />

        <section
          className="ledger-mobile-card ledger-rise px-[18px] py-4"
          style={{ background: 'var(--ledger-surface)' }}
          aria-label="Kategori değişimleri"
        >
          <div className="mb-1 label-caps" style={{ color: 'var(--ledger-ink-3)' }}>
            Kategori değişimleri
          </div>
          {model.movers.length === 0 ? (
            <div className="py-1.5 text-[13px] font-semibold" style={{ color: 'var(--ledger-ink-3)' }}>
              Seçili karşılaştırmada belirgin bir değişim yok.
            </div>
          ) : (
            model.movers.map((mover) => (
              <div
                key={mover.categoryId}
                className="flex items-center justify-between gap-3 py-[7px]"
                style={{ borderBottom: '1px dotted var(--ledger-hairline)' }}
              >
                <span className="truncate text-[13px] font-semibold" style={{ color: 'var(--ledger-ink-1)' }}>
                  {mover.label}
                </span>
                <span
                  className="shrink-0 font-ledger-mono text-[12px] font-bold"
                  style={{ color: mover.direction === 'up' ? 'var(--ledger-warn)' : 'var(--ledger-ink-2)' }}
                >
                  {mover.pctText ? `${mover.pctText} · ` : ''}
                  {mover.amountText}
                </span>
              </div>
            ))
          )}
          <button
            type="button"
            onClick={() => {
              setActiveTab('analiz');
              window.scrollTo({ top: 0 });
            }}
            className="mt-2.5 flex w-full items-center justify-center gap-1.5"
            style={{
              minHeight: 44,
              borderRadius: 12,
              background: 'var(--ledger-sunken)',
              color: 'var(--ledger-ink-2)',
              fontFamily: 'var(--font-body)',
              fontSize: 12,
              fontWeight: 700,
            }}
          >
            Tümünü Nabız'da gör
            <ArrowRight size={14} aria-hidden="true" />
          </button>
        </section>

        <div className="flex gap-2">
          <div
            className="ledger-mobile-card min-w-0 flex-1 px-[18px] py-4"
            style={{ background: 'var(--ledger-surface)' }}
          >
            <div className="label-caps" style={{ color: 'var(--ledger-ink-3)' }}>Yaklaşan</div>
            <div className="mt-1 text-[13px] font-bold" style={{ color: 'var(--ledger-ink-1)' }}>
              {model.upcoming ? `${model.upcoming.countText} · ${model.upcoming.totalText}` : 'Planlı ödeme yok'}
            </div>
          </div>
          <div
            className="ledger-mobile-card min-w-0 flex-1 px-[18px] py-4"
            style={{ background: 'var(--ledger-surface)' }}
          >
            <div className="label-caps" style={{ color: 'var(--ledger-ink-3)' }}>Bütçe riski</div>
            <div
              className="mt-1 truncate text-[13px] font-bold"
              style={{
                color: !model.budgetRisk || model.budgetRisk.level === 'low'
                  ? 'var(--ledger-pos)'
                  : model.budgetRisk.level === 'high'
                    ? 'var(--ledger-neg)'
                    : 'var(--ledger-warn)',
              }}
            >
              {model.budgetRisk ? `${model.budgetRisk.label} → ${model.budgetRisk.pctText}` : 'Bu dönem için projeksiyon yok'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MobileSummaryInsightsTab;
