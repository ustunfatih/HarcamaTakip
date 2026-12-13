import { SummaryCharts } from '../../lab/ChartLab';
import React, { useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowUp, ChevronRight } from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CategorySpending, EffectiveBudget, ReportData } from '../../../types';
import { formatCurrency } from '../../../utils';
import { assignCategoryColors } from '../mobile/categoryColors';
import { SpendingCalendar } from './SpendingCalendar';
import { TotalHero } from './TotalHero';
import { UpcomingPaymentsPreview } from './UpcomingPaymentsPreview';
import { BudgetPaceCard } from './BudgetPaceCard';
import { CamGlassSurface } from '../../ui/glass/CamGlass';
import { PersonSplit } from './PersonSplit';
import { TopMerchants } from './TopMerchants';
import type { ReportFlagOption } from '../mobile/types';
import { buildOzetNarrative, isCurrentMonthPeriod } from '../../../utils/summaryInsights';
import { pickComparisonPoint } from '../../../utils/comparison';
import { sumRefunds } from '../../../utils/inflowTags';
import {
  isExpenseTransaction,
  payeeIdentityKey,
} from '../../../utils/transactionSemantics.js';

export const SpendingSummary: React.FC<{
  reportData: ReportData;
  hideDetails: boolean;
  selectedFlag: string;
  flags: ReportFlagOption[];
  effectiveBudget: EffectiveBudget;
  camGlass?: boolean;
  onOpenInstallments?: () => void;
}> = ({ reportData, hideDetails, flags, effectiveBudget, camGlass = false, onOpenInstallments }) => {
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [showOtherCategories, setShowOtherCategories] = useState(false);
  const [showAllCategories, setShowAllCategories] = useState(false);
  const scrollPositions = useRef({ summary: 0, other: 0 });
  const pendingScrollRestore = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (pendingScrollRestore.current !== null) {
      window.scrollTo({ top: pendingScrollRestore.current, behavior: 'instant' });
      pendingScrollRestore.current = null;
    }
  }, [categoryId, showOtherCategories]);
  const openCategory = (id: string) => {
    scrollPositions.current[showOtherCategories ? 'other' : 'summary'] = window.scrollY;
    setCategoryId(id);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };
  const closeCategory = () => {
    pendingScrollRestore.current = scrollPositions.current[showOtherCategories ? 'other' : 'summary'];
    setCategoryId(null);
  };
  const openOtherCategories = () => {
    scrollPositions.current.summary = window.scrollY;
    setShowOtherCategories(true);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };
  const closeOtherCategories = () => {
    pendingScrollRestore.current = scrollPositions.current.summary;
    setShowOtherCategories(false);
  };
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
  const categoryColors = useMemo(() => assignCategoryColors(categories), [categories]);
  const categoryTotal = categories.reduce(
    (sum, item) => sum + item.totalAmount,
    0,
  );
  const chartTotal = Math.max(categoryTotal, reportData.totalSpent, 0);
  const otherCategories = categories.slice(5);
  const donutCategories = categories.slice(0, 5).map((item) => ({
    id: item.categoryId,
    name: item.categoryName,
    amount: item.totalAmount,
    color: categoryColors.get(item.categoryId) ?? 'var(--ledger-ink-3)',
    isOther: false,
  }));
  const unallocatedAmount = Math.max(0, chartTotal - categoryTotal);
  const otherAmount = otherCategories.reduce((sum, item) => sum + item.totalAmount, 0)
    + unallocatedAmount;
  if (otherAmount > 0) {
    donutCategories.push({
      id: 'other', name: 'Diğer', amount: otherAmount,
      color: 'var(--ledger-ink-3)', isOther: true,
    });
  }
  const currentLabel = reportData.comparisonConfig?.currentLabel ||
    'Seçili dönem';
  const previousLabel = reportData.comparisonConfig?.previousLabel ||
    'Önceki dönem';
  const comparableLimit = reportData.comparisonConfig?.comparableThroughIndex;
  const comparisonPoint = pickComparisonPoint(reportData.comparisonData, comparableLimit);
  const latestPoint = pickComparisonPoint(reportData.comparisonData);
  const isLimited = Boolean(
    comparableLimit && latestPoint && comparisonPoint && latestPoint.index > comparisonPoint.index,
  );
  const difference = comparisonPoint
    ? Math.round((comparisonPoint.current! - comparisonPoint.previous) * 100) / 100
    : null;
  const differenceDirection = difference === null || difference === 0
    ? 'same' : difference > 0 ? 'more' : 'less';
  const differenceAmount = difference === null ? ''
    : formatCurrency(Math.abs(difference), symbol);
  const differenceText = difference === null ? ''
    : difference === 0 ? '%0 aynı'
    : comparisonPoint!.previous > 0
    ? `%${(Math.abs(difference) * 100 / comparisonPoint!.previous).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} daha ${difference > 0 ? 'fazla' : 'az'}`
    : 'yeni harcama';
  const comparisonHint = isLimited
    ? `${previousLabel} yalnızca ${comparableLimit} gün sürdü; ilk ${comparableLimit} günle karşılaştırıldı`
    : `${previousLabel}, aynı ${reportData.comparisonConfig?.type === 'monthly' ? 'tarih' : 'gün'} aralığına göre`;
  const chartId = useId();
  const showLocal = !hideDetails && !reportData.sharedMode;
  const ozet = useMemo(
    () => showLocal ? buildOzetNarrative({ reportData, reportBrief: null, effectiveBudget }) : null,
    [showLocal, reportData, effectiveBudget],
  );
  const isCurrentMonth = isCurrentMonthPeriod(reportData.startDate, reportData.endDate, new Date());
  const budgetPace = ozet?.budgetPace ?? null;
  const projectedTotal = ozet?.projectedTotal ?? null;
  const projectedOverBudget = Boolean(
    budgetPace && projectedTotal !== null && projectedTotal > budgetPace.budgetTotal,
  );
  const daysLeft = ozet && isCurrentMonth ? ozet.daysLeft : null;
  const refunds = showLocal ? sumRefunds(reportData.inflows) : 0;
  const uncategorizedCount = reportData.dataQuality?.uncategorizedExpenseCount || 0;

  if (category && !hideDetails) {
    return (
      <CategoryDetails
        key={category.categoryId}
        category={category}
        currencySymbol={symbol}
        backLabel={showOtherCategories ? 'Diğer' : 'Özet'}
        onBack={closeCategory}
      />
    );
  }

  if (showOtherCategories && !hideDetails) {
    return (
      <section className='ht2-card'>
        <button className='ht2-button' style={{ marginBottom: 14 }} onClick={closeOtherCategories}>
          <ArrowLeft size={18} aria-hidden='true' /> Kategorilere dön
        </button>
        <h2>Diğer</h2>
        <p className='ht2-muted'>
          {otherCategories.length} kategori · {formatCurrency(otherAmount, symbol)}
        </p>
        {otherCategories.map((item) => (
          <button key={item.categoryId} className='ht2-category-row' onClick={() => openCategory(item.categoryId)}>
            <span className='ht2-category-dot' style={{ background: categoryColors.get(item.categoryId) }} />
            <span className='ht2-category-name'>{item.categoryName}</span>
            <strong>{formatCurrency(item.totalAmount, symbol)}</strong>
            <ChevronRight size={17} aria-hidden='true' />
          </button>
        ))}
        {unallocatedAmount > 0 ? (
          <div className='ht2-category-row'>
            <span className='ht2-category-name'>Kategorilere dağıtılmayan tutar</span>
            <strong>{formatCurrency(unallocatedAmount, symbol)}</strong>
          </div>
        ) : null}
      </section>
    );
  }

  const showPace = Boolean(ozet && isCurrentMonth && projectedTotal !== null);

  return (
    <div className='ht2-summary' data-has-pace={showPace}>
      {difference !== null && difference !== 0 ? (
        // Opening sentence; shown only by the Dergi style (styles-v3.css).
        <p className='ht3-story'>
          Aynı aralıkta {differenceAmount} daha {difference > 0 ? 'fazla' : 'az'}
        </p>
      ) : null}
      <div className='ht3-overview-grid'>
        <div className='ht3-overview-metrics'>
          <div className='ht4-hero-slot'><CamGlassSurface enabled={camGlass}>
            <TotalHero
              reportData={reportData}
              symbol={symbol}
              refunds={refunds}
              budgetPace={budgetPace}
              projectedOverBudget={projectedOverBudget}
              daysLeft={daysLeft}
            />
          </CamGlassSurface></div>
          {ozet && isCurrentMonth && projectedTotal !== null ? (
            <div className='ht4-pace-slot'><CamGlassSurface enabled={camGlass}>
              <BudgetPaceCard
                symbol={symbol}
                projectedTotal={projectedTotal}
                dailyAverage={ozet.dailyAverage}
                budgetPace={budgetPace}
                projectedOverBudget={projectedOverBudget}
                scheduledRemaining={ozet.scheduledRemaining}
              />
            </CamGlassSurface></div>
          ) : null}
        </div>
        <section className='ht2-card ht2-trend' aria-labelledby={chartId}>
          <div className='ht2-trend-header'>
            <div className='ht2-trend-heading'>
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
            </div>
            {difference !== null ? (
              <div className={`ht2-spending-difference ${differenceDirection}`}>
                <strong>
                  {differenceDirection === 'more' ? <ArrowUp size={14} aria-hidden='true' /> : null}
                  {differenceDirection === 'less' ? <ArrowDown size={14} aria-hidden='true' /> : null}
                  {differenceAmount}
                </strong>
                <span>{differenceText}</span>
              </div>
            ) : null}
          </div>
          {difference !== null ? <p className='ht2-muted'>{comparisonHint}</p> : null}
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
                      domain={[0, 'auto']}
                      width={symbol === 'QAR' ? 64 : 48}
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
                      content={
                        <ComparisonTooltip
                          symbol={symbol}
                          currentLabel={currentLabel}
                          previousLabel={previousLabel}
                          monthName={reportData.comparisonConfig?.type === 'monthly'
                            ? null
                            : new Date(`${reportData.startDate}T12:00:00`).toLocaleDateString('tr-TR', { month: 'long' })}
                        />
                      }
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
      </div>
      {showLocal && <SummaryCharts reportData={reportData} effectiveBudget={effectiveBudget} />}
      {showLocal && onOpenInstallments ? (
        <UpcomingPaymentsPreview payments={reportData.futurePaymentsByMonth} symbol={symbol} onOpen={onOpenInstallments} />
      ) : null}
      <section className='ht2-card ht4-categories'>
        <div className='ht2-section-heading'>
          <h2>Kategoriler</h2>
          <span className='ht2-muted'>{categories.length} kategori</span>
        </div>
        {/* Single stacked bar; shown only by styles that replace the donut with it. */}
        <div className='ht3-stack' aria-hidden='true'>
          {donutCategories.map((slice) => (
            <i key={slice.id} style={{ flex: slice.amount, background: slice.color }} />
          ))}
        </div>
        <CategoryDonut
          segments={donutCategories}
          total={chartTotal}
          categoryCount={categories.length}
          hideDetails={hideDetails}
          canOpenOther={otherAmount > 0}
          onSelect={(id, isOther) => {
            if (isOther) openOtherCategories();
            else openCategory(id);
          }}
        />
        {otherAmount > 0 ? (
          <p className='ht2-muted ht3-donut-note'>
            Grafikteki “Diğer”
            {otherCategories.length > 0 ? `, listede 6. sıradan itibaren ${otherCategories.length} kategoriyi` : ''}
            {unallocatedAmount > 0 ? `${otherCategories.length > 0 ? ' ve' : ','} kategorilere dağıtılmayan tutarı` : ''}
            {' içerir.'}{!hideDetails ? ' Dokununca ayrıntılarını görürsün.' : ''}
          </p>
        ) : null}
        {unallocatedAmount > 0 ? (
          <p className='ht2-muted'>
            Kategorilere dağıtılmayan {formatCurrency(unallocatedAmount, symbol)} toplam harcamaya dahildir.
          </p>
        ) : null}
        {categories.length === 0
          ? <p className='ht2-empty'>Bu dönemde kategori harcaması yok.</p>
          : null}
        {(showAllCategories ? categories : categories.slice(0, 5)).map((item) => {
          const content = (
            <>
              <span
                className='ht2-category-dot'
                style={{ background: categoryColors.get(item.categoryId) }}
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
              <span className='ht3-share' aria-hidden='true'>
                <i style={{ width: `${categories[0] ? item.totalAmount / categories[0].totalAmount * 100 : 0}%` }} />
              </span>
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
                onClick={() => openCategory(item.categoryId)}
                aria-label={`${item.categoryName}, ${
                  formatCurrency(item.totalAmount, symbol)
                }. Satıcı detaylarını aç`}
              >
                {content}
              </button>
            );
        })}
        {categories.length > 5 ? (
          <button
            type='button'
            className='ht2-text-button'
            aria-expanded={showAllCategories}
            onClick={() => setShowAllCategories(!showAllCategories)}
          >
            {showAllCategories ? 'Daha az göster' : 'Daha fazla göster'}
          </button>
        ) : null}
        {uncategorizedCount > 0 ? (
          <p className='ht2-muted'>
            {uncategorizedCount} harcamanın kategorisi yok; “Kategorisiz” altında toplama dahil edildi.
          </p>
        ) : null}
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
      {showLocal && reportData.spendByPerson ? (
        <PersonSplit spendByPerson={reportData.spendByPerson} flags={flags} symbol={symbol} />
      ) : null}
      {showLocal ? <SpendingCalendar reportData={reportData} /> : null}
      {showLocal ? <TopMerchants categories={reportData.categories} symbol={symbol} /> : null}
    </div>
  );
};

