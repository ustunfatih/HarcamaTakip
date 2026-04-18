import React, { useMemo, useState } from 'react';
import { PieChart, Clock, Beaker, Sparkles } from 'lucide-react';
import { ReportBrief, ReportData } from '../../../types';
import { formatDateRange } from '../../../utils';
import { ThemePicker } from '../../ThemePicker';
import { InsightTicker } from '../../InsightTicker';
import { SegmentedControl } from '../../SegmentedControl';
import { FinancialHealthCard } from '../../FinancialHealthCard';
import { QuickStatsCards } from '../../QuickStatsCards';
import { DayOfWeekChart } from '../../DayOfWeekChart';
import { MonthComparisonChart } from '../../MonthComparisonChart';
import { PieChartSection } from '../../PieChartSection';
import { GroupBreakdownCard } from '../../GroupBreakdownCard';
import { ReportBriefEntryCard } from '../../ReportBriefSheet';
import { MobileCategoryRow } from '../mobile/MobileCategoryRow';
import { LedgerMobileSearchPanel } from '../mobile/LedgerMobileSearchPanel';
import { DesktopReportHero } from './DesktopReportHero';
import { DesktopReportShell } from './DesktopReportShell';
import { DesktopReportToolbar } from './DesktopReportToolbar';
import {
  DesktopDateOptionList,
  DesktopFlagList,
  DesktopTabList,
  DesktopWorkspaceCard,
} from './DesktopLedgerVaultSections';
import { DesktopPanelStack, DesktopShellSection } from './DesktopShellSection';

type ReportTabId = 'ana' | 'deneysel' | 'gelecek' | 'yapayzeka';

interface DesktopLedgerLayoutProps {
  reportData: ReportData;
  reportBrief: ReportBrief | null;
  selectedFlag: string;
  handleFlagChange: (flag: string) => void;
  activeTab: ReportTabId;
  setActiveTab: (tab: ReportTabId) => void;
  selectedDatePreset: string;
  handleDatePreset: (preset: string) => void;
  toggleTheme: (themeId: string) => void;
  theme: string;
  FLAGS: Array<{ value: string; label: string; color: string; icon: string }>;
  isSharedView: boolean;
  onTransactionClick: (categoryId: string, transactionId: string) => void;
  onOpenReportBrief: () => void;
  gelecekPanel: React.ReactNode;
  deneyselPanel: React.ReactNode;
  yapayZekaPanel: React.ReactNode;
}

const DATE_OPTIONS = [
  { id: 'thisMonth', label: 'Bu Ay', helperText: 'Rapor anında güncellenir' },
  { id: 'prevMonth', label: 'Geçen Ay', helperText: 'Önceki dönem karşılaştırması' },
  { id: 'thisYear', label: 'Bu Yıl', helperText: 'Yıl geneli görünümü' },
  { id: 'lastYear', label: 'Son 1 Yıl', helperText: '12 aylık akış' },
  { id: 'custom', label: 'Özel', helperText: 'Tarih aralığını seç' },
] as const;

