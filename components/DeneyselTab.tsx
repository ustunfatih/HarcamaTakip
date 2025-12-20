import React, { useMemo, useState } from 'react';
import { ReportData, CategorySpending } from '../types';
import { formatCurrency } from '../utils';
import { CollapsibleSection } from './CollapsibleSection';
import { SpendingAlerts } from './SpendingAlerts';
import { SpendingVelocityMeter } from './SpendingVelocityMeter';
import { SpendingHeatmapCalendar } from './SpendingHeatmapCalendar';
import {
  Bell, TrendingUp, Activity, Brain, AlertTriangle,
  ShoppingBag, ArrowUp, ArrowDown, Minus, Sparkles, BarChart3,
  Lightbulb, TrendingDown, Users, Clock, CreditCard, Beaker, CalendarClock, Wallet,
  Smile, Frown, Target, Trophy, Flame, Utensils, Coins, Scale
} from 'lucide-react';

interface DeneyselTabProps {
  reportData: ReportData;
  personName?: string;
}

// AI-style insight generator

// -----------------------------------------------------------------------------
// NEW FEATURE: Financial Personality Analysis (#3)
// -----------------------------------------------------------------------------
const FinancialPersonalitySection: React.FC<{ reportData: ReportData; personName?: string }> = ({ reportData, personName }) => {
  const personality = useMemo(() => {
    const { categories, totalSpent } = reportData;
    let weekendSpend = 0;
    let foodSpend = 0;
    let smallTxCount = 0;

    // Check categories and transactions
    categories.forEach(cat => {
      // Keyword matching for Food
      if (['yeme', 'içme', 'gıda', 'restoran', 'yemek', 'market', 'dining', 'food', 'groceries'].some(k => cat.categoryName.toLowerCase().includes(k))) {
        foodSpend += cat.totalAmount;
      }

      cat.transactions.forEach(tx => {
        const amount = Math.abs(-tx.amount / 1000);
        const day = new Date(tx.date).getDay();
        if (day === 0 || day === 6) weekendSpend += amount; // Sunday(0), Saturday(6)
        if (amount < 50) smallTxCount++;
      });
    });

    const weekendRatio = weekendSpend / totalSpent;
    const foodRatio = foodSpend / totalSpent;

    if (weekendRatio > 0.40) {
      return {
        title: 'Hafta Sonu Savaşçısı',
        desc: 'Harcamalarının %40\'ından fazlasını hafta sonu yapıyorsun. Sen tam bir keyif insanısın!',
        icon: <Sparkles className="w-8 h-8 text-yellow-500" />,
        color: 'bg-yellow-100 dark:bg-yellow-900/30'
      };
    }
    if (foodRatio > 0.30) {
      return {
        title: 'Gurme Kaşif',
        desc: 'Bütçenin %30\'u midesine gidiyor. Lezzet senin için tutkudan öte!',
        icon: <Utensils className="w-8 h-8 text-orange-500" />,
        color: 'bg-orange-100 dark:bg-orange-900/30'
      };
    }
    if (smallTxCount > 40) {
      return {
        title: 'Ufak Tefekçi',
        desc: "Damla damla göl olur diyorsun. 40'tan fazla küçük harcaman var.",
        icon: <Coins className="w-8 h-8 text-blue-500" />,
        color: 'bg-blue-100 dark:bg-blue-900/30'
      };
    }

    return {
      title: 'Dengeli Bütçeci',
      desc: 'Harcamaların oldukça dengeli dağılmış. Ne aşırıya kaçıyorsun ne de cimrisin.',
      icon: <Scale className="w-8 h-8 text-green-500" />,
      color: 'bg-green-100 dark:bg-green-900/30'
    };
  }, [reportData]);

  // Need to import missing icons first, adding placeholder Lucide imports logic inside the component isn't ideal but for snippets, assumes imports exist
  // We need Utensils, Coins, Scale in the imports above. I'll stick to icons I have or add them.
  // Using existing imports: Sparkles (Weekend), ShoppingBag (Gourmet - close enough, or CreditCard), Wallet (Coins), Activity (Scale).

  return (
    <div className={`p-5 rounded-2xl ${personality.color} border border-black/5 dark:border-white/5 relative overflow-hidden`}>
      <div className="absolute top-0 right-0 p-4 opacity-10 transform scale-150 rotate-12">
        {personality.icon}
      </div>
      <div className="relative z-10 flex items-center gap-4">
        <div className="p-3 bg-white dark:bg-black/20 rounded-full shadow-sm">
          {personality.icon}
        </div>
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider opacity-60 mb-0.5">
            {personName && personName !== 'Tümü' ? `${personName} İçin Finansal Kişilik` : 'Finansal Kişiliğin'}
          </div>
          <div className="text-[18px] font-bold text-[#1D1D1F] dark:text-white mb-1">{personality.title}</div>
          <div className="text-[13px] leading-snug opacity-80 max-w-[240px]">{personality.desc}</div>
        </div>
      </div>
    </div>
  );
};

