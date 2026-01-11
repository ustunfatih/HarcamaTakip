import React, { useState, useEffect, useCallback, useRef } from 'react';
import { TimeoutError, YNABService } from './services/ynabService';
import {
  YNABBudgetSummary,
  YNABAccount,
  ReportData,
  CategorySpending,
  YNABTransaction,
  ComparisonDataPoint,
  ComparisonConfig,
  YNABBudgetCategory,
  ExpandedScheduledTransaction,
  BudgetOverview,
  BudgetCategorySummary,
  CashFlowForecast,
  NetWorthSnapshot
} from './types';
import { decompressData, compressData, downloadHtmlFile, setCurrency, CURRENCY_SYMBOLS, getCurrencySymbol, getCurrencyCode } from './utils';
import { applyMerchantRules, loadMerchantRules } from './utils/merchantRules';
import { generateStandaloneHtml } from './services/htmlGenerator';
import { ReportConfig } from './components/ReportConfig';
import { ReportView } from './components/ReportView';
import { ShareWarningModal } from './components/ShareWarningModal';
import { OfflineBanner } from './components/OfflineBanner';
import { RetryableError } from './components/RetryableError';
import { useServiceWorker } from './hooks/useServiceWorker';
import { useIOSInstallPrompt } from './hooks/useIOSInstallPrompt';
import { IOSInstallPrompt } from './components/IOSInstallPrompt';
import { Loader } from './components/ui';

const FLAGS = [
  { value: '', label: 'Tümü', color: 'filter-gradient-all', icon: '👥' },
  { value: 'orange', label: 'Barış', color: 'filter-gradient-baris', icon: '👨🏼' },
  { value: 'purple', label: 'Şengül', color: 'filter-gradient-sengul', icon: '👸' },
  { value: 'fatih', label: 'Fatih', color: 'filter-gradient-fatih', icon: '👨🏻' },
];
const MONTH_NAMES = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];

const LOADING_TIMEOUT_MS = 15000;
const LOADING_TIMEOUT_MESSAGE = 'Bağlantı kurulamadı. Lütfen tekrar deneyin.';
const SAFE_TO_SPEND_DAYS = 30;

const toLocalDateString = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const toBudgetMonth = (dateString: string): string => {
  const [year, month] = dateString.split('-');
  return `${year}-${month}-01`;
};

const buildCashFlowForecast = (
  startingBalance: number,
  scheduled: ExpandedScheduledTransaction[],
  horizonDays: number
) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const horizonDate = new Date(today);
  horizonDate.setDate(horizonDate.getDate() + horizonDays);

  const dailyMap: Record<string, { inflow: number; outflow: number }> = {};
  let upcomingInflows = 0;
  let upcomingOutflows = 0;

  scheduled.forEach((t) => {
    const date = new Date(t.date);
    if (Number.isNaN(date.getTime())) return;
    if (date < today || date > horizonDate) return;
    const amount = t.amount / 1000;
    if (amount >= 0) upcomingInflows += amount;
    else upcomingOutflows += Math.abs(amount);
    const key = toLocalDateString(date);
    if (!dailyMap[key]) dailyMap[key] = { inflow: 0, outflow: 0 };
    if (amount >= 0) dailyMap[key].inflow += amount;
    else dailyMap[key].outflow += Math.abs(amount);
  });

  let balance = startingBalance;
  let minimumBalance = startingBalance;
  const points = [];

  for (let i = 0; i <= horizonDays; i++) {
    const date = new Date(today);
    date.setDate(date.getDate() + i);
    const key = toLocalDateString(date);
    const day = dailyMap[key] || { inflow: 0, outflow: 0 };
    balance += day.inflow - day.outflow;
    minimumBalance = Math.min(minimumBalance, balance);
    points.push({ date: key, balance, inflow: day.inflow, outflow: day.outflow });
  }

  const safeToSpend = startingBalance + upcomingInflows - upcomingOutflows;
  const safeToSpendPerDay = horizonDays > 0 ? safeToSpend / horizonDays : safeToSpend;

  return {
    horizonDays,
    startingBalance,
    endingBalance: balance,
    minimumBalance,
    upcomingInflows,
    upcomingOutflows,
    safeToSpend,
    safeToSpendPerDay,
    points,
  };
};

