import { useMemo, useState } from 'react';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, XAxis, YAxis,
} from 'recharts';
import type { FuturePaymentMonth, LabSpendComparison, ReportData } from '../../types';
import { parseLocalDate } from '../../utils/dates';
import { localDateKey } from '../../utils/scheduledDate.js';
import { compact, dayLabel, type Expense } from './ChartLab';
import { formatLabMoney as formatCurrency, formatLabRange as formatDateRange } from './approvedLabFormat';
import { installmentFinishMap, recurringPriceSeries, spendBridge } from './approvedLabModel';
import { useLabHistory } from './useLabHistory';

const shortMonth = new Intl.DateTimeFormat('tr-TR', { month: 'short' });
const longMonth = new Intl.DateTimeFormat('tr-TR', { month: 'long', year: 'numeric' });
const compactAmounts = new Intl.NumberFormat('tr-TR', { notation: 'compact', maximumFractionDigits: 1 });
const monthDate = (month: string) => parseLocalDate(month + '-01');
const signed = (amount: number, symbol: string) => (amount > 0 ? '+' : '') + formatCurrency(amount, symbol);

export function SpendChangeBridge({ comparison, symbol }: { comparison?: LabSpendComparison; symbol: string }) {
  const [chosen, setChosen] = useState<string>();
  if (!comparison) return <p className='lab-review-empty'>Bu dönem için eş süreli karşılaştırma henüz hazır değil.</p>;

  const { current, previous, delta, movements } = spendBridge(comparison);
  const steps = [
    { id: 'previous', label: 'Önceki', previous, current: previous, delta: 0, from: 0, to: previous, total: true },
    ...movements.map((row) => ({ ...row, total: false })),
    { id: 'current', label: 'Bu dönem', previous: current, current, delta: 0, from: 0, to: current, total: true },
  ];
  const focus = steps.find((step) => step.id === chosen) ?? steps[1];
  const plot = steps.map((step) => ({
    ...step,
    short: step.label.length > 7 ? step.label.slice(0, 6) + '…' : step.label,
    range: [Math.min(step.from, step.to) / 1000, Math.max(step.from, step.to) / 1000],
  }));
  const deltaTone = delta > 0 ? 'negative' : delta < 0 ? 'positive' : 'neutral';

  return (
    <div className='lab-review-stack'>
      <div className='lab-review-hero'>
        <div>
          <p className='lab-review-muted'>Önceki döneme göre</p>
          <strong className='lab-review-number' data-tone={deltaTone}>{signed(delta / 1000, symbol)}</strong>
        </div>
        <dl className='lab-review-periods'>
          <div><dt>Bu dönem</dt><dd>{formatDateRange(comparison.current.start, comparison.current.end)}</dd></div>
          <div><dt>Önceki dönem</dt><dd>{formatDateRange(comparison.previous.start, comparison.previous.end)}</dd></div>
        </dl>
      </div>
      {movements.length ? (
        <div className='lab-review-bridge-chart' aria-hidden='true'>
          <ResponsiveContainer width='100%' height='100%'>
            <BarChart data={plot} margin={{ top: 8, right: 4, left: 0, bottom: 0 }} accessibilityLayer={false}>
              <CartesianGrid vertical={false} stroke='var(--ledger-hairline)' />
              <XAxis dataKey='id' axisLine={false} tickLine={false} interval={0}
                tickFormatter={(id) => plot.find((step) => step.id === id)?.short ?? id}
                tick={{ fill: 'var(--ledger-ink-3)', fontSize: 11 }} />
              <YAxis tickFormatter={(value) => compact(value, '')}
                width={37} tickCount={4} axisLine={false} tickLine={false} tick={{ fill: 'var(--ledger-ink-3)', fontSize: 11 }} />
              {plot.slice(0, -1).map((step, index) => (
                <ReferenceLine key={step.id} stroke='var(--ledger-ink-3)' strokeDasharray='3 4' strokeOpacity={0.55}
                  segment={[{ x: step.id, y: step.to / 1000 }, { x: plot[index + 1].id, y: step.to / 1000 }]} />
              ))}
              <Bar dataKey='range' radius={[4, 4, 0, 0]} isAnimationActive={false}
                onClick={(_, index) => setChosen(plot[index]?.id)}>
                {plot.map((step) => (
                  <Cell key={step.id}
                    fill={step.total ? 'var(--theme-accent)' : step.delta > 0 ? 'var(--ledger-neg)' : 'var(--ledger-pos)'}
                    opacity={step.id === focus.id ? 1 : 0.65}
                    cursor='pointer' />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : <p className='lab-review-muted'>Karşılaştırılan dönemlerde kategori toplamları aynı.</p>}
      <div className='lab-review-options' role='group' aria-label='Harcama farkındaki adımlar'>
        {steps.map((step) => (
          <button type='button' key={step.id} aria-pressed={focus.id === step.id} onClick={() => setChosen(step.id)}>
            {step.label}
          </button>
        ))}
      </div>
      <div className='lab-review-well' aria-live='polite'>
        <div className='lab-review-value-row'>
          <strong>{focus.label}</strong>
          <strong className='lab-review-money'>
            {focus.total ? formatCurrency(focus.to / 1000, symbol) : signed(focus.delta / 1000, symbol)}
          </strong>
        </div>
        {!focus.total ? (
          <p>Önceki {formatCurrency(focus.previous / 1000, symbol)} · Bu dönem {formatCurrency(focus.current / 1000, symbol)}</p>
        ) : null}
      </div>
    </div>
  );
}

export function InstallmentFinishMap({ months, symbol }: { months?: FuturePaymentMonth[]; symbol: string }) {
  const today = localDateKey(new Date()) ?? '';
  const timeline = useMemo(() => installmentFinishMap(
    (months ?? []).flatMap((month) => month.categories.flatMap((category) => category.transactions)),
    today,
  ), [months, today]);
  const [chosen, setChosen] = useState<string>();
  const highlighted = timeline.plans.find((plan) => plan.id === chosen) ?? timeline.plans[0];

  if (!months) return <p className='lab-review-empty'>Planlı ödemeler henüz alınamadı.</p>;
  if (!highlighted) return (
    <p className='lab-review-empty'>Önümüzdeki altı ayda taksit olarak işaretlenmiş planlı ödeme yok.</p>
  );

  return (
    <div className='lab-review-stack'>
      <div className='lab-review-hero'>
        <div>
          <p className='lab-review-muted'>Önümüzdeki 6 ay</p>
          <strong className='lab-review-number'>{formatCurrency(Object.values(timeline.totals).reduce((sum, value) => sum + value, 0) / 1000, symbol)}</strong>
        </div>
        <span className='lab-review-badge'>{timeline.plans.length} plan</span>
      </div>
      <div className='lab-review-plan-scroll'>
        <table className='lab-review-plan'>
          <caption className='lab-review-sr'>Planlanmış taksitlerin aylık dağılımı</caption>
          <thead>
            <tr><th scope='col'>Ödeme</th>
              {timeline.months.map((month) => <th key={month} scope='col' aria-label={longMonth.format(monthDate(month))}>{shortMonth.format(monthDate(month))}</th>)}
            </tr>
          </thead>
          <tbody>
            {timeline.plans.map((plan) => (
              <tr key={plan.id} data-selected={plan.id === highlighted.id}>
                <th scope='row'>
                  <button type='button' aria-pressed={plan.id === highlighted.id} onClick={() => setChosen(plan.id)}>{plan.label}</button>
                </th>
                {timeline.months.map((month) => {
                  const value = plan.months[month] ?? 0;
                  const last = plan.endDate?.startsWith(month) ?? false;
                  return (
                    <td key={month}>
                      <span className='lab-review-plan-cell' data-paid={value > 0} data-last={last} aria-hidden='true'>{last ? '●' : ''}</span>
                      <span className='lab-review-sr'>{value > 0 ? formatCurrency(value / 1000, symbol) : 'Ödeme yok'}{last ? ', son taksit' : ''}</span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr><th scope='row'>Toplam {symbol}</th>
              {timeline.months.map((month) => {
                const value = timeline.totals[month] / 1000;
                const formatted = formatCurrency(value, symbol);
                return <td key={month} aria-label={formatted} title={formatted}>{compactAmounts.format(value).replace(/\s/g, '')}</td>;
              })}
            </tr>
          </tfoot>
        </table>
      </div>
      <div className='lab-review-well' aria-live='polite'>
        <div className='lab-review-value-row'>
          <strong>{highlighted.label}</strong>
          {highlighted.endDate ? (
            <strong>Son taksit · {dayLabel(highlighted.endDate, { dateStyle: 'medium' })}</strong>
          ) : <strong>Bitiş bilgisi yok</strong>}
        </div>
        {highlighted.endDate ? (
          <p>Son taksit ayındaki planlı tutar {formatCurrency(highlighted.months[highlighted.endDate.slice(0, 7)] / 1000, symbol)}.</p>
        ) : <p>Bu plan için tarihli bir son taksit kaydı bulunamadı.</p>}
      </div>
    </div>
  );
}

export function RecurringPriceWatch({ report, inRange, symbol, sampleHistory }: {
  report: ReportData; inRange: Expense[]; symbol: string; sampleHistory?: Expense[];
}) {
  const { ref, status, expenses } = useLabHistory<HTMLDivElement>();
  const [chosen, setChosen] = useState<string>();
  const today = localDateKey(new Date()) ?? report.endDate;
  const through = report.endDate < today ? report.endDate : today;
  const series = useMemo(() => recurringPriceSeries([
    ...(sampleHistory ?? expenses).filter((row) => row.date < report.startDate),
    ...inRange,
  ], through), [expenses, inRange, report.startDate, sampleHistory, through]);
  const active = series.find((item) => item.id === chosen) ?? series[0];
  const latest = active?.payments[active.payments.length - 1];
  const previous = active?.payments[active.payments.length - 2];

  return (
    <div ref={ref} className='lab-review-stack'>
      {active && latest && previous ? (
        <>
          {series.length > 1 ? (
            <label className='lab-review-field'>
              Düzenli ödeme
              <select value={active.id} onChange={(event) => setChosen(event.target.value)}>
                {series.map((item) => <option value={item.id} key={item.id}>{item.payee} · {item.account}</option>)}
              </select>
            </label>
          ) : <p className='lab-review-label'>{active.payee} · {active.account}</p>}
          <div className='lab-review-hero'>
            <div>
              <p className='lab-review-muted'>Son ödeme · {dayLabel(latest.date)}</p>
              <strong className='lab-review-number'>{formatCurrency(latest.amount, symbol)}</strong>
            </div>
            <span className='lab-review-badge' data-tone={active.delta > 0 ? 'negative' : active.delta < 0 ? 'positive' : 'neutral'}>
              {active.delta ? signed(active.delta, symbol) : 'Tutar aynı'}
            </span>
          </div>
          <div className='lab-review-price-chart' aria-hidden='true'>
            <ResponsiveContainer width='100%' height='100%'>
              <AreaChart data={active.payments} margin={{ top: 5, right: 5, left: 5, bottom: 0 }} accessibilityLayer={false}>
                <XAxis dataKey='date' axisLine={false} tickLine={false} tickMargin={6} tickFormatter={(date) => shortMonth.format(parseLocalDate(date))}
                  tick={{ fill: 'var(--ledger-ink-3)', fontSize: 11 }} />
                <YAxis hide domain={[(minimum: number) => minimum * 0.92, (maximum: number) => maximum * 1.08]} />
                <Area type='stepAfter' dataKey='amount' stroke='var(--theme-accent)' strokeWidth={2.5} fill='var(--theme-accent)' fillOpacity={0.11}
                  dot={{ r: 2.5, fill: 'var(--theme-accent)' }} isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className='lab-review-well lab-review-value-row'>
            <strong>Önceki ödeme</strong>
            <strong className='lab-review-money'>{formatCurrency(previous.amount, symbol)}</strong>
          </div>
          <details className='lab-review-disclosure'>
            <summary>Görülen ödemeler</summary>
            <dl className='lab-review-list'>
              {active.payments.map((payment) => (
                <div key={payment.date}><dt>{dayLabel(payment.date, { dateStyle: 'medium' })}</dt>
                  <dd className='lab-review-money'>{formatCurrency(payment.amount, symbol)}</dd></div>
              ))}
            </dl>
          </details>
        </>
      ) : (
        <p className='lab-review-empty' role='status'>
          {status === 'idle' || status === 'loading'
            ? 'Ödeme geçmişi hazırlanıyor.'
            : status === 'error'
              ? 'Ödeme geçmişi şu anda alınamadı.'
              : 'Aynı hesapta en az üç ay üst üste görülen bir ödeme bulunamadı.'}
        </p>
      )}
    </div>
  );
}
