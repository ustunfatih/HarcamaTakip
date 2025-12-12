import React, { useState, useEffect } from 'react';
import { YNABService } from './services/ynabService';
import { YNABBudgetSummary, YNABAccount, ReportData, CategorySpending, YNABTransaction, ComparisonDataPoint, ComparisonConfig, BudgetMonthSummary } from './types';
import { CategoryCard } from './components/CategoryCard';
import { PieChartSection } from './components/PieChartSection';
import { MonthComparisonChart } from './components/MonthComparisonChart';
import { QuickStatsCards } from './components/QuickStatsCards';
import { ExperimentalCharts } from './components/ExperimentalCharts';
import { DashboardCustomization, DashboardSettings, DEFAULT_SETTINGS } from './components/DashboardCustomization';
import { TransactionModal } from './components/TransactionModal';
import { SpendingAlerts } from './components/SpendingAlerts';
import { AnimatedCounter } from './components/AnimatedCounter';
import { RadialBudgetGauge } from './components/RadialBudgetGauge';
import { DayOfWeekChart } from './components/DayOfWeekChart';
import { CollapsibleSection } from './components/CollapsibleSection';
import { formatCurrency, formatDateRange, decompressData } from './utils';
import { Loader2, Wallet, Key, AlertCircle, CalendarDays, CalendarRange, History, SlidersHorizontal, Sun, Moon, ArrowLeft, CalendarMinus, BarChart3, FlaskConical, Settings, ChevronLeft, TrendingUp, PieChart, LayoutGrid, Gauge, Calendar, Bell, Zap } from 'lucide-react';

/**
 * iOS Design System Implementation
 * Following Apple HIG, Liquid Glass principles, and Laws of UX
 *
 * Key principles applied:
 * - Fitts's Law: 44pt minimum touch targets
 * - Hick's Law: Limited choices, progressive disclosure
 * - Miller's Law: Chunked content (5-7 items)
 * - Gestalt: Proper grouping with proximity and similarity
 * - Doherty Threshold: Optimistic UI, skeleton loading
 */

const TOKEN_STORAGE_KEY = 'ynabAccessToken';

const getStoredToken = () => {
  if (typeof window !== 'undefined') {
    return localStorage.getItem(TOKEN_STORAGE_KEY) || '';
  }
  return '';
};

// iOS Color System
const iOS = {
  colors: {
    primary: '#007AFF',
    purple: '#5856D6',
    green: '#34C759',
    orange: '#FF9500',
    red: '#FF3B30',
  }
};

// Flags with iOS-style design (Hick's Law: 4 options is optimal)
const FLAGS = [
  {
    value: '',
    label: 'Tümü',
    activeClass: 'bg-[#1D1D1F] text-white shadow-lg ring-0 dark:bg-white dark:text-[#1D1D1F]',
    inactiveClass: 'bg-white/60 text-[#6E6E73] hover:bg-white/80 border border-black/5 dark:bg-white/10 dark:text-white/60 dark:border-white/10 dark:hover:bg-white/15'
  },
  {
    value: 'orange',
    label: 'Barış Sinan',
    activeClass: 'bg-[#FF9500] text-white shadow-lg shadow-[#FF9500]/25 ring-0',
    inactiveClass: 'bg-[#FF9500]/10 text-[#FF9500] hover:bg-[#FF9500]/15 dark:bg-[#FF9500]/15 dark:text-[#FF9500]'
  },
  {
    value: 'purple',
    label: 'Şengül',
    activeClass: 'bg-[#5856D6] text-white shadow-lg shadow-[#5856D6]/25 ring-0',
    inactiveClass: 'bg-[#5856D6]/10 text-[#5856D6] hover:bg-[#5856D6]/15 dark:bg-[#5856D6]/15 dark:text-[#5856D6]'
  },
  {
    value: 'fatih',
    label: 'Fatih',
    activeClass: 'bg-[#007AFF] text-white shadow-lg shadow-[#007AFF]/25 ring-0',
    inactiveClass: 'bg-[#007AFF]/10 text-[#007AFF] hover:bg-[#007AFF]/15 dark:bg-[#007AFF]/15 dark:text-[#007AFF]'
  },
];

// Category gradients - softer, more iOS-like
const RICH_GRADIENTS = [
    'bg-gradient-to-br from-[#007AFF] to-[#5856D6] shadow-[#007AFF]/20',
    'bg-gradient-to-br from-[#FF9500] to-[#FF3B30] shadow-[#FF9500]/20',
    'bg-gradient-to-br from-[#34C759] to-[#30D158] shadow-[#34C759]/20',
    'bg-gradient-to-br from-[#5856D6] to-[#AF52DE] shadow-[#5856D6]/20',
    'bg-gradient-to-br from-[#636366] to-[#48484A] shadow-black/10',
    'bg-gradient-to-br from-[#5AC8FA] to-[#007AFF] shadow-[#5AC8FA]/20',
    'bg-gradient-to-br from-[#FFCC00] to-[#FF9500] shadow-[#FFCC00]/20',
    'bg-gradient-to-br from-[#AF52DE] to-[#5856D6] shadow-[#AF52DE]/20',
];

const MONTH_NAMES = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];

type Theme = 'light' | 'dark';

