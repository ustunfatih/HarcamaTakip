import React from 'react';
import { ArrowRight, CalendarDays } from 'lucide-react';
import { ReportBrief } from '../../../types';
import { formatWholeCurrency } from './ledgerFormat';

interface MobileWeeklyReportEntryCardProps {
  brief: ReportBrief | null;
  personLabel: string;
  onOpen: () => void;
}

export const MobileWeeklyReportEntryCard: React.FC<MobileWeeklyReportEntryCardProps> = ({ brief, personLabel, onOpen }) => {
  const weekly = brief?.fixedWeeklyComparison;
  const delta = weekly?.deltaAmount ?? null;
  const deltaColor = delta === null || delta === 0 ? 'var(--ledger-ink-2)' : delta > 0 ? 'var(--ledger-warn)' : 'var(--ledger-pos)';

  return (
    <section className="ledger-mobile-card px-[18px] py-4" style={{ background: 'var(--ledger-surface)' }} aria-label="Bu haftanın özeti">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="label-caps" style={{ color: 'var(--theme-accent)' }}>Bu haftanın özeti</div>
          <div className="mt-1 text-[18px] font-extrabold" style={{ color: 'var(--ledger-ink-1)', fontFamily: 'var(--mobile-display-font, var(--font-title))' }}>
            {personLabel} harcamaları
          </div>
        </div>
        <CalendarDays size={20} color="var(--theme-accent)" aria-hidden="true" />
      </div>

      {weekly ? (
        <>
          <div className="mt-4 flex items-end justify-between gap-3">
            <div>
              <div className="text-[12px] font-bold" style={{ color: 'var(--ledger-ink-3)' }}>{weekly.currentRange.label}</div>
              <div className="mt-1 text-[28px] font-extrabold leading-none" style={{ color: 'var(--ledger-ink-1)', fontFamily: 'var(--mobile-display-font, var(--font-title))' }}>
                {formatWholeCurrency(weekly.currentTotal)}
              </div>
            </div>
            <div className="text-right">
              <div className="text-[12px] font-bold" style={{ color: 'var(--ledger-ink-3)' }}>Geçen haftaya göre</div>
              <div className="mt-1 text-[15px] font-extrabold" style={{ color: deltaColor }}>
                {delta === null ? '—' : `${delta > 0 ? '↑' : delta < 0 ? '↓' : '→'} ${formatWholeCurrency(Math.abs(delta))} ${delta > 0 ? 'fazla' : delta < 0 ? 'az' : 'aynı'}`}
              </div>
            </div>
          </div>
          <p className="mt-3 text-[14px] font-semibold leading-5" style={{ color: 'var(--ledger-ink-2)' }}>
            {weekly.driverSummary || weekly.topDrivers[0]?.reason || weekly.summaryText}
          </p>
        </>
      ) : (
        <p className="mt-4 text-[14px] font-semibold leading-5" style={{ color: 'var(--ledger-ink-2)' }}>
          Haftalık özet hazırlanıyor. Hazır olduğunda toplamı ve geçen haftayla farkını burada göreceksin.
        </p>
      )}

      <button
        type="button"
        onClick={onOpen}
        className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-[13px] font-extrabold"
        style={{ background: 'var(--theme-accent)', color: 'var(--ledger-ink-inverse)' }}
      >
        Haftalık raporu aç <ArrowRight size={15} aria-hidden="true" />
      </button>
    </section>
  );
};
