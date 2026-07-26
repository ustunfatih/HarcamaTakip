import React, { useMemo, useState } from 'react';
import Loader from '../../ui/Loader';
import { FuturePaymentMonth, ReportData } from '../../../types';

const formatWholeCurrency = (value: number) =>
  `₺${Math.round(value).toLocaleString('tr-TR', { maximumFractionDigits: 0 })}`;

const abbreviateCurrency = (value: number) => {
  if (value >= 1_000_000) return `₺${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `₺${(value / 1_000).toFixed(1)}K`;
  return `₺${Math.round(value)}`;
};

const FutureMonthlyBarChart: React.FC<{ months: FuturePaymentMonth[] }> = ({ months }) => {
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  if (!months.length) return null;

  const max = Math.max(...months.map((m) => m.total), 1);
  const total = months.reduce((sum, m) => sum + m.total, 0);
  const avg = total / months.length;
  const selected = months.find((m) => m.month === selectedKey) ?? null;

  return (
    <div className="mb-2 rounded-[20px] p-[18px]" style={{ background: 'var(--ledger-surface)' }}>
      <div className="flex items-baseline justify-between">
        <div className="label-caps" style={{ color: 'var(--ledger-ink-3)' }}>
          Gelecek {months.length} Ay
        </div>
        <div className="font-ledger-mono text-[11px]" style={{ color: 'var(--ledger-ink-3)' }}>
          ort. {formatWholeCurrency(avg)}
        </div>
      </div>

      <div className="mt-3 flex items-end gap-1.5" style={{ height: 116 }}>
        {months.map((m) => {
          const perc = (m.total / max) * 100;
          const isSelected = selected?.month === m.month;
          const [name, year] = m.label.split(' ');
          return (
            <button
              key={m.month}
              type="button"
              onClick={() => setSelectedKey(isSelected ? null : m.month)}
              aria-pressed={isSelected}
              aria-label={`${m.label}: ${formatWholeCurrency(m.total)}`}
              className="group relative flex flex-1 flex-col items-center"
              style={{ minWidth: 0 }}
            >
              <div
                className="font-ledger-mono text-[9px] font-bold leading-none"
                style={{
                  color: isSelected ? 'var(--theme-accent)' : 'var(--ledger-ink-3)',
                  opacity: isSelected ? 1 : 0.85,
                  marginBottom: 4,
                }}
              >
                {abbreviateCurrency(m.total)}
              </div>
              <div className="flex w-full items-end justify-center" style={{ height: 72 }}>
                <div
                  style={{
                    width: '100%',
                    maxWidth: 22,
                    height: `${Math.max(perc, 6)}%`,
                    borderRadius: 6,
                    background: isSelected
                      ? 'var(--theme-accent)'
                      : 'color-mix(in srgb, var(--theme-accent) 38%, transparent)',
                    transition: 'background 200ms ease, height 250ms ease',
                  }}
                />
              </div>
              <div
                className="mt-2 text-[9px] font-bold uppercase leading-none"
                style={{ color: isSelected ? 'var(--ledger-ink-1)' : 'var(--ledger-ink-3)', letterSpacing: 0.3 }}
              >
                {name?.slice(0, 3)}
              </div>
              <div
                className="mt-0.5 text-[8px] font-semibold leading-none"
                style={{ color: 'var(--ledger-ink-3)', opacity: 0.7 }}
              >
                {year?.slice(-2)}
              </div>
            </button>
          );
        })}
      </div>

      {selected ? (
        <div
          className="mt-3 flex items-center justify-between rounded-xl px-3 py-2.5"
          style={{ background: 'var(--ledger-sunken)' }}
        >
          <div>
            <div className="label-caps" style={{ color: 'var(--ledger-ink-3)' }}>
              {selected.label}
            </div>
            <div className="mt-0.5 text-[11px]" style={{ color: 'var(--ledger-ink-2)' }}>
              {selected.categories.length} kategori
            </div>
          </div>
          <div className="font-ledger-mono text-[16px] font-bold" style={{ color: 'var(--ledger-ink-1)' }}>
            {formatWholeCurrency(selected.total)}
          </div>
        </div>
      ) : null}
    </div>
  );
};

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
        <div className="ledger-empty-state">
          <div className="text-[16px] font-bold" style={{ color: 'var(--ledger-ink-1)' }}>Yaklaşan ödeme yok</div>
          <div className="mx-auto mt-2 max-w-[32ch] text-[14px] leading-6">Önümüzdeki 30 gün içinde planlanmış veya tekrarlayan bir ödeme görünmüyor.</div>
        </div>
      </div>
    );
  }

  const total30 = upcoming30.reduce((sum, item) => sum + Math.abs(item.amount) / 1000, 0);
  const total14 = upcoming30.filter((item) => item.daysUntil <= 14).reduce((sum, item) => sum + Math.abs(item.amount) / 1000, 0);
  const fixed = upcoming30.filter((item) => item.isRecurring).reduce((sum, item) => sum + Math.abs(item.amount) / 1000, 0);
  const variable = total30 - fixed;
  const forecast = reportData.historicalMonthlyAverage || total30;

  return (
    <div className="ledger-rise px-4 pb-24">
      <p className="display-l mb-4 mt-1">
        <span style={{ color: 'var(--ink-narrative)' }}>Önümüzdeki 14 günde </span>
        <span style={{ color: 'var(--ledger-ink-1)' }}>{formatWholeCurrency(total14)}</span>
        <span style={{ color: 'var(--ink-narrative)' }}> planlı ödemen var</span>
        {fixed > 0 ? (
          <>
            <span style={{ color: 'var(--ink-narrative)' }}> — sabit kısmı </span>
            <span style={{ color: 'var(--ledger-ink-1)' }}>{formatWholeCurrency(fixed)}</span>
          </>
        ) : null}
        <span style={{ color: 'var(--ink-narrative)' }}>.</span>
      </p>
      <div className="mb-2 rounded-[20px] p-[18px]" style={{ background: 'var(--ledger-surface)' }}>
        <div className="label-caps" style={{ color: 'var(--ledger-ink-3)' }}>Önümüzdeki 14 gün</div>
        <div className="mt-1 flex items-baseline gap-2">
          <div className="font-ledger-mono text-[32px] font-bold" style={{ color: 'var(--ledger-ink-1)' }}>
            {formatWholeCurrency(total14)}
          </div>
          <span className="font-ledger-mono text-[12px]" style={{ color: 'var(--ledger-ink-3)' }}>/ {upcoming30.filter((item) => item.daysUntil <= 14).length} ödeme</span>
        </div>

        <div className="mt-3 flex gap-2">
          {[
            { label: 'Sabit', value: fixed },
            { label: 'Değişken', value: variable },
            { label: 'Tahmin', value: forecast },
          ].map((item) => (
            <div key={item.label} className="flex-1 rounded-xl px-3 py-2.5" style={{ background: 'var(--ledger-sunken)' }}>
              <div className="label-caps" style={{ color: 'var(--ledger-ink-3)' }}>{item.label}</div>
              <div className="mt-1 font-ledger-mono text-[14px] font-bold" style={{ color: 'var(--ledger-ink-1)' }}>
                {formatWholeCurrency(item.value)}
              </div>
            </div>
          ))}
        </div>
      </div>

      <FutureMonthlyBarChart months={reportData.futurePaymentsByMonth ?? []} />

      <div className="rounded-[20px] py-1.5" style={{ background: 'var(--ledger-surface)' }}>
        <div className="px-[18px] pb-2 pt-3 label-caps" style={{ color: 'var(--ledger-ink-3)' }}>Ödeme takvimi</div>
        {upcoming30.map((item, index) => {
          const group = item.daysUntil <= 7 ? 'Bu hafta' : item.daysUntil <= 14 ? 'Bu ayın devamı' : 'Daha sonra';
          const previous = upcoming30[index - 1];
          const previousGroup = previous ? (previous.daysUntil <= 7 ? 'Bu hafta' : previous.daysUntil <= 14 ? 'Bu ayın devamı' : 'Daha sonra') : null;
          return <React.Fragment key={item.id}>
          {group !== previousGroup ? <div className="border-t px-[18px] pb-1 pt-4 text-[13px] font-bold" style={{ borderColor: 'var(--ledger-hairline)', color: 'var(--ledger-ink-2)' }}>{group}</div> : null}
          <div className="flex items-center gap-3 px-[18px] py-2.5" style={{ borderTop: '0.5px solid var(--ledger-hairline)' }}>
            <div className="grid h-[42px] w-[42px] place-items-center rounded-xl" style={{ background: 'var(--ledger-sunken)' }}>
              <div className="text-center">
                <div className="font-ledger-mono text-[16px] font-extrabold leading-none" style={{ color: 'var(--ledger-ink-1)' }}>{item.daysUntil}</div>
                <div className="mt-0.5 text-[10px] font-semibold" style={{ color: 'var(--ledger-ink-3)' }}>gün</div>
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
                    Tekrarlayan
                  </span>
                ) : null}
                <span className="text-[11px] font-semibold" style={{ color: item.isRecurring ? 'var(--ledger-pos)' : item.daysUntil <= 7 ? 'var(--ledger-warn)' : 'var(--ledger-ink-3)' }}>
                  {item.isRecurring ? 'Hazır' : item.daysUntil <= 7 ? 'Bakiyeyi kontrol et' : 'Planlanmadı'}
                </span>
              </div>
            </div>
            <div className="font-ledger-mono text-[14px] font-bold" style={{ color: 'var(--ledger-ink-1)' }}>
              {formatWholeCurrency(Math.abs(item.amount) / 1000)}
            </div>
          </div>
          </React.Fragment>;
        })}
      </div>
    </div>
  );
};
