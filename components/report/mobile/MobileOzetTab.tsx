import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { ReportData } from '../../../types';
import { WeeklyRecapCard } from '../../WeeklyRecapCard';
import { MissingPayeeCard } from '../../MissingPayeeCard';
import { LedgerMobileSearchPanel } from './LedgerMobileSearchPanel';
import { MobileCategoryRow } from './MobileCategoryRow';
import { MobileDonutChartCard } from './MobileDonutChartCard';
import { useEffectiveBudget } from '../../../hooks/useEffectiveBudget';
import { prorateMonthlyTarget } from '../../../utils/budgets/prorateBudget';
import { MobileKumulatifCard } from './MobileKumulatifCard';
import { MobileTopPayeesCard } from './MobileTopPayeesCard';
import { MobileCategoryDetailSheet } from './MobileCategoryDetailSheet';
import { REDESIGN_CATEGORY_PREVIEW_COUNT } from './constants';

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
  const periodCaption = useMemo(() => {
    const format = (value: string) =>
      new Date(value).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
    return `${format(reportData.startDate)} – ${format(reportData.endDate)}`;
  }, [reportData.startDate, reportData.endDate]);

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

      <div ref={searchAnchorRef} className="px-4 pb-2">
        <LedgerMobileSearchPanel
          reportData={reportData}
          disabled={isSummaryShare}
          onTransactionClick={onTransactionClick}
        />
      </div>

      {reportData.comparisonData && reportData.comparisonData.length > 0 ? (
        <div className="px-4 pb-2">
          <MobileKumulatifCard reportData={reportData} />
        </div>
      ) : null}

      <div className="px-4 pb-2">
        <MobileDonutChartCard categories={reportData.categories} total={reportData.totalSpent} />
      </div>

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

      <section id="categories-section" className="space-y-2 px-4">
        {visibleCategories.map((category, index) => (
          <MobileCategoryRow
            key={category.categoryId}
            category={category}
            colorIndex={index}
            userCategoryTarget={proratedCategoryTargets[category.categoryId]}
            onOpenDetail={isSummaryShare ? undefined : setDetailCategoryId}
          />
        ))}
      </section>

      {reportData.categories.length > REDESIGN_CATEGORY_PREVIEW_COUNT ? (
        <div className="px-4 pt-3">
          <button
            type="button"
            onClick={() => setShowAllCategories((current) => !current)}
            className="w-full min-h-11 rounded-2xl px-4 py-3 text-left"
            aria-expanded={showAllCategories}
            aria-controls="categories-section"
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
        </div>
      ) : null}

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
