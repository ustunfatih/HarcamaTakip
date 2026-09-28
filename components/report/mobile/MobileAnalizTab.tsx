import React, { useMemo, useState } from 'react';
import { ReportBrief, ReportData } from '../../../types';
import { MonthlyIntelligencePanel } from '../../MonthlyIntelligencePanel';
import { ReportFlagOption } from './types';
import { MobilePulseCards } from './MobilePulseCards';
import { MobileChangeComparisonCard, MobileYtdChangeCard } from './MobileChangeComparisonCard';
import { formatWholeCurrency } from './ledgerFormat';
import { formatCurrency } from '../../../utils';
import { SpendingForecastPanel } from '../shared/SpendingForecastPanel';
import {
  useBusiestDay,
  useDayOfWeek,
  useWhoSplit,
  WeekRhythmCard,
  WhoSpentCard,
} from '../shared/NabizCards';

interface MobileAnalizTabProps {
  reportData: ReportData;
  reportBrief: ReportBrief | null;
  FLAGS: ReportFlagOption[];
  selectedFlag?: string;
}

export const MobileAnalizTab: React.FC<MobileAnalizTabProps> = ({ reportData, reportBrief, FLAGS, selectedFlag = '' }) => {
  const [comparisonPeriod, setComparisonPeriod] = useState<'week' | 'month' | 'year'>('month');
  const latestComparison = reportData.comparisonData?.[reportData.comparisonData.length - 1];
  const comparisonDelta = latestComparison && latestComparison.current !== null
    ? latestComparison.current - latestComparison.previous
    : null;
  const comparisonPct = latestComparison && comparisonDelta !== null && latestComparison.previous > 0
    ? (comparisonDelta / latestComparison.previous) * 100
    : null;

  const topDrivers = useMemo(() => Object.entries(reportData.categoryTrends ?? {})
    .map(([categoryName, trend]) => ({
      name: categoryName,
      change: trend.changePercentage,
    }))
    .filter((driver): driver is { name: string; change: number } => typeof driver.change === 'number')
    .sort((a, b) => Math.abs(b.change) - Math.abs(a.change))
    .slice(0, 3), [reportData.categories, reportData.categoryTrends]);

  const daySummary = useDayOfWeek(reportData);
  const busiestDay = useBusiestDay(daySummary);
  const whoSplit = useWhoSplit(reportData, FLAGS, selectedFlag);

  const pulseLead = useMemo(() => {
    const riser = topDrivers.find((driver) => driver.change > 0);
    const saver = topDrivers.find((driver) => driver.change < 0);
    if (!riser && !saver) return null;
    return { riser, saver };
  }, [topDrivers]);

  return (
    <div className="ledger-rise px-4 pb-24">
      <section className="mb-3.5 mt-1 px-1" aria-label="Değişim özeti">
        <div className="text-[22px] font-extrabold" style={{ color: 'var(--ledger-ink-1)' }}>Neler değişti?</div>
        <p className="mt-1 text-[14px] font-medium leading-5" style={{ color: 'var(--ledger-ink-2)' }}>
          Bu hafta, bu ay ve yılbaşından bu yana harcamandaki hareketi aynı dönemlerle karşılaştır.
        </p>
      </section>

      <div className="mb-3.5">
        <div className="mb-2 grid grid-cols-3 gap-1 rounded-2xl p-1" style={{ background: 'var(--ledger-sunken)' }} role="group" aria-label="Karşılaştırma dönemini seç">
          {([
            ['week', 'Hafta'],
            ['month', 'Ay'],
            ['year', 'Yıl'],
          ] as const).map(([period, label]) => {
            const active = comparisonPeriod === period;
            return (
              <button
                key={period}
                type="button"
                aria-pressed={active}
                onClick={() => setComparisonPeriod(period)}
                className="min-h-11 rounded-xl px-2 text-[13px] font-extrabold"
                style={{
                  background: active ? 'var(--ledger-surface)' : 'transparent',
                  color: active ? 'var(--ledger-ink-1)' : 'var(--ledger-ink-3)',
                  boxShadow: active ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
                }}
              >
                {label}
              </button>
            );
          })}
        </div>
        <div>
          {comparisonPeriod === 'week' ? (
            <MobileChangeComparisonCard title="Bu hafta" comparison={reportBrief?.fixedWeeklyComparison} />
          ) : comparisonPeriod === 'month' ? (
            <MobileChangeComparisonCard title="Bu ay" comparison={reportBrief?.fixedMonthlyComparison} />
          ) : (
            <MobileYtdChangeCard ytd={reportData.ytdContext} />
          )}
        </div>
      </div>

      <div className="mb-3.5 mt-4">
        <SpendingForecastPanel reportData={reportData} />
      </div>

      {pulseLead ? (
        <p className="display-l mb-3.5 mt-1">
          <span style={{ color: 'var(--ink-narrative)' }}>Bu dönemin nabzı: </span>
          {pulseLead.riser ? (
            <span style={{ color: 'var(--ledger-ink-1)' }}>{pulseLead.riser.name} harcaman yükseldi</span>
          ) : null}
          {pulseLead.riser && pulseLead.saver ? (
            <>
              <span style={{ color: 'var(--ink-narrative)' }}>, {pulseLead.saver.name} kaleminde ise </span>
              <span style={{ color: 'var(--ledger-ink-2)' }}>harcama düşüşü</span>
              <span style={{ color: 'var(--ink-narrative)' }}> var</span>
            </>
          ) : null}
          {!pulseLead.riser && pulseLead.saver ? (
            <>
              <span style={{ color: 'var(--ledger-ink-2)' }}>{pulseLead.saver.name} harcaması azaldı</span>
              <span style={{ color: 'var(--ink-narrative)' }}> var</span>
            </>
          ) : null}
          {pulseLead.saver ? (
            <span style={{ color: 'var(--ink-narrative)' }}> (bu düşüş tek başına tasarrufun nedenini göstermez).</span>
          ) : (
            <span style={{ color: 'var(--ink-narrative)' }}>.</span>
          )}
        </p>
      ) : comparisonDelta !== null ? (
        <p className="display-l mb-3.5 mt-1">
          <span style={{ color: 'var(--ink-narrative)' }}>Önceki döneme göre </span>
          <span style={{ color: comparisonDelta > 0 ? 'var(--ledger-warn)' : 'var(--ledger-ink-2)' }}>
            {formatWholeCurrency(Math.abs(comparisonDelta))} {comparisonDelta <= 0 ? 'daha az' : 'daha fazla'}
          </span>
          <span style={{ color: 'var(--ink-narrative)' }}> harcadın</span>
          {comparisonPct !== null ? (
            <span style={{ color: 'var(--ink-narrative)' }}> — %{Math.abs(comparisonPct).toFixed(0)} değişim</span>
          ) : null}
          <span style={{ color: 'var(--ink-narrative)' }}>.</span>
        </p>
      ) : null}

      <MobilePulseCards intelligence={reportData.monthlyIntelligence} />

      {busiestDay ? (
        <p className="mb-3 mt-1 px-1 text-[13px] font-semibold leading-6" style={{ color: 'var(--ledger-ink-2)' }}>
          {daySummary.source === 'transactions' ? 'En yüksek günlük ortalama harcama' : 'En yüksek günlük harcama özeti'} {busiestDay.name} gününde: {formatCurrency(busiestDay.average, reportData.currencySymbol)} / gün ({busiestDay.occurrences} gün{busiestDay.transactionCount !== null ? `, ${busiestDay.transactionCount} işlem` : ''}).
        </p>
      ) : null}

      <div className="space-y-2">
        <WeekRhythmCard summary={daySummary} periodLabel={`${reportData.startDate} — ${reportData.endDate}`} />
        <WhoSpentCard rows={whoSplit} currencySymbol={reportData.currencySymbol} />
      </div>

      {/* Full intelligence breakdown sits below the curated pulse cards. */}
      <div className="mt-2">
        <MonthlyIntelligencePanel intelligence={reportData.monthlyIntelligence} compact selectedFlag={selectedFlag} currencySymbol={reportData.currencySymbol} />
      </div>
    </div>
  );
};
