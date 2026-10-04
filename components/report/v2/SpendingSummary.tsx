import React, { useId, useMemo, useState } from 'react';
import { ArrowLeft, ChevronRight } from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CategorySpending, ReportData } from '../../../types';
import { formatCurrency } from '../../../utils';
import { getStableCategoryColor } from '../mobile/categoryColors';
import {
  isExpenseTransaction,
  payeeIdentityKey,
} from '../../../utils/transactionSemantics.js';

export const SpendingSummary: React.FC<
  { reportData: ReportData; hideDetails: boolean }
> = ({ reportData, hideDetails }) => {
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const category = reportData.categories.find((item) =>
    item.categoryId === categoryId
  );
  const symbol = reportData.currencySymbol || '₺';
  const categories = useMemo(
    () =>
      reportData.categories.filter((item) => item.totalAmount > 0).sort((
        a,
        b,
      ) => b.totalAmount - a.totalAmount),
    [reportData.categories],
  );
  const categoryTotal = categories.reduce(
    (sum, item) => sum + item.totalAmount,
    0,
  );
  const chartTotal = Math.max(categoryTotal, reportData.totalSpent, 0);
  let offset = 0;
  const segments = categories.map((item) => {
    const start = offset;
    offset += chartTotal > 0 ? item.totalAmount / chartTotal * 100 : 0;
    return `${(item.color ||
      getStableCategoryColor(
        item.categoryId,
        item.categoryName,
      ))} ${start}% ${offset}%`;
  });
  if (offset < 100) segments.push(`var(--ledger-hairline) ${offset}% 100%`);
  const currentLabel = reportData.comparisonConfig?.currentLabel ||
    'Seçili dönem';
  const previousLabel = reportData.comparisonConfig?.previousLabel ||
    'Önceki dönem';
  const chartId = useId();

  if (category && !hideDetails) {
    return (
      <CategoryDetails
        key={category.categoryId}
        category={category}
        currencySymbol={symbol}
        onBack={() => setCategoryId(null)}
      />
    );
  }

  return (
    <div className='ht2-summary'>
      <section className='ht2-total' aria-label='Toplam harcama'>
        <p className='ht2-eyebrow'>TOPLAM HARCAMA</p>
        <h1>{formatCurrency(reportData.totalSpent, symbol)}</h1>
        <p className='ht2-muted'>
          {new Date(`${reportData.startDate}T12:00:00`).toLocaleDateString(
            'tr-TR',
          )} – {new Date(`${reportData.endDate}T12:00:00`).toLocaleDateString(
            'tr-TR',
          )}
        </p>
      </section>
      <section className='ht2-card ht2-trend' aria-labelledby={chartId}>
        <h2 id={chartId}>Harcamanın seyri</h2>
        <div className='ht2-chart-legend'>
          <span>
            <b />
            {currentLabel}
          </span>
          <span>
            <b className='previous' />
            {previousLabel}
          </span>
        </div>
        {reportData.comparisonData?.length
          ? (
            <div className='ht2-line-chart'>
              <ResponsiveContainer width='100%' height='100%'>
                <LineChart
                  data={reportData.comparisonData}
                  margin={{ top: 16, right: 16, left: 0, bottom: 4 }}
                  accessibilityLayer
                >
                  <CartesianGrid
                    vertical={false}
                    stroke='var(--ledger-hairline)'
                  />
                  <XAxis
                    dataKey='label'
                    minTickGap={30}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: 'var(--ledger-ink-3)', fontSize: 12 }}
                  />
                  <YAxis
                    width={48}
                    tickCount={4}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: 'var(--ledger-ink-3)', fontSize: 11 }}
                    tickFormatter={(value) =>
                      `${symbol}${
                        new Intl.NumberFormat('tr-TR', {
                          notation: 'compact',
                          maximumFractionDigits: 1,
                        }).format(value)
                      }`}
                  />
                  <Tooltip
                    contentStyle={{
                      background: 'var(--ledger-surface)',
                      border: '1px solid var(--ledger-hairline)',
                      borderRadius: 12,
                      color: 'var(--ledger-ink-1)',
                    }}
                    formatter={(
                      value,
                      name,
                    ) => [formatCurrency(Number(value), symbol), name]}
                    labelFormatter={(label) =>
                      `${
                        reportData.comparisonConfig?.type === 'monthly'
                          ? ''
                          : 'Gün '
                      }${label}`}
                  />
                  <Line
                    dataKey='previous'
                    name={previousLabel}
                    stroke='var(--ledger-ink-3)'
                    strokeWidth={2}
                    strokeDasharray='2 6'
                    strokeLinecap='round'
                    dot={false}
                    isAnimationActive={false}
                  />
                  <Line
                    dataKey='current'
                    name={currentLabel}
                    stroke='var(--theme-accent)'
                    strokeWidth={3}
                    dot={false}
                    connectNulls={false}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )
          : (
            <p className='ht2-muted'>
              Bu dönem için karşılaştırma grafiği bulunmuyor.
            </p>
          )}
      </section>
      <section className='ht2-card'>
        <div className='ht2-section-heading'>
          <h2>Kategoriler</h2>
          <span className='ht2-muted'>{categories.length} kategori</span>
        </div>
        <div
          className='ht2-donut'
          style={{
            background: chartTotal > 0
              ? `conic-gradient(${segments.join(',')})`
              : 'var(--ledger-hairline)',
          }}
          role='img'
          aria-label={`Kategori dağılımı, toplam ${
            formatCurrency(chartTotal, symbol)
          }. Tutarlar aşağıda listelenmiştir.`}
        >
          <div>
            <span>DAĞILIM</span>
            <strong>{categories.length}</strong>
            <span>kategori</span>
          </div>
        </div>
        {categories.length === 0
          ? <p className='ht2-empty'>Bu dönemde kategori harcaması yok.</p>
          : null}
        {categories.map((item) => {
          const content = (
            <>
              <span
                className='ht2-category-dot'
                style={{
                  background: item.color ||
                    getStableCategoryColor(item.categoryId, item.categoryName),
                }}
              />
              <span className='ht2-category-name'>
                {item.categoryName}
                <small>
                  %{(chartTotal ? item.totalAmount / chartTotal * 100 : 0)
                    .toLocaleString('tr-TR', { maximumFractionDigits: 1 })}
                </small>
              </span>
              <strong>{formatCurrency(item.totalAmount, symbol)}</strong>
              {!hideDetails
                ? <ChevronRight size={17} aria-hidden='true' />
                : null}
            </>
          );
          return hideDetails
            ? (
              <div key={item.categoryId} className='ht2-category-row'>
                {content}
              </div>
            )
            : (
              <button
                key={item.categoryId}
                type='button'
                className='ht2-category-row'
                onClick={() => {
                  setCategoryId(item.categoryId);
                  window.scrollTo({ top: 0, behavior: 'instant' });
                }}
                aria-label={`${item.categoryName}, ${
                  formatCurrency(item.totalAmount, symbol)
                }. Satıcı detaylarını aç`}
              >
                {content}
              </button>
            );
        })}
        {Math.abs(categoryTotal - reportData.totalSpent) > .01
          ? (
            <p className='ht2-muted'>
              Kategori toplamı{' '}
              {formatCurrency(categoryTotal, symbol)}. Rapor toplamıyla fark
              dağılıma yansıtılmıştır.
            </p>
          )
          : null}
      </section>
    </div>
  );
};

