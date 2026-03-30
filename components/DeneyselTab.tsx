import React, { useMemo, useState, useRef, memo } from 'react';
import { motion } from 'framer-motion';
import { ReportData } from '../types';
import { formatCurrency } from '../utils';
import { CollapsibleSection } from './CollapsibleSection';
import { SpendingVelocityMeter } from './SpendingVelocityMeter';
import { InsightsDashboard } from './insights/InsightsDashboard';
import { ForecastChart } from './forecasting/ForecastChart';
import { BudgetProjection } from './forecasting/BudgetProjection';
import { CashFlowTimeline } from './cashflow/CashFlowTimeline';
import { NetWorthPanel } from './networth/NetWorthPanel';
import { BudgetVsActual } from './budgets/BudgetVsActual';
import { BillsAndSubscriptionsCenter } from './subscriptions/BillsAndSubscriptionsCenter';
import { AlertsCenter } from './alerts/AlertsCenter';
import { MerchantIntelligence } from './merchant/MerchantIntelligence';
import { RecommendationsDashboard } from './recommendations/RecommendationsDashboard';
import { GoalsTracker } from './goals/GoalsTracker';
import { WeeklyRecapCard } from './WeeklyRecapCard';
import { useReducedMotion } from '../hooks/useAccessibility';
import { detectAnomalies } from '../utils/anomalies/detectAnomalies';
import { detectSubscriptions } from '../utils/subscriptions/detectSubscriptions';
import { generateInsights } from '../utils/insights/generateInsights';
import { generateRecommendations } from '../utils/recommendations/generateRecommendations';
import {
  Bell, TrendingUp, Activity,
  Sparkles, Trophy, Flame, Utensils, Coins, Scale,
  ChevronLeft, ChevronRight, Zap, AlertCircle, TrendingDown, Award,
  Coffee, Smartphone, CreditCard, Plane, ChefHat, Car, PiggyBank, ShoppingBag
} from 'lucide-react';

interface DeneyselTabProps { reportData: ReportData; personName?: string; onRulesChanged?: () => void; }

const createReportAnalysisSignature = (reportData: ReportData): string => {
  const parts: string[] = [];
  const pushNumber = (value: number) => {
    const normalized = Number.isFinite(value) ? Math.round(value * 100) : 0;
    parts.push(`n:${normalized}`);
  };
  const pushString = (value?: string | null) => {
    const text = value || '';
    parts.push(`s:${text.length}:${text}`);
  };

  pushNumber(reportData.totalSpent || 0);
  pushString(reportData.startDate);
  pushString(reportData.endDate);
  pushNumber(reportData.historicalMonthlyAverage || 0);

  reportData.categories?.forEach((category) => {
    pushString(category.categoryId);
    pushString(category.categoryName);
    pushNumber(category.totalAmount);
    category.transactions?.forEach((tx) => {
      pushString(tx.id);
      pushString(tx.date);
      pushNumber(tx.amount);
      pushString(tx.payee_name);
      pushString(tx.category_name);
    });
  });

  reportData.recurringItems?.forEach((item) => {
    pushString(item.payee);
    pushNumber(item.averageAmount);
    pushNumber(item.count);
    pushString(item.lastDate);
  });

  reportData.potentialDuplicates?.forEach((duplicate) => {
    pushString(duplicate.payee);
    pushNumber(duplicate.amount);
    pushString(duplicate.date);
  });

  if (reportData.categoryTrends) {
    Object.entries(reportData.categoryTrends).forEach(([categoryName, trend]) => {
      pushString(categoryName);
      pushNumber(trend.previousAmount);
      pushNumber(trend.changePercentage);
    });
  }

  return parts.join('|');
};