// -----------------------------------------------------------------------------
// NEW FEATURE: Impulse Buy Detector (#4)
// -----------------------------------------------------------------------------
const ImpulseBuySection: React.FC<{ reportData: ReportData }> = ({ reportData }) => {
  const impulseTxs = useMemo(() => {
    const { categories, totalSpent } = reportData;
    const avgTxAmount = totalSpent / categories.reduce((acc, c) => acc + c.transactions.length, 0); // rough avg
    const threshold = avgTxAmount * 3; // 3x average is "large"

    let candidates: any[] = [];

    categories.forEach(cat => {
      // Exclude typical recurring categories names
      if (['kira', 'fatura', 'aidat', 'taksit', 'kredi', 'rent', 'bill', 'loan'].some(k => cat.categoryName.toLowerCase().includes(k))) return;

      cat.transactions.forEach(tx => {
        const amount = Math.abs(-tx.amount / 1000);
        // Logic: High amount AND (Round number OR very odd number like 999) - simplified to just High Amount + Non-Essential Category
        if (amount > threshold) {
          candidates.push({ ...tx, categoryName: cat.categoryName, amount });
        }
      });
    });

    return candidates.sort((a, b) => b.amount - a.amount).slice(0, 3);
  }, [reportData]);

  if (impulseTxs.length === 0) return null;

  return (
    <div className="space-y-3">
      <div className="p-3 bg-[#F5F5F7] dark:bg-[#2C2C2E] rounded-xl text-[13px] text-[#6E6E73] dark:text-[#8E8E93] italic border-l-4 border-orange-400">
        <span className="font-semibold text-orange-500 not-italic">Dedektör: </span>
        Bu harcamalar ortalamanın çok üzerinde. Planlı mıydı yoksa anlık bir istek mi?
      </div>
      {impulseTxs.map((tx, idx) => (
        <div key={idx} className="flex items-center justify-between p-3 border-b border-black/5 dark:border-white/5 last:border-0">
          <div className="flex-1 min-w-0">
            <div className="font-semibold text-[#1D1D1F] dark:text-white truncate">{tx.payee_name || 'Bilinmeyen'}</div>
            <div className="text-[11px] text-[#8E8E93]">{tx.categoryName} • {new Date(tx.date).toLocaleDateString('tr-TR')}</div>
          </div>
          <div className="font-bold text-red-500">{formatCurrency(tx.amount)}</div>
        </div>
      ))}
    </div>
  );
};

