import React, { useState } from 'react';
import { FuturePaymentMonth } from '../../../types';
import { formatWholeCurrency, formatCompactCurrency } from '../mobile/ledgerFormat';
import { paymentGroup, paymentStatus, UpcomingPaymentsModel } from './useUpcomingPayments';

const cardStyle: React.CSSProperties = { background: 'var(--ledger-surface)', borderRadius: 20 };

/** "Önümüzdeki 14 gün" — headline total plus the fixed/variable/forecast tiles. */
export const UpcomingFortnightCard: React.FC<{ model: UpcomingPaymentsModel }> = ({ model }) => (
  <div className="p-[18px]" style={cardStyle}>
    <div className="label-caps" style={{ color: 'var(--ledger-ink-3)' }}>Önümüzdeki 14 gün</div>
    <div className="mt-1 flex items-baseline gap-2">
      <div className="font-ledger-mono text-[32px] font-bold" style={{ color: 'var(--ledger-ink-1)' }}>
        {formatWholeCurrency(model.total14)}
      </div>
      <span className="font-ledger-mono text-[12px]" style={{ color: 'var(--ledger-ink-3)' }}>
        / {model.count14} ödeme
      </span>
    </div>
    {/* The tiles summarise the whole 30-day window, not the 14-day hero above
        them, so they say so rather than reading as its breakdown. */}
    <div className="mt-3 text-[10px] font-semibold" style={{ color: 'var(--ledger-ink-3)' }}>
      Önümüzdeki 30 gün
    </div>
    <div className="mt-1.5 flex gap-2">
      {[
        { label: 'Sabit', value: model.fixed },
        { label: 'Değişken', value: model.variable },
        { label: 'Tahmin', value: model.forecast },
      ].map((tile) => (
        <div key={tile.label} className="flex-1 rounded-xl px-3 py-2.5" style={{ background: 'var(--ledger-sunken)' }}>
          <div className="label-caps" style={{ color: 'var(--ledger-ink-3)' }}>{tile.label}</div>
          <div className="mt-1 font-ledger-mono text-[14px] font-bold" style={{ color: 'var(--ledger-ink-1)' }}>
            {formatWholeCurrency(tile.value)}
          </div>
        </div>
      ))}
    </div>
  </div>
);

