import React, { useMemo } from 'react';
import { ReportData } from '../../../types';
import { MonthlyIntelligencePanel } from '../../MonthlyIntelligencePanel';
import { ReportFlagOption } from './types';
import { MobilePulseCards } from './MobilePulseCards';
import { formatWholeCurrency } from './ledgerFormat';
import {
  useBusiestDay,
  useDayOfWeek,
  useWhoSplit,
  WeekRhythmCard,
  WhoSpentCard,
} from '../shared/NabizCards';

interface MobileAnalizTabProps {
  reportData: ReportData;
  FLAGS: ReportFlagOption[];
}

export const MobileAnalizTab: React.FC<MobileAnalizTabProps> = ({ reportData, FLAGS }) => {
  const latestComparison = reportData.comparisonData?.[reportData.comparisonData.length - 1];
  const comparisonDelta = latestComparison && latestComparison.current !== null
    ? latestComparison.current - latestComparison.previous
    : null;
  const comparisonPct = latestComparison && comparisonDelta !== null && latestComparison.previous > 0
    ? (comparisonDelta / latestComparison.previous) * 100
    : null;

  const topDrivers = useMemo(() => Object.entries(reportData.categoryTrends ?? {})
    .map(([categoryId, trend]) => ({
      categoryId,
      name: reportData.categories.find((category) => category.categoryId === categoryId)?.categoryName ?? 'Kategori',
      change: trend.changePercentage,
    }))
    .sort((a, b) => Math.abs(b.change) - Math.abs(a.change))
    .slice(0, 3), [reportData.categories, reportData.categoryTrends]);

  const dowRows = useDayOfWeek(reportData);
  const busiestDay = useBusiestDay(dowRows);
  const whoSplit = useWhoSplit(reportData, FLAGS);

  const pulseLead = useMemo(() => {
    const riser = topDrivers.find((driver) => driver.change > 0);
    const saver = topDrivers.find((driver) => driver.change < 0);
    if (!riser && !saver) return null;
    return { riser, saver };
  }, [topDrivers]);

  return (
    <div className="ledger-rise px-4 pb-24">
      {pulseLead ? (
        <p className="display-l mb-3.5 mt-1">
          <span style={{ color: 'var(--ink-narrative)' }}>Bu dönemin nabzı: </span>
          {pulseLead.riser ? (
            <span style={{ color: 'var(--ledger-ink-1)' }}>{pulseLead.riser.name} harcaman yükseldi</span>
          ) : null}
          {pulseLead.riser && pulseLead.saver ? (
            <>
              <span style={{ color: 'var(--ink-narrative)' }}>, {pulseLead.saver.name} kaleminde ise </span>
              <span style={{ color: 'var(--ledger-pos)' }}>tasarruf</span>
              <span style={{ color: 'var(--ink-narrative)' }}> var</span>
            </>
          ) : null}
          {!pulseLead.riser && pulseLead.saver ? (
            <>
              <span style={{ color: 'var(--ledger-pos)' }}>{pulseLead.saver.name} kaleminde tasarruf</span>
              <span style={{ color: 'var(--ink-narrative)' }}> var</span>
            </>
          ) : null}
          <span style={{ color: 'var(--ink-narrative)' }}>.</span>
        </p>
      ) : comparisonDelta !== null ? (
        <p className="display-l mb-3.5 mt-1">
          <span style={{ color: 'var(--ink-narrative)' }}>Önceki döneme göre </span>
          <span style={{ color: comparisonDelta <= 0 ? 'var(--ledger-pos)' : 'var(--ledger-neg)' }}>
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
          En yoğun günün {busiestDay.name} — haftalık harcamanın %{busiestDay.pct}'i.
        </p>
      ) : null}

      <div className="space-y-2">
        <WeekRhythmCard rows={dowRows} />
        <WhoSpentCard rows={whoSplit} />
      </div>

      {/* Full intelligence breakdown sits below the curated pulse cards. */}
      <div className="mt-2">
        <MonthlyIntelligencePanel intelligence={reportData.monthlyIntelligence} compact />
      </div>
    </div>
  );
};
