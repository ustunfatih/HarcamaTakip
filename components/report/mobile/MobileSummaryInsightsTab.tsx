import React, { useMemo } from 'react';
import { CalendarDays, Flame, Wallet } from 'lucide-react';
import { ReportBrief, ReportData } from '../../../types';
import { buildOzetNarrative, OzetChip } from '../../../utils/summaryInsights';
import { useEffectiveBudget } from '../../../hooks/useEffectiveBudget';
import { ReportFlagOption } from './types';

interface MobileSummaryInsightsTabProps {
  reportData: ReportData;
  reportBrief: ReportBrief | null;
  selectedFlag: string;
  FLAGS: ReportFlagOption[];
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

const SheetLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="label-caps" style={{ color: 'var(--sheet-ink-3)' }}>
    {children}
  </div>
);

export const MobileSummaryInsightsTab: React.FC<MobileSummaryInsightsTabProps> = ({
  reportData,
  reportBrief,
  selectedFlag,
  FLAGS,
}) => {
  const effectiveBudget = useEffectiveBudget(selectedFlag);
  const model = useMemo(
    () => buildOzetNarrative({ reportData, reportBrief, effectiveBudget }),
    [reportBrief, reportData, effectiveBudget]
  );
  const selectedUser = FLAGS.find((f) => f.value === selectedFlag);
  const userLabel = selectedUser && selectedUser.value !== '' ? selectedUser.label : 'Tümü';

  return (
    <div className="flex flex-col" style={{ minHeight: 'calc(100dvh - 210px)' }}>
      <section className="px-5 pt-2">
        <div className="flex items-start justify-between">
          <div className="display-xl" style={{ color: 'var(--ledger-ink-1)' }}>
            {model.monthShort}
            <span style={{ color: 'var(--theme-accent)' }}>.</span>
          </div>
          <div className="text-right text-[12px] font-medium leading-[1.4]" style={{ color: 'var(--ledger-ink-3)' }}>
            {model.dateTop}
            <br />
            {model.dateBottom}
          </div>
        </div>

        <div
          className="mt-3.5 inline-flex items-center gap-1.5 rounded-full py-1 pl-1 pr-2.5"
          style={{ background: 'var(--ledger-surface)', border: '1px solid var(--ledger-hairline)' }}
        >
          <span
            className="inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold text-white"
            style={{ background: 'var(--theme-accent)' }}
            aria-hidden="true"
          >
            {userLabel.charAt(0).toUpperCase()}
          </span>
          <span className="text-[12px] font-semibold" style={{ color: 'var(--ledger-ink-2)' }}>
            {userLabel}
          </span>
        </div>

        <p className="display-l mt-4 mb-0">
          {model.narrative.map((segment, index) => (
            <span key={index} style={{ color: narrativeToneColor[segment.tone] }}>
              {segment.text}
            </span>
          ))}
        </p>

        <div className="mb-5 mt-3.5 flex flex-wrap gap-x-4 gap-y-1.5">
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
        </div>
      </section>

      <section
        className="flex-1 px-5 pt-[18px]"
        style={{ background: 'var(--sheet-bg)', borderRadius: '24px 24px 0 0', paddingBottom: 110 }}
      >
        <SheetLabel>Yılbaşından bu yana</SheetLabel>
        <div
          className="flex items-baseline justify-between gap-3 pb-3 pt-1.5"
          style={{ borderBottom: '1px dotted var(--sheet-hairline)' }}
        >
          {model.ytd.status === 'loading' ? (
            <span
              className="inline-block h-4 w-32 animate-pulse rounded"
              style={{ background: 'var(--sheet-hairline)' }}
              aria-label="Yıllık karşılaştırma hesaplanıyor"
            />
          ) : model.ytd.status === 'error' ? (
            <span className="text-[13px] font-semibold" style={{ color: 'var(--sheet-ink-3)' }}>
              {model.ytd.errorText}
            </span>
          ) : (
            <>
              <span className="num-strong" style={{ color: 'var(--sheet-ink-1)' }}>
                {model.ytd.totalText}
              </span>
              <span
                className="text-[12px] font-bold"
                style={{ color: model.ytd.direction === 'up' ? 'var(--sheet-neg)' : 'var(--sheet-pos)' }}
              >
                {model.ytd.deltaText}
              </span>
            </>
          )}
        </div>

        <div className="pt-3">
          <SheetLabel>{'Bu ay öne çıkanlar'}</SheetLabel>
        </div>
        <div
          className="pb-3 pt-1.5"
          style={{ borderBottom: '1px dotted var(--sheet-hairline)' }}
        >
          {model.movers.length === 0 ? (
            <div className="text-[13px] font-semibold leading-7" style={{ color: 'var(--sheet-ink-3)' }}>
              Geçen aya göre belirgin bir değişim yok.
            </div>
          ) : (
            model.movers.map((mover) => (
              <div key={mover.categoryId} className="flex items-center justify-between gap-3 leading-7">
                <span className="truncate text-[13px] font-semibold" style={{ color: 'var(--sheet-ink-1)' }}>
                  {mover.label}
                </span>
                <span
                  className="shrink-0 text-[13px] font-semibold"
                  style={{ color: mover.direction === 'up' ? 'var(--sheet-neg)' : 'var(--sheet-pos)' }}
                >
                  {mover.pctText ? `${mover.pctText} · ` : ''}
                  {mover.amountText}
                </span>
              </div>
            ))
          )}
        </div>

        <div className="flex gap-4 pt-3">
          <div className="min-w-0 flex-1">
            <SheetLabel>Yaklaşan</SheetLabel>
            <div className="mt-1 text-[13px] font-bold" style={{ color: 'var(--sheet-ink-1)' }}>
              {model.upcoming ? `${model.upcoming.countText} · ${model.upcoming.totalText}` : 'Planlı ödeme yok'}
            </div>
          </div>
          <div className="min-w-0 flex-1">
            <SheetLabel>Bütçe riski</SheetLabel>
            <div
              className="mt-1 truncate text-[13px] font-bold"
              style={{
                color: !model.budgetRisk || model.budgetRisk.level === 'low'
                  ? 'var(--sheet-pos)'
                  : model.budgetRisk.level === 'high'
                    ? 'var(--sheet-neg)'
                    : 'var(--sheet-warn)',
              }}
            >
              {model.budgetRisk ? `${model.budgetRisk.label} → ${model.budgetRisk.pctText}` : 'Risk görünmüyor'}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default MobileSummaryInsightsTab;