// Skeleton Component for Loading State (Doherty Threshold - perceived performance)
const SkeletonReport = () => (
  <div className="w-full max-w-[480px] lg:max-w-4xl xl:max-w-5xl 2xl:max-w-6xl mt-6 px-4 sm:px-0 mx-auto">
    {/* Shimmer animation for skeleton loading */}
    <style>{`
      @keyframes shimmer {
        0% { background-position: -200% 0; }
        100% { background-position: 200% 0; }
      }
      .skeleton-shimmer {
        background: linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.4) 50%, transparent 100%);
        background-size: 200% 100%;
        animation: shimmer 1.5s infinite;
      }
      .dark .skeleton-shimmer {
        background: linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.1) 50%, transparent 100%);
        background-size: 200% 100%;
      }
    `}</style>

    {/* Summary Cards - 16pt spacing */}
    <div className="grid grid-cols-2 gap-4 mb-6">
      <div className="h-28 bg-[#F5F5F7] dark:bg-[#1C1C1E] rounded-xl overflow-hidden relative">
        <div className="absolute inset-0 skeleton-shimmer"></div>
      </div>
      <div className="h-28 bg-[#F5F5F7] dark:bg-[#1C1C1E] rounded-xl overflow-hidden relative">
        <div className="absolute inset-0 skeleton-shimmer"></div>
      </div>
    </div>

    {/* Chart Area */}
    <div className="h-56 bg-[#F5F5F7] dark:bg-[#1C1C1E] rounded-xl mb-6 overflow-hidden relative">
      <div className="absolute inset-0 skeleton-shimmer"></div>
    </div>

    {/* Pie Chart */}
    <div className="h-64 bg-[#F5F5F7] dark:bg-[#1C1C1E] rounded-xl mb-6 flex items-center justify-center overflow-hidden relative">
      <div className="absolute inset-0 skeleton-shimmer"></div>
      <div className="w-36 h-36 rounded-full border-8 border-white/20 dark:border-white/5 relative z-10"></div>
    </div>

    {/* Category Cards - 16pt spacing between cards */}
    <div className="space-y-4">
      {[1, 2, 3].map(i => (
        <div key={i} className="h-24 bg-[#F5F5F7] dark:bg-[#1C1C1E] rounded-xl overflow-hidden relative">
          <div className="absolute inset-0 skeleton-shimmer"></div>
        </div>
      ))}
    </div>
  </div>
);

