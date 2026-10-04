import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ReportData } from '../../../types';
import { formatCurrency } from '../../../utils';
import { FutureMonthsCard } from '../shared/GelecekCards';
import Loader from '../../ui/Loader';

const dateKey = (year: number, month: number, day: number) =>
  `${year}-${String(month + 1).padStart(2, '0')}-${
    String(day).padStart(2, '0')
  }`;

export const Installments: React.FC<{ reportData: ReportData }> = (
  { reportData },
) => {
  const isLoading = reportData.upcomingScheduled === undefined;
  const [period, setPeriod] = useState('next30');
  const today = new Date();
  const todayKey = dateKey(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
  );
  const horizon = new Date(today);
  horizon.setDate(horizon.getDate() + 30);
  const periodStart = period === 'next30' ? todayKey : `${period}-01`;
  const periodEnd = period === 'next30'
    ? dateKey(horizon.getFullYear(), horizon.getMonth(), horizon.getDate())
    : dateKey(
      Number(period.slice(0, 4)),
      Number(period.slice(5, 7)) - 1,
      new Date(Number(period.slice(0, 4)), Number(period.slice(5, 7)), 0)
        .getDate(),
    );
  const periodLabel = period === 'next30'
    ? 'Önümüzdeki 30 gün'
    : new Date(`${period}-01T12:00:00`).toLocaleDateString('tr-TR', {
      month: 'long',
      year: 'numeric',
    });
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [calendarMonth, setCalendarMonth] = useState(() =>
    new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  );
  const symbol = reportData.currencySymbol || '₺';
  const payments = useMemo(
    () =>
      (reportData.upcomingScheduled || [])
        .filter((item) =>
          item.amount < 0 && item.date >= periodStart &&
          item.date >= todayKey && item.date <= periodEnd
        )
        .sort((a, b) => a.date.localeCompare(b.date)),
    [reportData.upcomingScheduled, periodStart, periodEnd, todayKey],
  );
  const daysWithPayments = useMemo(
    () => new Set(payments.map((item) => item.date)),
    [payments],
  );
  const selected = selectedDay && daysWithPayments.has(selectedDay)
    ? selectedDay
    : null;
  const visible = selected
    ? payments.filter((item) => item.date === selected)
    : payments;
  const periodTotal = payments.reduce(
    (sum, item) => sum + Math.abs(item.amount) / 1000,
    0,
  );
  const availableMonths = [
    ...new Set(
      (reportData.upcomingScheduled || [])
        .filter((item) => item.amount < 0 && item.date >= todayKey)
        .map((item) => item.date.slice(0, 7)),
    ),
  ].sort();
  const year = calendarMonth.getFullYear();
  const month = calendarMonth.getMonth();
  const offset = (new Date(year, month, 1).getDay() + 6) % 7;
  const dayCount = new Date(year, month + 1, 0).getDate();
  const firstMonth = new Date(`${periodStart.slice(0, 7)}-01T00:00:00`)
    .getTime();
  const lastMonth = new Date(`${periodEnd.slice(0, 7)}-01T00:00:00`).getTime();
  const choosePeriod = (value: string) => {
    setPeriod(value);
    setSelectedDay(null);
    setCalendarMonth(
      value === 'next30'
        ? new Date(today.getFullYear(), today.getMonth(), 1)
        : new Date(`${value}-01T00:00:00`),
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
          value={period}
          onChange={(event) => choosePeriod(event.target.value)}
        >
          <option value='next30'>Önümüzdeki 30 gün</option>
          {availableMonths.map((month) => (
            <option key={month} value={month}>
              {new Date(`${month}-01T12:00:00`).toLocaleDateString('tr-TR', {
                month: 'long',
                year: 'numeric',
              })}
            </option>
          ))}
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
        months={reportData.futurePaymentsByMonth || []}
        barHeight={110}
      />
      {reportData.futurePaymentsByMonth?.length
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
                {reportData.futurePaymentsByMonth.map((item) => (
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
                    const available = daysWithPayments.has(key);
                    const count = payments.filter((item) =>
                      item.date === key
                    ).length;
                    return (
                      <button
                        key={key}
                        disabled={!available}
                        aria-pressed={selected === key}
                        aria-label={`${day} ${
                          calendarMonth.toLocaleDateString('tr-TR', {
                            month: 'long',
                          })
                        }, ${count} ödeme`}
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