/** "Gelecek N ay" — selectable monthly forecast bars. */
export const FutureMonthsCard: React.FC<{ months: FuturePaymentMonth[]; barHeight?: number; scrollable?: boolean }> = ({
  months,
  barHeight = 72,
  scrollable = false,
}) => {
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  if (!months.length) return null;

  const max = Math.max(...months.map((m) => m.total), 1);
  const avg = months.reduce((sum, m) => sum + m.total, 0) / months.length;
  const selected = months.find((m) => m.month === selectedKey) ?? null;

  return (
    <div className="p-[18px]" style={cardStyle}>
      <div className="flex items-baseline justify-between">
        <div className="label-caps" style={{ color: 'var(--ledger-ink-3)' }}>Gelecek {months.length} Ay</div>
        <div className="font-ledger-mono text-[11px]" style={{ color: 'var(--ledger-ink-3)' }}>
          ort. {formatWholeCurrency(avg)}
        </div>
      </div>

      <div
        className={scrollable ? 'ht2-future-chart-scroll' : undefined}
        role={scrollable ? 'region' : undefined}
        aria-label={scrollable ? `Gelecek ${months.length} ayın taksit grafiği` : undefined}
        tabIndex={scrollable ? 0 : undefined}
      >
      <div className="mt-3 flex items-end gap-1.5" style={{
        height: barHeight + 44,
        minWidth: scrollable ? months.length * 48 + (months.length - 1) * 6 : undefined,
      }}>
        {months.map((m, index) => {
          const isSelected = selected?.month === m.month;
          const [name, year] = m.label.split(' ');
          return (
            <button
              key={m.month}
              type="button"
              onClick={() => setSelectedKey(isSelected ? null : m.month)}
              aria-pressed={isSelected}
              aria-label={`${m.label}: ${formatWholeCurrency(m.total)}`}
              className="flex flex-1 flex-col items-center"
              style={{ minWidth: 0, flex: scrollable ? '1 0 48px' : undefined }}
            >
              <div
                className="font-ledger-mono text-[9px] font-bold leading-none"
                style={{
                  color: isSelected ? 'var(--theme-accent)' : 'var(--ledger-ink-3)',
                  opacity: isSelected ? 1 : 0.85,
                  marginBottom: 4,
                  fontSize: scrollable ? 11 : undefined,
                  whiteSpace: scrollable ? 'nowrap' : undefined,
                }}
              >
                {formatCompactCurrency(m.total)}
              </div>
              <div className="flex w-full items-end justify-center" style={{ height: barHeight }}>
                <div
                  className="ledger-bar-in"
                  style={{
                    width: '100%',
                    maxWidth: 22,
                    height: `${m.total > 0 ? Math.max((m.total / max) * 100, 6) : 0}%`,
                    borderRadius: 6,
                    background: isSelected
                      ? 'var(--theme-accent)'
                      : 'color-mix(in srgb, var(--theme-accent) 38%, transparent)',
                    animationDelay: `${index * 40}ms`,
                    transition: 'background 200ms ease, height 250ms ease',
                  }}
                />
              </div>
              <div
                className="mt-2 text-[9px] font-bold uppercase leading-none"
                style={{ color: isSelected ? 'var(--ledger-ink-1)' : 'var(--ledger-ink-3)', letterSpacing: 0.3, fontSize: scrollable ? 11 : undefined }}
              >
                {name?.slice(0, 3)}
              </div>
              <div
                className="mt-0.5 text-[8px] font-semibold leading-none"
                style={{ color: 'var(--ledger-ink-3)', opacity: 0.7, fontSize: scrollable ? 10 : undefined }}
              >
                {year?.slice(-2)}
              </div>
            </button>
          );
        })}
      </div>
      </div>

      {scrollable && months.length > 6 ? (
        <p className="ht2-future-chart-hint">Diğer aylar için yana kaydır →</p>
      ) : null}

      {selected ? (
        <div
          className="mt-3 flex items-center justify-between rounded-xl px-3 py-2.5"
          style={{ background: 'var(--ledger-sunken)' }}
        >
          <div>
            <div className="label-caps" style={{ color: 'var(--ledger-ink-3)' }}>{selected.label}</div>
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

/** "Ödeme takvimi" — the next 30 days grouped by proximity. */
export const PaymentScheduleCard: React.FC<{ model: UpcomingPaymentsModel; padX?: number }> = ({
  model,
  padX = 18,
}) => (
  <div className="py-1.5" style={cardStyle}>
    <div className="label-caps pb-2 pt-3" style={{ color: 'var(--ledger-ink-3)', paddingInline: padX }}>
      Ödeme takvimi
    </div>
    {model.items.map((item, index) => {
      const group = paymentGroup(item.daysUntil);
      const previous = model.items[index - 1];
      const showGroup = !previous || paymentGroup(previous.daysUntil) !== group;
      const status = paymentStatus(item);
      return (
        <React.Fragment key={item.id}>
          {showGroup ? (
            <div
              className="border-t pb-1 pt-4 text-[13px] font-bold"
              style={{ borderColor: 'var(--ledger-hairline)', color: 'var(--ledger-ink-2)', paddingInline: padX }}
            >
              {group}
            </div>
          ) : null}
          <div
            className="flex items-center gap-3 py-2.5"
            style={{ borderTop: '0.5px solid var(--ledger-hairline)', paddingInline: padX }}
          >
            <div className="grid h-[42px] w-[42px] shrink-0 place-items-center rounded-xl" style={{ background: 'var(--ledger-sunken)' }}>
              <div className="text-center">
                <div className="font-ledger-mono text-[16px] font-extrabold leading-none" style={{ color: 'var(--ledger-ink-1)' }}>
                  {item.daysUntil}
                </div>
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
                <span className="text-[11px] font-semibold" style={{ color: status.color }}>{status.text}</span>
              </div>
            </div>
            <div className="font-ledger-mono text-[14px] font-bold" style={{ color: 'var(--ledger-ink-1)' }}>
              {formatWholeCurrency(Math.abs(item.amount) / 1000)}
            </div>
          </div>
        </React.Fragment>
      );
    })}
  </div>
);

/** Narrative lead shared by both Gelecek views. */
export const GelecekNarrative: React.FC<{ model: UpcomingPaymentsModel; className?: string }> = ({
  model,
  className = 'display-l mb-4 mt-1',
}) => (
  <p className={className}>
    <span style={{ color: 'var(--ink-narrative)' }}>Önümüzdeki 14 günde </span>
    <span style={{ color: 'var(--ledger-ink-1)' }}>{formatWholeCurrency(model.total14)}</span>
    <span style={{ color: 'var(--ink-narrative)' }}> planlı ödemen var</span>
    {model.fixed14 > 0 ? (
      <>
        <span style={{ color: 'var(--ink-narrative)' }}> — sabit kısmı </span>
        <span style={{ color: 'var(--ledger-ink-1)' }}>{formatWholeCurrency(model.fixed14)}</span>
      </>
    ) : null}
    <span style={{ color: 'var(--ink-narrative)' }}>.</span>
  </p>
);
