import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { FuturePaymentMonth, ReportData } from '../../../types';
import { formatCurrency } from '../../../utils';
import { buildFuturePaymentMonths } from '../../../utils/futurePayments';
import { FutureMonthsCard } from '../shared/GelecekCards';
import Loader from '../../ui/Loader';
import { getCalendarHeatRange, getCalendarHeatStyle } from './calendarHeatmap';

const dateKey = (year: number, month: number, day: number) =>
  `${year}-${String(month + 1).padStart(2, '0')}-${
    String(day).padStart(2, '0')
  }`;

export const Installments: React.FC<{ reportData: ReportData }> = (
  { reportData },
) => {
  const isLoading = reportData.futurePaymentsByMonth === undefined;
  const [monthsAhead, setMonthsAhead] = useState<6 | 12>(6);
  const today = new Date();
  const todayKey = dateKey(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
  );
  const horizon = new Date(today.getFullYear(), today.getMonth() + monthsAhead, 0);
  const periodStart = todayKey;
  const periodEnd = dateKey(horizon.getFullYear(), horizon.getMonth(), horizon.getDate());
  const periodLabel = `Önümüzdeki ${monthsAhead} ay`;
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [calendarMonth, setCalendarMonth] = useState(() =>
    new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  );
  const symbol = reportData.currencySymbol || '₺';
  const payments = useMemo(
    () =>
      (reportData.futurePaymentsByMonth || [])
        .flatMap((item) => item.categories.flatMap((category) => category.transactions))
        .filter((item) =>
          item.amount < 0 && item.date >= periodStart &&
          item.date >= todayKey && item.date <= periodEnd
        )
        .sort((a, b) => a.date.localeCompare(b.date)),
    [reportData.futurePaymentsByMonth, periodStart, periodEnd, todayKey],
  );
  const months = useMemo<FuturePaymentMonth[]>(
    () => {
      const monthlyPayments = buildFuturePaymentMonths(payments);
      return Array.from({ length: monthsAhead }, (_, index) => {
        const date = new Date(today.getFullYear(), today.getMonth() + index, 1);
        const key = dateKey(date.getFullYear(), date.getMonth(), 1).slice(0, 7);
        return monthlyPayments.find((item) => item.month === key) || {
          month: key,
          label: date.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' }).toLocaleUpperCase('tr-TR'),
          total: 0,
          categories: [],
        };
      });
    },
    [payments, monthsAhead, todayKey],
  );
  const paymentsByDay = useMemo(
    () => {
      const days = new Map<string, { count: number; total: number }>();
      payments.forEach((item) => {
        const day = days.get(item.date) || { count: 0, total: 0 };
        day.count += 1;
        day.total += Math.abs(item.amount) / 1000;
        days.set(item.date, day);
      });
      return days;
    },
    [payments],
  );
  const selected = selectedDay && paymentsByDay.has(selectedDay)
    ? selectedDay
    : null;
  const visible = selected
    ? payments.filter((item) => item.date === selected)
    : payments;
  const periodTotal = payments.reduce(
    (sum, item) => sum + Math.abs(item.amount) / 1000,
    0,
  );
  const year = calendarMonth.getFullYear();
  const month = calendarMonth.getMonth();
  const heatRange = getCalendarHeatRange(
    Array.from(paymentsByDay.entries())
      .filter(([key]) => key.startsWith(dateKey(year, month, 1).slice(0, 7)))
      .map(([, payment]) => payment.total),
  );
  const offset = (new Date(year, month, 1).getDay() + 6) % 7;
  const dayCount = new Date(year, month + 1, 0).getDate();
  const firstMonth = new Date(`${periodStart.slice(0, 7)}-01T00:00:00`)
    .getTime();
  const lastMonth = new Date(`${periodEnd.slice(0, 7)}-01T00:00:00`).getTime();
  const choosePeriod = (value: 6 | 12) => {
    setMonthsAhead(value);
    setSelectedDay(null);
    setCalendarMonth(
      new Date(today.getFullYear(), today.getMonth(), 1),
    );
  };
  const changeMonth = (delta: number) => {
    setCalendarMonth(new Date(year, month + delta, 1));
    setSelectedDay(null);
  };

  return (
    <section className='ht2-installments'>
      <div className='ht2-period-row'>
        <label htmlFor='installment-period'>Taksitler</label>
        <select
          id='installment-period'
          className='ht2-button'
          value={monthsAhead}
          onChange={(event) => choosePeriod(Number(event.target.value) === 12 ? 12 : 6)}
        >
          <option value='6'>6 ay</option>
          <option value='12'>12 ay</option>
        </select>
      </div>
      <div className='ht2-total'>
        <p className='ht2-eyebrow'>TAKSİTLER VE PLANLI ÖDEMELER</p>
        <h1>{isLoading ? '—' : formatCurrency(periodTotal, symbol)}</h1>
        <p className='ht2-muted'>
          {isLoading
            ? 'Planlı ödemeler hazırlanıyor…'
            : `${periodLabel} · ${payments.length} planlı ödeme / taksit.`}
        </p>
      </div>
      <FutureMonthsCard
        key={monthsAhead}
        months={isLoading ? [] : months}
        barHeight={110}
        scrollable
      />
      {!isLoading
        ? (
          <div className='ht2-card'>
            <h2>Aylara göre ödemeler</h2>
            <table className='ht2-payment-table'>
              <thead>
                <tr>
                  <th>Ay</th>
                  <th>Toplam</th>
                </tr>
              </thead>
              <tbody>
                {months.map((item) => (
                  <tr key={item.month}>
                    <td>{item.label}</td>
                    <td>{formatCurrency(item.total, symbol)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
        : null}
      <div className='ht2-card'>
        <h2>Ödeme takvimi</h2>
        <p className='ht2-muted'>
          {periodLabel} · {formatCurrency(
            payments.reduce(
              (sum, item) => sum + Math.abs(item.amount) / 1000,
              0,
            ),
            symbol,
          )}
        </p>
        {isLoading
          ? (
            <div className='ht2-empty'>
              <Loader size={32} />
              <p>Ödemeler yükleniyor…</p>
            </div>
          )
          : (
            <>
              <div className='ht2-calendar-heading'>
                <button
                  className='ht2-icon-button'
                  aria-label='Önceki ay'
                  disabled={calendarMonth.getTime() <= firstMonth}
                  onClick={() => changeMonth(-1)}
                >
                  <ChevronLeft size={18} />
                </button>
                <strong>
                  {calendarMonth.toLocaleDateString('tr-TR', {
                    month: 'long',
                    year: 'numeric',
                  })}
                </strong>
                <button
                  className='ht2-icon-button'
                  aria-label='Sonraki ay'
                  disabled={calendarMonth.getTime() >= lastMonth}
                  onClick={() => changeMonth(1)}
                >
                  <ChevronRight size={18} />
                </button>
              </div>
              <div
                className='ht2-calendar'
                role='group'
                aria-label='Ödeme günü seç'
              >
                <div className='ht2-weekdays'>
                  {['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].map(
                    (day) => <span key={day}>{day}</span>,
                  )}
                </div>
                <div className='ht2-calendar-days'>
                  {Array.from(
                    { length: offset },
                    (_, index) => <span key={`empty-${index}`} />,
                  )}
                  {Array.from({ length: dayCount }, (_, index) => {
                    const day = index + 1;
                    const key = dateKey(year, month, day);
                    const payment = paymentsByDay.get(key);
                    const available = !!payment;
                    const count = payment?.count || 0;
                    return (
                      <button
                        key={key}
                        disabled={!available}
                        style={getCalendarHeatStyle(payment?.total || 0, heatRange)}
                        aria-pressed={selected === key}
                        aria-label={`${day} ${
                          calendarMonth.toLocaleDateString('tr-TR', {
                            month: 'long',
                          })
                        }, ${count} ödeme${payment ? `, ${formatCurrency(payment.total, symbol)}` : ''}`}
                        onClick={() =>
                          setSelectedDay(selected === key ? null : key)}
                      >
                        <span>{day}</span>
                        {available ? <i aria-hidden='true' /> : null}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className='ht2-schedule' aria-live='polite'>
                <div className='ht2-section-heading'>
                  <h3>
                    {selected
                      ? new Date(`${selected}T12:00:00`).toLocaleDateString(
                        'tr-TR',
                        { day: 'numeric', month: 'long' },
                      )
                      : 'Tüm yaklaşan ödemeler'}
                  </h3>
                  {selected
                    ? (
                      <button
                        className='ht2-text-button'
                        onClick={() => setSelectedDay(null)}
                      >
                        Tümünü göster
                      </button>
                    )
                    : null}
                </div>
                {visible.length === 0
                  ? (
                    <p className='ht2-empty'>
                      Bu dönemde yaklaşan planlı ödeme yok.
                    </p>
                  )
                  : visible.map((item) => (
                    <div
                      className='ht2-payment-row'
                      key={`${item.id}-${item.date}`}
                    >
                      <div>
                        <span>
                          {item.payee_name || item.category_name ||
                            'Planlı ödeme'}
                        </span>
                        <small>
                          {new Date(`${item.date}T12:00:00`).toLocaleDateString(
                            'tr-TR',
                            { day: 'numeric', month: 'short' },
                          )} · {item.isRecurring
                            ? 'Tekrarlayan'
                            : 'Taksit / planlı ödeme'}
                        </small>
                      </div>
                      <strong>
                        {formatCurrency(Math.abs(item.amount) / 1000, symbol)}
                      </strong>
                    </div>
                  ))}
              </div>
            </>
          )}
      </div>
    </section>
  );
};
