import React, { useMemo } from 'react';
import { Loader } from '../../ui';
import { ReportData } from '../../../types';

const formatWholeCurrency = (value: number) =>
  `₺${Math.round(value).toLocaleString('tr-TR', { maximumFractionDigits: 0 })}`;

interface MobileGelecekTabProps {
  reportData: ReportData;
}

export const MobileGelecekTab: React.FC<MobileGelecekTabProps> = ({ reportData }) => {
  const upcoming = reportData.upcomingScheduled ?? [];
  const now = new Date();
  const upcoming30 = useMemo(
    () => upcoming
      .map((item) => ({ ...item, daysUntil: Math.floor((new Date(item.date).getTime() - now.getTime()) / 86400000) }))
      .filter((item) => item.daysUntil >= 0 && item.daysUntil <= 30)
      .sort((a, b) => a.daysUntil - b.daysUntil),
    [upcoming, now]
  );

  if (!reportData.upcomingScheduled) {
    return (
      <div className="px-4 py-10">
        <div className="grid place-items-center rounded-[20px] p-8" style={{ background: 'var(--ledger-surface)' }}>
          <Loader />
        </div>
      </div>
    );
  }

  if (upcoming30.length === 0) {
    return (
      <div className="px-4 py-10">
        <div className="rounded-[20px] p-6 text-center" style={{ background: 'var(--ledger-surface)' }}>
          <div className="text-sm font-semibold" style={{ color: 'var(--ledger-ink-3)' }}>Yaklaşan ödeme yok</div>
        </div>
      </div>
    );
  }

  const total30 = upcoming30.reduce((sum, item) => sum + Math.abs(item.amount) / 1000, 0);
  const fixed = upcoming30.filter((item) => item.isRecurring).reduce((sum, item) => sum + Math.abs(item.amount) / 1000, 0);
  const variable = total30 - fixed;
  const forecast = reportData.historicalMonthlyAverage || total30;

  return (
    <div className="px-4 pb-24">
      <div className="mb-2 rounded-[20px] p-[18px]" style={{ background: 'var(--ledger-surface)' }}>
        <div className="text-[11px] font-bold uppercase tracking-[0.4px]" style={{ color: 'var(--ledger-ink-3)' }}>Önümüzdeki 30 Gün</div>
        <div className="mt-1 flex items-baseline gap-2">
          <div className="font-ledger-mono text-[32px] font-bold" style={{ color: 'var(--ledger-ink-1)' }}>
            {formatWholeCurrency(total30)}
          </div>
          <span className="font-ledger-mono text-[11px]" style={{ color: 'var(--ledger-ink-3)' }}>/ {upcoming30.length} ödeme</span>
        </div>

        <div className="mt-3 flex gap-2">
          {[
            { label: 'Sabit', value: fixed },
            { label: 'Değişken', value: variable },
            { label: 'Tahmin', value: forecast },
          ].map((item) => (
            <div key={item.label} className="flex-1 rounded-xl px-3 py-2.5" style={{ background: 'var(--ledger-sunken)' }}>
              <div className="text-[10px] font-bold uppercase tracking-[0.3px]" style={{ color: 'var(--ledger-ink-3)' }}>{item.label}</div>
              <div className="mt-1 font-ledger-mono text-[14px] font-bold" style={{ color: 'var(--ledger-ink-1)' }}>
                {formatWholeCurrency(item.value)}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-[20px] py-1.5" style={{ background: 'var(--ledger-surface)' }}>
        <div className="px-[18px] pb-2 pt-2 text-[11px] font-bold uppercase tracking-[0.4px]" style={{ color: 'var(--ledger-ink-3)' }}>Takvim</div>
        {upcoming30.map((item, index) => (
          <div
            key={item.id}
            className="flex items-center gap-3 px-[18px] py-2.5"
            style={{ borderTop: index === 0 ? 'none' : '0.5px solid var(--ledger-hairline)' }}
          >
            <div className="grid h-[42px] w-[42px] place-items-center rounded-xl" style={{ background: 'var(--ledger-sunken)' }}>
              <div className="text-center">
                <div className="font-ledger-mono text-[16px] font-extrabold leading-none" style={{ color: 'var(--ledger-ink-1)' }}>{item.daysUntil}</div>
                <div className="mt-0.5 text-[8px] font-bold uppercase tracking-[0.4px]" style={{ color: 'var(--ledger-ink-3)' }}>GÜN</div>
              </div>
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[14px] font-bold" style={{ color: 'var(--ledger-ink-1)' }}>
                {item.payee_name || item.category_name || 'Yaklaşan ödeme'}
              </div>
              <div className="mt-0.5 flex items-center gap-1.5">
                {item.isRecurring ? (
                  <span
                    style={{
                      padding: '1px 6px',
                      borderRadius: 999,
                      background: 'color-mix(in srgb, var(--theme-accent) 16%, transparent)',
                      color: 'var(--theme-accent)',
                      fontFamily: 'var(--font-body)',
                      fontSize: 9,
                      fontWeight: 700,
                      letterSpacing: 0.3,
                    }}
                  >
                    SABİT
                  </span>
                ) : null}
                <span className="font-ledger-mono text-[10px]" style={{ color: 'var(--ledger-ink-3)' }}>
                  %{item.isRecurring ? 100 : 75} güven
                </span>
              </div>
            </div>
            <div className="font-ledger-mono text-[14px] font-bold" style={{ color: 'var(--ledger-ink-1)' }}>
              {formatWholeCurrency(Math.abs(item.amount) / 1000)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