const App: React.FC = () => {
  // Track if initial data load has been completed to prevent re-initialization
  const hasInitializedRef = useRef(false);
  const reportRequestIdRef = useRef(0);

  // Initialize service worker for offline support
  useServiceWorker();

  // iOS Install Prompt
  const { shouldShowPrompt, dismissPrompt } = useIOSInstallPrompt();

  const [step, setStep] = useState<number>(2);
  const [isLoading, setIsLoading] = useState(false);
  const loadingTimeoutRef = useRef<number | null>(null);
  const loadingStartedAtRef = useRef<number | null>(null);
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastError, setLastError] = useState<Error | null>(null);
  const [isSharedView, setIsSharedView] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);
  const [showShareWarning, setShowShareWarning] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [pullDistance, setPullDistance] = useState(0);
  const [isPulling, setIsPulling] = useState(false);
  const [pullStartY, setPullStartY] = useState(0);
  const [isScrolled, setIsScrolled] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('theme');
        // Validate that the saved value is exactly 'dark' or 'light'
        if (saved === 'dark' || saved === 'light') return saved;
      } catch (e) {
        // localStorage may be blocked in some contexts (e.g., private browsing)
        console.warn('Unable to access localStorage for theme preference');
      }
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return 'light';
  });

  const [budgets, setBudgets] = useState<YNABBudgetSummary[]>([]);
  const [selectedBudget, setSelectedBudget] = useState<string>('');
  const [accounts, setAccounts] = useState<YNABAccount[]>([]);
  const [selectedAccount, setSelectedAccount] = useState<string>('all');
  const [selectedFlag, setSelectedFlag] = useState<string>('');
  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [activeTab, setActiveTab] = useState<'ana' | 'deneysel' | 'gelecek'>('ana');
  const [showCustomDateInput, setShowCustomDateInput] = useState(false);
  const [selectedDatePreset, setSelectedDatePreset] = useState<string>('thisMonth');

  const resetView = useCallback((message?: string) => {
    reportRequestIdRef.current += 1;
    setBudgets([]);
    setAccounts([]);
    setSelectedBudget('');
    setSelectedAccount('all');
    setReportData(null);
    setActiveTab('ana');
    setIsSharedView(false);
    setError(message || null);
    setLastError(null);
    setStep(2);
  }, []);

  const today = new Date();
  const [startDate, setStartDate] = useState<string>(toLocalDateString(new Date(today.getFullYear(), today.getMonth(), 1)));
  const [endDate, setEndDate] = useState<string>(toLocalDateString(new Date(today.getFullYear(), today.getMonth() + 1, 0)));

  const generateReport = useCallback(async (
    overrideStart?: string, overrideEnd?: string, overrideFlag?: string,
    overrideBudget?: string, overrideAccount?: string, overridePreset?: string
  ) => {
    const requestId = ++reportRequestIdRef.current;
    setIsLoading(true); setError(null);
    const useStart = overrideStart || startDate;
    const useEnd = overrideEnd || endDate;
    const useFlag = overrideFlag !== undefined ? overrideFlag : selectedFlag;
    const useBudget = overrideBudget || selectedBudget;
    const useAccount = overrideAccount || selectedAccount;
    const usePreset = overridePreset || selectedDatePreset;

    if (!useBudget) {
      if (requestId === reportRequestIdRef.current) {
        setError('Bütçe seçimi yapılamadı.');
        setIsLoading(false);
      }
      return;
    }

    try {
      const service = new YNABService();
      const budgetMonth = toBudgetMonth(useEnd);
      const merchantRules = loadMerchantRules();
      const scheduledPromise = service.getScheduledTransactions(useBudget, useAccount, useFlag || null);
      const budgetCategoriesPromise = service.getBudgetCategories(useBudget, budgetMonth);
      const transactionsPromise = service.getTransactions(useBudget, useAccount, useStart, useEnd, useFlag || null);
      let prevTxPromise: Promise<YNABTransaction[]> | null = null;
      let comparisonConfig: ComparisonConfig | undefined;
      let comparisonType: ComparisonConfig['type'] | undefined;

      if (usePreset === 'thisMonth' || usePreset === 'prevMonth') {
        const isPrev = usePreset === 'prevMonth';
        const currStart = new Date(useStart);
        const prevStart = new Date(currStart.getFullYear(), currStart.getMonth() - 1, 1);
        const prevEnd = new Date(currStart.getFullYear(), currStart.getMonth(), 0);
        comparisonType = 'daily';
        comparisonConfig = {
          type: 'daily', title: 'Aylık Kümülatif', subtitle: isPrev ? 'Geçen Ay vs Önceki' : 'Bu Ay vs Geçen Ay',
          currentLabel: isPrev ? 'Geçen Ay' : 'Bu Ay', previousLabel: isPrev ? 'Önceki Ay' : 'Geçen Ay'
        };
        prevTxPromise = service.getTransactions(useBudget, useAccount, toLocalDateString(prevStart), toLocalDateString(prevEnd), useFlag || null);
      } else if (usePreset === 'thisYear') {
        const curr = new Date(useStart);
        const pS = new Date(curr.getFullYear() - 1, 0, 1); const pE = new Date(curr.getFullYear() - 1, 11, 31);
        comparisonType = 'monthly';
        comparisonConfig = { type: 'monthly', title: 'Yıllık Kümülatif', subtitle: 'Bu Yıl vs Geçen Yıl', currentLabel: 'Bu Yıl', previousLabel: 'Geçen Yıl' };
        prevTxPromise = service.getTransactions(useBudget, useAccount, toLocalDateString(pS), toLocalDateString(pE), useFlag || null);
      }

      const historyStart = new Date(useStart);
      historyStart.setMonth(historyStart.getMonth() - 3);
      const historyEnd = new Date(useStart);
      historyEnd.setDate(historyEnd.getDate() - 1);
      const historyPromise = service.getTransactions(useBudget, useAccount, toLocalDateString(historyStart), toLocalDateString(historyEnd), useFlag || null);

      const rawTransactions = await transactionsPromise;
      const transactions = applyMerchantRules(rawTransactions, merchantRules);
      if (requestId !== reportRequestIdRef.current) return;

      const prevTransactionsRaw = prevTxPromise ? await prevTxPromise : [];
      const prevTransactionsTrend = applyMerchantRules(prevTransactionsRaw, merchantRules);
      if (requestId !== reportRequestIdRef.current) return;

      let comparisonData: ComparisonDataPoint[] = [];
      if (comparisonType === 'daily') {
        const daily: Record<number, number> = {}; const prevD: Record<number, number> = {};
        transactions.forEach(t => { if (t.category_name !== 'Split') daily[new Date(t.date).getDate()] = (daily[new Date(t.date).getDate()] || 0) + (-t.amount / 1000); });
        prevTransactionsTrend.forEach(t => { if (t.category_name !== 'Split') prevD[new Date(t.date).getDate()] = (prevD[new Date(t.date).getDate()] || 0) + (-t.amount / 1000); });
        let rC = 0; let rP = 0;
        for (let i = 1; i <= 31; i++) { rC += (daily[i] || 0); rP += (prevD[i] || 0); comparisonData.push({ index: i, label: `${i}`, current: rC, previous: rP }); }
      } else if (comparisonType === 'monthly') {
        const monthly: Record<number, number> = {}; const prevM: Record<number, number> = {};
        transactions.forEach(t => { if (t.category_name !== 'Split') monthly[new Date(t.date).getMonth()] = (monthly[new Date(t.date).getMonth()] || 0) + (-t.amount / 1000); });
        prevTransactionsTrend.forEach(t => { if (t.category_name !== 'Split') prevM[new Date(t.date).getMonth()] = (prevM[new Date(t.date).getMonth()] || 0) + (-t.amount / 1000); });
        let rC = 0; let rP = 0;
        for (let i = 0; i < 12; i++) { rC += (monthly[i] || 0); rP += (prevM[i] || 0); comparisonData.push({ index: i, label: MONTH_NAMES[i], current: rC, previous: rP }); }
      }

      let totalIncome = 0; let totalExpense = 0; let historicalMonthlyAverage = 0;
      let recurringItems: any[] = []; let potentialDuplicates: any[] = [];
      let histTx: YNABTransaction[] = [];
      try {
        const histRaw = await historyPromise;
        histTx = applyMerchantRules(histRaw, merchantRules);
        let histExp = 0;
        histTx.forEach(t => { if (t.amount < 0 && !t.transfer_account_id) histExp += (-t.amount / 1000); });
        historicalMonthlyAverage = histExp / 3;
        const all = [...histTx, ...transactions].filter(t => t.amount < 0 && !t.transfer_account_id && t.category_name !== 'Split');
        const pG: Record<string, number[]> = {}; const pD: Record<string, string[]> = {};
        all.forEach(t => { if (!t.payee_name) return; if (!pG[t.payee_name]) pG[t.payee_name] = []; if (!pD[t.payee_name]) pD[t.payee_name] = []; pG[t.payee_name].push(Math.abs(t.amount / 1000)); pD[t.payee_name].push(t.date); });
        Object.entries(pG).forEach(([p, ams]) => {
          if (ams.length >= 3) {
            const avg = ams.reduce((a, b) => a + b, 0) / ams.length;
            const variance = ams.reduce((a, b) => a + Math.pow(b - avg, 2), 0) / ams.length;
            if (Math.sqrt(variance) < (avg * 0.15) && avg > 100) recurringItems.push({ payee: p, averageAmount: avg, count: ams.length, lastDate: pD[p].sort().reverse()[0] });
          }
        });
      } catch (e) { console.warn(e); }

      const seen: Record<string, number> = {};
      transactions.forEach(t => { if (t.amount >= 0 || t.category_name === 'Split') return; const k = `${t.payee_name}|${t.amount}|${t.date}`; if (seen[k]) potentialDuplicates.push({ payee: t.payee_name || 'Bilinmeyen', amount: Math.abs(t.amount / 1000), date: t.date }); seen[k] = (seen[k] || 0) + 1; });

      const dayOfWeekStats = Array(7).fill(0);
      const dayOfWeekCounts = Array(7).fill(0);
      const trackDayOfWeek = (dateString: string | undefined, amount: number) => {
        if (!dateString) return;
        const parts = dateString.split('-').map(Number);
        if (parts.length !== 3 || parts.some((p) => Number.isNaN(p))) return;
        const d = new Date(parts[0], parts[1] - 1, parts[2]);
        if (Number.isNaN(d.getTime())) return;
        const dayIndex = d.getDay();
        dayOfWeekStats[dayIndex] += amount;
        dayOfWeekCounts[dayIndex] += 1;
      };

      const categoryMap: Record<string, CategorySpending> = {};
      const process = (t: YNABTransaction, amt: number, cId: string, cName: string) => {
        if (amt > 0) totalExpense += amt; else totalIncome += Math.abs(amt);
        if (!categoryMap[cId]) categoryMap[cId] = { categoryId: cId, categoryName: cName, totalAmount: 0, transactions: [], color: '' };
        categoryMap[cId].totalAmount += amt; categoryMap[cId].transactions.push(t);
        trackDayOfWeek(t.date, amt);
      };
      transactions.forEach(t => {
        if (t.category_name === 'Split' && t.subtransactions) {
          t.subtransactions.forEach(st => { if (!st.deleted) process({ ...t, id: st.id, amount: st.amount, payee_name: st.payee_name || t.payee_name, category_id: st.category_id, category_name: st.category_name || 'Kategorisiz' }, -st.amount / 1000, st.category_id || 'uncategorized', st.category_name || 'Kategorisiz'); });
        } else { process(t, -t.amount / 1000, t.category_id || 'uncategorized', t.category_name || 'Kategorisiz'); }
      });

      const prevMap: Record<string, number> = {};
      prevTransactionsTrend.forEach(t => { if (t.category_name !== 'Split') { const r = -t.amount / 1000; if (r > 0) prevMap[t.category_name || 'Kategorisiz'] = (prevMap[t.category_name || 'Kategorisiz'] || 0) + r; } });
      const trends: Record<string, any> = {};
      Object.values(categoryMap).forEach(c => { const p = prevMap[c.categoryName] || 0; trends[c.categoryName] = { previousAmount: p, changePercentage: p > 0 ? ((c.totalAmount - p) / p) * 100 : (c.totalAmount > 0 ? 100 : 0) }; });

      const selectedAccounts = useAccount === 'all'
        ? accounts
        : accounts.filter(account => account.id === useAccount);
      const accountSnapshots = selectedAccounts.map(account => ({
        id: account.id,
        name: account.name,
        type: account.type,
        balance: account.balance / 1000,
        clearedBalance: account.cleared_balance / 1000,
        unclearedBalance: account.uncleared_balance / 1000,
        onBudget: account.on_budget
      }));
      const netWorthTotal = accountSnapshots.reduce((sum, account) => sum + account.balance, 0);
      const netWorthCash = accountSnapshots.filter(account => account.balance > 0)
        .reduce((sum, account) => sum + account.balance, 0);
      const netWorthDebt = Math.abs(accountSnapshots.filter(account => account.balance < 0)
        .reduce((sum, account) => sum + account.balance, 0));
      const netWorth: NetWorthSnapshot | undefined = accountSnapshots.length > 0
        ? { total: netWorthTotal, cash: netWorthCash, debt: netWorthDebt, accounts: accountSnapshots }
        : undefined;

      let budgetOverview: BudgetOverview | undefined;
      try {
        const budgetCategories: YNABBudgetCategory[] = await budgetCategoriesPromise;
        if (requestId !== reportRequestIdRef.current) return;
        const filtered = budgetCategories.filter(c => !c.hidden && !c.deleted)
          .filter(c => !['Internal Master Category', 'Credit Card Payments'].includes(c.category_group_name));
        const budgetCategoriesSummary: BudgetCategorySummary[] = filtered.map(c => ({
          id: c.id,
          name: c.name,
          groupName: c.category_group_name,
          budgeted: c.budgeted / 1000,
          activity: c.activity / 1000,
          balance: c.balance / 1000
        }));
        budgetOverview = {
          month: budgetMonth,
          totalBudgeted: budgetCategoriesSummary.reduce((sum, c) => sum + c.budgeted, 0),
          totalActivity: budgetCategoriesSummary.reduce((sum, c) => sum + c.activity, 0),
          totalBalance: budgetCategoriesSummary.reduce((sum, c) => sum + c.balance, 0),
          categories: budgetCategoriesSummary
        };
      } catch (err) {
        console.warn('[Budget] Unable to load budget categories', err);
      }

      let cashFlowForecast: CashFlowForecast | undefined;
      let upcomingScheduled: ExpandedScheduledTransaction[] | undefined;
      try {
        const scheduled = await scheduledPromise;
        if (requestId !== reportRequestIdRef.current) return;
        const monthsAhead = Math.max(2, Math.ceil(SAFE_TO_SPEND_DAYS / 30) + 1);
        const expanded = service.expandScheduledTransactions(scheduled, monthsAhead);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const horizon = new Date(today);
        horizon.setDate(horizon.getDate() + SAFE_TO_SPEND_DAYS);
        upcomingScheduled = expanded
          .filter(tx => {
            const date = new Date(tx.date);
            if (Number.isNaN(date.getTime())) return false;
            return date >= today && date <= horizon;
          })
          .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
          .slice(0, 20);
        const startingBalance = accountSnapshots.reduce((sum, account) => sum + account.balance, 0);
        cashFlowForecast = buildCashFlowForecast(startingBalance, expanded, SAFE_TO_SPEND_DAYS);
      } catch (err) {
        console.warn('[CashFlow] Unable to load scheduled transactions', err);
      }

      if (requestId !== reportRequestIdRef.current) return;

      setReportData({
        totalSpent: Object.values(categoryMap).reduce((s, c) => s + c.totalAmount, 0),
        startDate: useStart, endDate: useEnd, categories: Object.values(categoryMap).sort((a, b) => b.totalAmount - a.totalAmount),
        comparisonData: comparisonData.length > 0 ? comparisonData : undefined, comparisonConfig, comparisonType: comparisonConfig?.type || 'daily',
        dayOfWeekStats, dayOfWeekCounts,
        totalIncome, totalExpense, historicalMonthlyAverage, categoryTrends: trends, recurringItems, potentialDuplicates,
        cashFlowStats: { income: totalIncome, expense: totalExpense, net: totalIncome - totalExpense, savingsRate: totalIncome > 0 ? ((totalIncome - totalExpense) / totalIncome) * 100 : 0 },
        cashFlowForecast,
        budgetOverview,
        netWorth,
        upcomingScheduled,
        currencySymbol: getCurrencySymbol(),
        currencyCode: getCurrencyCode()
      });
      if (requestId === reportRequestIdRef.current) {
        setStep(3); setShowCustomDateInput(false);
      }
    } catch (err: any) {
      if (requestId !== reportRequestIdRef.current) return;
      setError(err.message || 'Hata oluştu.');
      setLastError(err instanceof Error ? err : new Error(err.message || 'Hata oluştu.'));
    } finally {
      if (requestId === reportRequestIdRef.current) {
        setIsLoading(false);
      }
    }
  }, [accounts, startDate, endDate, selectedFlag, selectedBudget, selectedAccount, selectedDatePreset]);

  const loadInitialData = useCallback(async () => {
    setIsLoading(true);
    let shouldClearLoading = true;
    try {
      const service = new YNABService();
      const bds = await service.getBudgets();
      setBudgets(bds);
      if (bds.length > 0) {
        const tr = bds.find(b => b.name.includes('TR')) || bds[0];
        setSelectedBudget(tr.id);
        // Set currency based on the selected budget
        if (tr.currency_format) {
          const code = tr.currency_format.iso_code;
          const symbol = tr.currency_format.currency_symbol || CURRENCY_SYMBOLS[code] || code;
          setCurrency(symbol, code);
        }
        const accs = await service.getAccounts(tr.id);
        setAccounts(accs);
        const target = accs.find(a => a.name.toLowerCase().includes('bonus'))?.id || accs[0]?.id || 'all';
        setSelectedAccount(target);
        setStep(2);
        shouldClearLoading = false;
        await generateReport(startDate, endDate, selectedFlag, tr.id, target);
      } else { resetView('Bütçe bulunamadı.'); }
    } catch (err: any) {
      setError(err.message || 'Bağlantı hatası.');
      setLastError(err instanceof Error ? err : new Error(err.message || 'Bağlantı hatası.'));
      setStep(2);
    } finally {
      if (shouldClearLoading) {
        setIsLoading(false);
      }
    }
  }, [endDate, generateReport, selectedFlag, startDate, resetView]);

  useEffect(() => {
    // Prevent re-initialization when dependencies change (e.g., when selecting a different budget)
    if (hasInitializedRef.current) {
      return;
    }

    const shared = new URLSearchParams(window.location.search).get('data') || window.location.hash.split('data=')[1];
    if (shared) {
      const data = decompressData(shared);
      if (data) {
        if (data.currencySymbol || data.currencyCode) {
          const code = data.currencyCode || 'TRY';
          const symbol = data.currencySymbol || CURRENCY_SYMBOLS[code] || code;
          setCurrency(symbol, code);
        }
        setReportData(data); setIsSharedView(true); setStep(3);
      }
      else setError('Link hatalı.');
      setIsBootstrapping(false);
      hasInitializedRef.current = true;
    } else {
      const initialize = async () => {
        await loadInitialData();
        setIsBootstrapping(false);
        hasInitializedRef.current = true;
      };
      initialize();
    }
  }, [loadInitialData]);

  // Scroll detection - separate useEffect to ensure it always runs
  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.dataset.theme = theme;
    try {
      localStorage.setItem('theme', theme);
    } catch (e) {
      // localStorage may be blocked in some contexts
      console.warn('Unable to save theme preference to localStorage');
    }
  }, [theme]);

  useEffect(() => {
    if (!isLoading) {
      if (loadingTimeoutRef.current) {
        clearTimeout(loadingTimeoutRef.current);
        loadingTimeoutRef.current = null;
      }
      loadingStartedAtRef.current = null;
      return;
    }

    loadingStartedAtRef.current = performance.now();
    loadingTimeoutRef.current = window.setTimeout(() => {
      resetView(LOADING_TIMEOUT_MESSAGE);
      setLastError(new TimeoutError(LOADING_TIMEOUT_MESSAGE));
      setIsLoading(false);
    }, LOADING_TIMEOUT_MS);

    return () => {
      if (loadingTimeoutRef.current) {
        clearTimeout(loadingTimeoutRef.current);
        loadingTimeoutRef.current = null;
      }
    };
  }, [isLoading, resetView]);

  // Fallback guard for iOS/Safari timer throttling that can stall the loading spinner
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden && isLoading && loadingStartedAtRef.current) {
        const elapsed = performance.now() - loadingStartedAtRef.current;
        if (elapsed >= LOADING_TIMEOUT_MS) {
          resetView(LOADING_TIMEOUT_MESSAGE);
          setLastError(new TimeoutError(LOADING_TIMEOUT_MESSAGE));
          setIsLoading(false);
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [isLoading, resetView]);

  const handleDatePreset = (preset: any) => {
    if (preset === 'custom') { setShowCustomDateInput(!showCustomDateInput); return; }
    const now = new Date(); let s = ''; let e = toLocalDateString(now);
    if (preset === 'thisMonth') { s = toLocalDateString(new Date(now.getFullYear(), now.getMonth(), 1)); e = toLocalDateString(new Date(now.getFullYear(), now.getMonth() + 1, 0)); }
    else if (preset === 'prevMonth') { s = toLocalDateString(new Date(now.getFullYear(), now.getMonth() - 1, 1)); e = toLocalDateString(new Date(now.getFullYear(), now.getMonth(), 0)); }
    else if (preset === 'thisYear') { s = toLocalDateString(new Date(now.getFullYear(), 0, 1)); }
    else if (preset === 'lastYear') { s = toLocalDateString(new Date(now.getFullYear() - 1, now.getMonth(), now.getDate())); }
    setStartDate(s); setEndDate(e); setSelectedDatePreset(preset);
    generateReport(s, e, undefined, undefined, undefined, preset);
  };

  const performShare = async () => {
    if (!reportData) return;
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${window.location.pathname}?data=${compressData(reportData)}`);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    } catch (e) {
      console.error('Failed to copy share link:', e);
    }
  };

  // Retry handler for error recovery
  const handleRetry = useCallback(() => {
    setError(null);
    setLastError(null);
    if (step === 2 && !reportData) {
      loadInitialData();
    } else if (step === 3 || reportData) {
      generateReport();
    }
  }, [step, reportData, generateReport, loadInitialData]);

  return (
    isBootstrapping ? (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F5F7] dark:bg-black">
        <div className="text-center space-y-3">
          <Loader />
          <p className="text-sm font-bold text-gray-500">Veriler hazırlanıyor...</p>
        </div>
      </div>
    ) : <div className="min-h-screen font-sans">
      {/* Offline Status Banner */}
      <OfflineBanner onRetry={() => generateReport()} />

      {/* Share Warning Modal */}
      <ShareWarningModal
        isOpen={showShareWarning}
        onClose={() => setShowShareWarning(false)}
        onConfirm={performShare}
      />

      {/* iOS Install Prompt */}
      {shouldShowPrompt && (
        <IOSInstallPrompt
          onDismiss={() => dismissPrompt(false)}
          onPermanentDismiss={() => dismissPrompt(true)}
        />
      )}

      {/* Show RetryableError for API errors */}
      {lastError && !isLoading && (
        <div className="min-h-screen flex items-center justify-center bg-[#F5F5F7] dark:bg-black">
          <RetryableError
            error={lastError}
            onRetry={handleRetry}
            onAuthReset={resetView}
            isRetrying={isLoading}
          />
        </div>
      )}

      {step === 2 && !lastError && <ReportConfig selectedBudget={selectedBudget} onBudgetChange={async id => {
        try {
          setSelectedBudget(id);
          const budget = budgets.find((b: YNABBudgetSummary) => b.id === id);
          if (budget?.currency_format) {
            const code = budget.currency_format.iso_code;
            const symbol = budget.currency_format.currency_symbol || CURRENCY_SYMBOLS[code] || code;
            setCurrency(symbol, code);
          } else {
            setCurrency('₺', 'TRY');
          }
          const accounts = await new YNABService().getAccounts(id);
          setAccounts(accounts);
          const firstAccount = accounts[0]?.id || 'all';
          setSelectedAccount(firstAccount);

          // Auto-generate report with new budget if we already have a report
          if (reportData) {
            await generateReport(startDate, endDate, selectedFlag, id, firstAccount);
          }
        } catch (err: any) {
          console.error('Failed to load accounts:', err);
          setError('Hesaplar yüklenemedi. Lütfen tekrar deneyin.');
        }
      }} budgets={budgets} selectedAccount={selectedAccount} onAccountChange={setSelectedAccount} accounts={accounts} selectedFlag={selectedFlag} onFlagChange={setSelectedFlag} flags={FLAGS} onGenerate={() => generateReport()} isLoading={isLoading} error={error} />}
      {step === 3 && !lastError && <ReportView
        reportData={reportData} isLoading={isLoading} error={error} isSharedView={isSharedView} copySuccess={copySuccess}
        handleShare={() => { if (!reportData) return; setShowShareWarning(true); }}
        handleDownload={() => reportData && downloadHtmlFile(`harcama-${reportData.endDate}.html`, generateStandaloneHtml(reportData))}
        handleRefresh={async () => { if (isRefreshing || isLoading || isSharedView) return; setIsRefreshing(true); await generateReport(); setIsRefreshing(false); }}
        isRefreshing={isRefreshing} pullDistance={pullDistance} handleTouchStart={e => { if (!isSharedView && window.scrollY <= 5) { setPullStartY(e.touches[0].clientY); setIsPulling(true); } }}
        handleTouchMove={e => { if (isPulling && !isRefreshing && window.scrollY <= 5) { const dy = e.touches[0].clientY - pullStartY; if (dy > 0) setPullDistance(Math.min(Math.pow(dy, 0.8), 100)); } }}
        handleTouchEnd={async () => { if (!isPulling) return; setIsPulling(false); if (pullDistance > 60) { setIsRefreshing(true); await generateReport(); setIsRefreshing(false); } setPullDistance(0); }}
        isScrolled={isScrolled} setStep={setStep} selectedFlag={selectedFlag} handleFlagChange={f => { setSelectedFlag(f); generateReport(startDate, endDate, f); }}
        activeTab={activeTab} setActiveTab={setActiveTab} selectedDatePreset={selectedDatePreset} handleDatePreset={handleDatePreset}
        showCustomDateInput={showCustomDateInput} startDate={startDate} endDate={endDate} setStartDate={setStartDate} setEndDate={setEndDate}
        onGenerateReport={() => generateReport()} toggleTheme={() => setTheme(t => t === 'dark' ? 'light' : 'dark')} theme={theme}
        selectedBudget={selectedBudget} selectedAccount={selectedAccount} FLAGS={FLAGS}
        onRulesChanged={() => generateReport()}
      />}
    </div>
  );
};
export default App;
