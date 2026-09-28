import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { ReportData } from '../../../types';
import { WeeklyRecapCard } from '../../WeeklyRecapCard';
import { MissingPayeeCard } from '../../MissingPayeeCard';
import { LedgerMobileSearchPanel } from './LedgerMobileSearchPanel';
import { MobileCategoryRow } from './MobileCategoryRow';
import { MobileCategoryBars } from './MobileCategoryBars';
import { MobileDonutChartCard } from './MobileDonutChartCard';
import { useEffectiveBudget } from '../../../hooks/useEffectiveBudget';
import { prorateMonthlyTarget } from '../../../utils/budgets/prorateBudget';
import { MobileKumulatifCard } from './MobileKumulatifCard';
import { MobileTopPayeesCard } from './MobileTopPayeesCard';
import { MobileCategoryDetailSheet } from './MobileCategoryDetailSheet';
import { REDESIGN_CATEGORY_PREVIEW_COUNT } from './constants';
import { formatCurrency } from '../../../utils';

interface MobileOzetTabProps {
  reportData: ReportData;
  onTransactionClick: (categoryId: string, transactionId: string) => void;
  isSummaryShare: boolean;
  searchAnchorRef: React.RefObject<HTMLDivElement | null>;
  selectedFlag?: string;
  missingPayeeCount?: number;
  onOpenMissingPayee?: () => void;
}