const CategoryDetails: React.FC<
  { category: CategorySpending; currencySymbol: string; onBack: () => void }
> = ({ category, currencySymbol, onBack }) => {
  const [payee, setPayee] = useState<string | null>(null);
  const expenses = useMemo(
    () =>
      category.transactions.filter(isExpenseTransaction).sort((a, b) =>
        b.date.localeCompare(a.date)
      ),
    [category.transactions],
  );
  const merchants = useMemo(() => {
    const grouped = new Map<
      string,
      { id: string; name: string; amount: number; count: number }
    >();
    for (const transaction of expenses) {
      const id = payeeIdentityKey(transaction);
      const entry = grouped.get(id) ||
        {
          id,
          name: transaction.payee_name || 'Satıcı belirtilmemiş',
          amount: 0,
          count: 0,
        };
      entry.amount += Math.abs(transaction.amount) / 1000;
      entry.count += 1;
      grouped.set(id, entry);
    }
    return [...grouped.values()].sort((a, b) => b.amount - a.amount);
  }, [expenses]);
  const selected = merchants.find((item) => item.id === payee);
  const transactions = payee
    ? expenses.filter((item) => payeeIdentityKey(item) === payee)
    : [];
  return (
    <section className='ht2-category-detail'>
      <button className='ht2-button' onClick={onBack}>
        <ArrowLeft size={17} /> Özet
      </button>
      <div className='ht2-total'>
        <p className='ht2-eyebrow'>KATEGORİ DETAYI</p>
        <h1 className='ht2-category-title'>{category.categoryName}</h1>
        <div className='ht2-detail-amount'>
          {formatCurrency(category.totalAmount, currencySymbol)}
        </div>
      </div>
      <div className='ht2-card'>
        <h2>Satıcılar</h2>
        {merchants.length === 0
          ? <p className='ht2-empty'>Satıcı detayı bulunmuyor.</p>
          : null}
        {merchants.map((item) => (
          <button
            key={item.id}
            className='ht2-category-row'
            aria-pressed={payee === item.id}
            onClick={() => setPayee(payee === item.id ? null : item.id)}
          >
            <span className='ht2-category-name'>
              {item.name}
              <small>{item.count} işlem</small>
            </span>
            <strong>{formatCurrency(item.amount, currencySymbol)}</strong>
            <ChevronRight size={17} />
          </button>
        ))}
      </div>
      {selected
        ? (
          <div className='ht2-card' aria-live='polite'>
            <h2>{selected.name}</h2>
            {transactions.map((transaction) => (
              <div className='ht2-payment-row' key={transaction.id}>
                <div>
                  {new Date(`${transaction.date}T12:00:00`).toLocaleDateString(
                    'tr-TR',
                  )}
                  <small>{transaction.memo}</small>
                </div>
                <strong>
                  {formatCurrency(
                    Math.abs(transaction.amount) / 1000,
                    currencySymbol,
                  )}
                </strong>
              </div>
            ))}
          </div>
        )
        : null}
    </section>
  );
};