const App: React.FC = () => {
  // Setup State
  const [token, setToken] = useState<string>(() => getStoredToken());
  const [hasStoredToken, setHasStoredToken] = useState<boolean>(() => !!getStoredToken());
  const [step, setStep] = useState<number>(1);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSharedView, setIsSharedView] = useState(false);

  // Theme State
  const [theme, setTheme] = useState<Theme>(() => {
    if (typeof window !== 'undefined') {
        const saved = localStorage.getItem('theme') as Theme;
        // Fallback to system preference if nothing saved or 'system' was previously saved
        if (saved === 'dark' || saved === 'light') return saved;
        return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return 'light';
  });

  // Apply Theme Effect
  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') {
        root.classList.add('dark');
    } else {
        root.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
      setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
  };

  const getThemeIcon = () => {
      if (theme === 'dark') return <Moon className="w-5 h-5" />;
      return <Sun className="w-5 h-5" />;
  };

  const persistToken = (value: string) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem(TOKEN_STORAGE_KEY, value);
      setHasStoredToken(true);
    }
  };

  const clearStoredToken = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
    setHasStoredToken(false);
    setToken('');
  };

  // YNAB Data State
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
  const [activeTab, setActiveTab] = useState<'main' | 'experimental'>('main');

  // Dashboard customization state
  const [showCustomization, setShowCustomization] = useState(false);
  const [dashboardSettings, setDashboardSettings] = useState<DashboardSettings>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('dashboardSettings');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {
          return DEFAULT_SETTINGS;
        }
      }
    }
    return DEFAULT_SETTINGS;
  });

  // Transaction modal state
  const [modalData, setModalData] = useState<{
    isOpen: boolean;
    title: string;
    subtitle?: string;
    transactions: YNABTransaction[];
    category?: CategorySpending;
    type: 'category' | 'merchant' | 'day' | 'general';
  }>({
    isOpen: false,
    title: '',
    transactions: [],
    type: 'general',
  });

  // Save dashboard settings to localStorage
  useEffect(() => {
    localStorage.setItem('dashboardSettings', JSON.stringify(dashboardSettings));
  }, [dashboardSettings]);

  useEffect(() => {
    const getSharedData = () => {
        const params = new URLSearchParams(window.location.search);
        if (params.get('data')) return params.get('data');
        if (window.location.hash.includes('data=')) {
            return window.location.hash.split('data=')[1];
        }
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
        setError('Paylaşılan link hatalı veya bozuk.');
      }
      setIsLoading(false);
    }
  }, []);

  const fetchAccounts = async (service: YNABService, budgetId: string) => {
    try {
      const accs = await service.getAccounts(budgetId);
      setAccounts(accs);
      return accs;
    } catch (e) {
      console.error(e);
      return [];
    }
  };

  const generateReport = async (
    overrideStart?: string, 
    overrideEnd?: string, 
    overrideFlag?: string,
    overrideBudget?: string,
    overrideAccount?: string,
    overridePreset?: string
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

    if (!useBudget) {
        setError('Bütçe seçimi yapılamadı.');
        setIsLoading(false);
        return;
    }

    try {
      const service = new YNABService(token);
      
      const transactions = await service.getTransactions(
          useBudget,
          useAccount,
          useStart,
          useEnd,
          useFlag || null
      );

      let budgetMonth: BudgetMonthSummary | undefined;
      try {
        const budgetMonthStart = new Date(useStart);
        budgetMonthStart.setDate(1);
        const budgetMonthKey = toLocalDateString(budgetMonthStart);
        const budgetData = await service.getBudgetMonth(useBudget, budgetMonthKey);
        if (budgetData) {
          budgetMonth = budgetData;
        }
      } catch (budgetError) {
        console.warn('Bütçe verisi alınamadı', budgetError);
      }

      let comparisonData: ComparisonDataPoint[] = [];
      let comparisonConfig: ComparisonConfig | undefined = undefined;

      // --- Comparison Logic ---
      if (usePreset === 'thisMonth' || usePreset === 'prevMonth') {
         const isPrevMonth = usePreset === 'prevMonth';
         
         const currStart = new Date(useStart);
         
         // If "This Month": Compare with Last Month
         // If "Prev Month": Compare with Month Before Last
         const prevStart = new Date(currStart.getFullYear(), currStart.getMonth() - 1, 1);
         const prevEnd = new Date(currStart.getFullYear(), currStart.getMonth(), 0);
         
         comparisonConfig = {
            type: 'daily',
            title: 'Aylık Kümülatif Karşılaştırma',
            subtitle: isPrevMonth ? 'Geçen Ay vs Önceki Ay' : 'Bu Ay vs Geçen Ay',
            currentLabel: isPrevMonth ? 'Geçen Ay' : 'Bu Ay',
            previousLabel: isPrevMonth ? 'Önceki Ay' : 'Geçen Ay'
         };

         const prevTransactions = await service.getTransactions(
            useBudget,
            useAccount,
            toLocalDateString(prevStart),
            toLocalDateString(prevEnd),
            useFlag || null
         );

         const dailySpending: Record<number, number> = {};
         const prevSpending: Record<number, number> = {};
         
         transactions.forEach(t => {
            if (t.category_name === 'Split') return;
            const d = new Date(t.date).getDate();
            const amt = -t.amount / 1000;
            dailySpending[d] = (dailySpending[d] || 0) + amt;
         });

         prevTransactions.forEach(t => {
            if (t.category_name === 'Split') return;
            const d = new Date(t.date).getDate();
            const amt = -t.amount / 1000;
            prevSpending[d] = (prevSpending[d] || 0) + amt;
         });

         let runningCurr = 0;
         let runningPrev = 0;
         
         for (let i = 1; i <= 31; i++) {
             runningCurr += (dailySpending[i] || 0);
             runningPrev += (prevSpending[i] || 0);
             
             comparisonData.push({
                 index: i,
                 label: `${i}. Gün`,
                 current: runningCurr,
                 previous: runningPrev
             });
         }
      } 
      else if (usePreset === 'thisYear') {
          const currDate = new Date(useStart);
          const currentYear = currDate.getFullYear();

          const prevStart = new Date(currentYear - 1, 0, 1);
          const prevEnd = new Date(currentYear - 1, 11, 31);
          
          comparisonConfig = {
            type: 'monthly',
            title: 'Yıllık Kümülatif Karşılaştırma',
            subtitle: 'Bu Yıl vs Geçen Yıl',
            currentLabel: 'Bu Yıl',
            previousLabel: 'Geçen Yıl'
          };

          const prevTransactions = await service.getTransactions(
              useBudget,
              useAccount,
              toLocalDateString(prevStart),
              toLocalDateString(prevEnd),
              useFlag || null
          );

          const monthlySpending: Record<number, number> = {};
          const prevMonthlySpending: Record<number, number> = {};

          transactions.forEach(t => {
              if (t.category_name === 'Split') return;
              const m = new Date(t.date).getMonth();
              const amt = -t.amount / 1000;
              monthlySpending[m] = (monthlySpending[m] || 0) + amt;
          });

          prevTransactions.forEach(t => {
              if (t.category_name === 'Split') return;
              const m = new Date(t.date).getMonth();
              const amt = -t.amount / 1000;
              prevMonthlySpending[m] = (prevMonthlySpending[m] || 0) + amt;
          });

          let runningCurr = 0;
          let runningPrev = 0;

          for (let i = 0; i < 12; i++) {
              runningCurr += (monthlySpending[i] || 0);
              runningPrev += (prevMonthlySpending[i] || 0);

              comparisonData.push({
                  index: i,
                  label: MONTH_NAMES[i],
                  current: runningCurr,
                  previous: runningPrev
              });
          }
      }

      const categoryMap: { [key: string]: CategorySpending } = {};
      let totalSpent = 0;

      transactions.forEach(t => {
        const catName = t.category_name || 'Kategorisiz';
        if (catName === 'Split') return;

        const realAmount = -t.amount / 1000; 
        totalSpent += realAmount;
        
        const catId = t.category_id || 'uncategorized';

        if (!categoryMap[catId]) {
          categoryMap[catId] = {
            categoryId: catId,
            categoryName: catName,
            totalAmount: 0,
            transactions: [],
            color: ''
          };
        }

        categoryMap[catId].totalAmount += realAmount;
        categoryMap[catId].transactions.push(t);
      });

      const sortedCategories = Object.values(categoryMap).sort((a, b) => b.totalAmount - a.totalAmount);
      
      setReportData({
        totalSpent,
        startDate: useStart,
        endDate: useEnd,
        categories: sortedCategories,
        comparisonData: comparisonData.length > 0 ? comparisonData : undefined,
        comparisonConfig: comparisonConfig,
        comparisonType: comparisonConfig?.type || 'daily',
        budgetMonth,
      });
      
      setStep(3);
      setShowCustomDateInput(false);
    } catch (err: any) {
      setError(err.message || 'Rapor oluşturulurken bir hata oluştu.');
    } finally {
      setIsLoading(false);
    }
  };

  const loadInitialData = async (apiToken: string) => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('data') || window.location.hash.includes('data=')) return;

    const sanitizedToken = apiToken.trim();
    setToken(sanitizedToken);
    persistToken(sanitizedToken);

    setIsLoading(true);
    setError(null);
    try {
      const service = new YNABService(sanitizedToken);
      const budgetsData = await service.getBudgets();
      setBudgets(budgetsData);

      setStep(2);

      if (budgetsData.length > 0) {
        const trBudget = budgetsData.find(b => b.name.includes('TR')) || budgetsData[0];
        setSelectedBudget(trBudget.id);
        
        const accs = await fetchAccounts(service, trBudget.id);
        
        const bonusAccount = accs.find(a => a.name.toLowerCase().includes('bonus'));
        const targetAccountId = bonusAccount ? bonusAccount.id : (accs.length > 0 ? accs[0].id : 'all');
        setSelectedAccount(targetAccountId);

        await generateReport(startDate, endDate, selectedFlag, trBudget.id, targetAccountId);
        
      } else {
         setError('Hesabınızda tanımlı bütçe bulunamadı.');
         setStep(1);
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Bağlantı hatası. Token geçerli mi?');
      setStep(1);
      if (err?.message?.includes('Yetkisiz')) {
        clearStoredToken();
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleTokenSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const sanitizedToken = token.trim();
    if (!sanitizedToken) {
        setError('Lütfen geçerli bir Access Token giriniz.');
        return;
    }
    if (sanitizedToken.startsWith('XXX') || sanitizedToken.startsWith('xxx') || sanitizedToken.length < 30) {
        setError('Hata: Girdiğiniz değer bir Token ID\'si gibi görünüyor. Lütfen tam Access Token giriniz.');
        return;
    }
    setError(null);
    await loadInitialData(sanitizedToken);
  };

  const handleBudgetChange = async (budgetId: string) => {
    setSelectedBudget(budgetId);
    const service = new YNABService(token);
    await fetchAccounts(service, budgetId);
  };

  const handleUseStoredToken = () => {
    const stored = getStoredToken();
    if (!stored) return;
    setError(null);
    setToken(stored);
    loadInitialData(stored);
  };

  const handleDatePreset = (preset: 'custom' | 'thisMonth' | 'prevMonth' | 'thisYear' | 'lastYear') => {
      const now = new Date();
      let s = startDate;
      let e = endDate;

      setSelectedDatePreset(preset);

      if (preset === 'custom') {
          setShowCustomDateInput(!showCustomDateInput);
          return;
      }

      if (preset === 'thisMonth') {
          const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
          const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
          s = toLocalDateString(firstDay);
          e = toLocalDateString(lastDay);
      } else if (preset === 'prevMonth') {
          const firstDay = new Date(now.getFullYear(), now.getMonth() - 1, 1);
          const lastDay = new Date(now.getFullYear(), now.getMonth(), 0);
          s = toLocalDateString(firstDay);
          e = toLocalDateString(lastDay);
      } else if (preset === 'thisYear') {
          const firstDay = new Date(now.getFullYear(), 0, 1);
          const lastDay = now;
          s = toLocalDateString(firstDay);
          e = toLocalDateString(lastDay);
      } else if (preset === 'lastYear') {
          const startDay = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
          const lastDay = now;
          s = toLocalDateString(startDay);
          e = toLocalDateString(lastDay);
      }

      setStartDate(s);
      setEndDate(e);
      generateReport(s, e, undefined, undefined, undefined, preset);
  };

  const handleFlagChange = (newFlagValue: string) => {
      setSelectedFlag(newFlagValue);
      generateReport(startDate, endDate, newFlagValue);
  };

  // Handler for category clicks (from pie chart)
  const handleCategoryClick = (category: CategorySpending) => {
    setModalData({
      isOpen: true,
      title: category.categoryName,
      subtitle: `${category.transactions.length} işlem • ${formatCurrency(category.totalAmount)}`,
      transactions: category.transactions,
      category: category,
      type: 'category',
    });
  };

  // Handler for alert clicks
  const handleAlertClick = (alertType: string, data: any) => {
    if (!data) return;

    switch (data.type) {
      case 'large':
        setModalData({
          isOpen: true,
          title: 'Büyük İşlemler',
          subtitle: `${data.transactions.length} işlem tespit edildi`,
          transactions: data.transactions,
          type: 'general',
        });
        break;
      case 'category':
        if (data.category) {
          handleCategoryClick(data.category);
        }
        break;
      case 'recurring':
        // Show first recurring merchant's transactions
        if (data.recurring?.[0]?.transactions) {
          setModalData({
            isOpen: true,
            title: 'Düzenli Harcamalar',
            subtitle: data.recurring.map((r: any) => r.name).join(', '),
            transactions: data.recurring.flatMap((r: any) => r.transactions),
            type: 'merchant',
          });
        }
        break;
      case 'newMerchant':
        if (data.merchants) {
          setModalData({
            isOpen: true,
            title: 'Yeni Satıcılar',
            subtitle: `${data.merchants.length} yeni satıcıda harcama`,
            transactions: data.merchants.map((m: any) => m.transaction),
            type: 'merchant',
          });
        }
        break;
      default:
        break;
    }
  };

  // Close modal
  const closeModal = () => {
    setModalData(prev => ({ ...prev, isOpen: false }));
  };

  const renderTokenInput = () => (
    <div className="max-w-md mx-auto mt-16 p-8 bg-white/80 dark:bg-[#1C1C1E]/90 backdrop-blur-2xl rounded-2xl shadow-xl shadow-black/5 dark:shadow-black/40 border border-white/60 dark:border-white/10">
      {/* Header - iOS Large Title style */}
      <div className="flex flex-col items-center mb-8">
        <div className="w-16 h-16 bg-[#007AFF]/10 dark:bg-[#007AFF]/20 rounded-2xl flex items-center justify-center mb-5">
            <Key className="w-8 h-8 text-[#007AFF]" />
        </div>
        <h1 className="text-[28px] font-bold text-[#1D1D1F] dark:text-white tracking-tight">YNAB ile Bağlan</h1>
        <p className="text-[15px] text-[#6E6E73] dark:text-[#8E8E93] text-center mt-2 leading-relaxed">
          Devam etmek için YNAB Personal Access Token giriniz.
        </p>
      </div>

      <form onSubmit={handleTokenSubmit} className="space-y-5">
        <div>
          <label className="block text-[13px] font-medium text-[#6E6E73] dark:text-[#8E8E93] mb-2 ml-1">Personal Access Token</label>
          <input
            type="password"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            className="w-full px-4 py-3.5 bg-[#F5F5F7] dark:bg-black/40 border border-black/5 dark:border-white/10 rounded-xl focus:ring-2 focus:ring-[#007AFF]/50 focus:border-[#007AFF] outline-none transition-all duration-200 text-[17px] text-[#1D1D1F] dark:text-white placeholder:text-[#AEAEB2]"
            placeholder="Token buraya yapıştırın"
            required
          />
          <p className="text-[13px] text-[#6E6E73] dark:text-[#8E8E93] mt-2 leading-snug">
            Token yalnızca tarayıcınızda saklanır ve paylaşılmaz. Güvenliğiniz için doğrulamadan önce bilgilerinizi kontrol edin.
          </p>
        </div>

        {hasStoredToken && (
          <div className="p-4 bg-[#007AFF]/5 dark:bg-[#0A84FF]/10 border border-[#007AFF]/15 dark:border-[#0A84FF]/20 rounded-xl space-y-3">
            <p className="text-[14px] text-[#1D1D1F] dark:text-white font-medium">Kaydedilmiş token bulundu</p>
            <p className="text-[13px] text-[#6E6E73] dark:text-[#8E8E93] leading-snug">
              Daha önce kaydettiğiniz erişim anahtarını kullanabilir veya güvenlik için silebilirsiniz.
            </p>
            <div className="flex gap-3 flex-col sm:flex-row">
              <button
                type="button"
                onClick={handleUseStoredToken}
                className="flex-1 h-[44px] bg-[#007AFF] hover:bg-[#0066CC] text-white rounded-xl font-semibold text-[15px] shadow-md shadow-[#007AFF]/20"
              >
                Kaydedileni Kullan
              </button>
              <button
                type="button"
                onClick={clearStoredToken}
                className="h-[44px] px-4 bg-white border border-black/10 dark:bg-transparent dark:border-white/20 text-[#1D1D1F] dark:text-white rounded-xl font-semibold text-[15px]"
              >
                Temizle
              </button>
            </div>
          </div>
        )}

        {/* Error state with iOS styling */}
        {error && (
            <div className="p-4 bg-[#FF3B30]/10 text-[#FF3B30] rounded-xl text-[15px] flex items-start gap-3">
                <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5"/>
                <span className="leading-snug">{error}</span>
            </div>
        )}

        {/* Primary button - iOS style with 50pt height (Fitts's Law) */}
        <button
          type="submit"
          disabled={isLoading}
          className="w-full bg-[#007AFF] hover:bg-[#0066CC] active:scale-[0.98] text-white font-semibold text-[17px] h-[50px] rounded-xl transition-all duration-150 flex justify-center items-center shadow-lg shadow-[#007AFF]/25 disabled:opacity-60"
        >
          {isLoading ? <Loader2 className="animate-spin w-5 h-5" /> : 'Devam Et'}
        </button>
      </form>
    </div>
  );

  const renderConfig = () => {
    if (isLoading && budgets.length === 0) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center">
          <Loader2 className="w-10 h-10 text-[#007AFF] animate-spin mb-4" />
          <p className="text-[17px] text-[#6E6E73] dark:text-[#8E8E93] font-medium">Bütçeler yükleniyor...</p>
        </div>
      );
    }

    return (
      <div className="max-w-md mx-auto mt-16 p-8 bg-white/80 dark:bg-[#1C1C1E]/90 backdrop-blur-2xl rounded-2xl shadow-xl shadow-black/5 dark:shadow-black/40 border border-white/60 dark:border-white/10">
        {/* Header - iOS style */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 bg-[#34C759]/10 dark:bg-[#34C759]/20 rounded-2xl flex items-center justify-center mb-5">
            <Wallet className="w-8 h-8 text-[#34C759]" />
          </div>
          <h1 className="text-[28px] font-bold text-[#1D1D1F] dark:text-white tracking-tight">Rapor Ayarları</h1>
          <p className="text-[15px] text-[#6E6E73] dark:text-[#8E8E93] text-center mt-2 leading-relaxed">
            Bütçe ve hesap seçerek raporunuzu oluşturun.
          </p>
        </div>

        <div className="space-y-5">
          {/* Budget Select */}
          <div>
            <label className="block text-[13px] font-medium text-[#6E6E73] dark:text-[#8E8E93] mb-2 ml-1">Bütçe</label>
            <select
              value={selectedBudget}
              onChange={(e) => handleBudgetChange(e.target.value)}
              className="w-full px-4 py-3.5 bg-[#F5F5F7] dark:bg-black/40 border border-black/5 dark:border-white/10 rounded-xl focus:ring-2 focus:ring-[#007AFF]/50 focus:border-[#007AFF] outline-none transition-all duration-200 text-[17px] text-[#1D1D1F] dark:text-white"
            >
              {budgets.map(b => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </div>

          {/* Account Select */}
          <div>
            <label className="block text-[13px] font-medium text-[#6E6E73] dark:text-[#8E8E93] mb-2 ml-1">Hesap / Kart</label>
            <select
              value={selectedAccount}
              onChange={(e) => setSelectedAccount(e.target.value)}
              className="w-full px-4 py-3.5 bg-[#F5F5F7] dark:bg-black/40 border border-black/5 dark:border-white/10 rounded-xl focus:ring-2 focus:ring-[#007AFF]/50 focus:border-[#007AFF] outline-none transition-all duration-200 text-[17px] text-[#1D1D1F] dark:text-white"
            >
              <option value="all">Tüm Hesaplar</option>
              {accounts.map(a => (
                <option key={a.id} value={a.id}>{a.name} ({formatCurrency(a.balance / 1000)})</option>
              ))}
            </select>
          </div>

          {/* Error state with iOS styling */}
          {error && (
            <div className="p-4 bg-[#FF3B30]/10 text-[#FF3B30] rounded-xl text-[15px] flex items-start gap-3">
              <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5"/>
              <span className="leading-snug">{error}</span>
            </div>
          )}

          {/* Primary button - iOS style with 50pt height (Fitts's Law) */}
          <button
            onClick={() => generateReport()}
            disabled={isLoading}
            className="w-full bg-[#34C759] hover:bg-[#2DB14E] active:scale-[0.98] text-white font-semibold text-[17px] h-[50px] rounded-xl transition-all duration-150 flex justify-center items-center shadow-lg shadow-[#34C759]/25 disabled:opacity-60 mt-6"
          >
            {isLoading ? <Loader2 className="animate-spin w-5 h-5" /> : 'Raporu Oluştur'}
          </button>
        </div>
      </div>
    );
  }

  const renderReport = () => {
    if (isLoading || !reportData) {
        return (
            <div className="min-h-screen flex flex-col items-center pb-12">
                 <div className="sticky top-0 z-30 w-full flex flex-col items-center bg-white/80 dark:bg-black/80 backdrop-blur-xl border-b border-white/50 dark:border-white/10 shadow-sm transition-all pb-3 pt-[calc(1rem+env(safe-area-inset-top))] px-4 sm:px-0">
                    <div className="w-full max-w-[480px] lg:max-w-4xl xl:max-w-5xl 2xl:max-w-6xl mx-auto">
                         <div className="w-full mb-3 flex justify-between items-center gap-3">
                             <div className="w-20 h-5 bg-gray-200 dark:bg-zinc-800 rounded animate-pulse"></div>
                             <div className="w-8 h-8 bg-gray-200 dark:bg-zinc-800 rounded-full animate-pulse"></div>
                         </div>
                         <div className="space-y-3">
                             <div className="h-10 bg-gray-200 dark:bg-zinc-800 rounded-xl animate-pulse"></div>
                             <div className="grid grid-cols-4 gap-2">
                                 {[1,2,3,4].map(i => <div key={i} className="h-14 bg-gray-200 dark:bg-zinc-800 rounded-xl animate-pulse"></div>)}
                             </div>
                         </div>
                    </div>
                 </div>
                 <SkeletonReport />
            </div>
        );
    }

    return (
      <div className="min-h-screen flex flex-col items-center pb-12">
        
        {/* STICKY HEADER - TRUE BLACK GLASS EFFECT */}
        <div className="sticky top-0 z-30 w-full flex flex-col items-center bg-white/80 dark:bg-black/80 backdrop-blur-xl border-b border-white/50 dark:border-white/10 shadow-sm transition-all pb-3 pt-[calc(1rem+env(safe-area-inset-top))] px-4 sm:px-0">
            <div className="w-full max-w-[480px] lg:max-w-4xl xl:max-w-5xl 2xl:max-w-6xl mx-auto">
                
                {/* Toolbar - iOS Navigation Style */}
                <div className="w-full mb-4 flex justify-between items-center">
                    {!isSharedView ? (
                        <button
                            onClick={() => setStep(2)}
                            className="flex items-center text-[#007AFF] font-medium text-[17px] transition-all duration-150 py-2 px-3 -ml-3 rounded-xl hover:bg-[#007AFF]/10 active:opacity-60"
                        >
                            <ChevronLeft className="w-5 h-5 mr-0.5" />
                            Ayarlar
                        </button>
                    ) : (
                        <div className="text-[13px] font-semibold text-[#007AFF] bg-[#007AFF]/10 border border-[#007AFF]/20 px-4 py-2 rounded-full">
                            Salt Okunur
                        </div>
                    )}

                    {/* Action buttons - 44pt touch targets (Fitts's Law) */}
                    <div className="flex items-center gap-2">
                      <button
                          onClick={() => setShowCustomization(true)}
                          className="w-11 h-11 flex items-center justify-center bg-[#F5F5F7]/80 dark:bg-[#1C1C1E]/80 rounded-full text-[#6E6E73] dark:text-[#8E8E93] hover:bg-[#F5F5F7] dark:hover:bg-[#2C2C2E] active:scale-95 transition-all duration-150 border border-black/5 dark:border-white/10"
                          title="Dashboard Ayarları"
                      >
                          <Settings className="w-5 h-5" />
                      </button>
                      <button
                          onClick={toggleTheme}
                          className="w-11 h-11 flex items-center justify-center bg-[#F5F5F7]/80 dark:bg-[#1C1C1E]/80 rounded-full text-[#6E6E73] dark:text-[#8E8E93] hover:bg-[#F5F5F7] dark:hover:bg-[#2C2C2E] active:scale-95 transition-all duration-150 border border-black/5 dark:border-white/10"
                          title="Temayı Değiştir"
                      >
                          {getThemeIcon()}
                      </button>
                    </div>
                </div>

                {/* Tab Navigation - iOS Segmented Control Style */}
                <div className="flex gap-1.5 mb-4 p-1 bg-[#F5F5F7]/80 dark:bg-[#1C1C1E]/60 rounded-xl">
                  <button
                    onClick={() => setActiveTab('main')}
                    className={`flex-1 flex items-center justify-center gap-2 h-11 rounded-lg text-[15px] font-semibold transition-all duration-200 ${
                      activeTab === 'main'
                        ? 'bg-white dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-white shadow-sm'
                        : 'text-[#6E6E73] dark:text-[#8E8E93] hover:text-[#1D1D1F] dark:hover:text-white'
                    }`}
                  >
                    <BarChart3 className="w-4 h-4" />
                    Ana Rapor
                  </button>
                  <button
                    onClick={() => setActiveTab('experimental')}
                    className={`flex-1 flex items-center justify-center gap-2 h-11 rounded-lg text-[15px] font-semibold transition-all duration-200 ${
                      activeTab === 'experimental'
                        ? 'bg-white dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-white shadow-sm'
                        : 'text-[#6E6E73] dark:text-[#8E8E93] hover:text-[#1D1D1F] dark:hover:text-white'
                    }`}
                  >
                    <FlaskConical className="w-4 h-4" />
                    Deneysel
                    <span className="text-[10px] font-bold text-[#5856D6] bg-[#5856D6]/10 px-1.5 py-0.5 rounded-md">YENİ</span>
                  </button>
                </div>

                {/* Quick Filters Section */}
                {!isSharedView && (
                  <div className="space-y-3">

                     {/* Responsive filter row: stack on mobile, side by side on desktop */}
                     <div className="flex flex-col lg:flex-row lg:gap-4">
                       {/* Flag Selector - iOS Pill Style */}
                       <div className="bg-[#F5F5F7]/80 dark:bg-[#1C1C1E]/60 p-1 rounded-xl flex space-x-1 mb-3 lg:mb-0 lg:flex-shrink-0">
                          {FLAGS.map(flag => (
                              <button
                                 key={flag.value}
                                 onClick={() => handleFlagChange(flag.value)}
                                 className={`flex-1 lg:px-4 py-2.5 px-2 rounded-lg text-[13px] font-semibold transition-all duration-200 min-h-[44px] ${
                                     selectedFlag === flag.value
                                     ? flag.activeClass
                                     : flag.inactiveClass
                                 }`}
                              >
                                 {flag.label}
                              </button>
                          ))}
                       </div>

                       {/* Date Presets - iOS Style Cards */}
                       <div className="grid grid-cols-5 gap-2 flex-1">
                        {[
                          { id: 'custom', icon: SlidersHorizontal, label: 'Özel', sub: 'Tarih' },
                          { id: 'prevMonth', icon: CalendarMinus, label: 'Geçen', sub: 'Ay' },
                          { id: 'thisMonth', icon: CalendarDays, label: 'Bu', sub: 'Ay' },
                          { id: 'thisYear', icon: CalendarRange, label: 'Bu', sub: 'Yıl' },
                          { id: 'lastYear', icon: History, label: 'Son', sub: '1 Yıl' }
                        ].map((btn) => {
                           const isActive = selectedDatePreset === btn.id;
                           return (
                             <button
                                key={btn.id}
                                onClick={() => handleDatePreset(btn.id as any)}
                                className={`flex flex-col items-center justify-center p-2 rounded-xl transition-all duration-200 min-h-[60px] active:scale-95
                                    ${isActive
                                        ? 'bg-[#007AFF] text-white shadow-lg shadow-[#007AFF]/30'
                                        : 'bg-[#F5F5F7]/80 dark:bg-[#1C1C1E]/60 text-[#6E6E73] dark:text-[#8E8E93] hover:bg-white dark:hover:bg-[#2C2C2E] hover:text-[#007AFF]'
                                    }
                                `}
                             >
                                <btn.icon className={`w-5 h-5 mb-1 ${isActive ? 'text-white' : ''}`} />
                                <span className="text-[10px] font-bold text-center leading-tight">{btn.label}<br/>{btn.sub}</span>
                             </button>
                           );
                        })}
                       </div>
                     </div>

                     {/* Collapsible Custom Date Input - iOS Card Style */}
                     {showCustomDateInput && (
                        <div className="bg-white/90 dark:bg-[#1C1C1E]/90 p-4 rounded-2xl shadow-lg border border-black/5 dark:border-white/10 backdrop-blur-xl animate-in fade-in slide-in-from-top-2">
                           <div className="grid grid-cols-2 gap-3 mb-4">
                              <div>
                                <label className="text-[13px] font-medium text-[#6E6E73] dark:text-[#8E8E93] block mb-2 ml-1">Başlangıç</label>
                                <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full text-[15px] px-3 py-3 bg-[#F5F5F7] dark:bg-black/40 text-[#1D1D1F] dark:text-white border border-black/5 dark:border-white/10 rounded-xl outline-none focus:ring-2 focus:ring-[#007AFF]/50" />
                              </div>
                              <div>
                                <label className="text-[13px] font-medium text-[#6E6E73] dark:text-[#8E8E93] block mb-2 ml-1">Bitiş</label>
                                <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-full text-[15px] px-3 py-3 bg-[#F5F5F7] dark:bg-black/40 text-[#1D1D1F] dark:text-white border border-black/5 dark:border-white/10 rounded-xl outline-none focus:ring-2 focus:ring-[#007AFF]/50" />
                              </div>
                           </div>
                           <button onClick={() => generateReport()} className="w-full bg-[#007AFF] hover:bg-[#0066CC] active:scale-[0.98] text-white text-[15px] font-semibold h-[44px] rounded-xl transition-all duration-150 flex justify-center items-center shadow-lg shadow-[#007AFF]/25">
                              {isLoading ? <Loader2 className="animate-spin w-4 h-4" /> : 'Tarihi Güncelle'}
                           </button>
                        </div>
                     )}
                  </div>
                )}
            </div>
        </div>

        {/* SCROLLABLE REPORT CONTENT */}
        <div className="report-container w-full max-w-[480px] lg:max-w-4xl xl:max-w-5xl 2xl:max-w-6xl p-2 sm:p-0 mt-4 px-4 sm:px-0 safe-area-bottom mx-auto">

            {error && (
              <div className="mb-4 p-4 bg-red-100/80 dark:bg-red-900/20 border border-red-200/50 dark:border-red-900/50 backdrop-blur-sm text-red-700 dark:text-red-400 rounded-2xl text-sm flex items-center shadow-sm">
                  <AlertCircle className="w-4 h-4 mr-2 flex-shrink-0"/> {error}
              </div>
            )}

            {/* MAIN REPORT TAB */}
            {activeTab === 'main' && (
              <>
                {/* SECTION 0: Uyarılar ve Bildirimler (Alerts) - Collapsible */}
                {dashboardSettings.showAlerts && (
                  <CollapsibleSection
                    title="Uyarılar ve Bildirimler"
                    subtitle="Harcama uyarıları ve öneriler"
                    icon={<Bell className="w-4 h-4" />}
                    defaultExpanded={true}
                    storageKey="alerts"
                    badge="Yeni"
                    badgeColor="#FF9500"
                  >
                    <SpendingAlerts
                      reportData={reportData}
                      onAlertClick={handleAlertClick}
                    />
                  </CollapsibleSection>
                )}

                {/* SECTION 1: Harcama Özeti (Spending Summary) - Always visible */}
                <div className="grid grid-cols-2 gap-4 mb-4">
                    <div className="bg-white/80 dark:bg-[#1C1C1E]/80 backdrop-blur-xl border border-black/5 dark:border-white/10 rounded-2xl p-5 flex flex-col justify-center relative overflow-hidden group">
                        {/* Subtle accent glow */}
                        <div className="absolute top-0 right-0 w-20 h-20 bg-[#007AFF]/10 rounded-full blur-2xl -mr-10 -mt-10"></div>
                        <div className="text-[12px] font-semibold text-[#6E6E73] dark:text-[#8E8E93] uppercase tracking-wider mb-2">Toplam Harcama</div>
                        <div className="text-[28px] font-bold text-[#1D1D1F] dark:text-white tracking-tight leading-none">
                            <AnimatedCounter
                              value={reportData.totalSpent}
                              format="currency"
                              duration={1200}
                            />
                        </div>
                    </div>

                    <div className="bg-white/80 dark:bg-[#1C1C1E]/80 backdrop-blur-xl border border-black/5 dark:border-white/10 rounded-2xl p-5 flex flex-col justify-center relative overflow-hidden">
                        {/* Subtle accent glow */}
                        <div className="absolute top-0 right-0 w-20 h-20 bg-[#5856D6]/10 rounded-full blur-2xl -mr-10 -mt-10"></div>
                        <div className="text-[12px] font-semibold text-[#6E6E73] dark:text-[#8E8E93] uppercase tracking-wider mb-2">Tarih Aralığı</div>
                        <div className="text-[17px] font-semibold text-[#1D1D1F] dark:text-white tracking-tight leading-snug">
                            {formatDateRange(reportData.startDate, reportData.endDate)}
                        </div>
                    </div>
                </div>

                {/* SECTION 1.5: Hızlı İstatistikler (Quick Stats) - Collapsible */}
                {dashboardSettings.showQuickStats && (
                  <CollapsibleSection
                    title="Hızlı İstatistikler"
                    subtitle="Günlük, işlem ve kategori özeti"
                    icon={<Zap className="w-4 h-4" />}
                    defaultExpanded={true}
                    storageKey="quick_stats"
                  >
                    <QuickStatsCards reportData={reportData} />
                  </CollapsibleSection>
                )}

                {/* SECTION 2: Harcama Hızı (Spending Pace) - Collapsible */}
                <CollapsibleSection
                  title="Harcama Hızı"
                  subtitle="Dönem ilerlemesi ve günlük dağılım"
                  icon={<Gauge className="w-4 h-4" />}
                  defaultExpanded={true}
                  storageKey="spending_pace"
                  badge="Canlı"
                  badgeColor="#34C759"
                >
                  {/* Radial Budget Gauge - Shows spending pace */}
                  {(() => {
                    const startDate = new Date(reportData.startDate);
                    const endDate = new Date(reportData.endDate);
                    const today = new Date();
                    const totalDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;
                    const daysElapsed = Math.min(
                      Math.ceil((today.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)),
                      totalDays
                    );

                    // Get comparison spending from comparison data if available
                    const comparisonTotal = reportData.comparisonData
                      ? reportData.comparisonData[reportData.comparisonData.length - 1]?.previous || 0
                      : undefined;

                    return (
                      <RadialBudgetGauge
                        currentSpending={reportData.totalSpent}
                        comparisonSpending={comparisonTotal}
                        daysElapsed={Math.max(1, daysElapsed)}
                        totalDays={totalDays}
                        comparisonLabel={reportData.comparisonConfig?.previousLabel || 'Geçen Dönem'}
                      />
                    );
                  })()}

                  {/* Day of Week Spending Pattern */}
                  <DayOfWeekChart reportData={reportData} />
                </CollapsibleSection>

                {/* SECTION 3: Dönem Karşılaştırması (Period Comparison) - Collapsible */}
                {dashboardSettings.showComparison && (selectedDatePreset === 'thisMonth' || selectedDatePreset === 'prevMonth' || selectedDatePreset === 'thisYear') && reportData.comparisonData && (
                  <CollapsibleSection
                    title="Dönem Karşılaştırması"
                    subtitle={reportData.comparisonConfig?.subtitle || 'Kümülatif harcama analizi'}
                    icon={<TrendingUp className="w-4 h-4" />}
                    defaultExpanded={true}
                    storageKey="comparison"
                  >
                    <MonthComparisonChart
                      data={reportData.comparisonData}
                      config={reportData.comparisonConfig}
                      type={reportData.comparisonType || 'daily'}
                    />
                  </CollapsibleSection>
                )}

                {/* SECTION 4: Kategori Dağılımı (Category Distribution) - Collapsible */}
                {dashboardSettings.showPieChart && (
                  <CollapsibleSection
                    title="Kategori Dağılımı"
                    subtitle={`${reportData.categories.length} kategori`}
                    icon={<PieChart className="w-4 h-4" />}
                    defaultExpanded={true}
                    storageKey="pie_chart"
                  >
                    <PieChartSection
                      categories={reportData.categories}
                      onCategoryClick={handleCategoryClick}
                    />
                  </CollapsibleSection>
                )}

                {/* SECTION 5: Kategori Detayları (Category Details) - Collapsible */}
                {dashboardSettings.showCategories && (
                  <CollapsibleSection
                    title="Kategori Detayları"
                    subtitle={`${reportData.categories.length} kategoride toplam ${formatCurrency(reportData.totalSpent)}`}
                    icon={<LayoutGrid className="w-4 h-4" />}
                    defaultExpanded={false}
                    storageKey="categories"
                  >
                    <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4 pb-4">
                      {reportData.categories.map((cat, index) => (
                        <CategoryCard
                          key={cat.categoryId}
                          category={cat}
                          gradientClass={RICH_GRADIENTS[index % RICH_GRADIENTS.length]}
                        />
                      ))}
                    </div>
                  </CollapsibleSection>
                )}
              </>
            )}

            {/* EXPERIMENTAL CHARTS TAB */}
            {activeTab === 'experimental' && (
              <ExperimentalCharts reportData={reportData} />
            )}

            <div className="mt-8 mb-4 text-gray-400 dark:text-zinc-600 text-[10px] font-medium tracking-widest text-center uppercase opacity-60">
                YNAB Verileriyle Oluşturulmuştur
            </div>
        </div>

        {/* Dashboard Customization Modal */}
        <DashboardCustomization
          isOpen={showCustomization}
          onClose={() => setShowCustomization(false)}
          settings={dashboardSettings}
          onSettingsChange={setDashboardSettings}
        />

        {/* Transaction Detail Modal */}
        <TransactionModal
          isOpen={modalData.isOpen}
          onClose={closeModal}
          title={modalData.title}
          subtitle={modalData.subtitle}
          transactions={modalData.transactions}
          category={modalData.category}
          type={modalData.type}
        />
      </div>
    );
  };

  return (
    <div className="min-h-screen font-sans">
      {step === 1 && renderTokenInput()}
      {step === 2 && renderConfig()}
      {step === 3 && renderReport()}
    </div>
  );
};

export default App;