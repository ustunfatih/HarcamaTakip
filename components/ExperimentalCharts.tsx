import React, { useMemo, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  LineChart, Line, Legend, Cell, PieChart, Pie, ComposedChart
} from 'recharts';
import {
  FlaskConical, Calendar, TrendingUp, Store, Heart,
  ChevronRight, Award, AlertTriangle, CheckCircle,
  ArrowUpRight, ArrowDownRight, Flame, Sparkles,
  Crown, Medal, Trophy
} from 'lucide-react';
import { formatCurrency } from '../utils';
import { ReportData, YNABTransaction } from '../types';
import { SpendingHeatmapCalendar } from './SpendingHeatmapCalendar';
import { ComparativeSpendingRings } from './ComparativeSpendingRings';

interface ExperimentalChartsProps {
  reportData: ReportData;
  allTransactions?: YNABTransaction[]; // All transactions for extended analysis
}

// Day names in Turkish
const DAY_NAMES = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
const DAY_NAMES_FULL = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

// Colors for heatmap intensity
const HEATMAP_COLORS = [
  '#f0fdf4', // Lightest (no spending)
  '#bbf7d0',
  '#86efac',
  '#4ade80',
  '#22c55e',
  '#16a34a',
  '#15803d',
  '#166534', // Darkest (highest spending)
];

const HEATMAP_COLORS_DARK = [
  '#052e16', // Darkest bg (no spending)
  '#14532d',
  '#166534',
  '#15803d',
  '#16a34a',
  '#22c55e',
  '#4ade80',
  '#86efac', // Lightest (highest spending)
];

const MS_PER_DAY = 1000 * 60 * 60 * 24;