type TooltipProps = {
  active?: boolean;
  payload?: Array<{ dataKey?: string | number; value?: unknown }>;
  label?: string | number;
  symbol: string;
  currentLabel: string;
  previousLabel: string;
  monthName: string | null;
};

const ComparisonTooltip: React.FC<TooltipProps> = ({
  active, payload, label, symbol, currentLabel, previousLabel, monthName,
}) => {
  if (!active || !payload?.length) return null;
  const read = (key: string) => {
    const value = payload.find((item) => item.dataKey === key)?.value;
    return typeof value === 'number' && Number.isFinite(value) ? value : null;
  };
  const current = read('current');
  const previous = read('previous');
  const delta = current !== null && previous !== null ? Math.round((current - previous) * 100) / 100 : null;
  return (
    <div className='ht2-tooltip'>
      <strong>{monthName ? `${label} ${monthName}` : label}</strong>
      {current !== null ? <p><span>{currentLabel}</span> {formatCurrency(current, symbol)}</p> : null}
      {previous !== null ? <p><span>{previousLabel}</span> {formatCurrency(previous, symbol)}</p> : null}
      {delta !== null && delta !== 0 ? (
        <p className={delta > 0 ? 'more' : 'less'}>
          {formatCurrency(Math.abs(delta), symbol)} {delta > 0 ? 'daha fazla' : 'daha az'}
        </p>
      ) : null}
    </div>
  );
};

