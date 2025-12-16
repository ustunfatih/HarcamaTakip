import React, { useMemo, useState } from 'react';
import { ReportData, CategorySpending } from '../types';
import { formatCurrency } from '../utils';
import { CollapsibleSection } from './CollapsibleSection';
import { SpendingAlerts } from './SpendingAlerts';
import { RadialBudgetGauge } from './RadialBudgetGauge';
import { SpendingVelocityMeter } from './SpendingVelocityMeter';
import { GoalProgressTracker } from './GoalProgressTracker';
import { SpendingHeatmapCalendar } from './SpendingHeatmapCalendar';
import { ComparativeSpendingRings } from './ComparativeSpendingRings';
import {
  Bell, Gauge, TrendingUp, Target, Activity, Brain, AlertTriangle,
  ShoppingBag, ArrowUp, ArrowDown, Minus, Sparkles, BarChart3,
  Lightbulb, TrendingDown, Users, Clock, CreditCard, Beaker
} from 'lucide-react';

interface DeneyselTabProps {
  reportData: ReportData;
}

// AI-style insight generator
const generateInsights = (reportData: ReportData) => {
  const { categories, totalSpent } = reportData;
  const insights: Array<{
    type: 'warning' | 'success' | 'info' | 'tip';
    title: string;
    description: string;
    icon: React.ReactNode;
  }> = [];

  // Find top spending category
  const topCategory = categories[0];
  if (topCategory) {
    const percentage = ((topCategory.totalAmount / totalSpent) * 100).toFixed(0);
    if (parseInt(percentage) > 40) {
      insights.push({
        type: 'warning',
        title: `${topCategory.categoryName} Dominant`,
        description: `Harcamalarınızın %${percentage}'i tek bir kategoride. Çeşitlendirmeyi düşünün.`,
        icon: <AlertTriangle className="w-5 h-5" />
      });
    }
  }

  // Check for large single transactions
  let largestTx = { amount: 0, payee: '', category: '' };
  categories.forEach(cat => {
    cat.transactions.forEach(tx => {
      const amount = Math.abs(-tx.amount / 1000);
      if (amount > largestTx.amount) {
        largestTx = { amount, payee: tx.payee_name || 'Bilinmeyen', category: cat.categoryName };
      }
    });
  });

  if (largestTx.amount > totalSpent * 0.2) {
    insights.push({
      type: 'info',
      title: 'Büyük İşlem Tespit Edildi',
      description: `${largestTx.payee} - ${formatCurrency(largestTx.amount)} (${largestTx.category})`,
      icon: <CreditCard className="w-5 h-5" />
    });
  }

  // Frequent small purchases warning
  const smallTxCount = categories.reduce((count, cat) =>
    count + cat.transactions.filter(tx => Math.abs(-tx.amount / 1000) < 50).length, 0
  );

  if (smallTxCount > 20) {
    insights.push({
      type: 'tip',
      title: 'Küçük Harcamalar Birikebilir',
      description: `${smallTxCount} adet 50₺ altı işlem. Toplam: hesaplanıyor...`,
      icon: <Lightbulb className="w-5 h-5" />
    });
  }

  // Positive insight if spending is low
  if (totalSpent < 30000) {
    insights.push({
      type: 'success',
      title: 'Tutumlu Dönem',
      description: 'Bu dönem harcamalarınız ortalamanın altında. Harika iş!',
      icon: <Sparkles className="w-5 h-5" />
    });
  }

  return insights;
};