export const ExperimentalCharts: React.FC<ExperimentalChartsProps> = ({ reportData }) => {
  // Extract all transactions from categories
  const allTransactions = useMemo(() => {
    return reportData.categories.flatMap(c => c.transactions);
  }, [reportData]);

  // ============================================
  // 1. TIME-BASED HEATMAP DATA
  // ============================================
  const heatmapData = useMemo(() => {
    const daySpending: Record<number, number> = {};
    const dayCount: Record<number, number> = {};

    allTransactions.forEach(t => {
      const date = new Date(t.date);
      const dayOfWeek = date.getDay(); // 0 = Sunday, 6 = Saturday
      const amount = -t.amount / 1000;

      daySpending[dayOfWeek] = (daySpending[dayOfWeek] || 0) + amount;
      dayCount[dayOfWeek] = (dayCount[dayOfWeek] || 0) + 1;
    });

    // Find max for color scaling
    const maxSpending = Math.max(...Object.values(daySpending), 1);

    return DAY_NAMES.map((name, index) => ({
      day: name,
      dayFull: DAY_NAMES_FULL[index],
      spending: daySpending[index] || 0,
      count: dayCount[index] || 0,
      average: dayCount[index] ? (daySpending[index] || 0) / dayCount[index] : 0,
      intensity: Math.floor(((daySpending[index] || 0) / maxSpending) * 7),
    }));
  }, [allTransactions]);

  // Weekly pattern analysis
  const weeklyPattern = useMemo(() => {
    const weekdayTotal = heatmapData.slice(1, 6).reduce((sum, d) => sum + d.spending, 0);
    const weekendTotal = heatmapData[0].spending + heatmapData[6].spending;
    const highestDay = [...heatmapData].sort((a, b) => b.spending - a.spending)[0];
    const lowestDay = [...heatmapData].sort((a, b) => a.spending - b.spending)[0];

    return { weekdayTotal, weekendTotal, highestDay, lowestDay };
  }, [heatmapData]);

  // ============================================
  // 2. ADVANCED COMPARISONS - Weekly Rolling Average
  // ============================================
  const rollingAverageData = useMemo(() => {
    // Group transactions by date
    const dailySpending: Record<string, number> = {};

    allTransactions.forEach(t => {
      const date = t.date;
      const amount = -t.amount / 1000;
      dailySpending[date] = (dailySpending[date] || 0) + amount;
    });

    // Sort dates and calculate 7-day rolling average
    const sortedDates = Object.keys(dailySpending).sort();
    const result: { date: string; daily: number; rolling7: number; label: string; budgetAllowance?: number }[] = [];

    const start = new Date(reportData.startDate);
    const end = new Date(reportData.endDate);
    const totalDays = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / MS_PER_DAY) + 1);
    const budgetAllowance = reportData.budgetMonth?.totalBudgeted
      ? reportData.budgetMonth.totalBudgeted / totalDays
      : undefined;

    sortedDates.forEach((date, index) => {
      const daily = dailySpending[date];

      // Calculate 7-day rolling average
      let sum = 0;
      let count = 0;
      for (let i = Math.max(0, index - 6); i <= index; i++) {
        sum += dailySpending[sortedDates[i]];
        count++;
      }
      const rolling7 = sum / count;

      const dateObj = new Date(date);
      const label = `${dateObj.getDate()}/${dateObj.getMonth() + 1}`;

      result.push({ date, daily, rolling7, label, budgetAllowance });
    });

    return result;
  }, [allTransactions]);

  // Category comparison over time
  const categoryTrends = useMemo(() => {
    const startDate = new Date(reportData.startDate);
    const endDate = new Date(reportData.endDate);
    const midDate = new Date((startDate.getTime() + endDate.getTime()) / 2);

    return reportData.categories.slice(0, 5).map(cat => {
      const firstHalf = cat.transactions
        .filter(t => new Date(t.date) < midDate)
        .reduce((sum, t) => sum + (-t.amount / 1000), 0);
      const secondHalf = cat.transactions
        .filter(t => new Date(t.date) >= midDate)
        .reduce((sum, t) => sum + (-t.amount / 1000), 0);

      const change = firstHalf > 0 ? ((secondHalf - firstHalf) / firstHalf) * 100 : 0;

      return {
        name: cat.categoryName.length > 12 ? cat.categoryName.substring(0, 12) + '...' : cat.categoryName,
        fullName: cat.categoryName,
        firstHalf,
        secondHalf,
        change,
        isIncreasing: change > 0
      };
    });
  }, [reportData]);

  const budgetBurnDown = useMemo(() => {
    if (!reportData.budgetMonth) return null;

    const start = new Date(reportData.startDate);
    const end = new Date(reportData.endDate);
    const today = new Date();

    const totalDays = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / MS_PER_DAY) + 1);
    const daysElapsed = Math.min(totalDays, Math.max(1, Math.ceil((today.getTime() - start.getTime()) / MS_PER_DAY)));

    const spendingMap = new Map(reportData.categories.map(cat => [cat.categoryId, cat.totalAmount]));

    const data = reportData.budgetMonth.categories
      .filter(cat => cat.budgeted > 0)
      .map(cat => {
        const actual = spendingMap.get(cat.categoryId) ?? Math.abs(cat.activity);
        const paceTarget = (cat.budgeted / totalDays) * daysElapsed;
        const projected = daysElapsed > 0 ? (actual / daysElapsed) * totalDays : actual;

        return {
          name: cat.name.length > 18 ? `${cat.name.slice(0, 18)}...` : cat.name,
          fullName: cat.name,
          budgeted: cat.budgeted,
          spent: actual,
          paceTarget,
          projected,
          remaining: Math.max(0, cat.budgeted - actual),
        };
      })
      .sort((a, b) => b.budgeted - a.budgeted)
      .slice(0, 6);

    return { data, daysElapsed, totalDays };
  }, [reportData]);

  const budgetPulse = useMemo(() => {
    if (!reportData.budgetMonth) return null;

    const start = new Date(reportData.startDate);
    const end = new Date(reportData.endDate);
    const today = new Date();

    const totalDays = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / MS_PER_DAY) + 1);
    const daysElapsed = Math.min(totalDays, Math.max(1, Math.ceil((today.getTime() - start.getTime()) / MS_PER_DAY)));

    const plannedPace = (reportData.budgetMonth.totalBudgeted / totalDays) * daysElapsed;
    const actual = reportData.totalSpent;
    const burnRate = reportData.budgetMonth.totalBudgeted > 0
      ? (actual / reportData.budgetMonth.totalBudgeted) * 100
      : 0;
    const paceDelta = actual - plannedPace;

    return {
      plannedPace,
      paceDelta,
      burnRate,
      daysElapsed,
      totalDays,
      totalBudget: reportData.budgetMonth.totalBudgeted,
      remaining: Math.max(0, reportData.budgetMonth.totalBudgeted - actual),
      status: paceDelta <= 0 ? 'Önde' : 'Geride',
    };
  }, [reportData]);

  // ============================================
  // 3. MERCHANT INTELLIGENCE
  // ============================================
  const merchantData = useMemo(() => {
    const merchantSpending: Record<string, { total: number; count: number; dates: string[] }> = {};

    allTransactions.forEach(t => {
      const merchant = t.payee_name || 'Bilinmeyen';
      if (!merchantSpending[merchant]) {
        merchantSpending[merchant] = { total: 0, count: 0, dates: [] };
      }
      merchantSpending[merchant].total += -t.amount / 1000;
      merchantSpending[merchant].count += 1;
      merchantSpending[merchant].dates.push(t.date);
    });

    const sortedMerchants = Object.entries(merchantSpending)
      .map(([name, data]) => ({
        name,
        total: data.total,
        count: data.count,
        avgTransaction: data.total / data.count,
        frequency: data.count, // How many times visited
        lastVisit: data.dates.sort().pop() || '',
      }))
      .sort((a, b) => b.total - a.total);

    return {
      top10: sortedMerchants.slice(0, 10),
      topByFrequency: [...sortedMerchants].sort((a, b) => b.frequency - a.frequency).slice(0, 5),
      topByAvgSpend: [...sortedMerchants].filter(m => m.count >= 2).sort((a, b) => b.avgTransaction - a.avgTransaction).slice(0, 5),
      totalMerchants: sortedMerchants.length,
    };
  }, [allTransactions]);

  // ============================================
  // 4. FINANCIAL HEALTH SCORE
  // ============================================
  const healthScore = useMemo(() => {
    const startDate = new Date(reportData.startDate);
    const endDate = new Date(reportData.endDate);
    const daysDiff = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;

    // Metrics for scoring
    const dailyAvg = reportData.totalSpent / daysDiff;
    const transactionCount = allTransactions.length;
    const uniqueDays = new Set(allTransactions.map(t => t.date)).size;
    const categoryCount = reportData.categories.length;

    // Calculate spending consistency (lower variance = better)
    const dailySpending: Record<string, number> = {};
    allTransactions.forEach(t => {
      dailySpending[t.date] = (dailySpending[t.date] || 0) + (-t.amount / 1000);
    });
    const dailyValues = Object.values(dailySpending);
    const mean = dailyValues.reduce((a, b) => a + b, 0) / dailyValues.length || 0;
    const variance = dailyValues.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / dailyValues.length || 0;
    const stdDev = Math.sqrt(variance);
    const coefficientOfVariation = mean > 0 ? (stdDev / mean) * 100 : 0;

    // Calculate top category concentration (lower = more diversified)
    const topCategoryShare = reportData.categories[0]
      ? (reportData.categories[0].totalAmount / reportData.totalSpent) * 100
      : 0;

    // Find potential recurring transactions (same merchant, similar amounts)
    const merchantAmounts: Record<string, number[]> = {};
    allTransactions.forEach(t => {
      const key = t.payee_name || 'Bilinmeyen';
      if (!merchantAmounts[key]) merchantAmounts[key] = [];
      merchantAmounts[key].push(-t.amount / 1000);
    });

    let recurringCount = 0;
    Object.values(merchantAmounts).forEach(amounts => {
      if (amounts.length >= 2) {
        const amountSet = new Set(amounts.map(a => Math.round(a)));
        if (amountSet.size === 1 || amounts.length / amountSet.size >= 2) {
          recurringCount++;
        }
      }
    });

    // Scoring components (0-100 each)
    const consistencyScore = Math.max(0, Math.min(100, 100 - coefficientOfVariation));
    const diversificationScore = Math.max(0, Math.min(100, 100 - topCategoryShare));
    const activityScore = Math.min(100, (uniqueDays / daysDiff) * 100);
    const controlScore = Math.max(0, 100 - (transactionCount / daysDiff - 3) * 10); // Penalty for >3 tx/day

    // Weighted final score
    const finalScore = Math.round(
      consistencyScore * 0.3 +
      diversificationScore * 0.25 +
      activityScore * 0.2 +
      controlScore * 0.25
    );

    // Determine grade
    let grade = 'F';
    let gradeColor = 'text-red-500';
    let message = '';

    if (finalScore >= 90) {
      grade = 'A+';
      gradeColor = 'text-emerald-500';
      message = 'Mükemmel! Harcamalarınız çok dengeli.';
    } else if (finalScore >= 80) {
      grade = 'A';
      gradeColor = 'text-emerald-500';
      message = 'Harika! Finansal disiplininiz çok iyi.';
    } else if (finalScore >= 70) {
      grade = 'B';
      gradeColor = 'text-green-500';
      message = 'İyi! Küçük iyileştirmelerle daha da iyi olabilir.';
    } else if (finalScore >= 60) {
      grade = 'C';
      gradeColor = 'text-yellow-500';
      message = 'Ortalama. Harcama alışkanlıklarınızı gözden geçirin.';
    } else if (finalScore >= 50) {
      grade = 'D';
      gradeColor = 'text-orange-500';
      message = 'Dikkat! Harcamalarınızda tutarsızlık var.';
    } else {
      grade = 'F';
      gradeColor = 'text-red-500';
      message = 'Uyarı! Harcama alışkanlıklarınız gözden geçirilmeli.';
    }

    return {
      score: finalScore,
      grade,
      gradeColor,
      message,
      metrics: {
        consistency: { score: Math.round(consistencyScore), label: 'Tutarlılık', detail: 'Günlük harcama varyansı' },
        diversification: { score: Math.round(diversificationScore), label: 'Çeşitlilik', detail: 'Kategori dağılımı' },
        activity: { score: Math.round(activityScore), label: 'Aktivite', detail: 'Aktif gün oranı' },
        control: { score: Math.round(controlScore), label: 'Kontrol', detail: 'İşlem sıklığı kontrolü' },
      },
      insights: {
        dailyAvg,
        coefficientOfVariation: Math.round(coefficientOfVariation),
        topCategoryShare: Math.round(topCategoryShare),
        recurringCount,
        categoryCount,
      }
    };
  }, [reportData, allTransactions]);

  const hasBudgetAllowance = rollingAverageData.some(d => d.budgetAllowance !== undefined);

  // ============================================
  // RENDER
  // ============================================
  return (
    <div className="space-y-6">
      {/* Section Header */}
      <div className="flex items-center gap-2 px-1">
        <FlaskConical className="w-5 h-5 text-purple-500" />
        <h2 className="text-lg font-bold text-slate-800 dark:text-white">
          Deneysel Grafikler
        </h2>
        <span className="text-[10px] font-bold bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 px-2 py-0.5 rounded-full">
          BETA
        </span>
      </div>

      {/* NEW: Spending Heatmap Calendar - GitHub style */}
      <SpendingHeatmapCalendar reportData={reportData} />

      {/* NEW: Comparative Spending Rings - Apple Watch style */}
      <ComparativeSpendingRings reportData={reportData} />

      {budgetPulse && (
        <div className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-xl border border-white/50 dark:border-white/5 rounded-2xl p-6 shadow-xl shadow-slate-200/50 dark:shadow-black/40">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-2">
              <Heart className="w-4 h-4 text-red-500" />
              <div>
                <h3 className="text-sm font-bold text-slate-700 dark:text-zinc-200 uppercase tracking-wider">Bütçe Nabzı</h3>
                <p className="text-xs text-slate-500 dark:text-zinc-500">Günlük hızınıza göre bütçe sağlığı</p>
              </div>
            </div>
            <div className={`px-3 py-1 text-xs font-semibold rounded-full ${budgetPulse.status === 'Önde' ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-300' : 'bg-amber-50 text-amber-600 dark:bg-amber-900/30 dark:text-amber-300'}`}>
              {budgetPulse.status} • {Math.abs(budgetPulse.paceDelta) === 0 ? 'Hedefte' : `${formatCurrency(Math.abs(budgetPulse.paceDelta))} ${budgetPulse.paceDelta <= 0 ? 'avantaj' : 'geride'}`}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mt-4">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-800/60 border border-white/40 dark:border-white/5">
              <div className="text-[11px] uppercase font-bold text-slate-500 dark:text-zinc-400">Planlanan Tempo</div>
              <div className="text-lg font-bold text-slate-800 dark:text-white">{formatCurrency(budgetPulse.plannedPace)}</div>
              <div className="text-[11px] text-slate-500 dark:text-zinc-500">{budgetPulse.daysElapsed}/{budgetPulse.totalDays} gün</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-800/60 border border-white/40 dark:border-white/5">
              <div className="text-[11px] uppercase font-bold text-slate-500 dark:text-zinc-400">Gerçekleşen</div>
              <div className="text-lg font-bold text-slate-800 dark:text-white">{formatCurrency(reportData.totalSpent)}</div>
              <div className={`text-[11px] font-semibold ${budgetPulse.paceDelta <= 0 ? 'text-emerald-600 dark:text-emerald-300' : 'text-amber-600 dark:text-amber-300'}`}>
                {budgetPulse.paceDelta <= 0 ? 'Hedefin altında' : 'Hedefi aştı'}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-800/60 border border-white/40 dark:border-white/5">
              <div className="text-[11px] uppercase font-bold text-slate-500 dark:text-zinc-400">Kalan Bütçe</div>
              <div className="text-lg font-bold text-slate-800 dark:text-white">{formatCurrency(budgetPulse.remaining)}</div>
              <div className="text-[11px] text-slate-500 dark:text-zinc-500">Toplam: {formatCurrency(budgetPulse.totalBudget)}</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-800/60 border border-white/40 dark:border-white/5 flex items-center justify-between">
              <div>
                <div className="text-[11px] uppercase font-bold text-slate-500 dark:text-zinc-400">Yakma Oranı</div>
                <div className="text-lg font-bold text-slate-800 dark:text-white">{budgetPulse.burnRate.toFixed(0)}%</div>
                <div className="text-[11px] text-slate-500 dark:text-zinc-500">Bütçeye göre</div>
              </div>
              <div className="flex items-center gap-1 text-xs font-semibold text-slate-500 dark:text-zinc-400">
                <Sparkles className="w-4 h-4 text-amber-400" />
                Daha iyi kontrol
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 1. TIME-BASED HEATMAP */}
      <div className="bg-white/65 dark:bg-zinc-900/50 backdrop-blur-xl border border-white/50 dark:border-white/5 rounded-2xl p-6 shadow-xl shadow-slate-200/50 dark:shadow-black/50">
        <div className="flex items-center gap-2 mb-4">
          <Calendar className="w-4 h-4 text-blue-500" />
          <h3 className="text-sm font-bold text-slate-700 dark:text-zinc-300 uppercase tracking-wider">
            Haftalık Harcama Isı Haritası
          </h3>
        </div>

        {/* Heatmap Grid */}
        <div className="grid grid-cols-7 gap-2 mb-4">
          {heatmapData.map((day, index) => (
            <div
              key={day.day}
              className="relative group"
            >
              <div
                className={`aspect-square rounded-xl flex flex-col items-center justify-center transition-all duration-300 hover:scale-105 cursor-pointer border border-white/20 dark:border-white/5`}
                style={{
                  backgroundColor: day.spending > 0
                    ? HEATMAP_COLORS[Math.min(day.intensity, 7)]
                    : '#f8fafc',
                }}
              >
                <span className={`text-xs font-bold ${day.intensity > 4 ? 'text-white' : 'text-slate-700'}`}>
                  {day.day}
                </span>
                <span className={`text-[10px] font-semibold ${day.intensity > 4 ? 'text-white/80' : 'text-slate-500'}`}>
                  {formatCurrency(day.spending)}
                </span>
              </div>

              {/* Tooltip */}
              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-20">
                <div className="bg-slate-900 text-white text-xs rounded-lg px-3 py-2 shadow-lg whitespace-nowrap">
                  <div className="font-bold">{day.dayFull}</div>
                  <div>Toplam: {formatCurrency(day.spending)}</div>
                  <div>İşlem: {day.count} adet</div>
                  <div>Ortalama: {formatCurrency(day.average)}</div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Weekly Insights */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-4">
          <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-3 border border-blue-100 dark:border-blue-800/30">
            <div className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase">Hafta İçi</div>
            <div className="text-lg font-bold text-slate-800 dark:text-white">{formatCurrency(weeklyPattern.weekdayTotal)}</div>
          </div>
          <div className="bg-purple-50 dark:bg-purple-900/20 rounded-xl p-3 border border-purple-100 dark:border-purple-800/30">
            <div className="text-[10px] font-bold text-purple-600 dark:text-purple-400 uppercase">Hafta Sonu</div>
            <div className="text-lg font-bold text-slate-800 dark:text-white">{formatCurrency(weeklyPattern.weekendTotal)}</div>
          </div>
          <div className="bg-red-50 dark:bg-red-900/20 rounded-xl p-3 border border-red-100 dark:border-red-800/30">
            <div className="text-[10px] font-bold text-red-600 dark:text-red-400 uppercase">En Yoğun Gün</div>
            <div className="text-lg font-bold text-slate-800 dark:text-white">{weeklyPattern.highestDay.dayFull}</div>
          </div>
          <div className="bg-green-50 dark:bg-green-900/20 rounded-xl p-3 border border-green-100 dark:border-green-800/30">
            <div className="text-[10px] font-bold text-green-600 dark:text-green-400 uppercase">En Sakin Gün</div>
            <div className="text-lg font-bold text-slate-800 dark:text-white">{weeklyPattern.lowestDay.dayFull}</div>
          </div>
        </div>
      </div>

      {/* 2. ADVANCED COMPARISONS - Rolling Average */}
      <div className="bg-white/65 dark:bg-zinc-900/50 backdrop-blur-xl border border-white/50 dark:border-white/5 rounded-2xl p-6 shadow-xl shadow-slate-200/50 dark:shadow-black/50">
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp className="w-4 h-4 text-emerald-500" />
          <h3 className="text-sm font-bold text-slate-700 dark:text-zinc-300 uppercase tracking-wider">
            7 Günlük Hareketli Ortalama
          </h3>
        </div>

        <div className="h-56 lg:h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={rollingAverageData} margin={{ top: 5, right: 10, left: -15, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="currentColor" strokeOpacity={0.1} />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 10, fill: '#888' }}
                interval={Math.floor(rollingAverageData.length / 8)}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 10, fill: '#888' }}
                tickFormatter={(val) => `₺${(val/1000).toFixed(0)}k`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'rgba(30, 30, 30, 0.95)',
                  borderRadius: '12px',
                  border: 'none',
                  boxShadow: '0 10px 40px rgba(0,0,0,0.3)'
                }}
                labelStyle={{ color: '#fff', fontWeight: 'bold' }}
                formatter={(value: number, name: string) => {
                  if (name === 'daily') return [formatCurrency(value), 'Günlük'];
                  if (name === 'rolling7') return [formatCurrency(value), '7 Gün Ort.'];
                  if (name === 'budgetAllowance') return [formatCurrency(value), 'Günlük Bütçe'];
                  return [formatCurrency(value), name];
                }}
              />
              <Legend
                formatter={(value) => {
                  if (value === 'daily') return 'Günlük Harcama';
                  if (value === 'rolling7') return '7 Gün Ortalama';
                  if (value === 'budgetAllowance') return 'Günlük Bütçe';
                  return value;
                }}
                wrapperStyle={{ fontSize: '11px' }}
              />
              <Bar
                dataKey="daily"
                fill="#e2e8f0"
                radius={[4, 4, 0, 0]}
                name="daily"
              />
              <Line
                type="monotone"
                dataKey="rolling7"
                stroke="#10b981"
                strokeWidth={3}
                dot={false}
                name="rolling7"
              />
              {hasBudgetAllowance && (
                <Line
                  type="monotone"
                  dataKey="budgetAllowance"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  strokeDasharray="6 6"
                  dot={false}
                  name="budgetAllowance"
                />
              )}
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Category Trends */}
        <div className="mt-6">
          <h4 className="text-xs font-bold text-slate-600 dark:text-zinc-400 uppercase tracking-wider mb-3">
            Kategori Trendleri (Dönem Ortası Karşılaştırması)
          </h4>
          <div className="space-y-2">
            {categoryTrends.map((cat, index) => (
              <div
                key={cat.name}
                className="flex items-center gap-3 p-2 rounded-xl bg-slate-50 dark:bg-zinc-800/50 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
              >
                <div className="w-6 text-center text-xs font-bold text-slate-400">#{index + 1}</div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold text-slate-700 dark:text-white truncate" title={cat.fullName}>
                    {cat.name}
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-zinc-500">
                    {formatCurrency(cat.firstHalf)} → {formatCurrency(cat.secondHalf)}
                  </div>
                </div>
                <div className={`flex items-center gap-1 text-sm font-bold ${cat.isIncreasing ? 'text-red-500' : 'text-green-500'}`}>
                  {cat.isIncreasing ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
                  {Math.abs(cat.change).toFixed(0)}%
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {budgetBurnDown && budgetBurnDown.data.length > 0 && (
        <div className="bg-white/70 dark:bg-zinc-900/60 backdrop-blur-xl border border-white/50 dark:border-white/5 rounded-2xl p-6 shadow-xl shadow-slate-200/50 dark:shadow-black/50">
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle className="w-4 h-4 text-amber-500" />
            <h3 className="text-sm font-bold text-slate-700 dark:text-zinc-300 uppercase tracking-wider">
              Bütçe Yakma Hızı (İlk 6 Kategori)
            </h3>
            <span className="text-[11px] text-slate-500 dark:text-zinc-500">
              {budgetBurnDown.daysElapsed}/{budgetBurnDown.totalDays} gün, pace ve proje çizgileri
            </span>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={budgetBurnDown.data} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="currentColor" strokeOpacity={0.08} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: '#888' }}
                  axisLine={false}
                  tickLine={false}
                  interval={0}
                  angle={-15}
                  textAnchor="end"
                  height={50}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#888' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(val) => `₺${(val/1000).toFixed(0)}k`}
                />
                <Tooltip
                  contentStyle={{ backgroundColor: 'rgba(15,15,15,0.95)', border: 'none', borderRadius: 12, color: 'white' }}
                  formatter={(value: number, name: string) => {
                    const labels: Record<string, string> = {
                      budgeted: 'Bütçe',
                      spent: 'Gerçekleşen',
                      paceTarget: 'Beklenen Pace',
                      projected: 'Aylık Projeksiyon',
                    };
                    return [formatCurrency(value), labels[name] || name];
                  }}
                />
                <Legend
                  formatter={(value) => {
                    const labels: Record<string, string> = {
                      budgeted: 'Bütçe',
                      spent: 'Gerçekleşen',
                      paceTarget: 'Beklenen Pace',
                      projected: 'Aylık Projeksiyon',
                    };
                    return labels[value] || value;
                  }}
                  wrapperStyle={{ fontSize: 11 }}
                />
                <Bar dataKey="budgeted" fill="#c7d2fe" radius={[6, 6, 0, 0]} />
                <Bar dataKey="spent" fill="#fb7185" radius={[6, 6, 0, 0]} />
                <Line type="monotone" dataKey="paceTarget" stroke="#f59e0b" strokeDasharray="6 6" dot={false} strokeWidth={2} />
                <Line type="monotone" dataKey="projected" stroke="#22c55e" dot={false} strokeWidth={2} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* 3. MERCHANT INTELLIGENCE */}
      <div className="bg-white/65 dark:bg-zinc-900/50 backdrop-blur-xl border border-white/50 dark:border-white/5 rounded-2xl p-6 shadow-xl shadow-slate-200/50 dark:shadow-black/50">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Store className="w-4 h-4 text-orange-500" />
            <h3 className="text-sm font-bold text-slate-700 dark:text-zinc-300 uppercase tracking-wider">
              Satıcı Analizi
            </h3>
          </div>
          <span className="text-xs text-slate-500 dark:text-zinc-500">
            {merchantData.totalMerchants} farklı satıcı
          </span>
        </div>

        {/* Top 10 Merchants */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* By Total Spending */}
          <div>
            <h4 className="text-xs font-bold text-slate-600 dark:text-zinc-400 uppercase tracking-wider mb-3 flex items-center gap-1">
              <Trophy className="w-3 h-3 text-amber-500" /> En Çok Harcama
            </h4>
            <div className="space-y-2">
              {merchantData.top10.slice(0, 5).map((merchant, index) => (
                <div
                  key={merchant.name}
                  className="flex items-center gap-3 p-2 rounded-xl bg-gradient-to-r from-slate-50 to-transparent dark:from-zinc-800/50 dark:to-transparent"
                >
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                    index === 0 ? 'bg-amber-100 text-amber-700' :
                    index === 1 ? 'bg-slate-200 text-slate-600' :
                    index === 2 ? 'bg-orange-100 text-orange-700' :
                    'bg-slate-100 text-slate-500'
                  }`}>
                    {index === 0 ? <Crown className="w-3 h-3" /> : index + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-slate-700 dark:text-white truncate">
                      {merchant.name}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-zinc-500">
                      {merchant.count} işlem • Ort: {formatCurrency(merchant.avgTransaction)}
                    </div>
                  </div>
                  <div className="text-sm font-bold text-slate-800 dark:text-white">
                    {formatCurrency(merchant.total)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* By Frequency */}
          <div>
            <h4 className="text-xs font-bold text-slate-600 dark:text-zinc-400 uppercase tracking-wider mb-3 flex items-center gap-1">
              <Flame className="w-3 h-3 text-red-500" /> En Sık Ziyaret
            </h4>
            <div className="space-y-2">
              {merchantData.topByFrequency.map((merchant, index) => (
                <div
                  key={merchant.name}
                  className="flex items-center gap-3 p-2 rounded-xl bg-gradient-to-r from-slate-50 to-transparent dark:from-zinc-800/50 dark:to-transparent"
                >
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400`}>
                    {merchant.frequency}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-slate-700 dark:text-white truncate">
                      {merchant.name}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-zinc-500">
                      Toplam: {formatCurrency(merchant.total)}
                    </div>
                  </div>
                  <div className="text-xs text-slate-500 dark:text-zinc-400">
                    {merchant.frequency} kez
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Highest Average Spending */}
        <div className="mt-4">
          <h4 className="text-xs font-bold text-slate-600 dark:text-zinc-400 uppercase tracking-wider mb-3 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-purple-500" /> En Yüksek Ortalama İşlem
          </h4>
          <div className="flex flex-wrap gap-2">
            {merchantData.topByAvgSpend.map((merchant) => (
              <div
                key={merchant.name}
                className="px-3 py-2 rounded-xl bg-purple-50 dark:bg-purple-900/20 border border-purple-100 dark:border-purple-800/30"
              >
                <div className="text-xs font-semibold text-purple-700 dark:text-purple-300 truncate max-w-[150px]">
                  {merchant.name}
                </div>
                <div className="text-sm font-bold text-purple-900 dark:text-purple-100">
                  {formatCurrency(merchant.avgTransaction)}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 4. FINANCIAL HEALTH SCORE */}
      <div className="bg-white/65 dark:bg-zinc-900/50 backdrop-blur-xl border border-white/50 dark:border-white/5 rounded-2xl p-6 shadow-xl shadow-slate-200/50 dark:shadow-black/50">
        <div className="flex items-center gap-2 mb-6">
          <Heart className="w-4 h-4 text-rose-500" />
          <h3 className="text-sm font-bold text-slate-700 dark:text-zinc-300 uppercase tracking-wider">
            Finansal Sağlık Skoru
          </h3>
        </div>

        {/* Main Score Display */}
        <div className="flex flex-col lg:flex-row items-center gap-6 mb-6">
          {/* Score Circle */}
          <div className="relative">
            <svg className="w-36 h-36 transform -rotate-90">
              <circle
                cx="72"
                cy="72"
                r="60"
                stroke="currentColor"
                strokeWidth="12"
                fill="none"
                className="text-slate-200 dark:text-zinc-800"
              />
              <circle
                cx="72"
                cy="72"
                r="60"
                stroke="url(#scoreGradient)"
                strokeWidth="12"
                fill="none"
                strokeLinecap="round"
                strokeDasharray={`${(healthScore.score / 100) * 377} 377`}
                className="transition-all duration-1000"
              />
              <defs>
                <linearGradient id="scoreGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#10b981" />
                  <stop offset="50%" stopColor="#22c55e" />
                  <stop offset="100%" stopColor="#4ade80" />
                </linearGradient>
              </defs>
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className={`text-4xl font-black ${healthScore.gradeColor}`}>
                {healthScore.grade}
              </span>
              <span className="text-sm font-bold text-slate-500 dark:text-zinc-400">
                {healthScore.score}/100
              </span>
            </div>
          </div>

          {/* Score Message */}
          <div className="flex-1 text-center lg:text-left">
            <p className="text-lg font-semibold text-slate-700 dark:text-white mb-2">
              {healthScore.message}
            </p>
            <div className="flex flex-wrap gap-2 justify-center lg:justify-start">
              <span className="text-xs px-2 py-1 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400">
                {healthScore.insights.categoryCount} kategori
              </span>
              <span className="text-xs px-2 py-1 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400">
                Günlük ort: {formatCurrency(healthScore.insights.dailyAvg)}
              </span>
              {healthScore.insights.recurringCount > 0 && (
                <span className="text-xs px-2 py-1 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
                  ~{healthScore.insights.recurringCount} düzenli harcama
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Metric Bars */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Object.entries(healthScore.metrics).map(([key, metric]) => (
            <div key={key} className="space-y-1">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-slate-600 dark:text-zinc-400">
                  {metric.label}
                </span>
                <span className="text-xs font-bold text-slate-800 dark:text-white">
                  {metric.score}
                </span>
              </div>
              <div className="h-2 bg-slate-200 dark:bg-zinc-700 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-1000 ${
                    metric.score >= 70 ? 'bg-emerald-500' :
                    metric.score >= 50 ? 'bg-yellow-500' :
                    'bg-red-500'
                  }`}
                  style={{ width: `${metric.score}%` }}
                />
              </div>
              <div className="text-[9px] text-slate-500 dark:text-zinc-500">
                {metric.detail}
              </div>
            </div>
          ))}
        </div>

        {/* Quick Insights */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-3">
          <div className={`flex items-start gap-2 p-3 rounded-xl ${
            healthScore.insights.coefficientOfVariation < 50
              ? 'bg-green-50 dark:bg-green-900/20 border border-green-100 dark:border-green-800/30'
              : 'bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-100 dark:border-yellow-800/30'
          }`}>
            {healthScore.insights.coefficientOfVariation < 50
              ? <CheckCircle className="w-4 h-4 text-green-500 mt-0.5" />
              : <AlertTriangle className="w-4 h-4 text-yellow-500 mt-0.5" />
            }
            <div>
              <div className="text-xs font-bold text-slate-700 dark:text-white">Harcama Tutarlılığı</div>
              <div className="text-[10px] text-slate-600 dark:text-zinc-400">
                Varyasyon katsayısı: %{healthScore.insights.coefficientOfVariation}
              </div>
            </div>
          </div>

          <div className={`flex items-start gap-2 p-3 rounded-xl ${
            healthScore.insights.topCategoryShare < 40
              ? 'bg-green-50 dark:bg-green-900/20 border border-green-100 dark:border-green-800/30'
              : 'bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-100 dark:border-yellow-800/30'
          }`}>
            {healthScore.insights.topCategoryShare < 40
              ? <CheckCircle className="w-4 h-4 text-green-500 mt-0.5" />
              : <AlertTriangle className="w-4 h-4 text-yellow-500 mt-0.5" />
            }
            <div>
              <div className="text-xs font-bold text-slate-700 dark:text-white">Kategori Çeşitliliği</div>
              <div className="text-[10px] text-slate-600 dark:text-zinc-400">
                En büyük kategori: %{healthScore.insights.topCategoryShare}
              </div>
            </div>
          </div>

          <div className="flex items-start gap-2 p-3 rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800/30">
            <Award className="w-4 h-4 text-blue-500 mt-0.5" />
            <div>
              <div className="text-xs font-bold text-slate-700 dark:text-white">Düzenli Harcamalar</div>
              <div className="text-[10px] text-slate-600 dark:text-zinc-400">
                {healthScore.insights.recurringCount} potansiyel abonelik tespit edildi
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