/* =========================
   AI INSIGHT HERO CARD
========================= */
const AIInsightHero: React.FC<{ reportData: ReportData; personName?: string }> = ({ reportData, personName }) => {
  const insight = useMemo(() => {
    const { categories, totalSpent, startDate, endDate } = reportData;
    if (!categories?.length || totalSpent === 0) return null;

    const sorted = [...categories].sort((a, b) => b.totalAmount - a.totalAmount);
    const topCat = sorted[0];
    const topPerc = ((topCat.totalAmount / totalSpent) * 100).toFixed(0);

    // Calculate time range
    const start = new Date(startDate);
    const end = new Date(endDate);
    const days = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    const dailyAvg = totalSpent / days;

    // Find weekend vs weekday spending
    let weekendSpend = 0, weekdaySpend = 0;
    categories.forEach(cat => {
      cat.transactions?.forEach(tx => {
        if (!tx.date) return;
        const parts = tx.date.split('-').map(Number);
        if (parts.length === 3) {
          const d = new Date(parts[0], parts[1] - 1, parts[2]);
          const day = d.getDay();
          const amt = Math.abs(-tx.amount / 1000);
          if (day === 0 || day === 6) weekendSpend += amt;
          else weekdaySpend += amt;
        }
      });
    });

    const weekendRatio = weekendSpend / totalSpent;

    // Generate insights based on data
    const insights = [];

    if (parseFloat(topPerc) > 40) {
      insights.push({
        icon: <AlertCircle className="text-orange-500" size={20} />,
        title: `${topCat.categoryName} Ağırlıklı Harcama`,
        message: `Bu dönemde harcamalarının %${topPerc}'i ${topCat.categoryName} kategorisinde. Bütçeni gözden geçirmek isteyebilirsin.`,
        color: 'orange'
      });
    }

    if (weekendRatio > 0.45) {
      insights.push({
        icon: <Flame className="text-red-500" size={20} />,
        title: 'Hafta Sonu Yoğunluğu',
        message: `Harcamalarının %${(weekendRatio * 100).toFixed(0)}'ı hafta sonları gerçekleşmiş. Hafta içi daha dengeli harcayabilirsin.`,
        color: 'red'
      });
    }

    if (dailyAvg < 200) {
      insights.push({
        icon: <Award className="text-green-500" size={20} />,
        title: 'Tutumlu Dönem',
        message: <>Günlük ortalama <span className="font-financial">{formatCurrency(dailyAvg)}</span> ile oldukça kontrollü harcama yaptın. Tebrikler!</>,
        color: 'green'
      });
    }

    if (insights.length === 0) {
      insights.push({
        icon: <Sparkles className="text-blue-500" size={20} />,
        title: 'Dengeli Bütçe',
        message: <>Bu dönemde <span className="font-financial">{formatCurrency(totalSpent)}</span> harcadın. Kategoriler arası dağılım dengeli görünüyor.</>,
        color: 'blue'
      });
    }

    return insights[0];
  }, [reportData]);

  if (!insight) return null;

  const bgColors: Record<string, string> = {
    orange: 'from-orange-500/10 to-orange-600/5 border-orange-200 dark:border-orange-900/30',
    red: 'from-red-500/10 to-red-600/5 border-red-200 dark:border-red-900/30',
    green: 'from-green-500/10 to-green-600/5 border-green-200 dark:border-green-900/30',
    blue: 'from-blue-500/10 to-blue-600/5 border-blue-200 dark:border-blue-900/30'
  };

  return (
    <div className={`fintech-card p-4 sm:p-6 bg-gradient-to-br ${bgColors[insight.color]} border relative overflow-hidden`}>
      <div className="absolute top-0 right-0 p-6 opacity-10 transform scale-[4]">{insight.icon}</div>
      <div className="relative z-10">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 rounded-2xl bg-white dark:bg-zinc-800 flex items-center justify-center shadow-sm">
            {insight.icon}
          </div>
          <div className="text-hig-caption2 font-black uppercase tracking-widest text-gray-400">
            <Zap size={10} className="inline mr-1" />AI ANALİZ
          </div>
        </div>
        <h3 className="text-xl font-black text-[#191919] dark:text-white mb-2">{insight.title}</h3>
        <p className="text-[13px] text-gray-500 dark:text-gray-400 font-medium leading-relaxed">{insight.message}</p>
      </div>
    </div>
  );
};