// -----------------------------------------------------------------------------
// NEW FEATURE: Savings Challenges (#6)
// -----------------------------------------------------------------------------
const SavingsChallengeSection: React.FC<{ reportData: ReportData }> = ({ reportData }) => {
  const challenge = useMemo(() => {
    const topCat = reportData.categories[0];
    if (!topCat) return null;

    const targetSave = topCat.totalAmount * 0.10; // 10% saving

    return {
      title: `${topCat.categoryName} Detoksu`,
      desc: `Gelecek ay ${topCat.categoryName} harcamalarını %10 azaltarak ${formatCurrency(targetSave)} tasarruf edebilirsin.`,
      target: targetSave
    };
  }, [reportData]);

  if (!challenge) return null;

  return (
    <div className="relative overflow-hidden p-5 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-lg shadow-purple-500/20">
      <div className="flex justify-between items-start mb-4 relative z-10">
        <div>
          <div className="flex items-center gap-1.5 mb-1 opacity-90 text-shadow-sm">
            <Trophy className="w-4 h-4" />
            <span className="text-[11px] font-bold uppercase tracking-wider">Meydan Okuma</span>
          </div>
          <h3 className="text-[18px] font-bold text-shadow-md">{challenge.title}</h3>
        </div>
        <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-sm">
          <Target className="w-6 h-6 text-white" />
        </div>
      </div>

      <p className="text-[14px] opacity-95 mb-4 relative z-10 text-shadow-sm">{challenge.desc}</p>

      <button className="relative z-10 w-full py-2.5 bg-white text-indigo-600 font-bold rounded-xl text-[14px] shadow-sm active:scale-95 transition-transform flex items-center justify-center gap-2 haptic-press">
        <Flame className="w-4 h-4" />
        Meydan Okumayı Kabul Et
      </button>

      {/* Decorative Circles */}
      <div className="absolute -bottom-10 -right-10 w-32 h-32 bg-white/10 rounded-full blur-2xl" />
      <div className="absolute top-0 right-1/2 w-24 h-24 bg-white/10 rounded-full blur-xl" />
    </div>
  );
};