export const DesktopLedgerLayout: React.FC<DesktopLedgerLayoutProps> = ({
  reportData,
  reportBrief,
  selectedFlag,
  handleFlagChange,
  activeTab,
  setActiveTab,
  selectedDatePreset,
  handleDatePreset,
  toggleTheme,
  theme,
  FLAGS,
  isSharedView,
  onTransactionClick,
  onOpenReportBrief,
  gelecekPanel,
  deneyselPanel,
  yapayZekaPanel,
}) => {
  const [breakdownMode, setBreakdownMode] = useState<'category' | 'group'>('category');
  const isSummaryShare = Boolean(isSharedView && reportData.sharedMode === 'summary');

  const tabs = [
    { id: 'ana' as const, label: 'Özet', subtitle: 'Genel görünüm', Icon: PieChart },
    { id: 'deneysel' as const, label: 'Analiz', subtitle: 'Finansal lab', Icon: Beaker },
    { id: 'gelecek' as const, label: 'Gelecek', subtitle: 'Yaklaşan akış', Icon: Clock },
    { id: 'yapayzeka' as const, label: 'Zeka', subtitle: 'AI içgörüler', Icon: Sparkles },
  ];

  const groupBreakdown = useMemo(() => {
    const budgetCategories = reportData.budgetOverview?.categories || [];
    if (!budgetCategories.length) return [];
    const grouped = new Map<string, number>();
    budgetCategories.forEach((category) => {
      const spent = Math.abs(category.activity || 0);
      if (spent <= 0) return;
      grouped.set(category.groupName, (grouped.get(category.groupName) || 0) + spent);
    });
    const total = Array.from(grouped.values()).reduce((sum, value) => sum + value, 0) || 1;
    return Array.from(grouped.entries())
      .map(([name, amount]) => ({
        name,
        amount,
        percentage: (amount / total) * 100,
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [reportData.budgetOverview]);

  const groupAsCategories = useMemo(
    () => groupBreakdown.map((group, index) => ({
      categoryId: `group-${index}`,
      categoryName: group.name,
      totalAmount: group.amount,
      transactions: [],
      color: `hsl(${(index * 53) % 360} 45% 55%)`,
    })),
    [groupBreakdown]
  );

  const selectedFlagMeta = FLAGS.find((flag) => flag.value === selectedFlag);

  const summaryContent = (
    <div className="space-y-5">
      {isSummaryShare ? (
        <div className="rounded-2xl border border-black/5 bg-white/70 px-4 py-3 text-hig-caption2 font-semibold text-gray-500 dark:border-white/10 dark:bg-zinc-900/60 dark:text-gray-400">
          Bu paylaşım özet modundadır. Mağaza ve işlem detayları gizlenmiştir.
        </div>
      ) : null}

      {!isSummaryShare ? (
        <ReportBriefEntryCard brief={reportBrief} onOpen={onOpenReportBrief} />
      ) : null}

      <LedgerMobileSearchPanel
        reportData={reportData}
        disabled={isSummaryShare}
        onTransactionClick={onTransactionClick}
      />

      {reportData.comparisonData?.length ? (
        <MonthComparisonChart
          data={reportData.comparisonData}
          config={reportData.comparisonConfig}
        />
      ) : null}

      {groupBreakdown.length ? (
        <div className="flex items-center justify-between gap-3 px-1">
          <div className="text-hig-caption2 font-black uppercase tracking-widest text-gray-400">Dağılım Modu</div>
          <SegmentedControl
            options={[
              { id: 'category', label: 'Kategoriler' },
              { id: 'group', label: 'Gruplar' },
            ]}
            selectedId={breakdownMode}
            onChange={(value) => setBreakdownMode(value as 'category' | 'group')}
            ariaLabel="Harcama dağılım modu"
          />
        </div>
      ) : null}

      <PieChartSection
        categories={breakdownMode === 'group' ? groupAsCategories : reportData.categories}
        onCategoryClick={(_categoryName, categoryId) => onTransactionClick(categoryId, '')}
      />

      {breakdownMode === 'group' ? (
        <div className="space-y-3">
          {groupBreakdown.map((group, index) => (
            <GroupBreakdownCard
              key={group.name}
              name={group.name}
              amount={group.amount}
              percentage={group.percentage}
              accentColor={`hsl(${(index * 53) % 360} 45% 55%)`}
            />
          ))}
        </div>
      ) : (
        <div id="categories-section" className="space-y-3">
          {reportData.categories.map((category, index) => (
            <MobileCategoryRow
              key={category.categoryId}
              category={category}
              colorIndex={index}
            />
          ))}
        </div>
      )}
    </div>
  );

  const hero = (
    <DesktopReportHero
      totalSpent={reportData.totalSpent}
      dateLabel={formatDateRange(reportData.startDate, reportData.endDate)}
      flagLabel={selectedFlagMeta?.label}
      flagIcon={selectedFlagMeta?.icon}
      insightSlot={activeTab === 'ana' ? <InsightTicker reportData={reportData} /> : null}
    />
  );

  const leftRail = !isSharedView ? (
    <DesktopPanelStack>
      <DesktopWorkspaceCard
        title={tabs.find((tab) => tab.id === activeTab)?.label || 'Özet'}
        subtitle={tabs.find((tab) => tab.id === activeTab)?.subtitle || 'Genel görünüm'}
        rightSlot={<ThemePicker currentTheme={theme} onThemeChange={toggleTheme} />}
      />
      <DesktopShellSection title="Sekmeler">
        <DesktopTabList tabs={tabs} activeTab={activeTab} onTabChange={setActiveTab} />
      </DesktopShellSection>
      <DesktopShellSection title="Kullanıcı">
        <DesktopFlagList flags={FLAGS} selectedFlag={selectedFlag} onFlagChange={handleFlagChange} />
      </DesktopShellSection>
      <DesktopShellSection title="Tarih Aralığı">
        <DesktopDateOptionList
          options={[...DATE_OPTIONS]}
          selectedId={selectedDatePreset as (typeof DATE_OPTIONS)[number]['id']}
          onSelect={handleDatePreset}
        />
      </DesktopShellSection>
    </DesktopPanelStack>
  ) : null;

  const toolbar = !isSharedView ? (
    <DesktopReportToolbar
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      flags={FLAGS}
      selectedFlag={selectedFlag}
      onFlagChange={handleFlagChange}
      dateControl={(
        <SegmentedControl
          options={DATE_OPTIONS.map((option) => ({ id: option.id, label: option.label }))}
          selectedId={selectedDatePreset}
          onChange={handleDatePreset}
          ariaLabel="Tarih aralığı"
        />
      )}
      hidden={false}
    />
  ) : null;

  const rightRail = activeTab === 'ana' ? (
    <>
      <FinancialHealthCard reportData={reportData} />
      <QuickStatsCards reportData={reportData} />
      <DayOfWeekChart reportData={reportData} />
    </>
  ) : null;

  const content = activeTab === 'ana'
    ? summaryContent
    : activeTab === 'gelecek'
      ? gelecekPanel
      : activeTab === 'deneysel'
        ? deneyselPanel
        : yapayZekaPanel;

  return (
    <div className="hidden xl:block">
      <DesktopReportShell
        mode="ledger"
        leftRail={leftRail}
        hero={hero}
        toolbar={toolbar}
        content={content}
        rightRail={rightRail}
      />
    </div>
  );
};