export const MobileOzetTab: React.FC<MobileOzetTabProps> = ({
  reportData,
  onTransactionClick,
  isSummaryShare,
  searchAnchorRef,
  selectedFlag = '',
  missingPayeeCount = 0,
  onOpenMissingPayee,
}) => {
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [showCategoryBudgetDetails, setShowCategoryBudgetDetails] = useState(false);
  const [showDonutChart, setShowDonutChart] = useState(false);
  const [exploreMode, setExploreMode] = useState<'categories' | 'transactions'>('categories');
  const [detailCategoryId, setDetailCategoryId] = useState<string | null>(null);
  const effectiveBudget = useEffectiveBudget(selectedFlag);

  const proratedCategoryTargets = useMemo(() => {
    if (!effectiveBudget.hasData || Object.keys(effectiveBudget.categoryTargets).length === 0) {
      return {} as Record<string, number>;
    }
    const result: Record<string, number> = {};
    for (const [catId, monthly] of Object.entries(effectiveBudget.categoryTargets)) {
      if (monthly > 0) {
        result[catId] = prorateMonthlyTarget(monthly, reportData.startDate, reportData.endDate);
      }
    }
    return result;
  }, [effectiveBudget, reportData.startDate, reportData.endDate]);
  const visibleCategories = useMemo(
    () => showAllCategories ? reportData.categories : reportData.categories.slice(0, REDESIGN_CATEGORY_PREVIEW_COUNT),
    [reportData.categories, showAllCategories]
  );
  const topCategories = reportData.categories.slice(0, 3).map((category) => category.categoryName).filter(Boolean);
  const detailCategory = useMemo(
    () => reportData.categories.find((category) => category.categoryId === detailCategoryId) ?? null,
    [detailCategoryId, reportData.categories]
  );
  const transactions = useMemo(
    () => reportData.categories
      .flatMap((category) => category.transactions.map((transaction) => ({ category, transaction })))
      .filter(({ transaction }) => !transaction.deleted && transaction.amount < 0)
      .sort((a, b) => b.transaction.date.localeCompare(a.transaction.date)),
    [reportData.categories]
  );
  const periodCaption = useMemo(() => {
    const format = (value: string) =>
      new Date(value).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
    return `${format(reportData.startDate)} – ${format(reportData.endDate)}`;
  }, [reportData.startDate, reportData.endDate]);
  const categorizedPositiveMovements = reportData.categorizedInflow ?? reportData.totalRefund ?? 0;
  const unclassifiedPositiveMovements = reportData.unclassifiedInflow ?? 0;
  const hasPositiveMovements = categorizedPositiveMovements > 0 || unclassifiedPositiveMovements > 0;

  return (
    <div className="ledger-rise pb-24">
      {isSummaryShare ? (
        <div className="px-4 pb-3">
          <div className="rounded-2xl border border-black/5 bg-white/70 px-4 py-3 text-hig-caption2 font-semibold text-gray-500 dark:border-white/10 dark:bg-zinc-900/60 dark:text-gray-400">
            Bu paylaşım özet modundadır. Mağaza ve işlem detayları gizlenmiştir.
          </div>
        </div>
      ) : null}

      {missingPayeeCount > 0 && onOpenMissingPayee && (
        <div className="px-4 pb-2">
          <MissingPayeeCard count={missingPayeeCount} onOpen={onOpenMissingPayee} />
        </div>
      )}

      <section className="px-4 pb-2" aria-label="Harcamaları keşfet">
        <div className="ledger-mobile-card px-[18px] py-4" style={{ background: 'var(--ledger-surface)' }}>
          <div className="text-[20px] font-extrabold" style={{ color: 'var(--ledger-ink-1)' }}>Para nereye gitti?</div>
          <p className="mt-1 text-[14px] font-medium leading-5" style={{ color: 'var(--ledger-ink-2)' }}>
            Önce kategorilere bak, sonra istersen tek tek işlemleri aç.
          </p>
        </div>
      </section>

      <div ref={searchAnchorRef} className="px-4 pb-2">
        <LedgerMobileSearchPanel
          reportData={reportData}
          disabled={isSummaryShare}
          onTransactionClick={onTransactionClick}
        />
      </div>

      <div className="px-4 pb-2">
        <div className="grid grid-cols-2 gap-1 rounded-2xl p-1" style={{ background: 'var(--ledger-sunken)' }} role="group" aria-label="Harcamaları görüntüleme biçimi">
          {([
            ['categories', 'Kategoriler'],
            ['transactions', 'İşlemler'],
          ] as const).map(([mode, label]) => {
            const isActive = exploreMode === mode;
            return (
              <button
                key={mode}
                type="button"
                aria-pressed={isActive}
                onClick={() => setExploreMode(mode)}
                className="min-h-11 rounded-xl px-3 text-[13px] font-extrabold"
                style={{ background: isActive ? 'var(--ledger-surface)' : 'transparent', color: isActive ? 'var(--ledger-ink-1)' : 'var(--ledger-ink-3)', boxShadow: isActive ? '0 1px 4px rgba(0,0,0,0.08)' : 'none' }}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {exploreMode === 'categories' ? (
        <>
          {reportData.comparisonData && reportData.comparisonData.length > 0 ? (
            <div className="px-4 pb-2">
              <MobileKumulatifCard reportData={reportData} />
            </div>
          ) : null}

          <div className="px-4 pb-2">
            <MobileCategoryBars categories={reportData.categories} total={reportData.totalSpent} onOpenCategory={isSummaryShare ? undefined : setDetailCategoryId} />
          </div>

          <div className="px-4 pb-2">
            <button
              type="button"
              onClick={() => setShowDonutChart((value) => !value)}
              className="flex min-h-11 w-full items-center justify-between rounded-2xl px-4 text-left text-[13px] font-bold"
              aria-expanded={showDonutChart}
              aria-controls="optional-category-donut"
              style={{ background: 'var(--ledger-surface)', color: 'var(--ledger-ink-2)', boxShadow: '0 1px 2px rgba(0,0,0,0.03)' }}
            >
              <span>Dağılım grafiğini göster</span>
              {showDonutChart ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>
            {showDonutChart ? (
              <div id="optional-category-donut" className="pt-2">
                <MobileDonutChartCard categories={reportData.categories} total={reportData.totalSpent} currencySymbol={reportData.currencySymbol} maxSlices={5} legendCount={5} />
              </div>
            ) : null}
          </div>

          <p className="px-4 pb-2 text-[12px] leading-5" style={{ color: 'var(--ledger-ink-2)' }}>
            Kategori dağılımı brüt giderleri gösterir.
            {hasPositiveMovements ? (
              <> Pozitif hareketler: {formatCurrency(categorizedPositiveMovements + unclassifiedPositiveMovements, reportData.currencySymbol)}. Kaynak bunların iade veya mahsup olduğunu doğrulamadığı için net harcama hesaplanmadı.</>
            ) : typeof reportData.netSpending === 'number' && Number.isFinite(reportData.netSpending) ? (
              <> Net harcama: {formatCurrency(reportData.netSpending, reportData.currencySymbol)}.</>
            ) : (
              <> Net harcama rapor verisinde mevcut değil.</>
            )}
          </p>

          <p className="ledger-readable px-4 pb-2 text-[14px] font-medium leading-6" style={{ color: 'var(--ledger-ink-2)' }}>
            {topCategories.length > 0
              ? `Harcamaların en çok ${topCategories.join(', ')} kategorilerinde yoğunlaştı.`
              : 'Bu tarih aralığında kategorilere ayrılmış harcama bulunmuyor.'}
          </p>

          <div className="flex items-center justify-between px-4 py-3">
        <div
          style={{
            fontFamily: 'var(--font-title)',
            fontSize: 18,
            fontWeight: 800,
            color: 'var(--ledger-ink-1)',
            letterSpacing: -0.2,
          }}
        >
          Kategoriler
        </div>
        <div
          style={{
            fontFamily: 'var(--ledger-font-mono, var(--font-financial))',
            fontSize: 11,
            fontWeight: 600,
            color: 'var(--ledger-ink-3)',
          }}
        >
          {reportData.categories.length} kategori
        </div>
          </div>

          {reportData.categories.length > 0 ? (
            <div className="px-4 pt-2">
              <button
                type="button"
                onClick={() => setShowCategoryBudgetDetails((current) => !current)}
                className="flex min-h-11 w-full items-center justify-between rounded-2xl px-4 text-left text-[13px] font-bold"
                aria-expanded={showCategoryBudgetDetails}
                aria-controls="category-budget-details"
                style={{
                  background: 'var(--ledger-surface)',
                  color: 'var(--ledger-ink-2)',
                  boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
                }}
              >
                <span>Bütçe ve satıcı ayrıntıları</span>
                {showCategoryBudgetDetails ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </button>
            </div>
          ) : null}
          {showCategoryBudgetDetails ? (
            <section id="category-budget-details" className="space-y-2 px-4 pt-2" aria-label="Kategori bütçe ve satıcı ayrıntıları">
              {visibleCategories.map((category) => (
                <MobileCategoryRow
                  key={category.categoryId}
                  category={category}
                  userCategoryTarget={proratedCategoryTargets[category.categoryId]}
                  onOpenDetail={isSummaryShare ? undefined : setDetailCategoryId}
                />
              ))}
              {reportData.categories.length > REDESIGN_CATEGORY_PREVIEW_COUNT ? (
                <button
                  type="button"
                  onClick={() => setShowAllCategories((current) => !current)}
                  className="w-full min-h-11 rounded-2xl px-4 py-3 text-left"
                  aria-expanded={showAllCategories}
                  aria-controls="category-budget-details"
                  style={{
                    background: 'var(--ledger-surface)',
                    color: 'var(--ledger-ink-2)',
                    fontFamily: 'var(--font-body)',
                    fontSize: 12,
                    fontWeight: 700,
                    boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
                  }}
                >
                  <span className="inline-flex items-center gap-2">
                    {showAllCategories ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                    {showAllCategories ? 'Daha az kategori göster' : `Tüm kategorileri gör (${reportData.categories.length})`}
                  </span>
                </button>
              ) : null}
            </section>
          ) : null}
        </>
      ) : (
        <section className="space-y-2 px-4" aria-label="İşlem listesi">
          {transactions.length === 0 ? (
            <div className="ledger-mobile-card px-[18px] py-5 text-[14px] font-semibold" style={{ background: 'var(--ledger-surface)', color: 'var(--ledger-ink-2)' }}>
              Bu dönemde listelenecek işlem yok.
            </div>
          ) : transactions.slice(0, 80).map(({ category, transaction }) => (
            <button
              key={transaction.id}
              type="button"
              onClick={() => onTransactionClick(category.categoryId, transaction.id)}
              className="ledger-mobile-card flex w-full items-center gap-3 px-4 py-3 text-left"
              style={{ background: 'var(--ledger-surface)' }}
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-bold" style={{ color: 'var(--ledger-ink-1)' }}>{transaction.payee_name || 'Bilinmeyen işlem'}</span>
                <span className="mt-0.5 block truncate text-[12px] font-medium" style={{ color: 'var(--ledger-ink-3)' }}>{category.categoryName} · {new Date(transaction.date).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })}</span>
              </span>
              <span className="shrink-0 font-ledger-mono text-[14px] font-bold" style={{ color: 'var(--ledger-ink-1)' }}>{formatCurrency(Math.abs(transaction.amount / 1000), reportData.currencySymbol)}</span>
            </button>
          ))}
          {transactions.length > 80 ? <div className="px-1 text-[12px] font-semibold" style={{ color: 'var(--ledger-ink-3)' }}>İlk 80 işlem gösteriliyor; arama ile daraltabilirsin.</div> : null}
        </section>
      )}

      {!isSummaryShare ? (
        <div className="px-4 pt-3">
          <MobileTopPayeesCard categories={reportData.categories} />
        </div>
      ) : null}

      <div className="px-4 pt-3">
        <WeeklyRecapCard reportData={reportData} />
      </div>

      <MobileCategoryDetailSheet
        category={detailCategory}
        periodCaption={periodCaption}
        targetAmount={detailCategoryId ? proratedCategoryTargets[detailCategoryId] : undefined}
        onClose={() => setDetailCategoryId(null)}
      />
    </div>
  );
};