/* =========================
   BEHAVIORAL BADGES
========================= */
const BehavioralBadges: React.FC<{ reportData: ReportData }> = ({ reportData }) => {
  const badges = useMemo(() => {
    const { categories, totalSpent, startDate, endDate, historicalMonthlyAverage } = reportData;
    if (!categories?.length) return [];

    const result: { label: string; color: string; icon: React.ReactNode }[] = [];

    // Calculate metrics
    let totalTx = 0, smallTxCount = 0, weekendSpend = 0, foodSpend = 0;
    let techSpend = 0, grocerySpend = 0, restaurantSpend = 0, travelSpend = 0;
    let onlineSpend = 0, mobileSpend = 0;
    let coffeeCount = 0, maxTransaction = 0;
    const subscriptionMerchants = new Set<string>();

    const start = new Date(startDate);
    const end = new Date(endDate);
    const days = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    const dailyAvg = totalSpent / days;

    categories.forEach(cat => {
      const catNameLower = cat.categoryName.toLowerCase();

      // Category-based detection
      const isFood = ['yeme', 'içme', 'gıda', 'restoran', 'yemek', 'market', 'dining', 'food'].some(k => catNameLower.includes(k));
      if (isFood) foodSpend += cat.totalAmount;

      // Tech category - exact match for "Cihaz / Teknoloji"
      if (cat.categoryName === 'Cihaz / Teknoloji' || catNameLower.includes('teknoloji') || catNameLower.includes('elektronik')) {
        techSpend += cat.totalAmount;
      }

      // Grocery vs Restaurant
      if (['market', 'grocery', 'gıda', 'süpermarket', 'migros', 'carrefour'].some(k => catNameLower.includes(k))) {
        grocerySpend += cat.totalAmount;
      }
      if (['restoran', 'restaurant', 'dining'].some(k => catNameLower.includes(k))) {
        restaurantSpend += cat.totalAmount;
      }

      // Travel
      if (['seyahat', 'ulaşım', 'travel', 'transport', 'otel', 'hotel', 'flight', 'uçak'].some(k => catNameLower.includes(k))) {
        travelSpend += cat.totalAmount;
      }

      cat.transactions?.forEach(tx => {
        totalTx++;
        const amt = Math.abs(-tx.amount / 1000);
        const payeeLower = (tx.payee_name || '').toLowerCase();

        // Track max transaction
        if (amt > maxTransaction) maxTransaction = amt;

        // Small transactions
        if (amt < 50) smallTxCount++;

        // Weekend spending
        if (tx.date) {
          const parts = tx.date.split('-').map(Number);
          if (parts.length === 3) {
            const d = new Date(parts[0], parts[1] - 1, parts[2]);
            if (d.getDay() === 0 || d.getDay() === 6) weekendSpend += amt;
          }
        }

        // Coffee detection - payee includes cafe/coffee keywords AND category is food
        if (catNameLower.includes('yemek') || catNameLower.includes('dining') || catNameLower.includes('food')) {
          if (['cafe', 'café', 'coffee', 'kahve', 'starbucks', 'espresso'].some(k => payeeLower.includes(k))) {
            coffeeCount++;
          }
        }

        // Online shopping
        if (['amazon', 'trendyol', 'hepsiburada', 'n11', 'getir', 'yemeksepeti', 'online', 'digital', '.com'].some(k => payeeLower.includes(k))) {
          onlineSpend += amt;
        }

        // Subscriptions (including itunes)
        if (['netflix', 'spotify', 'youtube', 'apple', 'google', 'microsoft', 'adobe', 'itunes', 'abonelik', 'subscription'].some(k => payeeLower.includes(k))) {
          subscriptionMerchants.add(payeeLower);
        }

        // Mobile dependent (including itunes)
        if (['uber', 'bolt', 'bitaksi', 'getir', 'yemeksepeti', 'delivery', 'teslimat', 'itunes'].some(k => payeeLower.includes(k))) {
          mobileSpend += amt;
        }
      });
    });

    // Generate badges
    // Original badges
    if (dailyAvg < 150) result.push({ label: 'TUTUMLU', color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400', icon: <Award size={12} /> });
    if (dailyAvg > 500) result.push({ label: 'YÜKSEK HARCAMA', color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400', icon: <TrendingUp size={12} /> });
    if (weekendSpend / totalSpent > 0.4) result.push({ label: 'HAFTA SONU SAVAŞÇISI', color: 'bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400', icon: <Flame size={12} /> });
    if (foodSpend / totalSpent > 0.3) result.push({ label: 'GURME', color: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400', icon: <Utensils size={12} /> });
    if (smallTxCount / totalTx > 0.5) result.push({ label: 'UFAK TEFEK', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400', icon: <Coins size={12} /> });
    if (totalTx > 50) result.push({ label: 'AKTİF HARCAYICI', color: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400', icon: <Activity size={12} /> });

    // New badges
    if (techSpend / totalSpent > 0.15) result.push({ label: 'TEKNOLOJİ MERAKLISI', color: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400', icon: <Smartphone size={12} /> });
    if (coffeeCount > 10) result.push({ label: 'KAHVE BAĞIMLISI', color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400', icon: <Coffee size={12} /> });
    if (onlineSpend / totalSpent > 0.40) result.push({ label: 'ONLINE AŞIĞI', color: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400', icon: <ShoppingBag size={12} /> });
    if (subscriptionMerchants.size > 5) result.push({ label: 'ABONELİK KRALİ', color: 'bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-400', icon: <CreditCard size={12} /> });
    if (travelSpend / totalSpent > 0.20) result.push({ label: 'SEYAHAT RUHU', color: 'bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-400', icon: <Plane size={12} /> });
    if (maxTransaction / totalSpent > 0.30) result.push({ label: 'BÜYÜK ATIŞ', color: 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400', icon: <Zap size={12} /> });
    if (grocerySpend / totalSpent > 0.40 && restaurantSpend / totalSpent < 0.15) result.push({ label: 'ŞEF ADAYI', color: 'bg-lime-100 text-lime-700 dark:bg-lime-900/30 dark:text-lime-400', icon: <ChefHat size={12} /> });
    if (mobileSpend / totalSpent > 0.25) result.push({ label: 'MOBİL BAĞIMLI', color: 'bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400', icon: <Car size={12} /> });

    // Budget conscious - only if historical data available
    if (historicalMonthlyAverage && historicalMonthlyAverage > 0) {
      const currentMonthly = totalSpent / (days / 30);
      if (currentMonthly < historicalMonthlyAverage * 0.90) {
        result.push({ label: 'BÜTÇE DOSTU', color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400', icon: <PiggyBank size={12} /> });
      }
    }

    // Fallback
    if (result.length === 0) result.push({ label: 'DENGELİ', color: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400', icon: <Scale size={12} /> });

    return result.slice(0, 5);
  }, [reportData]);

  if (!badges.length) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {badges.map((b, i) => (
        <div key={i} className={`${b.color} px-3 py-1.5 rounded-full flex items-center gap-1.5 text-hig-caption2 font-black uppercase tracking-widest animate-spring-in`} style={{ animationDelay: `${i * 100}ms` }}>
          {b.icon}
          {b.label}
        </div>
      ))}
    </div>
  );
};

/* =========================
   INSIGHT HIGHLIGHTS
========================= */
const InsightHighlights: React.FC<{ reportData: ReportData }> = ({ reportData }) => {
  const highlights = useMemo(() => {
    const trends = reportData.categoryTrends || {};
    if (!reportData.categories?.length) return [];

    const enriched = reportData.categories.map((category) => {
      const trend = trends[category.categoryName];
      const previous = trend?.previousAmount || 0;
      const current = category.totalAmount;
      const delta = current - previous;
      const change = trend?.changePercentage ?? (previous > 0 ? (delta / previous) * 100 : 0);
      return {
        category: category.categoryName,
        current,
        previous,
        delta,
        change,
      };
    });

    const increased = enriched
      .filter((item) => item.change > 5)
      .sort((a, b) => b.change - a.change)[0];
    const decreased = enriched
      .filter((item) => item.change < -5)
      .sort((a, b) => a.change - b.change)[0];

    return [
      increased
        ? {
          title: 'En Büyük Artış',
          category: increased.category,
          change: increased.change,
          delta: increased.delta,
          tone: 'from-rose-500/10 to-rose-600/5 border-rose-200 dark:border-rose-900/30',
        }
        : null,
      decreased
        ? {
          title: 'En Büyük Azalış',
          category: decreased.category,
          change: decreased.change,
          delta: decreased.delta,
          tone: 'from-emerald-500/10 to-emerald-600/5 border-emerald-200 dark:border-emerald-900/30',
        }
        : null,
    ].filter(Boolean) as Array<{
      title: string;
      category: string;
      change: number;
      delta: number;
      tone: string;
    }>;
  }, [reportData]);

  if (highlights.length === 0) return null;

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {highlights.map((item) => (
        <div key={item.title} className={`fintech-card p-5 bg-gradient-to-br ${item.tone} border`}>
          <div className="text-hig-caption2 font-black uppercase tracking-widest text-gray-400 mb-2">{item.title}</div>
          <div className="text-lg font-black text-[#191919] dark:text-white">{item.category}</div>
          <div className="text-[12px] text-gray-500 dark:text-gray-400 mt-1">
            {item.change > 0 ? '+' : ''}{item.change.toFixed(0)}% • <span className="font-financial">{formatCurrency(item.delta)}</span> değişim
          </div>
          <div className="text-hig-caption2 text-gray-400 mt-2">
            {item.change > 0
              ? 'Bu kategorideki artış, bütçe dengesini etkileyebilir.'
              : 'Bu düşüş, tasarruf ivmesini artırmış olabilir.'}
          </div>
        </div>
      ))}
    </div>
  );
};

/* =========================
   MONTHLY SPENDING HEATMAP
========================= */
const MonthlyHeatmap: React.FC<{ reportData: ReportData }> = ({ reportData }) => {
  const [monthOffset, setMonthOffset] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  const { heatmapData, maxSpend, monthLabel } = useMemo(() => {
    const categories = reportData.categories || [];

    // Get the target month based on offset
    const now = new Date();
    const targetMonth = new Date(now.getFullYear(), now.getMonth() - monthOffset, 1);
    const year = targetMonth.getFullYear();
    const month = targetMonth.getMonth();

    const monthNames = ['OCAK', 'ŞUBAT', 'MART', 'NİSAN', 'MAYIS', 'HAZİRAN', 'TEMMUZ', 'AĞUSTOS', 'EYLÜL', 'EKİM', 'KASIM', 'ARALIK'];
    const label = `${monthNames[month]} ${year}`;

    // Get days in month
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDayOfWeek = new Date(year, month, 1).getDay(); // 0 = Sunday

    // Build daily spending map
    const dailyMap: Record<number, number> = {};
    categories.forEach(cat => {
      cat.transactions?.forEach(tx => {
        if (!tx.date) return;
        const parts = tx.date.split('-').map(Number);
        if (parts.length === 3 && parts[0] === year && parts[1] - 1 === month) {
          const day = parts[2];
          dailyMap[day] = (dailyMap[day] || 0) + Math.abs(-tx.amount / 1000);
        }
      });
    });

    const max = Math.max(...Object.values(dailyMap), 1);
    const data: { day: number; amount: number; intensity: number }[] = [];

    for (let d = 1; d <= daysInMonth; d++) {
      const amt = dailyMap[d] || 0;
      data.push({ day: d, amount: amt, intensity: amt / max });
    }

    return { heatmapData: data, maxSpend: max, monthLabel: label, daysInMonth, firstDayOfWeek };
  }, [reportData, monthOffset]);

  const getColor = (intensity: number) => {
    if (intensity === 0) return 'bg-gray-100 dark:bg-zinc-800';
    if (intensity < 0.25) return 'bg-blue-200 dark:bg-blue-900/40';
    if (intensity < 0.5) return 'bg-blue-400 dark:bg-blue-700/60';
    if (intensity < 0.75) return 'bg-blue-500 dark:bg-blue-600';
    return 'bg-blue-600 dark:bg-blue-500';
  };

  const daysOfWeek = ['Pz', 'Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct'];

  return (
    <div className="fintech-card p-5 bg-white dark:bg-zinc-900 border border-black/5 dark:border-white/10 shadow-sm">
      {/* Header with navigation */}
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={() => setMonthOffset(o => o + 1)}
          className="w-8 h-8 rounded-full bg-gray-100 dark:bg-zinc-800 flex items-center justify-center active:scale-95 transition-transform"
        >
          <ChevronLeft size={16} className="text-gray-500" />
        </button>
        <div className="text-center">
          <div className="text-[14px] font-black text-[#191919] dark:text-white uppercase tracking-tight">{monthLabel}</div>
          <div className="text-hig-caption2 font-black text-gray-400 uppercase tracking-widest">HARCAMA YOĞUNLUĞU</div>
        </div>
        <button
          onClick={() => setMonthOffset(o => Math.max(0, o - 1))}
          disabled={monthOffset === 0}
          className="w-8 h-8 rounded-full bg-gray-100 dark:bg-zinc-800 flex items-center justify-center active:scale-95 transition-transform disabled:opacity-30"
        >
          <ChevronRight size={16} className="text-gray-500" />
        </button>
      </div>

      {/* Day labels */}
      <div className="grid grid-cols-7 gap-1 mb-1">
        {daysOfWeek.map(d => (
          <div key={d} className="text-hig-caption2 font-black text-gray-400 text-center uppercase">{d}</div>
        ))}
      </div>

      {/* Heatmap grid */}
      <div ref={containerRef} className="grid grid-cols-7 gap-1">
        {/* Empty cells for alignment */}
        {Array.from({ length: new Date(heatmapData[0]?.day ? new Date().getFullYear() : 2024, monthOffset === 0 ? new Date().getMonth() : new Date().getMonth() - monthOffset, 1).getDay() }).map((_, i) => (
          <div key={`empty-${i}`} className="aspect-square" />
        ))}
        {heatmapData.map(d => (
          <div
            key={d.day}
            className={`aspect-square rounded-md ${getColor(d.intensity)} flex items-center justify-center cursor-pointer hover:ring-2 hover:ring-blue-500/50 transition-all group relative`}
            title={`${d.day}: ${formatCurrency(d.amount)}`}
          >
            <span className="text-hig-caption2 font-bold text-gray-500 dark:text-gray-400 opacity-60 group-hover:opacity-100">{d.day}</span>
            {d.amount > 0 && (
              <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-[#191919] dark:bg-white text-white dark:text-[#191919] px-2 py-1 rounded-lg text-hig-caption2 font-black opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-10">
                <span className="font-financial">{formatCurrency(d.amount)}</span>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Legend */}
      <div className="flex items-center justify-center gap-1 mt-4">
        <span className="text-hig-caption2 font-bold text-gray-400 mr-2">AZ</span>
        <div className="w-3 h-3 rounded bg-gray-100 dark:bg-zinc-800" />
        <div className="w-3 h-3 rounded bg-blue-200 dark:bg-blue-900/40" />
        <div className="w-3 h-3 rounded bg-blue-400 dark:bg-blue-700/60" />
        <div className="w-3 h-3 rounded bg-blue-500 dark:bg-blue-600" />
        <div className="w-3 h-3 rounded bg-blue-600 dark:bg-blue-500" />
        <span className="text-hig-caption2 font-bold text-gray-400 ml-2">ÇOK</span>
      </div>
    </div>
  );
};

/* =========================
   MAIN COMPONENT
========================= */
const DeneyselTabComponent: React.FC<DeneyselTabProps> = ({ reportData, personName, onRulesChanged }) => {
  if (!reportData) return null;
  const prefersReducedMotion = useReducedMotion();
  const reportAnalysisSignature = useMemo(() => createReportAnalysisSignature(reportData), [reportData]);

  const sharedAnalysis = useMemo(() => {
    const anomalies = detectAnomalies(reportData);
    const subscriptions = detectSubscriptions(reportData);
    const insights = generateInsights(reportData);
    const recommendations = generateRecommendations(reportData);

    return {
      anomalies,
      subscriptions,
      insights,
      recommendations,
    };
  }, [reportAnalysisSignature]);

  return (
    <motion.div
      className="space-y-5 pb-20 lg:space-y-6"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={prefersReducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 240, damping: 24 }}
    >
      {/* Header */}
      <div className="px-1 pt-4">
        <h1 className="text-lg sm:text-2xl font-black tracking-tight mb-1 font-display">Finansal Lab</h1>
        <p className="text-gray-400 font-bold text-hig-caption2 uppercase tracking-widest">{personName && personName !== 'Tümü' ? `${personName} ANALİZİ` : 'AKILLI ANALİZLER'}</p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(360px,0.85fr)] lg:items-start lg:gap-6">
        <div className="space-y-5">
          {/* AI Insight Hero */}
          <AIInsightHero reportData={reportData} personName={personName} />

          {/* Weekly Recap */}
          <WeeklyRecapCard reportData={reportData} />

          {/* Insight Highlights */}
          <InsightHighlights reportData={reportData} />

          {/* Smart Insights Dashboard */}
          <InsightsDashboard reportData={reportData} insights={sharedAnalysis.insights} />

          {/* Recommendations */}
          <CollapsibleSection title="Tasarruf Önerileri" subtitle="Kişisel öneriler" icon={<Sparkles size={14} />} defaultExpanded={true} storageKey="recommendations" unmountWhenCollapsed={true}>
            <RecommendationsDashboard reportData={reportData} recommendations={sharedAnalysis.recommendations} />
          </CollapsibleSection>

          {/* Spending Forecast */}
          <CollapsibleSection title="Harcama Tahmini" subtitle="Dönem sonu projeksiyon" icon={<TrendingUp size={14} />} defaultExpanded={true} storageKey="forecast" unmountWhenCollapsed={true}>
            <div className="space-y-4">
              <BudgetProjection reportData={reportData} monthlyBudget={reportData.historicalMonthlyAverage} />
              <ForecastChart reportData={reportData} monthlyBudget={reportData.historicalMonthlyAverage} />
            </div>
          </CollapsibleSection>

          <CollapsibleSection title="Tasarruf Hedefleri" subtitle="Aktif hedefleriniz" icon={<Trophy size={14} />} defaultExpanded={false} storageKey="goals" unmountWhenCollapsed={true}>
            <GoalsTracker />
          </CollapsibleSection>
        </div>

        <div className="space-y-5 lg:sticky lg:top-6">
          {/* Behavioral Badges */}
          <BehavioralBadges reportData={reportData} />

          {/* Monthly Heatmap */}
          <MonthlyHeatmap reportData={reportData} />

          <CollapsibleSection title="Nakit Akisi & Guvenli Harcama" subtitle="Gunluk bakiye projeksiyonu" icon={<TrendingUp size={14} />} defaultExpanded={true} storageKey="cashflow" unmountWhenCollapsed={true}>
            <CashFlowTimeline forecast={reportData.cashFlowForecast} />
          </CollapsibleSection>

          <CollapsibleSection title="Net Deger & Hesap Sagligi" subtitle="Hesap ozeti ve durum" icon={<Activity size={14} />} defaultExpanded={false} storageKey="networth" unmountWhenCollapsed={true}>
            <NetWorthPanel netWorth={reportData.netWorth} />
          </CollapsibleSection>

          <CollapsibleSection title="Butce vs Gerceklesen" subtitle="Aylik butce gorunumu" icon={<AlertCircle size={14} />} defaultExpanded={false} storageKey="budget" unmountWhenCollapsed={true}>
            <BudgetVsActual budgetOverview={reportData.budgetOverview} />
          </CollapsibleSection>

          <CollapsibleSection title="Abonelik & Fatura Merkezi" subtitle="Duzenli odeme ve planlama" icon={<TrendingDown size={14} />} defaultExpanded={false} storageKey="subscriptions-center" unmountWhenCollapsed={true}>
            <BillsAndSubscriptionsCenter reportData={reportData} subscriptions={sharedAnalysis.subscriptions} />
          </CollapsibleSection>

          <CollapsibleSection title="Uyari & Anomali Merkezi" subtitle="Akilli risk kontrolu" icon={<Bell size={14} />} defaultExpanded={false} storageKey="alerts-center" unmountWhenCollapsed={true}>
            <AlertsCenter reportData={reportData} anomalies={sharedAnalysis.anomalies} />
          </CollapsibleSection>

          <CollapsibleSection title="Merchant Zeka & Kurallar" subtitle="Kategorilendirme ve analiz" icon={<Coins size={14} />} defaultExpanded={false} storageKey="merchant-intel" unmountWhenCollapsed={true}>
            <MerchantIntelligence reportData={reportData} onRulesChanged={onRulesChanged} />
          </CollapsibleSection>

          <CollapsibleSection title="Harcama Hızı" icon={<TrendingUp size={14} />} defaultExpanded={false} storageKey="velo" unmountWhenCollapsed={true}>
            <SpendingVelocityMeter reportData={reportData} monthlyBudget={reportData.historicalMonthlyAverage || 50000} />
          </CollapsibleSection>
        </div>
      </div>
    </motion.div>
  );
};

// Memoize the component to prevent unnecessary re-renders
export const DeneyselTab = memo(DeneyselTabComponent);
export default DeneyselTab;