// Top Merchants Analysis
const TopMerchantsSection: React.FC<{ categories: CategorySpending[] }> = ({ categories }) => {
  const [expandedMerchant, setExpandedMerchant] = useState<string | null>(null);

  const merchantData = useMemo(() => {
    const merchantMap: Record<string, { total: number; count: number; category: string; transactions: any[] }> = {};

    categories.forEach(cat => {
      cat.transactions.forEach(tx => {
        const payee = tx.payee_name || 'Bilinmeyen';
        if (!merchantMap[payee]) {
          merchantMap[payee] = { total: 0, count: 0, category: cat.categoryName, transactions: [] };
        }
        merchantMap[payee].total += Math.abs(-tx.amount / 1000);
        merchantMap[payee].count++;
        merchantMap[payee].transactions.push(tx);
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
        <div key={merchant.name} className="group">
          <div
            onClick={() => setExpandedMerchant(expandedMerchant === merchant.name ? null : merchant.name)}
            className="flex items-center gap-3 p-2 -mx-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer transition-colors"
          >
            <div className="w-6 h-6 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-[10px] font-bold shadow-sm group-hover:scale-110 transition-transform">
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
                <div className="flex-1 h-1.5 bg-[#F5F5F7] dark:bg-[#2C2C2E] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full"
                    style={{ width: `${(merchant.total / maxAmount) * 100}%` }}
                  />
                </div>
                <span className="text-[11px] text-[#8E8E93]">{merchant.count} işlem</span>
              </div>
            </div>
          </div>

          {/* Expanded Details */}
          {expandedMerchant === merchant.name && (
            <div className="ml-9 mt-1 mb-3 space-y-1 pr-2">
              {merchant.transactions.slice(0, 5).map((tx, i) => (
                <div key={i} className="flex justify-between text-[11px] text-[#8E8E93] py-1 border-b border-dashed border-gray-100 dark:border-gray-800 last:border-0">
                  <span>{new Date(tx.date).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })}</span>
                  <span>{formatCurrency(Math.abs(-tx.amount / 1000))}</span>
                </div>
              ))}
              {merchant.transactions.length > 5 && (
                <div className="text-[10px] text-center text-indigo-500 pt-1">
                  Ve {merchant.transactions.length - 5} işlem daha...
                </div>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

// Category Trend Comparison (simulated as we don't have previous data)
// Category Trend Comparison
const CategoryTrendSection: React.FC<{ categories: CategorySpending[]; trends?: Record<string, { changePercentage: number }> }> = ({ categories, trends }) => {
  const trendData = useMemo(() => {
    return categories.slice(0, 6).map(cat => {
      const trend = trends?.[cat.categoryName];
      // If no trend data, default to 0 change
      const change = trend ? Math.round(trend.changePercentage) : 0;

      return {
        name: cat.categoryName,
        amount: cat.totalAmount,
        change,
        txCount: cat.transactions.length,
        isNew: change === 100 // Visual cue for new categories (100% increase means it's new)
      };
    });
  }, [categories, trends]);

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
            <div className={`flex items-center justify-end gap-1 text-[12px] font-medium ${cat.change > 0 ? 'text-red-500' : cat.change < 0 ? 'text-green-500' : 'text-[#8E8E93]'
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



// Cash Flow Section
const CashFlowSection: React.FC<{ stats: { income: number; expense: number; net: number; savingsRate: number } }> = ({ stats }) => {
  const maxVal = Math.max(stats.income, stats.expense);

  return (
    <div className="bg-white dark:bg-[#1C1C1E] p-4 rounded-xl space-y-4">
      {/* Net Flow */}
      <div className="flex items-center justify-between">
        <div>
          <div className="text-[11px] text-[#8E8E93] uppercase font-bold tracking-wider mb-1">Net Durum</div>
          <div className={`text-[24px] font-bold ${stats.net >= 0 ? 'text-green-500' : 'text-red-500'}`}>
            {stats.net >= 0 ? '+' : ''}{formatCurrency(stats.net)}
          </div>
        </div>
        <div className="text-right">
          <div className="text-[11px] text-[#8E8E93] uppercase font-bold tracking-wider mb-1">Tasarruf Oranı</div>
          <div className={`text-[24px] font-bold ${stats.savingsRate >= 20 ? 'text-green-500' : stats.savingsRate > 0 ? 'text-blue-500' : 'text-red-500'}`}>
            %{stats.savingsRate.toFixed(1)}
          </div>
        </div>
      </div>

      {/* Bars */}
      <div className="space-y-3 pt-2 border-t border-black/5 dark:border-white/10">
        {/* Income */}
        <div>
          <div className="flex justify-between text-[13px] mb-1">
            <span className="font-medium text-[#1D1D1F] dark:text-white">Gelir</span>
            <span className="text-green-600 font-semibold">{formatCurrency(stats.income)}</span>
          </div>
          <div className="h-3 bg-[#F2F2F7] dark:bg-[#2C2C2E] rounded-full overflow-hidden">
            <div className="h-full bg-green-500 rounded-full" style={{ width: `${(stats.income / maxVal) * 100}%` }} />
          </div>
        </div>

        {/* Expense */}
        <div>
          <div className="flex justify-between text-[13px] mb-1">
            <span className="font-medium text-[#1D1D1F] dark:text-white">Gider</span>
            <span className="text-red-600 font-semibold">{formatCurrency(stats.expense)}</span>
          </div>
          <div className="h-3 bg-[#F2F2F7] dark:bg-[#2C2C2E] rounded-full overflow-hidden">
            <div className="h-full bg-red-500 rounded-full" style={{ width: `${(stats.expense / maxVal) * 100}%` }} />
          </div>
        </div>
      </div>
    </div>
  );
};

// Recurring Expenses Section (Restored)
const RecurringExpensesSection: React.FC<{ items: NonNullable<ReportData['recurringItems']> }> = ({ items }) => {
  if (items.length === 0) {
    return (
      <div className="p-4 text-center text-[#8E8E93] text-sm bg-[#F5F5F7] dark:bg-[#2C2C2E] rounded-xl border border-dashed border-black/10 dark:border-white/10">
        <CalendarClock className="w-8 h-8 mx-auto mb-2 opacity-50 text-[#8E8E93]" />
        Düzenli tekrarlayan ödeme tespit edilemedi.
        <div className="text-[11px] mt-1 opacity-70">Son 3 ay ve mevcut dönem verisi incelendi.</div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {items.map((item, idx) => (
        <div key={idx} className="flex items-center justify-between p-3 bg-[#F5F5F7] dark:bg-[#2C2C2E] rounded-xl border border-black/5 dark:border-white/5">
          <div className="flex-1 min-w-0">
            <div className="text-[14px] font-semibold text-[#1D1D1F] dark:text-white truncate flex items-center gap-1.5">
              {item.payee}
              {item.count >= 4 && <span className="text-[10px] px-1.5 py-0.5 bg-blue-100 text-blue-600 dark:bg-blue-500/20 dark:text-blue-200 rounded-full font-medium">Yüksek Güven</span>}
            </div>
            <div className="text-[12px] text-[#8E8E93] mt-0.5">
              Son: {new Date(item.lastDate).toLocaleDateString('tr-TR')} • {item.count} kez tespit edildi
            </div>
          </div>
          <div className="text-right">
            <div className="text-[15px] font-bold text-[#1D1D1F] dark:text-white tabular-nums">
              {formatCurrency(item.averageAmount)}
            </div>
            <div className="text-[11px] text-[#8E8E93]">ort.</div>
          </div>
        </div>
      ))}
      <div className="text-[11px] text-[#8E8E93] text-center pt-1 border-t border-black/5 dark:border-white/5 mt-2">
        * Tahmini sabit giderler geçmiş hareketlere göre belirlenir.
      </div>
    </div>
  );
};


export const DeneyselTab: React.FC<DeneyselTabProps> = ({ reportData, personName }) => {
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
      <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 rounded-[24px] p-6 text-white relative overflow-hidden shadow-2xl shadow-indigo-500/20">
        <div className="absolute top-0 right-0 w-48 h-48 bg-white/10 rounded-full blur-3xl -mr-16 -mt-16" />
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -ml-10 -mb-10" />
        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-3">
            <div className="px-2.5 py-1 bg-white/20 backdrop-blur-md rounded-full text-[11px] font-bold uppercase tracking-wider border border-white/20 text-shadow-sm">
              Lab v2.0
            </div>
            {personName && personName !== 'Tümü' && (
              <div className="px-2.5 py-1 bg-black/20 backdrop-blur-md rounded-full text-[11px] font-bold uppercase tracking-wider border border-white/10 flex items-center gap-1 text-shadow-sm">
                <Users className="w-3 h-3" />
                {personName}
              </div>
            )}
          </div>
          <h2 className="text-[28px] leading-tight font-bold mb-2 text-shadow-md">Gelişmiş<br />Finansal Zeka</h2>
          <p className="text-[15px] opacity-90 max-w-[260px] text-shadow-sm">
            {personName && personName !== 'Tümü'
              ? `${personName} kullanıcısının harcama alışkanlıkları analiz edildi.`
              : 'Harcama alışkanlıklarını analiz eden yeni nesil araçlar.'}
          </p>
        </div>
      </div>

      {/* Feature 3: Financial Personality */}
      <CollapsibleSection
        title="Finansal Kimlik"
        subtitle="Harcama karakterin"
        icon={<Smile className="w-4 h-4" />}
        defaultExpanded={true}
        storageKey="fin_personality"
      >
        <FinancialPersonalitySection reportData={reportData} personName={personName} />
      </CollapsibleSection>

      {/* Feature 6: Savings Challenge */}
      <SavingsChallengeSection reportData={reportData} />

      {/* Feature 4: Impulse Buy Detector */}
      <CollapsibleSection
        title="Dürtüsel Harcama Dedektörü"
        subtitle="Olası keyfi harcamalar"
        icon={<AlertTriangle className="w-4 h-4" />}
        defaultExpanded={true}
        storageKey="impulse_detector"
      >
        <ImpulseBuySection reportData={reportData} />
      </CollapsibleSection>


      {/* Cash Flow Analysis */}
      {reportData.cashFlowStats && (
        <CollapsibleSection
          title="Nakit Akışı"
          subtitle="Gelir vs Gider"
          icon={<Activity className="w-4 h-4" />}
          defaultExpanded={true}
          storageKey="cash_flow"
        >
          <CashFlowSection stats={reportData.cashFlowStats} />
        </CollapsibleSection>
      )}

      {/* Recurring Expenses (Level 3) */}
      <CollapsibleSection
        title="Olası Sabit Giderler"
        subtitle="Tahmini abonelikler"
        icon={<CalendarClock className="w-4 h-4" />}
        defaultExpanded={true}
        storageKey="recurring_expenses"
      >
        <RecurringExpensesSection items={reportData.recurringItems || []} />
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

          {/* Spending Velocity */}
          <CollapsibleSection
            title="Harcama Hızı"
            subtitle="Tempo analizi"
            icon={<TrendingUp className="w-4 h-4" />}
            defaultExpanded={true}
            storageKey="velocity_exp"
          >
            <SpendingVelocityMeter reportData={reportData} monthlyBudget={reportData.historicalMonthlyAverage || 50000} />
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
            <CategoryTrendSection categories={reportData.categories} trends={reportData.categoryTrends} />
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
