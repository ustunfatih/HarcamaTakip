import React from 'react';
import { OzetBudgetPace } from '../../../utils/summaryInsights';
import { formatWholeCurrency } from './ledgerFormat';
import { useCountUp } from './useCountUp';

interface MobileBudgetStatusCardProps {
  pace: OzetBudgetPace;
  currencySymbol?: string;
}

/**
 * "Bütçe durumu" — spend against budget with a pace marker showing where the
 * elapsed share of the period sits, so the bar reads as ahead/behind rather
 * than just a percentage.
 */
export const MobileBudgetStatusCard: React.FC<MobileBudgetStatusCardProps> = ({ pace, currencySymbol }) => {
  const animatedSpent = useCountUp(pace.spent);

  return (
    <section
      className="ledger-mobile-card ledger-rise px-[18px] py-4"
      style={{ background: 'var(--ledger-surface)' }}
      aria-label="Bütçe durumu"
    >
      <div className="mb-2.5 label-caps" style={{ color: 'var(--ledger-ink-3)' }}>
        Bütçe durumu
      </div>

      <div className="flex items-baseline justify-between gap-3">
        <span className="font-ledger-mono text-[24px] font-bold" style={{ color: 'var(--ledger-ink-1)' }}>
          {formatWholeCurrency(animatedSpent, currencySymbol)}
        </span>
        <span className="font-ledger-mono text-[12px]" style={{ color: 'var(--ledger-ink-3)' }}>
          / {pace.budgetTotalText}
        </span>
      </div>

      <div
        className="relative mt-2.5"
        style={{ height: 8, borderRadius: 4, background: 'var(--ledger-sunken)' }}
        role="img"
        aria-label={`Bütçenin %${Math.round(pace.usedPct)}'i kullanıldı, beklenen seviye %${Math.round(pace.pacePct)}`}
      >
        <div
          className="ledger-width-in absolute inset-0"
          style={{
            width: `${Math.min(100, pace.usedPct)}%`,
            borderRadius: 4,
            background: pace.isAhead ? 'var(--ledger-warn)' : 'var(--chart-current, var(--theme-accent))',
            transition: 'width 500ms ease, background 400ms ease',
          }}
        />
        {/* Pace marker — where spending "should" be for the elapsed period. */}
        <div
          className={pace.isAhead ? 'ledger-pace-alert absolute' : 'absolute'}
          title="Ay içi beklenen seviye"
          style={{
            top: -3,
            bottom: -3,
            left: `${pace.pacePct}%`,
            width: 2,
            borderRadius: 1,
            background: 'var(--ledger-ink-1)',
            opacity: 0.55,
          }}
        />
      </div>

      <div className="mt-2 flex justify-between gap-3">
        <span
          className="text-[11px] font-bold"
          style={{ color: pace.isAhead ? 'var(--ledger-warn)' : 'var(--ledger-pos)' }}
        >
          {pace.stateText}
        </span>
        <span className="shrink-0 text-[11px] font-semibold" style={{ color: 'var(--ledger-ink-3)' }}>
          {pace.daysLeft > 0
            ? `gün başına ${pace.dailyAllowanceText} kaldı`
            : `kalan ${pace.remainingText}`}
        </span>
      </div>
    </section>
  );
};
