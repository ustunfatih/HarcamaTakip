import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ReportData } from '../../../types';
import { formatCurrency, formatDateRange } from '../../../utils';
import { isExpenseTransaction } from '../../../utils/transactionSemantics.js';
import { getCalendarHeatRange, getCalendarHeatStyle } from './calendarHeatmap';

const dateKey = (year: number, month: number, day: number) =>
  `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

export const SpendingCalendar: React.FC<{ reportData: ReportData }> = ({ reportData }) => {
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [calendarMonth, setCalendarMonth] = useState(() =>
    new Date(`${reportData.endDate.slice(0, 7)}-01T12:00:00`)
  );
  const symbol = reportData.currencySymbol || '₺';
  const expenses = useMemo(() =>
    reportData.categories.flatMap((category) => category.transactions)
      .filter((item) => isExpenseTransaction(item) &&
        item.date >= reportData.startDate && item.date <= reportData.endDate)
      .sort((a, b) => b.date.localeCompare(a.date)),
    [reportData.categories, reportData.startDate, reportData.endDate],
  );
  const spendingByDay = useMemo(() => {
    const days = new Map<string, { count: number; total: number }>();
    expenses.forEach((item) => {
      const day = days.get(item.date) || { count: 0, total: 0 };
      day.count += 1;
      day.total += Math.abs(item.amount) / 1000;
      days.set(item.date, day);
    });
    return days;
  }, [expenses]);
  const selected = selectedDay && spendingByDay.has(selectedDay) ? selectedDay : null;
  const visible = selected ? expenses.filter((item) => item.date === selected) : expenses;
  const total = expenses.reduce((sum, item) => sum + Math.abs(item.amount) / 1000, 0);
  const year = calendarMonth.getFullYear();
  const month = calendarMonth.getMonth();
  const today = new Date();
  const todayKey = dateKey(today.getFullYear(), today.getMonth(), today.getDate());
  const missingTotal = Math.round((reportData.totalSpent - total) * 100) / 100;
  const heatRange = getCalendarHeatRange(
    Array.from(spendingByDay.entries())
      .filter(([key]) => key.startsWith(dateKey(year, month, 1).slice(0, 7)))
      .map(([, spending]) => spending.total),
  );
  const offset = (new Date(year, month, 1).getDay() + 6) % 7;
  const dayCount = new Date(year, month + 1, 0).getDate();
  const firstMonth = new Date(`${reportData.startDate.slice(0, 7)}-01T12:00:00`).getTime();
  const lastMonth = new Date(`${reportData.endDate.slice(0, 7)}-01T12:00:00`).getTime();
  const changeMonth = (delta: number) => {
    setCalendarMonth(new Date(year, month + delta, 1, 12));
    setSelectedDay(null);
  };

  return (
    <section className='ht2-card ht2-spending-calendar'>
      <h2>Harcama takvimi</h2>
      <p className='ht2-muted'>
        {formatDateRange(reportData.startDate, reportData.endDate)} · {formatCurrency(total, symbol)}
      </p>
      <div className='ht2-calendar-heading'>
        <button type='button' className='ht2-icon-button' aria-label='Önceki ay'
          disabled={calendarMonth.getTime() <= firstMonth} onClick={() => changeMonth(-1)}>
          <ChevronLeft size={18} aria-hidden='true' />
        </button>
        <strong>{calendarMonth.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' })}</strong>
        <button type='button' className='ht2-icon-button' aria-label='Sonraki ay'
          disabled={calendarMonth.getTime() >= lastMonth} onClick={() => changeMonth(1)}>
          <ChevronRight size={18} aria-hidden='true' />
        </button>
      </div>
      <div className='ht2-calendar' role='group' aria-label='Harcama günü seç'>
        <div className='ht2-weekdays'>
          {['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].map((day) => <span key={day}>{day}</span>)}
        </div>
        <div className='ht2-calendar-days'>
          {Array.from({ length: offset }, (_, index) => <span key={`empty-${index}`} />)}
          {Array.from({ length: dayCount }, (_, index) => {
            const day = index + 1;
            const key = dateKey(year, month, day);
            const spending = spendingByDay.get(key);
            return (
              <button type='button' key={key} disabled={!spending}
                style={getCalendarHeatStyle(spending?.total || 0, heatRange)}
                aria-pressed={selected === key}
                data-today={key === todayKey ? 'true' : undefined}
                aria-current={key === todayKey ? 'date' : undefined}
                aria-label={`${day} ${calendarMonth.toLocaleDateString('tr-TR', { month: 'long' })}, ${spending?.count || 0} harcama${spending ? `, ${formatCurrency(spending.total, symbol)}` : ''}`}
                onClick={() => setSelectedDay(selected === key ? null : key)}>
                <span>{day}</span>
                {spending ? <i aria-hidden='true' /> : null}
              </button>
            );
          })}
        </div>
      </div>
      <div className='ht2-calendar-legend' aria-hidden='true'>
        <span>Az</span>
        {[0, .5, 1].map((level) => (
          <i key={level} style={getCalendarHeatStyle(level + .001, { min: 0, max: 1.001 })} />
        ))}
        <span>Çok harcama</span>
        <span className='ht2-calendar-today-key'><b /> Bugün</span>
      </div>
      {missingTotal > 0.5 ? (
        <p className='ht2-muted'>
          Takvim {formatCurrency(total, symbol)} gösteriyor; rapor toplamı {formatCurrency(reportData.totalSpent, symbol)}.
          Fark ({formatCurrency(missingTotal, symbol)}) tarihi eksik harcamalardan oluşuyor, takvimde yer almıyor.
        </p>
      ) : null}
      <div className='ht2-schedule' aria-live='polite'>
        <div className='ht2-section-heading'>
          <h3>{selected
            ? new Date(`${selected}T12:00:00`).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })
            : 'Seçili dönemin harcamaları'}</h3>
          {selected ? <button type='button' className='ht2-text-button' onClick={() => setSelectedDay(null)}>Tümünü göster</button> : null}
        </div>
        <p className='ht2-muted'>
          {visible.length} harcama · {formatCurrency(selected ? spendingByDay.get(selected)!.total : total, symbol)}
        </p>
        {visible.length === 0 ? <p className='ht2-empty'>Bu dönemde harcama yok.</p> : (
          <div className='ht2-spending-list' key={selected || 'all'} tabIndex={0} role='region' aria-label='Gerçek harcama işlemleri'>
            {visible.map((item) => (
              <div className='ht2-payment-row' key={`${item.id}-${item.date}`}>
                <div>
                  <span>{item.payee_name || item.category_name || 'Harcama'}</span>
                  <small>{new Date(`${item.date}T12:00:00`).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })} · {item.category_name || 'Kategorisiz'}</small>
                </div>
                <strong>{formatCurrency(Math.abs(item.amount) / 1000, symbol)}</strong>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