type DonutSegment = {
  id: string;
  name: string;
  amount: number;
  color: string;
  isOther: boolean;
};

const CategoryDonut: React.FC<{
  segments: DonutSegment[];
  total: number;
  categoryCount: number;
  hideDetails: boolean;
  canOpenOther: boolean;
  onSelect: (id: string, isOther: boolean) => void;
}> = ({ segments, total, categoryCount, hideDetails, canOpenOther, onSelect }) => {
  const point = (angle: number, radius: number) => {
    const radians = angle * Math.PI / 180;
    return { x: 150 + Math.sin(radians) * radius, y: 140 - Math.cos(radians) * radius };
  };
  let angle = 0;
  const slices = segments.map((segment) => {
    const share = total > 0 ? segment.amount / total * 100 : 0;
    const start = angle;
    angle += share * 3.6;
    const end = start + Math.min(angle - start, 359.999);
    const outerStart = point(start, 88);
    const outerEnd = point(end, 88);
    const innerStart = point(start, 43);
    const innerEnd = point(end, 43);
    const large = end - start > 180 ? 1 : 0;
    const anchor = point((start + angle) / 2, 90);
    const label = point((start + angle) / 2, 108);
    return {
      ...segment, share, anchor, labelY: label.y, right: label.x >= 150,
      path: `M ${outerStart.x} ${outerStart.y} A 88 88 0 ${large} 1 ${outerEnd.x} ${outerEnd.y} L ${innerEnd.x} ${innerEnd.y} A 43 43 0 ${large} 0 ${innerStart.x} ${innerStart.y} Z`,
    };
  });
  // Keep the six callouts readable even when several slices are very small.
  for (const right of [false, true]) {
    const side = slices.filter((slice) => slice.right === right).sort((a, b) => a.labelY - b.labelY);
    let previousY = -10;
    for (const slice of side) {
      slice.labelY = Math.max(24, slice.labelY, previousY + 34);
      previousY = slice.labelY;
    }
    const overflow = Math.max(0, previousY - 250);
    for (const slice of side) slice.labelY -= overflow;
  }

  return (
    <svg className='ht2-donut' viewBox='0 0 300 280' role={hideDetails ? 'img' : 'group'} aria-label='Kategori dağılımı: en büyük beş kategori ve diğerleri'>
      {!slices.length ? <circle cx='150' cy='140' r='65.5' fill='none' stroke='var(--ledger-hairline)' strokeWidth='45' /> : null}
      {slices.map((slice) => {
        const interactive = !hideDetails && (!slice.isOther || canOpenOther);
        const name = slice.name.replace(/^[^\p{L}\p{N}]+/u, '').trim() || slice.name;
        const characters = Array.from(name);
        const label = characters.length > 8 ? `${characters.slice(0, 7).join('')}…` : name;
        const percent = slice.share > 0 && slice.share < .1
          ? '<%0,1'
          : `%${slice.share.toLocaleString('tr-TR', { maximumFractionDigits: 1 })}`;
        const activate = () => { if (interactive) onSelect(slice.id, slice.isOther); };
        return (
          <g key={slice.id} className='ht2-donut-segment' role={interactive ? 'button' : undefined} tabIndex={interactive ? 0 : undefined} aria-label={`${slice.isOther ? 'Diğer grubu' : slice.name} ${percent}${interactive ? ', detayları aç' : ''}`} onClick={activate} onKeyDown={(event) => {
            if (interactive && (event.key === 'Enter' || event.key === ' ')) {
              event.preventDefault();
              activate();
            }
          }}>
            <title>{slice.isOther ? 'Diğer grubu' : slice.name} {percent}</title>
            <path d={slice.path} fill={slice.color} stroke='var(--ledger-surface)' strokeWidth='1.5' />
            <path d={`M ${slice.anchor.x} ${slice.anchor.y} L ${slice.right ? 242 : 58} ${slice.labelY} L ${slice.right ? 244 : 56} ${slice.labelY}`} fill='none' stroke={slice.color} strokeWidth='1.2' />
            <text x={slice.right ? 246 : 54} y={slice.labelY - 3} textAnchor={slice.right ? 'start' : 'end'} className='ht2-donut-label'>
              {label}
              <tspan x={slice.right ? 246 : 54} dy='14' className='ht2-donut-percent'>{percent}</tspan>
            </text>
          </g>
        );
      })}
      <text x='150' y='139' textAnchor='middle' className='ht2-donut-count'>{categoryCount}</text>
      <text x='150' y='156' textAnchor='middle' className='ht2-donut-center-label'>kategori</text>
    </svg>
  );
};

const CategoryDetails: React.FC<
  { category: CategorySpending; currencySymbol: string; onBack: () => void; backLabel?: string }
> = ({ category, currencySymbol, onBack, backLabel = 'Özet' }) => {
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
        <ArrowLeft size={17} /> {backLabel}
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
