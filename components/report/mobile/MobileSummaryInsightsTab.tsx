import React, { useMemo } from 'react';
import { ArrowRight, CalendarDays, Flame, Wallet } from 'lucide-react';
import { ReportBrief, ReportData } from '../../../types';
import { buildOzetNarrative, OzetChip } from '../../../utils/summaryInsights';
import { useEffectiveBudget } from '../../../hooks/useEffectiveBudget';
import { MobileBudgetStatusCard } from './MobileBudgetStatusCard';
import { MobileComparisonCard } from './MobileComparisonCard';
import { ReportFlagOption, ReportTabId } from './types';

interface MobileSummaryInsightsTabProps {
  reportData: ReportData;
  reportBrief: ReportBrief | null;
  selectedFlag: string;
  FLAGS: ReportFlagOption[];
  setActiveTab: (tab: ReportTabId) => void;
}

const chipIcons: Record<OzetChip['id'], typeof Flame> = {
  daily: Flame,
  budget: Wallet,
  days: CalendarDays,
};

const narrativeToneColor: Record<string, string> = {
  muted: 'var(--ink-narrative)',
  strong: 'var(--ledger-ink-1)',
  pos: 'var(--ledger-pos)',
  neg: 'var(--ledger-neg)',
};

export const MobileSummaryInsightsTab: React.FC<MobileSummaryInsightsTabProps> = ({
  reportData,
  reportBrief,
  selectedFlag,
  FLAGS,
  setActiveTab,
}) => {
  const effectiveBudget = useEffectiveBudget(selectedFlag);
  const model = useMemo(
    () => buildOzetNarrative({ reportData, reportBrief, effectiveBudget }),
    [reportBrief, reportData, effectiveBudget]
  );
  const selectedUser = FLAGS.find((f) => f.value === selectedFlag);
  const userLabel = selectedUser && selectedUser.value !== '' ? selectedUser.label : 'Tümü';

  return (
    <div className="ledger-rise flex flex-col pb-24">
      <section className="px-5 pt-3.5">
        <div className="flex items-start justify-between">
          <div className="display-xl" style={{ color: 'var(--ledger-ink-1)' }}>
            {model.monthShort}
            <span style={{ color: 'var(--theme-accent)' }}>.</span>
          </div>
          <div className="text-right text-[11px] font-medium leading-[1.45]" style={{ color: 'var(--ledger-ink-3)' }}>
            {model.dateTop}
            <br />
            {model.dateBottom}
          </div>
        </div>

        <p className="display-l mb-0 mt-3.5">
          {model.narrative.map((segment, index) => (
            <span key={index} style={{ color: narrativeToneColor[segment.tone] }}>
              {segment.text}
            </span>
          ))}
        </p>

        <div className="mb-1 mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
          {model.chips.map((chip) => {
            const Icon = chipIcons[chip.id];
            return (
              <span
                key={chip.id}
                className="inline-flex items-center gap-1 text-[11px] font-semibold"
                style={{ color: 'var(--ledger-ink-3)' }}
              >
                <Icon size={12} strokeWidth={2.5} aria-hidden="true" />
                {chip.text}
              </span>
            );
          })}
          <span className="text-[11px] font-semibold" style={{ color: 'var(--ledger-ink-3)' }}>
            · {userLabel}
          </span>
        </div>
      </section>

      <div className="mt-3.5 space-y-2.5 px-4">
        {model.budgetPace ? <MobileBudgetStatusCard pace={model.budgetPace} /> : null}

        <MobileComparisonCard reportData={reportData} ytd={model.ytd} />

        <section
          className="ledger-rise rounded-[20px] px-[18px] py-4"
          style={{ background: 'var(--ledger-surface)' }}
          aria-label="Bu ay öne çıkanlar"
        >
          <div className="mb-1 label-caps" style={{ color: 'var(--ledger-ink-3)' }}>
            Bu ay öne çıkanlar
          </div>
          {model.movers.length === 0 ? (
            <div className="py-1.5 text-[13px] font-semibold" style={{ color: 'var(--ledger-ink-3)' }}>
              Geçen aya göre belirgin bir değişim yok.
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
                  style={{ color: mover.direction === 'up' ? 'var(--ledger-neg)' : 'var(--ledger-pos)' }}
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
            className="min-w-0 flex-1 rounded-[20px] px-[18px] py-4"
            style={{ background: 'var(--ledger-surface)' }}
          >
            <div className="label-caps" style={{ color: 'var(--ledger-ink-3)' }}>Yaklaşan</div>
            <div className="mt-1 text-[13px] font-bold" style={{ color: 'var(--ledger-ink-1)' }}>
              {model.upcoming ? `${model.upcoming.countText} · ${model.upcoming.totalText}` : 'Planlı ödeme yok'}
            </div>
          </div>
          <div
            className="min-w-0 flex-1 rounded-[20px] px-[18px] py-4"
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
              {model.budgetRisk ? `${model.budgetRisk.label} → ${model.budgetRisk.pctText}` : 'Risk görünmüyor'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MobileSummaryInsightsTab;
