import React, { useState, useEffect } from 'react';
import { YNABService } from './services/ynabService';
import { YNABBudgetSummary, YNABAccount, ReportData, CategorySpending, YNABTransaction, ComparisonDataPoint, ComparisonConfig } from './types';
import { CategoryCard } from './components/CategoryCard';
import { PieChartSection } from './components/PieChartSection';
import { MonthComparisonChart } from './components/MonthComparisonChart';
import { CollapsibleSection } from './components/CollapsibleSection';
import { AnimatedCounter } from './components/AnimatedCounter';
import { QuickStatsCards } from './components/QuickStatsCards';
import { SpendingAlerts } from './components/SpendingAlerts';
import { RadialBudgetGauge } from './components/RadialBudgetGauge';
import { DayOfWeekChart } from './components/DayOfWeekChart';
import { SpendingHeatmapCalendar } from './components/SpendingHeatmapCalendar';
import { ComparativeSpendingRings } from './components/ComparativeSpendingRings';
import { SpendingVelocityMeter } from './components/SpendingVelocityMeter';
import { GoalProgressTracker } from './components/GoalProgressTracker';
import { formatCurrency, formatDateRange, decompressData, compressData, downloadHtmlFile } from './utils';
import { generateStandaloneHtml } from './services/htmlGenerator';
import { Loader2, Key, AlertCircle, CalendarDays, CalendarRange, History, SlidersHorizontal, Sun, Moon, ArrowLeft, CalendarMinus, Check, Share2, Download, Bell, Zap, Gauge, TrendingUp, PieChart, LayoutGrid, Calendar, Activity, Clock, Beaker, RefreshCw, ChevronLeft, ChevronRight } from 'lucide-react';
import HapticButton from './components/HapticButton';
import { GelecekTab } from './components/GelecekTab';
import { DeneyselTab } from './components/DeneyselTab';

// YNAB token should be provided via environment variable or user input
// Never commit API tokens to source code
const DEFAULT_TOKEN = import.meta.env?.VITE_YNAB_TOKEN || '';

// Flags with Gradient Colors
const FLAGS = [
  { value: '', label: 'Tümü', color: 'filter-gradient-all', icon: '👥' },
  { value: 'orange', label: 'Barış', color: 'filter-gradient-baris', icon: '💚' },
  { value: 'purple', label: 'Şengül', color: 'filter-gradient-sengul', icon: '💗' },
  { value: 'fatih', label: 'Fatih', color: 'filter-gradient-fatih', icon: '💙' },
];

const MONTH_NAMES = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
type Theme = 'light' | 'dark';

const ShimmerBlock = ({ className }: { className: string }) => (
  <div className={`relative overflow-hidden ${className}`}>
    <div className="absolute inset-0 -translate-x-full animate-[shimmer_1.5s_infinite] bg-gradient-to-r from-transparent via-white/20 to-transparent" />
  </div>
);

const SkeletonReport = () => (
  <div className="w-full max-w-[480px] mt-4 px-4 mx-auto">
    <div className="grid grid-cols-2 gap-4 mb-4">
      <ShimmerBlock className="h-32 bg-gray-200/50 dark:bg-zinc-800/50 rounded-[16px]" />
      <ShimmerBlock className="h-32 bg-gray-200/50 dark:bg-zinc-800/50 rounded-[16px]" />
    </div>
    <ShimmerBlock className="h-64 bg-gray-200/50 dark:bg-zinc-800/50 rounded-[16px] mb-4" />
    <ShimmerBlock className="h-72 bg-gray-200/50 dark:bg-zinc-800/50 rounded-[16px] mb-4" />
    <div className="space-y-4">
      {[1, 2, 3].map(i => (
        <ShimmerBlock key={i} className="h-28 bg-gray-200/50 dark:bg-zinc-800/50 rounded-[16px]" />
      ))}
    </div>
  </div>
);