// Top Merchants Analysis
const TopMerchantsSection: React.FC<{ categories: CategorySpending[] }> = ({ categories }) => {
  const merchantData = useMemo(() => {
    const merchantMap: Record<string, { total: number; count: number; category: string }> = {};

    categories.forEach(cat => {
      cat.transactions.forEach(tx => {
        const payee = tx.payee_name || 'Bilinmeyen';
        if (!merchantMap[payee]) {
          merchantMap[payee] = { total: 0, count: 0, category: cat.categoryName };
        }
        merchantMap[payee].total += Math.abs(-tx.amount / 1000);
        merchantMap[payee].count++;
      });
    });

    return Object.entries(merchantMap)
      .map(([name, data]) => ({ name, ...data }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 10);
  }, [categories]);

  const maxAmount = merchantData[0]?.total || 1;

  return (
    <div className="space-y-3">
      {merchantData.map((merchant, idx) => (
        <div key={merchant.name} className="flex items-center gap-3">
          <div className="w-6 h-6 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-[10px] font-bold">
            {idx + 1}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[13px] font-medium text-[#1D1D1F] dark:text-white truncate">
                {merchant.name}
              </span>
              <span className="text-[13px] font-bold text-[#1D1D1F] dark:text-white tabular-nums">
                {formatCurrency(merchant.total)}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex-1 h-2 bg-[#F5F5F7] dark:bg-[#2C2C2E] rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full transition-all duration-500"
                  style={{ width: `${(merchant.total / maxAmount) * 100}%` }}
                />
              </div>
              <span className="text-[11px] text-[#8E8E93]">{merchant.count}x</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

// Category Trend Comparison (simulated as we don't have previous data)
const CategoryTrendSection: React.FC<{ categories: CategorySpending[] }> = ({ categories }) => {
  // Simulate trend data - in real app, compare with previous period
  const trendData = useMemo(() => {
    return categories.slice(0, 6).map(cat => ({
      name: cat.categoryName,
      amount: cat.totalAmount,
      // Simulated change - replace with actual comparison
      change: Math.floor(Math.random() * 60) - 30,
      txCount: cat.transactions.length
    }));
  }, [categories]);

  return (
    <div className="space-y-3">
      {trendData.map(cat => (
        <div key={cat.name} className="flex items-center justify-between p-3 bg-[#F5F5F7] dark:bg-[#2C2C2E] rounded-xl">
          <div className="flex-1 min-w-0">
            <div className="text-[14px] font-semibold text-[#1D1D1F] dark:text-white truncate">
              {cat.name}
            </div>
            <div className="text-[12px] text-[#8E8E93]">{cat.txCount} işlem</div>
          </div>
          <div className="text-right">
            <div className="text-[15px] font-bold text-[#1D1D1F] dark:text-white tabular-nums">
              {formatCurrency(cat.amount)}
            </div>
            <div className={`flex items-center justify-end gap-1 text-[12px] font-medium ${
              cat.change > 0 ? 'text-red-500' : cat.change < 0 ? 'text-green-500' : 'text-[#8E8E93]'
            }`}>
              {cat.change > 0 ? <ArrowUp className="w-3 h-3" /> :
               cat.change < 0 ? <ArrowDown className="w-3 h-3" /> :
               <Minus className="w-3 h-3" />}
              <span>{Math.abs(cat.change)}%</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

// Spending Pattern Analysis
const SpendingPatternSection: React.FC<{ reportData: ReportData }> = ({ reportData }) => {
  const patterns = useMemo(() => {
    const { categories, startDate, endDate } = reportData;

    // Calculate days in period
    const start = new Date(startDate);
    const end = new Date(endDate);
    const dayCount = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;

    // Average daily spending
    const dailyAvg = reportData.totalSpent / dayCount;

    // Weekend vs weekday spending
    let weekendTotal = 0;
    let weekdayTotal = 0;

    categories.forEach(cat => {
      cat.transactions.forEach(tx => {
        const dayOfWeek = new Date(tx.date).getDay();
        const amount = Math.abs(-tx.amount / 1000);
        if (dayOfWeek === 0 || dayOfWeek === 6) {
          weekendTotal += amount;
        } else {
          weekdayTotal += amount;
        }
      });
    });

    // Most expensive day of week
    const daySpending = Array(7).fill(0);
    categories.forEach(cat => {
      cat.transactions.forEach(tx => {
        const dayOfWeek = new Date(tx.date).getDay();
        daySpending[dayOfWeek] += Math.abs(-tx.amount / 1000);
      });
    });
    const dayNames = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
    const maxDayIdx = daySpending.indexOf(Math.max(...daySpending));

    return {
      dailyAvg,
      weekendTotal,
      weekdayTotal,
      mostExpensiveDay: dayNames[maxDayIdx],
      mostExpensiveDayAmount: daySpending[maxDayIdx]
    };
  }, [reportData]);

  const stats = [
    { label: 'Günlük Ortalama', value: formatCurrency(patterns.dailyAvg), icon: <Clock className="w-4 h-4" /> },
    { label: 'Hafta İçi Toplam', value: formatCurrency(patterns.weekdayTotal), icon: <Users className="w-4 h-4" /> },
    { label: 'Hafta Sonu Toplam', value: formatCurrency(patterns.weekendTotal), icon: <Activity className="w-4 h-4" /> },
    { label: 'En Pahalı Gün', value: patterns.mostExpensiveDay, subValue: formatCurrency(patterns.mostExpensiveDayAmount), icon: <TrendingUp className="w-4 h-4" /> },
  ];

  return (
    <div className="grid grid-cols-2 gap-3">
      {stats.map((stat, idx) => (
        <div key={idx} className="p-4 bg-gradient-to-br from-[#F5F5F7] to-white dark:from-[#2C2C2E] dark:to-[#1C1C1E] rounded-xl border border-black/5 dark:border-white/10">
          <div className="flex items-center gap-2 mb-2 text-[#8E8E93]">
            {stat.icon}
            <span className="text-[11px] font-medium uppercase">{stat.label}</span>
          </div>
          <div className="text-[17px] font-bold text-[#1D1D1F] dark:text-white">
            {stat.value}
          </div>
          {stat.subValue && (
            <div className="text-[12px] text-[#8E8E93]">{stat.subValue}</div>
          )}
        </div>
      ))}
    </div>
  );
};

// AI Insights Card
const AIInsightsSection: React.FC<{ reportData: ReportData }> = ({ reportData }) => {
  const insights = useMemo(() => generateInsights(reportData), [reportData]);

  const typeStyles = {
    warning: 'from-orange-500/20 to-red-500/10 border-orange-500/30',
    success: 'from-green-500/20 to-emerald-500/10 border-green-500/30',
    info: 'from-blue-500/20 to-indigo-500/10 border-blue-500/30',
    tip: 'from-purple-500/20 to-pink-500/10 border-purple-500/30'
  };

  const typeIconBg = {
    warning: 'bg-orange-500',
    success: 'bg-green-500',
    info: 'bg-blue-500',
    tip: 'bg-purple-500'
  };

  if (insights.length === 0) {
    return (
      <div className="text-center py-8">
        <Brain className="w-12 h-12 mx-auto text-[#8E8E93] mb-3 opacity-50" />
        <div className="text-[15px] font-medium text-[#1D1D1F] dark:text-white">
          Tüm Veriler Normal
        </div>
        <div className="text-[13px] text-[#8E8E93]">
          Harcama düzeninizde dikkat çeken bir durum yok.
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {insights.map((insight, idx) => (
        <div
          key={idx}
          className={`p-4 rounded-xl bg-gradient-to-r ${typeStyles[insight.type]} border`}
        >
          <div className="flex items-start gap-3">
            <div className={`w-8 h-8 rounded-full ${typeIconBg[insight.type]} flex items-center justify-center text-white flex-shrink-0`}>
              {insight.icon}
            </div>
            <div>
              <div className="text-[14px] font-semibold text-[#1D1D1F] dark:text-white mb-1">
                {insight.title}
              </div>
              <div className="text-[13px] text-[#6E6E73] dark:text-[#8E8E93]">
                {insight.description}
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export const DeneyselTab: React.FC<DeneyselTabProps> = ({ reportData }) => {
  const [activeSection, setActiveSection] = useState<string | null>(null);

  if (!reportData) {
    return (
      <div className="py-12 text-center">
        <Beaker className="w-16 h-16 mx-auto text-[#8E8E93] mb-4 opacity-50" />
        <div className="text-[17px] font-semibold text-[#1D1D1F] dark:text-white mb-2">
          Veri Bekleniyor
        </div>
        <div className="text-[14px] text-[#6E6E73] dark:text-[#8E8E93]">
          Deneysel özellikleri görmek için önce bir rapor oluşturun.
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 md:space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 rounded-[20px] p-6 text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -mr-10 -mt-10" />
        <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/10 rounded-full blur-xl -ml-8 -mb-8" />
        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-2">
            <Beaker className="w-5 h-5" />
            <span className="text-[12px] font-bold uppercase tracking-wider opacity-80">Deneysel Lab</span>
          </div>
          <h2 className="text-[22px] font-bold mb-1">Gelişmiş Analitik</h2>
          <p className="text-[14px] opacity-80">
            AI destekli içgörüler ve gelişmiş görselleştirmeler
          </p>
        </div>
      </div>

      {/* AI Insights - Primary */}
      <CollapsibleSection
        title="AI Önerileri"
        subtitle="Akıllı analiz"
        icon={<Brain className="w-4 h-4" />}
        defaultExpanded={true}
        storageKey="ai_insights"
      >
        <AIInsightsSection reportData={reportData} />
      </CollapsibleSection>

      {/* Two Column Layout on Desktop */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
        {/* Left Column */}
        <div className="space-y-4 md:space-y-6">
          {/* Top Merchants */}
          <CollapsibleSection
            title="En Çok Harcanan Yerler"
            subtitle="Top 10 merchant"
            icon={<ShoppingBag className="w-4 h-4" />}
            defaultExpanded={true}
            storageKey="top_merchants"
          >
            <TopMerchantsSection categories={reportData.categories} />
          </CollapsibleSection>

          {/* Budget Gauge */}
          <CollapsibleSection
            title="Bütçe Durumu"
            subtitle="Aylık hedef takibi"
            icon={<Gauge className="w-4 h-4" />}
            defaultExpanded={true}
            storageKey="budget_gauge_exp"
          >
            <RadialBudgetGauge
              spent={reportData.totalSpent}
              budget={50000}
              label="Aylık Bütçe"
            />
          </CollapsibleSection>

          {/* Spending Velocity */}
          <CollapsibleSection
            title="Harcama Hızı"
            subtitle="Tempo analizi"
            icon={<TrendingUp className="w-4 h-4" />}
            defaultExpanded={true}
            storageKey="velocity_exp"
          >
            <SpendingVelocityMeter reportData={reportData} monthlyBudget={50000} />
          </CollapsibleSection>
        </div>

        {/* Right Column */}
        <div className="space-y-4 md:space-y-6">
          {/* Spending Patterns */}
          <CollapsibleSection
            title="Harcama Kalıpları"
            subtitle="Davranış analizi"
            icon={<BarChart3 className="w-4 h-4" />}
            defaultExpanded={true}
            storageKey="spending_patterns"
          >
            <SpendingPatternSection reportData={reportData} />
          </CollapsibleSection>

          {/* Category Trends */}
          <CollapsibleSection
            title="Kategori Trendleri"
            subtitle="Değişim analizi"
            icon={<TrendingDown className="w-4 h-4" />}
            defaultExpanded={true}
            storageKey="category_trends"
          >
            <CategoryTrendSection categories={reportData.categories} />
          </CollapsibleSection>

          {/* Alerts */}
          <CollapsibleSection
            title="Uyarılar ve Bildirimler"
            subtitle="Harcama analizi"
            icon={<Bell className="w-4 h-4" />}
            defaultExpanded={false}
            storageKey="alerts_exp"
          >
            <SpendingAlerts reportData={reportData} />
          </CollapsibleSection>
        </div>
      </div>

      {/* Full Width Sections */}
      <CollapsibleSection
        title="Harcama Takvimi"
        subtitle="Günlük yoğunluk haritası"
        icon={<Activity className="w-4 h-4" />}
        defaultExpanded={false}
        storageKey="heatmap_exp"
      >
        <SpendingHeatmapCalendar reportData={reportData} />
      </CollapsibleSection>

      <CollapsibleSection
        title="Kategori Halkaları"
        subtitle="Apple Watch tarzı görselleştirme"
        icon={<Gauge className="w-4 h-4" />}
        defaultExpanded={false}
        storageKey="spending_rings_exp"
      >
        <ComparativeSpendingRings reportData={reportData} />
      </CollapsibleSection>

      <CollapsibleSection
        title="Tasarruf Hedefleri"
        subtitle="İlerleme takibi"
        icon={<Target className="w-4 h-4" />}
        defaultExpanded={false}
        storageKey="goals_exp"
      >
        <GoalProgressTracker />
      </CollapsibleSection>

      {/* Footer */}
      <div className="text-center py-6 opacity-50">
        <div className="inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-wider">
          <Sparkles className="w-3 h-3" />
          <span>Deneysel özellikler değişikliğe tabidir</span>
        </div>
      </div>
    </div>
  );
};

export default DeneyselTab;
