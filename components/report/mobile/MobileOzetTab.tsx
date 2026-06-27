import React, { useMemo, useState } from 'react';
import { LayoutGrid } from 'lucide-react';
import { ReportBrief, ReportData } from '../../../types';
import { ReportBriefEntryCard } from '../../ReportBriefSheet';
import { WeeklyRecapCard } from '../../WeeklyRecapCard';
import { LedgerMobileSearchPanel } from './LedgerMobileSearchPanel';
import { MobileCategoryRow } from './MobileCategoryRow';
import { MobileDonutChartCard } from './MobileDonutChartCard';
import { useEffectiveBudget } from '../../../hooks/useEffectiveBudget';
import { prorateMonthlyTarget } from '../../../utils/budgets/prorateBudget';
import { MobileKumulatifCard } from './MobileKumulatifCard';
import { MonthlyIntelligencePanel } from '../../MonthlyIntelligencePanel';

const INITIAL_CATEGORY_BATCH = 24;
const CATEGORY_BATCH_SIZE = 20;

interface MobileOzetTabProps {
  reportData: ReportData;
  reportBrief: ReportBrief | null;
  onOpenReportBrief: () => void;
  onTransactionClick: (categoryId: string, transactionId: string) => void;
  isSummaryShare: boolean;
  searchAnchorRef: React.RefObject<HTMLDivElement | null>;
  selectedFlag?: string;
}

export const MobileOzetTab: React.FC<MobileOzetTabProps> = ({
  reportData,
  reportBrief,
  onOpenReportBrief,
  onTransactionClick,
  isSummaryShare,
  searchAnchorRef,
  selectedFlag = '',
}) => {
  const [visibleCount, setVisibleCount] = useState(INITIAL_CATEGORY_BATCH);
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
    () => reportData.categories.slice(0, visibleCount),
    [reportData.categories, visibleCount]
  );

  return (
    <div className="pb-24">
      {isSummaryShare ? (
        <div className="px-4 pb-3">
          <div className="rounded-2xl border border-black/5 bg-white/70 px-4 py-3 text-hig-caption2 font-semibold text-gray-500 dark:border-white/10 dark:bg-zinc-900/60 dark:text-gray-400">
            Bu paylaşım özet modundadır. Mağaza ve işlem detayları gizlenmiştir.
          </div>
        </div>
      ) : null}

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

      {!isSummaryShare ? (
        <div className="px-4 pb-2">
          <ReportBriefEntryCard brief={reportBrief} onOpen={onOpenReportBrief} />
        </div>
      ) : null}

      {!isSummaryShare ? (
        <div className="px-4 pb-2">
          <MonthlyIntelligencePanel intelligence={reportData.monthlyIntelligence} compact />
        </div>
      ) : null}

      <div className="px-4 pb-2">
        <MobileDonutChartCard categories={reportData.categories} total={reportData.totalSpent} />
      </div>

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
          {reportData.categories.length} · harcama ⇅
        </div>
      </div>

      <section id="categories-section" className="space-y-2 px-4">
        {visibleCategories.map((category, index) => (
          <MobileCategoryRow
            key={category.categoryId}
            category={category}
            colorIndex={index}
            userCategoryTarget={proratedCategoryTargets[category.categoryId]}
          />
        ))}
      </section>

      {reportData.categories.length > visibleCategories.length ? (
        <div className="px-4 pt-3">
          <button
            type="button"
            onClick={() => setVisibleCount((count) => Math.min(count + CATEGORY_BATCH_SIZE, reportData.categories.length))}
            className="w-full rounded-2xl px-4 py-3 text-left"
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
              <LayoutGrid size={14} />
              {Math.min(CATEGORY_BATCH_SIZE, reportData.categories.length - visibleCategories.length)} kategori daha yükle
            </span>
          </button>
        </div>
      ) : null}

      <div className="px-4 pt-4">
        <WeeklyRecapCard reportData={reportData} />
      </div>
    </div>
  );
};