const App: React.FC = () => {
  const [token, setToken] = useState<string>(DEFAULT_TOKEN);
  const [step, setStep] = useState<number>(DEFAULT_TOKEN ? 2 : 1);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSharedView, setIsSharedView] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [pullDistance, setPullDistance] = useState(0);
  const [isPulling, setIsPulling] = useState(false);
  const [pullStartY, setPullStartY] = useState(0);
  const [isScrolled, setIsScrolled] = useState(false);

  const [theme, setTheme] = useState<Theme>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('theme') as Theme;
      if (saved === 'dark' || saved === 'light') return saved;
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return 'light';
  });

  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));

  const [budgets, setBudgets] = useState<YNABBudgetSummary[]>([]);
  const [selectedBudget, setSelectedBudget] = useState<string>('');
  const [accounts, setAccounts] = useState<YNABAccount[]>([]);
  const [selectedAccount, setSelectedAccount] = useState<string>('all');
  const [selectedFlag, setSelectedFlag] = useState<string>('');

  const toLocalDateString = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const today = new Date();
  const initialStart = toLocalDateString(new Date(today.getFullYear(), today.getMonth(), 1));
  const initialEnd = toLocalDateString(new Date(today.getFullYear(), today.getMonth() + 1, 0));

  const [startDate, setStartDate] = useState<string>(initialStart);
  const [endDate, setEndDate] = useState<string>(initialEnd);
  const [showCustomDateInput, setShowCustomDateInput] = useState(false);
  const [selectedDatePreset, setSelectedDatePreset] = useState<string>('thisMonth');
  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [activeTab, setActiveTab] = useState<'ana' | 'deneysel' | 'gelecek'>('ana');

  useEffect(() => {
    const getSharedData = () => {
      const params = new URLSearchParams(window.location.search);
      if (params.get('data')) return params.get('data');
      if (window.location.hash.includes('data=')) return window.location.hash.split('data=')[1];
      return null;
    };
    const sharedData = getSharedData();
    if (sharedData) {
      setIsLoading(true);
      const data = decompressData(sharedData);
      if (data) {
        setReportData(data);
        setIsSharedView(true);
        setStep(3);
      } else {
        setError('Link hatalı.');
      }
      setIsLoading(false);
    } else if (DEFAULT_TOKEN) {
      loadInitialData(DEFAULT_TOKEN);
    }

    // Scroll listener for compact header
    const handleScroll = () => {
      if (window.scrollY > 20) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const fetchAccounts = async (service: YNABService, budgetId: string) => {
    try {
      const accs = await service.getAccounts(budgetId);
      setAccounts(accs);
      return accs;
    } catch (e) { console.error(e); return []; }
  };

  const generateReport = async (
    overrideStart?: string, overrideEnd?: string, overrideFlag?: string,
    overrideBudget?: string, overrideAccount?: string, overridePreset?: string
  ) => {
    setIsLoading(true);
    setError(null);
    if (step < 3) { } else { setStep(3); }

    const useStart = overrideStart || startDate;
    const useEnd = overrideEnd || endDate;
    const useFlag = overrideFlag !== undefined ? overrideFlag : selectedFlag;
    const useBudget = overrideBudget || selectedBudget;
    const useAccount = overrideAccount || selectedAccount;
    const usePreset = overridePreset || selectedDatePreset;

    if (!useBudget) { setError('Bütçe seçimi yapılamadı.'); setIsLoading(false); return; }

    try {
      const service = new YNABService(token);
      const transactions = await service.getTransactions(useBudget, useAccount, useStart, useEnd, useFlag || null);

      let comparisonData: ComparisonDataPoint[] = [];
      let comparisonConfig: ComparisonConfig | undefined = undefined;
      let prevTransactionsForTrends: YNABTransaction[] = [];

      if (usePreset === 'thisMonth' || usePreset === 'prevMonth') {
        const isPrevMonth = usePreset === 'prevMonth';
        const currStart = new Date(useStart);
        const prevStart = new Date(currStart.getFullYear(), currStart.getMonth() - 1, 1);
        const prevEnd = new Date(currStart.getFullYear(), currStart.getMonth(), 0);

        comparisonConfig = {
          type: 'daily',
          title: 'Aylık Kümülatif',
          subtitle: isPrevMonth ? 'Geçen Ay vs Önceki' : 'Bu Ay vs Geçen Ay',
          currentLabel: isPrevMonth ? 'Geçen Ay' : 'Bu Ay',
          previousLabel: isPrevMonth ? 'Önceki Ay' : 'Geçen Ay'
        };

        const prevTransactions = await service.getTransactions(useBudget, useAccount, toLocalDateString(prevStart), toLocalDateString(prevEnd), useFlag || null);
        prevTransactionsForTrends = prevTransactions;

        const dailySpending: Record<number, number> = {};
        const prevSpending: Record<number, number> = {};
        transactions.forEach(t => { if (t.category_name === 'Split') return; dailySpending[new Date(t.date).getDate()] = (dailySpending[new Date(t.date).getDate()] || 0) + (-t.amount / 1000); });
        prevTransactions.forEach(t => { if (t.category_name === 'Split') return; prevSpending[new Date(t.date).getDate()] = (prevSpending[new Date(t.date).getDate()] || 0) + (-t.amount / 1000); });

        let runningCurr = 0; let runningPrev = 0;
        for (let i = 1; i <= 31; i++) {
          runningCurr += (dailySpending[i] || 0);
          runningPrev += (prevSpending[i] || 0);
          comparisonData.push({ index: i, label: `${i}`, current: runningCurr, previous: runningPrev });
        }
      } else if (usePreset === 'thisYear') {
        const currDate = new Date(useStart);
        const prevStart = new Date(currDate.getFullYear() - 1, 0, 1);
        const prevEnd = new Date(currDate.getFullYear() - 1, 11, 31);
        comparisonConfig = { type: 'monthly', title: 'Yıllık Kümülatif', subtitle: 'Bu Yıl vs Geçen Yıl', currentLabel: 'Bu Yıl', previousLabel: 'Geçen Yıl' };
        const prevTransactions = await service.getTransactions(useBudget, useAccount, toLocalDateString(prevStart), toLocalDateString(prevEnd), useFlag || null);
        prevTransactionsForTrends = prevTransactions;

        const monthlySpending: Record<number, number> = {};
        const prevMonthlySpending: Record<number, number> = {};
        transactions.forEach(t => { if (t.category_name === 'Split') return; monthlySpending[new Date(t.date).getMonth()] = (monthlySpending[new Date(t.date).getMonth()] || 0) + (-t.amount / 1000); });
        prevTransactions.forEach(t => { if (t.category_name === 'Split') return; prevMonthlySpending[new Date(t.date).getMonth()] = (prevMonthlySpending[new Date(t.date).getMonth()] || 0) + (-t.amount / 1000); });

        let runningCurr = 0; let runningPrev = 0;
        for (let i = 0; i < 12; i++) {
          runningCurr += (monthlySpending[i] || 0);
          runningPrev += (prevMonthlySpending[i] || 0);
          comparisonData.push({ index: i, label: MONTH_NAMES[i], current: runningCurr, previous: runningPrev });
        }
      }

      let totalIncome = 0;
      let totalExpense = 0;

      // 1. Calculate Historical Average (last 3 months)
      let historicalMonthlyAverage = 0;
      const avgEndDate = new Date(useStart);
      avgEndDate.setDate(avgEndDate.getDate() - 1); // Yesterday relative to start
      const avgStartDate = new Date(useStart);
      avgStartDate.setMonth(avgStartDate.getMonth() - 3); // 3 months ago

      let recurringItems: Array<{ payee: string; averageAmount: number; count: number; lastDate: string }> = [];
      let potentialDuplicates: Array<{ payee: string; amount: number; date: string }> = [];

      try {
        const histTransactions = await service.getTransactions(useBudget, useAccount, toLocalDateString(avgStartDate), toLocalDateString(avgEndDate), useFlag || null);
        let histTotalExpense = 0;

        histTransactions.forEach(t => {
          if (t.amount < 0 && !t.transfer_account_id && t.category_name !== 'Split') {
            histTotalExpense += (-t.amount / 1000);
          }
          if (t.category_name === 'Split' && t.amount < 0) {
            histTotalExpense += (-t.amount / 1000);
          }
        });
        historicalMonthlyAverage = histTotalExpense / 3;

        // -- Analyze Recurring Pattern --
        // Combine history + current (flat list of expenses)
        const allTx = [...histTransactions, ...transactions].filter(t => t.amount < 0 && !t.transfer_account_id && t.category_name !== 'Split');

        const payeeGroups: Record<string, number[]> = {};
        const payeeDates: Record<string, string[]> = {};

        allTx.forEach(t => {
          const payee = t.payee_name;
          if (!payee) return;
          const amt = Math.abs(-t.amount / 1000);
          if (!payeeGroups[payee]) payeeGroups[payee] = [];
          if (!payeeDates[payee]) payeeDates[payee] = [];
          payeeGroups[payee].push(amt);
          payeeDates[payee].push(t.date);
        });

        Object.entries(payeeGroups).forEach(([payee, amounts]) => {
          if (amounts.length >= 3) {
            // Calculate variance to see if "Fixed"
            const avg = amounts.reduce((a, b) => a + b, 0) / amounts.length;
            const variance = amounts.reduce((a, b) => a + Math.pow(b - avg, 2), 0) / amounts.length;
            const stdDev = Math.sqrt(variance);

            // If stdDev is low (< 10% of avg) or amounts clearly look fixed (like 99.99, 99.99, 99.99)
            if (stdDev < (avg * 0.15) && avg > 100) { // arbitrary threshold, ignore tiny amounts < 100
              // Sort dates to set lastDate
              const sortedDates = payeeDates[payee].sort((a, b) => new Date(b).getTime() - new Date(a).getTime());
              recurringItems.push({
                payee,
                averageAmount: avg,
                count: amounts.length,
                lastDate: sortedDates[0]
              });
            }
          }
        });

      } catch (e) {
        console.warn("Could not fetch historical data", e);
      }

      // -- Detect Duplicates in CURRENT period --
      const seenTx: Record<string, number> = {}; // key: "payee|amount|date"
      transactions.forEach(t => {
        if (t.amount >= 0 || t.category_name === 'Split') return;
        const key = `${t.payee_name}|${t.amount}|${t.date}`;
        if (seenTx[key]) {
          // Found a duplicate candidate
          const amt = Math.abs(-t.amount / 1000);
          potentialDuplicates.push({
            payee: t.payee_name || 'Bilinmeyen',
            amount: amt,
            date: t.date
          });
        }
        seenTx[key] = (seenTx[key] || 0) + 1;
      });

      const categoryMap: { [key: string]: CategorySpending } = {};
      let totalSpent = 0;

      const processTransaction = (t: YNABTransaction, amount: number, catId: string, catName: string) => {
        totalSpent += amount;

        // Track Income vs Expense
        if (amount > 0) {
          totalExpense += amount;
        } else {
          totalIncome += Math.abs(amount);
        }

        if (!categoryMap[catId]) {
          categoryMap[catId] = { categoryId: catId, categoryName: catName, totalAmount: 0, transactions: [], color: '' };
        }
        categoryMap[catId].totalAmount += amount;
        categoryMap[catId].transactions.push(t);
      };

      transactions.forEach(t => {
        if (t.category_name === 'Split' && t.subtransactions && t.subtransactions.length > 0) {
          t.subtransactions.forEach(st => {
            if (st.deleted) return;
            const amount = -st.amount / 1000;
            const catId = st.category_id || 'uncategorized';
            const catName = st.category_name || 'Kategorisiz';

            // For subtransactions, we create a pseudo-transaction for the mapping
            const pseudoT: YNABTransaction = {
              ...t,
              id: st.id,
              amount: st.amount,
              payee_name: st.payee_name || t.payee_name,
              category_id: st.category_id,
              category_name: catName,
              memo: st.memo || t.memo
            };
            processTransaction(pseudoT, amount, catId, catName);
          });
        } else {
          const catName = t.category_name || 'Kategorisiz';
          if (catName === 'Split') return;
          const realAmount = -t.amount / 1000;
          const catId = t.category_id || 'uncategorized';
          processTransaction(t, realAmount, catId, catName);
        }
      });

      const cashFlowStats = {
        income: totalIncome,
        expense: totalExpense,
        net: totalIncome - totalExpense,
        savingsRate: totalIncome > 0 ? ((totalIncome - totalExpense) / totalIncome) * 100 : 0
      };

      // 2. Process Trends (using prevTransactionsForTrends)
      const prevCategoryMap: Record<string, number> = {};
      if (prevTransactionsForTrends.length > 0) {
        prevTransactionsForTrends.forEach(t => {
          if (t.category_name === 'Split') return; // Ignore splits in trends for now
          const catName = t.category_name || 'Kategorisiz';
          const realAmount = -t.amount / 1000;
          // Only convert expenses
          if (realAmount > 0) {
            prevCategoryMap[catName] = (prevCategoryMap[catName] || 0) + realAmount;
          }
        });
      }

      const categoryTrends: Record<string, { previousAmount: number, changePercentage: number }> = {};
      Object.values(categoryMap).forEach(cat => {
        const prevAmount = prevCategoryMap[cat.categoryName] || 0;
        let change = 0;
        if (prevAmount > 0) {
          change = ((cat.totalAmount - prevAmount) / prevAmount) * 100;
        } else if (cat.totalAmount > 0) {
          change = 100; // New expense
        }
        categoryTrends[cat.categoryName] = {
          previousAmount: prevAmount,
          changePercentage: change
        };
      });

      setReportData({
        totalSpent, startDate: useStart, endDate: useEnd, categories: Object.values(categoryMap).sort((a, b) => b.totalAmount - a.totalAmount),
        comparisonData: comparisonData.length > 0 ? comparisonData : undefined, comparisonConfig, comparisonType: comparisonConfig?.type || 'daily',
        totalIncome, totalExpense, historicalMonthlyAverage, cashFlowStats,
        categoryTrends,
        recurringItems, potentialDuplicates
      });
      setStep(3); setShowCustomDateInput(false);
    } catch (err: any) { setError(err.message || 'Hata oluştu.'); } finally { setIsLoading(false); }
  };

  const loadInitialData = async (apiToken: string) => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('data') || window.location.hash.includes('data=')) return;
    setIsLoading(true);
    try {
      const service = new YNABService(apiToken.trim());
      const budgetsData = await service.getBudgets();
      setBudgets(budgetsData);
      if (budgetsData.length > 0) {
        const trBudget = budgetsData.find(b => b.name.includes('TR')) || budgetsData[0];
        setSelectedBudget(trBudget.id);
        const accs = await fetchAccounts(service, trBudget.id);
        const bonusAccount = accs.find(a => a.name.toLowerCase().includes('bonus'));
        const targetAccountId = bonusAccount ? bonusAccount.id : (accs.length > 0 ? accs[0].id : 'all');
        setSelectedAccount(targetAccountId);
        await generateReport(startDate, endDate, selectedFlag, trBudget.id, targetAccountId);
      } else { setError('Bütçe bulunamadı.'); setStep(1); }
    } catch (err: any) { setError(err.message || 'Bağlantı hatası.'); setStep(1); } finally { setIsLoading(false); }
  };

  const handleDatePreset = (preset: 'custom' | 'thisMonth' | 'prevMonth' | 'thisYear' | 'lastYear') => {
    const now = new Date();
    let s = startDate; let e = endDate;
    setSelectedDatePreset(preset);
    if (preset === 'custom') { setShowCustomDateInput(!showCustomDateInput); return; }
    if (preset === 'thisMonth') { s = toLocalDateString(new Date(now.getFullYear(), now.getMonth(), 1)); e = toLocalDateString(new Date(now.getFullYear(), now.getMonth() + 1, 0)); }
    else if (preset === 'prevMonth') { s = toLocalDateString(new Date(now.getFullYear(), now.getMonth() - 1, 1)); e = toLocalDateString(new Date(now.getFullYear(), now.getMonth(), 0)); }
    else if (preset === 'thisYear') { s = toLocalDateString(new Date(now.getFullYear(), 0, 1)); e = toLocalDateString(now); }
    else if (preset === 'lastYear') { s = toLocalDateString(new Date(now.getFullYear() - 1, now.getMonth(), now.getDate())); e = toLocalDateString(now); }
    setStartDate(s); setEndDate(e);
    generateReport(s, e, undefined, undefined, undefined, preset);
  };

  const handleFlagChange = (newFlagValue: string) => { setSelectedFlag(newFlagValue); generateReport(startDate, endDate, newFlagValue); };

  const handleShare = async () => {
    if (!reportData) return;
    try {
      const compressed = compressData(reportData);
      const url = `${window.location.origin}${window.location.pathname}?data=${compressed}`;
      await navigator.clipboard.writeText(url);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    } catch (e) {
      console.error("Sharing failed", e);
    }
  };

  const handleDownload = () => {
    if (!reportData) return;
    const html = generateStandaloneHtml(reportData);
    downloadHtmlFile(`harcama-raporu-${reportData.endDate}.html`, html);
  };

  const handleRefresh = async () => {
    if (isRefreshing || isLoading || isSharedView) return;
    setIsRefreshing(true);
    await generateReport();
    setIsRefreshing(false);
  };

  // Pull-to-refresh handlers
  const handleTouchStart = (e: React.TouchEvent) => {
    if (isSharedView || window.scrollY > 5) return;
    setPullStartY(e.touches[0].clientY);
    setIsPulling(true);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isPulling || isRefreshing || window.scrollY > 5) return;
    const touchY = e.touches[0].clientY;
    const dy = touchY - pullStartY;

    // Require a minimum pull to start showing visual (prevent accidental micro-moves)
    if (dy > 0) {
      // Add resistance
      const damped = Math.pow(dy, 0.8);
      setPullDistance(Math.min(damped, 100));
    }
  };

  const handleTouchEnd = async () => {
    if (!isPulling) return;
    setIsPulling(false);
    if (pullDistance > 60) {
      await handleRefresh();
    }
    setPullDistance(0);
  };

  // --- RENDERERS ---

  const renderTokenInput = () => (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md liquid-glass-translucent p-8 animate-spring-in">
        <div className="flex flex-col items-center mb-8">
          <div className="w-20 h-20 bg-dssPrimary/15 rounded-full flex items-center justify-center mb-4 backdrop-blur-sm">
            <Key className="w-8 h-8 text-dssPrimary" />
          </div>
          <h1 className="text-hig-largeTitle text-dssLabel dark:text-white tracking-tight">YNAB'a Bağlan</h1>
          <p className="text-hig-subheadline text-dssSecondaryLabel text-center mt-2 leading-relaxed">
            Kişisel Erişim Token'ınızı girerek harcamalarınızı analiz edin.
          </p>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); loadInitialData(token); }} className="space-y-6">
          <div className="space-y-2">
            <input
              type="password" value={token} onChange={(e) => setToken(e.target.value)}
              className="w-full h-[50px] px-4 bg-white/50 dark:bg-black/50 backdrop-blur-sm border border-black/10 dark:border-white/10 rounded-[12px] text-hig-body text-dssLabel dark:text-white placeholder-dssTertiaryLabel focus:ring-2 focus:ring-dssPrimary/50 outline-none transition-all"
              placeholder="Token giriniz..." required
              aria-label="YNAB Personal Access Token"
            />
          </div>
          {error && <div className="p-4 bg-dssError/10 text-dssError rounded-[12px] text-hig-footnote flex items-center"><AlertCircle className="w-4 h-4 mr-2" /> {error}</div>}
          <HapticButton type="submit" disabled={isLoading} className="w-full h-[50px] bg-dssPrimary hover:bg-blue-600 text-white font-semibold rounded-[12px] text-hig-headline transition-transform haptic-press flex justify-center items-center shadow-lg shadow-blue-500/20">
            {isLoading ? <Loader2 className="animate-spin" /> : 'Devam Et'}
          </HapticButton>
        </form>
      </div>
    </div>
  );

  const renderConfig = () => (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white dark:bg-zinc-900 rounded-[24px] shadow-glass dark:shadow-glass-dark border border-black/5 dark:border-white/10 overflow-hidden">
        <div className="p-6 border-b border-black/5 dark:border-white/10">
          <h2 className="text-hig-title2 text-dssLabel dark:text-white">Yapılandırma</h2>
          <p className="text-hig-subheadline text-dssSecondaryLabel mt-1">Raporunuz için kaynak seçin.</p>
        </div>
        <div className="p-4 space-y-4">
          {/* Budget Selection */}
          <div className="hig-form-group">
            <label htmlFor="budget-select" className="hig-label">Bütçe</label>
            <select
              id="budget-select"
              value={selectedBudget}
              onChange={(e) => { setSelectedBudget(e.target.value); const s = new YNABService(token); fetchAccounts(s, e.target.value); }}
              className="hig-select"
              aria-label="Bütçe seçin"
            >
              {budgets.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </div>

          {/* Account Selection */}
          <div className="hig-form-group">
            <label htmlFor="account-select" className="hig-label">Hesap</label>
            <select
              id="account-select"
              value={selectedAccount}
              onChange={(e) => setSelectedAccount(e.target.value)}
              className="hig-select"
              aria-label="Hesap seçin"
            >
              <option value="all">Tüm Hesaplar</option>
              {accounts.map(a => <option key={a.id} value={a.id}>{a.name} ({formatCurrency(a.balance / 1000)})</option>)}
            </select>
          </div>
        </div>
        <div className="p-6 bg-dssBackground dark:bg-black/50 border-t border-black/5 dark:border-white/10">
          {error && <div className="mb-4 text-dssError text-hig-footnote flex items-center" role="alert"><AlertCircle className="w-4 h-4 mr-2" aria-hidden="true" /> {error}</div>}
          <HapticButton
            onClick={() => generateReport()}
            disabled={isLoading}
            className="btn-hig-primary w-full h-[50px] flex justify-center items-center shadow-lg shadow-green-500/20"
            style={{ background: 'var(--hig-green)' }}
            aria-label="Raporu oluştur"
          >
            {isLoading ? <Loader2 className="animate-spin" aria-label="Yükleniyor" /> : 'Raporu Oluştur'}
          </HapticButton>
        </div>
      </div>
    </div>
  );

  const renderReport = () => {
    if (isLoading || !reportData) {
      return <div className="min-h-screen flex flex-col items-center pb-32"><div className="sticky top-0 z-30 w-full h-20 bg-white/80 dark:bg-black/80 backdrop-blur-xl"></div><SkeletonReport /></div>;
    }

    return (
      <div
        className="min-h-screen flex flex-col items-center pb-32"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {/* Pull-to-refresh indicator */}
        {(pullDistance > 0 || isRefreshing) && (
          <div
            className="fixed top-0 left-0 right-0 z-50 flex items-center justify-center transition-all duration-200"
            style={{
              height: isRefreshing ? '48px' : `${pullDistance}px`,
              opacity: isRefreshing ? 1 : Math.min(pullDistance / 60, 1)
            }}
          >
            <div className={`flex items-center gap-2 px-4 py-2 bg-white dark:bg-zinc-800 rounded-full shadow-lg ${isRefreshing ? 'animate-pulse' : ''}`}>
              <RefreshCw
                size={16}
                className={`text-dssPrimary ${isRefreshing ? 'animate-spin' : ''} transition-transform`}
                style={{ transform: isRefreshing ? undefined : `rotate(${pullDistance * 3}deg)` }}
              />
              <span className="text-xs font-medium text-dssSecondaryLabel">
                {isRefreshing ? 'Yenileniyor...' : pullDistance > 60 ? 'Bırak' : 'Yenilemek için çek'}
              </span>
            </div>
          </div>
        )}

        {/* Sticky Header - Liquid Glass Navigation */}
        <div className={`glass-nav w-full px-4 transition-all duration-300 ease-in-out
                        ${isScrolled ? 'pt-[calc(env(safe-area-inset-top)+4px)] pb-2' : 'pt-[calc(env(safe-area-inset-top)+8px)] pb-3'}`}>
          <div className="responsive-container">
            <div className={`flex justify-between items-center ${isScrolled ? 'mb-2' : 'mb-4'} transition-all`}>
              {!isSharedView ? (
                <HapticButton
                  onClick={() => setStep(2)}
                  className={`flex items-center text-dssPrimary font-medium transition-all ios-active ${isScrolled ? 'text-[15px]' : 'text-[17px]'}`}
                >
                  <ArrowLeft className={`mr-1 transition-all ${isScrolled ? 'w-4 h-4' : 'w-5 h-5'}`} /> Ayarlar
                </HapticButton>
              ) : <span className="text-xs font-bold text-dssSecondaryLabel bg-black/5 px-2 py-1 rounded">Salt Okunur</span>}

              <div className="flex items-center space-x-2">
                {/* Refresh Button */}
                {!isSharedView && (
                  <HapticButton
                    onClick={handleRefresh}
                    disabled={isRefreshing || isLoading}
                    aria-label="Yenile"
                    className={`flex items-center justify-center rounded-full transition-all ios-active ${isRefreshing || isLoading
                      ? 'bg-dssPrimary/20 text-dssPrimary'
                      : 'bg-black/5 dark:bg-white/10 text-dssLabel dark:text-white hover:bg-black/10 dark:hover:bg-white/20'
                      } ${isScrolled ? 'w-7 h-7' : 'w-8 h-8'}`}
                  >
                    <RefreshCw size={isScrolled ? 14 : 16} className={isRefreshing ? 'animate-spin' : ''} aria-hidden="true" />
                  </HapticButton>
                )}

                {/* Share Button */}
                <HapticButton
                  onClick={handleShare}
                  disabled={copySuccess}
                  aria-label={copySuccess ? 'Kopyalandı' : 'Paylaş'}
                  className={`flex items-center justify-center rounded-full transition-all ios-active ${copySuccess
                    ? 'bg-dssSuccess text-white'
                    : 'bg-black/5 dark:bg-white/10 text-dssLabel dark:text-white hover:bg-black/10 dark:hover:bg-white/20'
                    } ${isScrolled ? 'w-7 h-7' : 'w-8 h-8'}`}
                >
                  {copySuccess ? <Check size={isScrolled ? 14 : 16} aria-hidden="true" /> : <Share2 size={isScrolled ? 14 : 16} aria-hidden="true" />}
                </HapticButton>

                {/* Download Button */}
                <HapticButton
                  onClick={handleDownload}
                  aria-label="İndir"
                  className={`flex items-center justify-center rounded-full bg-black/5 dark:bg-white/10 text-dssLabel dark:text-white hover:bg-black/10 dark:hover:bg-white/20 transition-all ios-active ${isScrolled ? 'w-7 h-7' : 'w-8 h-8'}`}
                >
                  <Download size={isScrolled ? 14 : 16} aria-hidden="true" />
                </HapticButton>

                {/* Theme Toggle */}
                <HapticButton onClick={toggleTheme} aria-label={theme === 'dark' ? 'Açık temaya geç' : 'Koyu temaya geç'} className={`flex items-center justify-center rounded-full bg-black/5 dark:bg-white/10 text-dssLabel dark:text-white hover:bg-black/10 dark:hover:bg-white/20 transition-all ios-active ${isScrolled ? 'w-7 h-7' : 'w-8 h-8'}`}>
                  {theme === 'dark' ? <Moon size={isScrolled ? 14 : 16} aria-hidden="true" /> : <Sun size={isScrolled ? 14 : 16} aria-hidden="true" />}
                </HapticButton>
              </div>
            </div>

            {!isSharedView && (
              <div className="space-y-4">
                {/* Flag Selector - Colorful Pills */}
                <div
                  role="radiogroup"
                  aria-label="Kullanıcı filtresi"
                  className={`flex gap-2 md:gap-3 transition-all ${isScrolled ? 'flex-nowrap overflow-x-auto no-scrollbar justify-start px-1' : 'flex-wrap justify-center'}`}
                >
                  {FLAGS.map(flag => {
                    const active = selectedFlag === flag.value;
                    return (
                      <button
                        key={flag.value}
                        role="radio"
                        aria-checked={active}
                        aria-label={`${flag.label} kullanıcısını filtrele`}
                        onClick={() => handleFlagChange(flag.value)}
                        className={`flex flex-shrink-0 items-center gap-2 rounded-full font-semibold transition-all transform hover:scale-105 active:scale-95
                                        ${active
                            ? `${flag.color} text-white shadow-lg shadow-current/30`
                            : 'bg-white/80 dark:bg-zinc-800/80 text-dssSecondaryLabel hover:bg-white dark:hover:bg-zinc-700 border border-black/5 dark:border-white/10'
                          } ${isScrolled ? 'h-[28px] px-2.5 text-[11px]' : 'h-[38px] md:h-[42px] px-4 md:px-5 text-[13px] md:text-[14px]'}`}
                      >
                        <span className={isScrolled ? 'text-xs' : 'text-base'} aria-hidden="true">{flag.icon}</span>
                        <span>{flag.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Date Presets - Show for Ana Rapor and Deneysel tabs */}
                {(activeTab === 'ana' || activeTab === 'deneysel') && (
                  <>
                    <div
                      role="radiogroup"
                      aria-label="Tarih aralığı seçimi"
                      className={`flex gap-2 md:gap-3 transition-all ${isScrolled ? 'flex-nowrap overflow-x-auto no-scrollbar justify-start px-1' : 'flex-wrap justify-center border-t border-black/5 dark:border-white/5 pt-3'}`}
                    >
                      {[
                        { id: 'custom', icon: SlidersHorizontal, label: 'Özel' },
                        { id: 'prevMonth', icon: CalendarMinus, label: 'Geçen Ay' },
                        { id: 'thisMonth', icon: CalendarDays, label: 'Bu Ay' },
                        { id: 'thisYear', icon: CalendarRange, label: 'Bu Yıl' },
                        { id: 'lastYear', icon: History, label: 'Son 1 Yıl' }
                      ].map((btn) => {
                        const isActive = selectedDatePreset === btn.id;
                        return (
                          <button
                            key={btn.id}
                            role="radio"
                            aria-checked={isActive}
                            aria-label={`${btn.label} tarih aralığını seç`}
                            onClick={() => handleDatePreset(btn.id as any)}
                            className={`flex-shrink-0 rounded-full flex items-center gap-2 font-semibold transition-all transform hover:scale-105 active:scale-95 border
                                        ${isActive
                                ? 'bg-dssLabel dark:bg-white text-white dark:text-black border-transparent shadow-lg'
                                : 'bg-white/80 dark:bg-zinc-800/80 text-dssSecondaryLabel hover:bg-white dark:hover:bg-zinc-700 border-black/5 dark:border-white/10'
                              } ${isScrolled ? 'h-[28px] px-2.5 text-[11px]' : 'h-[38px] md:h-[42px] px-4 md:px-5 text-[13px] md:text-[14px]'}`}
                          >
                            <btn.icon size={isScrolled ? 11 : 14} className={isActive ? 'opacity-100' : 'opacity-60'} aria-hidden="true" />
                            <span className="font-semibold whitespace-nowrap">{btn.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Custom Date Input */}
                    {showCustomDateInput && (
                      <div className="liquid-glass p-4 animate-spring-in">
                        <div className="hig-form-row mb-4">
                          <div>
                            <label htmlFor="start-date" className="hig-label">Başlangıç</label>
                            <input
                              id="start-date"
                              type="date"
                              value={startDate}
                              onChange={(e) => setStartDate(e.target.value)}
                              className="hig-date-input"
                              aria-label="Başlangıç tarihi"
                            />
                          </div>
                          <div>
                            <label htmlFor="end-date" className="hig-label">Bitiş</label>
                            <input
                              id="end-date"
                              type="date"
                              value={endDate}
                              onChange={(e) => setEndDate(e.target.value)}
                              className="hig-date-input"
                              aria-label="Bitiş tarihi"
                            />
                          </div>
                        </div>
                        <button
                          onClick={() => generateReport()}
                          className="btn-hig-primary w-full"
                          aria-label="Tarih filtresini uygula"
                        >
                          Uygula
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Report Content - Tab Panels */}
        <main
          className="responsive-container p-4 space-y-4 md:space-y-6 safe-area-bottom"
          aria-live="polite"
          aria-atomic="false"
        >
          {error && (
            <div
              className="p-4 bg-red-100 text-red-700 rounded-[16px] text-hig-footnote flex items-center"
              role="alert"
              aria-live="assertive"
            >
              <AlertCircle className="w-4 h-4 mr-2" aria-hidden="true" /> {error}
            </div>
          )}

          {/* Gelecek Tab Content */}
          {activeTab === 'gelecek' && !isSharedView && (
            <section
              id="panel-gelecek"
              role="tabpanel"
              aria-labelledby="tab-gelecek"
              tabIndex={0}
            >
              <GelecekTab
                token={token}
                budgetId={selectedBudget}
                selectedFlag={selectedFlag}
                accountId={selectedAccount}
              />
            </section>
          )}

          {/* Deneysel Tab Content */}
          {activeTab === 'deneysel' && !isSharedView && (
            <section
              id="panel-deneysel"
              role="tabpanel"
              aria-labelledby="tab-deneysel"
              tabIndex={0}
            >
              <DeneyselTab
                reportData={reportData}
                personName={FLAGS.find(f => f.value === selectedFlag)?.label || 'Tümü'}
              />
            </section>
          )}

          {/* Ana Rapor Tab Content */}
          {(activeTab === 'ana' || isSharedView) && (
            <section
              id="panel-ana"
              role="tabpanel"
              aria-labelledby="tab-ana"
              tabIndex={0}
            >
              {/* Hero Summary Section with Bold Background */}
              <div className="mesh-gradient rounded-[24px] p-6 md:p-8 relative overflow-hidden">
                <div className="relative z-10">
                  <div className="stats-grid mb-6">
                    <div className="liquid-glass p-4 md:p-5 text-center md:text-left animate-spring-in">
                      <div className="text-hig-caption2 font-bold uppercase tracking-wider text-dssSecondaryLabel mb-1">Toplam Harcama</div>
                      <AnimatedCounter
                        value={reportData.totalSpent}
                        format="currency"
                        className="text-hig-largeTitle tracking-tight text-dssLabel dark:text-white leading-none"
                      />
                    </div>
                    <div className="liquid-glass p-4 md:p-5 text-center md:text-left animate-spring-in" style={{ animationDelay: '50ms' }}>
                      <div className="text-hig-caption2 font-bold uppercase tracking-wider text-dssSecondaryLabel mb-1">Tarih Aralığı</div>
                      <div className="text-hig-title3 font-semibold tracking-tight text-dssLabel dark:text-white leading-tight">
                        {formatDateRange(reportData.startDate, reportData.endDate)}
                      </div>
                    </div>
                    <div className="liquid-glass p-4 md:p-5 text-center md:text-left animate-spring-in" style={{ animationDelay: '100ms' }}>
                      <div className="text-hig-caption2 font-bold uppercase tracking-wider text-dssSecondaryLabel mb-1">Kategori Sayısı</div>
                      <div className="text-hig-largeTitle font-bold tracking-tight text-dssLabel dark:text-white leading-none">
                        {reportData.categories.length}
                      </div>
                    </div>
                    <div className="liquid-glass p-4 md:p-5 text-center md:text-left animate-spring-in" style={{ animationDelay: '150ms' }}>
                      <div className="text-hig-caption2 font-bold uppercase tracking-wider text-dssSecondaryLabel mb-1">İşlem Sayısı</div>
                      <div className="text-hig-largeTitle font-bold tracking-tight text-dssLabel dark:text-white leading-none">
                        {reportData.categories.reduce((sum, cat) => sum + cat.transactions.length, 0)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Main Content Grid - Responsive */}
              <div className="responsive-grid">
                {/* Left Column / First on Mobile */}
                <div className="space-y-4 md:space-y-6">
                  {/* Comparison Chart - Primary Position */}
                  {(selectedDatePreset === 'thisMonth' || selectedDatePreset === 'prevMonth' || selectedDatePreset === 'thisYear') && reportData.comparisonData && (
                    <CollapsibleSection
                      title="Dönem Karşılaştırması"
                      subtitle={reportData.comparisonConfig?.subtitle || 'Trend analizi'}
                      icon={<TrendingUp className="w-4 h-4" />}
                      defaultExpanded={true}
                      storageKey="comparison"
                    >
                      <MonthComparisonChart data={reportData.comparisonData} config={reportData.comparisonConfig} type={reportData.comparisonType || 'daily'} />
                    </CollapsibleSection>
                  )}

                  {/* Pie Chart - Category Distribution */}
                  <CollapsibleSection
                    title="Kategori Dağılımı"
                    subtitle="Pasta grafik"
                    icon={<PieChart className="w-4 h-4" />}
                    defaultExpanded={true}
                    storageKey="pie_chart"
                  >
                    <PieChartSection categories={reportData.categories} />
                  </CollapsibleSection>
                </div>

                {/* Right Column / Second on Mobile */}
                <div className="space-y-4 md:space-y-6">
                  {/* Day of Week Chart */}
                  <CollapsibleSection
                    title="Haftalık Dağılım"
                    subtitle="Günlere göre harcama"
                    icon={<Calendar className="w-4 h-4" />}
                    defaultExpanded={true}
                    storageKey="day_of_week"
                  >
                    <DayOfWeekChart reportData={reportData} />
                  </CollapsibleSection>

                  {/* Quick Stats */}
                  <CollapsibleSection
                    title="Hızlı İstatistikler"
                    subtitle="Özet bilgiler"
                    icon={<Zap className="w-4 h-4" />}
                    defaultExpanded={true}
                    storageKey="quick_stats"
                  >
                    <QuickStatsCards reportData={reportData} />
                  </CollapsibleSection>
                </div>

                {/* Third Column on Desktop / Third on Mobile */}
                <div className="space-y-4 md:space-y-6 md:col-span-2 lg:col-span-1">
                  {/* Category Details */}
                  <CollapsibleSection
                    title="Kategori Detayları"
                    subtitle={`${reportData.categories.length} kategori`}
                    icon={<LayoutGrid className="w-4 h-4" />}
                    defaultExpanded={true}
                    storageKey="categories"
                  >
                    <div className="space-y-4">
                      {reportData.categories.map((cat, index) => (
                        <CategoryCard key={cat.categoryId} category={cat} colorIndex={index} />
                      ))}
                    </div>
                  </CollapsibleSection>
                </div>
              </div>

              <div className="pt-8 pb-4 text-center opacity-40">
                <p className="text-[10px] font-semibold uppercase tracking-widest">YNAB ile Güvenli Veri</p>
              </div>
            </section>
          )}
        </main>

        {/* Bottom Tab Navigation - HIG Tab Bar */}
        {!isSharedView && (
          <nav className="hig-tab-bar" role="tablist" aria-label="Ana Navigasyon">
            <div className="liquid-glass max-w-[380px] w-full mx-auto p-1.5 flex justify-between items-center h-[56px]">
              <button
                role="tab"
                id="tab-ana"
                aria-selected={activeTab === 'ana'}
                aria-controls="panel-ana"
                aria-label="Ana Rapor sekmesi"
                onClick={() => { setActiveTab('ana'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                className="hig-tab-item"
              >
                <PieChart size={22} strokeWidth={activeTab === 'ana' ? 2.5 : 2} className="hig-tab-icon" aria-hidden="true" />
                <span className="hig-tab-label">Ana Rapor</span>
              </button>

              <button
                role="tab"
                id="tab-gelecek"
                aria-selected={activeTab === 'gelecek'}
                aria-controls="panel-gelecek"
                aria-label="Gelecek sekmesi"
                onClick={() => { setActiveTab('gelecek'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                className="hig-tab-item"
              >
                <Clock size={22} strokeWidth={activeTab === 'gelecek' ? 2.5 : 2} className="hig-tab-icon" aria-hidden="true" />
                <span className="hig-tab-label">Gelecek</span>
              </button>

              <button
                role="tab"
                id="tab-deneysel"
                aria-selected={activeTab === 'deneysel'}
                aria-controls="panel-deneysel"
                aria-label="Deneysel özellikler sekmesi"
                onClick={() => { setActiveTab('deneysel'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                className="hig-tab-item"
              >
                <Beaker size={22} strokeWidth={activeTab === 'deneysel' ? 2.5 : 2} className="hig-tab-icon" aria-hidden="true" />
                <span className="hig-tab-label">Deneysel</span>
              </button>
            </div>
          </nav>
        )}
      </div>
    );
  };

  return <div className="min-h-screen font-sans">{step === 1 && renderTokenInput()}{step === 2 && renderConfig()}{step === 3 && renderReport()}</div>;
};

export default App;