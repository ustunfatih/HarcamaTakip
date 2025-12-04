import React, { useState, useEffect } from 'react';
import { YNABService } from './services/ynabService';
import { YNABBudgetSummary, YNABAccount, ReportData, CategorySpending, YNABTransaction, ComparisonDataPoint, ComparisonConfig } from './types';
import { CategoryCard } from './components/CategoryCard';
import { PieChartSection } from './components/PieChartSection';
import { MonthComparisonChart } from './components/MonthComparisonChart';
import { QuickStatsCards } from './components/QuickStatsCards';
import { ExperimentalCharts } from './components/ExperimentalCharts';
import { DashboardCustomization, DashboardSettings, DEFAULT_SETTINGS } from './components/DashboardCustomization';
import { TransactionModal } from './components/TransactionModal';
import { SpendingAlerts } from './components/SpendingAlerts';
import { formatCurrency, formatDateRange, decompressData } from './utils';
import { Loader2, Wallet, Key, AlertCircle, CalendarDays, CalendarRange, History, SlidersHorizontal, Sun, Moon, ArrowLeft, CalendarMinus, BarChart3, FlaskConical, Settings } from 'lucide-react';

// Default token provided by user
const DEFAULT_TOKEN = 'g7lIv1H9ZuRqnpHGVgGWkblg4HPMCugg-89lZ_RvRnE';

// Customized Flags with distinct Active/Inactive styles
const FLAGS = [
  { 
    value: '', 
    label: 'Tümü', 
    activeClass: 'bg-slate-800 text-white shadow-lg shadow-slate-900/30 ring-0 dark:bg-white dark:text-black',
    inactiveClass: 'bg-white/40 text-slate-600 hover:bg-white/60 border border-white/50 dark:bg-zinc-900/40 dark:text-zinc-400 dark:border-white/5 dark:hover:bg-zinc-800'
  },
  { 
    value: 'orange', 
    label: 'Barış Sinan', 
    activeClass: 'bg-orange-500 text-white shadow-lg shadow-orange-500/30 ring-0', 
    inactiveClass: 'bg-orange-50/40 text-orange-700 hover:bg-orange-100/50 border border-orange-200/30 dark:bg-orange-900/10 dark:text-orange-400 dark:border-orange-500/20'
  },
  { 
    value: 'purple', 
    label: 'Şengül', 
    activeClass: 'bg-purple-600 text-white shadow-lg shadow-purple-500/30 ring-0', 
    inactiveClass: 'bg-purple-50/40 text-purple-700 hover:bg-purple-100/50 border border-purple-200/30 dark:bg-purple-900/10 dark:text-purple-400 dark:border-purple-500/20'
  },
  { 
    value: 'fatih', 
    label: 'Fatih', 
    activeClass: 'bg-blue-600 text-white shadow-lg shadow-blue-500/30 ring-0', 
    inactiveClass: 'bg-blue-50/40 text-blue-700 hover:bg-blue-100/50 border border-blue-200/30 dark:bg-blue-900/10 dark:text-blue-400 dark:border-blue-500/20'
  },
];

// Rich Gradients specifically ordered to alternate temperatures
const RICH_GRADIENTS = [
    'bg-gradient-to-br from-blue-600 via-indigo-600 to-indigo-800 shadow-indigo-500/30',
    'bg-gradient-to-br from-orange-500 via-red-500 to-rose-600 shadow-orange-500/30',
    'bg-gradient-to-br from-teal-500 via-emerald-500 to-green-600 shadow-emerald-500/30',
    'bg-gradient-to-br from-purple-600 via-fuchsia-600 to-pink-600 shadow-purple-500/30',
    'bg-gradient-to-br from-slate-600 via-slate-700 to-gray-800 shadow-slate-500/30',
    'bg-gradient-to-br from-cyan-500 via-blue-500 to-blue-600 shadow-cyan-500/30',
    'bg-gradient-to-br from-amber-500 via-orange-400 to-yellow-600 shadow-amber-500/30',
    'bg-gradient-to-br from-violet-600 via-purple-700 to-indigo-900 shadow-violet-500/30',
];

const MONTH_NAMES = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];

type Theme = 'light' | 'dark';

// Skeleton Component for Loading State
const SkeletonReport = () => (
  <div className="w-full max-w-[480px] lg:max-w-4xl xl:max-w-5xl 2xl:max-w-6xl mt-4 px-4 sm:px-0 animate-pulse mx-auto">
    <div className="grid grid-cols-2 gap-4 mb-4">
      <div className="h-28 bg-white/40 dark:bg-zinc-900/50 rounded-2xl border border-white/20 dark:border-white/5"></div>
      <div className="h-28 bg-white/40 dark:bg-zinc-900/50 rounded-2xl border border-white/20 dark:border-white/5"></div>
    </div>
    <div className="h-56 bg-white/40 dark:bg-zinc-900/50 rounded-2xl mb-4 border border-white/20 dark:border-white/5"></div>
    <div className="h-64 bg-white/40 dark:bg-zinc-900/50 rounded-2xl mb-4 border border-white/20 dark:border-white/5 flex items-center justify-center">
        <div className="w-40 h-40 rounded-full border-8 border-white/10 dark:border-zinc-800"></div>
    </div>
    <div className="space-y-4">
      {[1, 2, 3, 4].map(i => (
        <div key={i} className="h-24 bg-white/40 dark:bg-zinc-900/50 rounded-2xl border border-white/20 dark:border-white/5"></div>
      ))}
    </div>
  </div>
);

const App: React.FC = () => {
  // Setup State
  const [token, setToken] = useState<string>(DEFAULT_TOKEN);
  const [step, setStep] = useState<number>(DEFAULT_TOKEN ? 2 : 1);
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
    } else if (DEFAULT_TOKEN) {
      loadInitialData(DEFAULT_TOKEN);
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
        comparisonType: comparisonConfig?.type || 'daily'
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

    setIsLoading(true);
    setError(null);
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
        
      } else {
         setError('Hesabınızda tanımlı bütçe bulunamadı.');
         setStep(1);
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Bağlantı hatası. Token geçerli mi?');
      setStep(1);
    } finally {
      setIsLoading(false);
    }
  };

  const handleTokenSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (token.startsWith('XXX') || token.startsWith('xxx') || token.length < 30) {
        setError('Hata: Girdiğiniz değer bir Token ID\'si gibi görünüyor. Lütfen tam Access Token giriniz.');
        return;
    }
    await loadInitialData(token);
  };

  const handleBudgetChange = async (budgetId: string) => {
    setSelectedBudget(budgetId);
    const service = new YNABService(token);
    await fetchAccounts(service, budgetId);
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
    <div className="max-w-md mx-auto mt-20 p-8 bg-white/70 dark:bg-black/40 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/40 dark:border-white/10">
      <div className="flex flex-col items-center mb-6">
        <div className="w-16 h-16 bg-blue-100/50 dark:bg-blue-900/30 rounded-full flex items-center justify-center mb-4 backdrop-blur-sm">
            <Key className="w-8 h-8 text-blue-600 dark:text-blue-400" />
        </div>
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white">YNAB ile Bağlan</h1>
        <p className="text-gray-500 dark:text-gray-400 text-center mt-2">
          Devam etmek için YNAB Personal Access Token giriniz.
        </p>
      </div>
      
      <form onSubmit={handleTokenSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Personal Access Token</label>
          <input 
            type="password" 
            value={token}
            onChange={(e) => setToken(e.target.value)}
            className="w-full p-3 bg-white/50 dark:bg-zinc-900/50 border border-gray-200 dark:border-zinc-700 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition text-slate-800 dark:text-white"
            placeholder="Token buraya yapıştırın"
            required
          />
        </div>
        
        {error && (
            <div className="p-3 bg-red-50/80 dark:bg-red-900/30 backdrop-blur-sm text-red-600 dark:text-red-300 rounded-xl text-sm flex items-center border border-red-100 dark:border-red-800">
                <AlertCircle className="w-4 h-4 mr-2 flex-shrink-0"/> 
                <span>{error}</span>
            </div>
        )}

        <button 
          type="submit" 
          disabled={isLoading}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl transition-all flex justify-center items-center shadow-lg shadow-blue-500/30"
        >
          {isLoading ? <Loader2 className="animate-spin mr-2" /> : 'Devam Et'}
        </button>
      </form>
    </div>
  );

  const renderConfig = () => {
    if (isLoading && budgets.length === 0) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center">
          <Loader2 className="w-12 h-12 text-blue-600 animate-spin mb-4" />
          <p className="text-gray-600 dark:text-gray-300 font-medium">Bütçeler yükleniyor...</p>
        </div>
      );
    }

    return (
      <div className="max-w-xl mx-auto mt-10 p-8 bg-white/70 dark:bg-black/40 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/40 dark:border-white/10">
        <h2 className="text-xl font-bold mb-6 flex items-center text-gray-800 dark:text-white">
           <Wallet className="mr-2 text-blue-500"/> Manuel Ayarlar
        </h2>
        
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Bütçe Seçin</label>
            <select 
              value={selectedBudget} 
              onChange={(e) => handleBudgetChange(e.target.value)}
              className="w-full p-3 bg-white/50 dark:bg-zinc-900/50 border border-gray-200 dark:border-zinc-700 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-slate-800 dark:text-white"
            >
              {budgets.map(b => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </div>
  
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Hesap / Kart Seçin</label>
            <select 
              value={selectedAccount} 
              onChange={(e) => setSelectedAccount(e.target.value)}
              className="w-full p-3 bg-white/50 dark:bg-zinc-900/50 border border-gray-200 dark:border-zinc-700 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-slate-800 dark:text-white"
            >
              <option value="all">Tüm Hesaplar</option>
              {accounts.map(a => (
                <option key={a.id} value={a.id}>{a.name} ({formatCurrency(a.balance / 1000)})</option>
              ))}
            </select>
          </div>
  
          {error && (
              <div className="p-3 bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-300 rounded-lg text-sm flex items-center">
                  <AlertCircle className="w-4 h-4 mr-2"/> {error}
              </div>
          )}
  
          <button 
            onClick={() => generateReport()}
            disabled={isLoading}
            className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-4 rounded-2xl shadow-lg shadow-green-600/30 hover:shadow-xl transition-all flex justify-center items-center mt-4"
          >
            {isLoading ? <Loader2 className="animate-spin mr-2" /> : 'Raporu Oluştur'}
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
                
                {/* Toolbar - Separate row for Actions */}
                <div className="w-full mb-4 flex justify-between items-center">
                    {!isSharedView ? (
                        <button 
                            onClick={() => setStep(2)} 
                            className="flex items-center text-gray-500 hover:text-black dark:text-zinc-400 dark:hover:text-white font-medium text-sm transition-colors py-1 px-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10"
                        >
                            <ArrowLeft className="w-4 h-4 mr-1.5" />
                            Ayarlar
                        </button>
                    ) : (
                        <div className="text-xs font-bold text-blue-600 bg-blue-100/50 border border-blue-200 px-3 py-1 rounded-full backdrop-blur-sm">
                            Salt Okunur
                        </div>
                    )}
                    
                    <div className="flex items-center gap-2">
                      <button
                          onClick={() => setShowCustomization(true)}
                          className="p-2 bg-white/50 dark:bg-zinc-900/50 rounded-full text-slate-600 dark:text-zinc-300 hover:bg-white dark:hover:bg-zinc-800 transition-colors border border-black/5 dark:border-white/10 shadow-sm"
                          title="Dashboard Ayarları"
                      >
                          <Settings className="w-5 h-5" />
                      </button>
                      <button
                          onClick={toggleTheme}
                          className="p-2 bg-white/50 dark:bg-zinc-900/50 rounded-full text-slate-600 dark:text-zinc-300 hover:bg-white dark:hover:bg-zinc-800 transition-colors border border-black/5 dark:border-white/10 shadow-sm"
                          title="Temayı Değiştir"
                      >
                          {getThemeIcon()}
                      </button>
                    </div>
                </div>

                {/* Tab Navigation */}
                <div className="flex gap-2 mb-3">
                  <button
                    onClick={() => setActiveTab('main')}
                    className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                      activeTab === 'main'
                        ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30'
                        : 'bg-white/50 dark:bg-zinc-900/50 text-slate-600 dark:text-zinc-400 hover:bg-white dark:hover:bg-zinc-800 border border-white/50 dark:border-white/5'
                    }`}
                  >
                    <BarChart3 className="w-4 h-4" />
                    Ana Rapor
                  </button>
                  <button
                    onClick={() => setActiveTab('experimental')}
                    className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                      activeTab === 'experimental'
                        ? 'bg-purple-600 text-white shadow-lg shadow-purple-500/30'
                        : 'bg-white/50 dark:bg-zinc-900/50 text-slate-600 dark:text-zinc-400 hover:bg-white dark:hover:bg-zinc-800 border border-white/50 dark:border-white/5'
                    }`}
                  >
                    <FlaskConical className="w-4 h-4" />
                    Deneysel
                    <span className="text-[9px] bg-white/20 px-1.5 py-0.5 rounded-full">YENİ</span>
                  </button>
                </div>

                {/* Quick Filters Section */}
                {!isSharedView && (
                  <div className="space-y-3">

                     {/* Responsive filter row: stack on mobile, side by side on desktop */}
                     <div className="flex flex-col lg:flex-row lg:gap-4">
                       {/* Flag Selector */}
                       <div className="bg-white/40 dark:bg-zinc-900/60 p-1.5 rounded-xl shadow-sm border border-white/60 dark:border-white/5 flex space-x-2 backdrop-blur-md mb-3 lg:mb-0 lg:flex-shrink-0">
                          {FLAGS.map(flag => (
                              <button
                                 key={flag.value}
                                 onClick={() => handleFlagChange(flag.value)}
                                 className={`flex-1 lg:px-4 py-2 px-1 rounded-lg text-sm font-semibold transition-all ${
                                     selectedFlag === flag.value
                                     ? flag.activeClass
                                     : flag.inactiveClass
                                 }`}
                              >
                                 {flag.label}
                              </button>
                          ))}
                       </div>

                       {/* Date Presets - Updated to 5 Columns */}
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
                                className={`flex flex-col items-center justify-center p-2 rounded-xl transition-all duration-200 group relative overflow-hidden
                                    ${isActive 
                                        ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30 dark:shadow-blue-900/50' 
                                        : 'bg-white/50 dark:bg-zinc-900/40 text-slate-600 dark:text-zinc-400 hover:bg-white/80 dark:hover:bg-zinc-800 hover:text-blue-600 dark:hover:text-blue-400 border border-white/50 dark:border-white/5 backdrop-blur-sm'
                                    }
                                `}
                             >
                                <btn.icon className={`w-5 h-5 mb-1 opacity-90 ${isActive ? 'text-white' : ''}`} />
                                <span className="text-[10px] font-bold text-center leading-tight">{btn.label}<br/>{btn.sub}</span>
                             </button>
                           );
                        })}
                       </div>
                     </div>

                     {/* Collapsible Custom Date Input */}
                     {showCustomDateInput && (
                        <div className="bg-white/80 dark:bg-zinc-900 p-4 rounded-2xl shadow-lg border border-white/60 dark:border-white/10 backdrop-blur-md animate-in fade-in slide-in-from-top-2">
                           <div className="grid grid-cols-2 gap-3 mb-3">
                              <div>
                                <label className="text-xs font-bold text-gray-500 dark:text-zinc-500 block mb-1 ml-1">Başlangıç</label>
                                <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full text-sm p-2 bg-white dark:bg-black dark:text-white border border-gray-200 dark:border-zinc-800 rounded-lg outline-none focus:ring-2 focus:ring-blue-500/50" />
                              </div>
                              <div>
                                <label className="text-xs font-bold text-gray-500 dark:text-zinc-500 block mb-1 ml-1">Bitiş</label>
                                <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-full text-sm p-2 bg-white dark:bg-black dark:text-white border border-gray-200 dark:border-zinc-800 rounded-lg outline-none focus:ring-2 focus:ring-blue-500/50" />
                              </div>
                           </div>
                           <button onClick={() => generateReport()} className="w-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold py-2.5 rounded-xl transition-colors flex justify-center shadow-lg shadow-blue-600/20">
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
                {/* Spending Alerts */}
                {dashboardSettings.showAlerts && (
                  <SpendingAlerts
                    reportData={reportData}
                    onAlertClick={handleAlertClick}
                  />
                )}

                {/* Top Row: Total & Date Range - True Black Compatible */}
                <div className="grid grid-cols-2 gap-4 mb-4">
                    <div className="bg-white/65 dark:bg-zinc-900/50 backdrop-blur-xl border border-white/50 dark:border-white/5 rounded-2xl p-6 text-slate-800 dark:text-white shadow-xl shadow-slate-200/50 dark:shadow-black/50 flex flex-col justify-center relative overflow-hidden group">
                        <div className="absolute top-0 right-0 w-16 h-16 bg-blue-400/10 dark:bg-blue-500/10 rounded-full blur-xl -mr-8 -mt-8"></div>
                        <div className="text-xs font-bold uppercase tracking-wider opacity-50 mb-1">Toplam Harcama</div>
                        <div className="text-2xl sm:text-3xl font-black tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-slate-900 to-slate-700 dark:from-white dark:to-zinc-400">
                            {formatCurrency(reportData.totalSpent)}
                        </div>
                    </div>

                    <div className="bg-white/65 dark:bg-zinc-900/50 backdrop-blur-xl border border-white/50 dark:border-white/5 rounded-2xl p-6 text-slate-800 dark:text-white shadow-xl shadow-slate-200/50 dark:shadow-black/50 flex flex-col justify-center relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-16 h-16 bg-purple-400/10 dark:bg-purple-500/10 rounded-full blur-xl -mr-8 -mt-8"></div>
                        <div className="text-xs font-bold uppercase tracking-wider opacity-50 mb-1">Tarih Aralığı</div>
                        <div className="text-lg font-bold tracking-tight leading-snug">
                            {formatDateRange(reportData.startDate, reportData.endDate)}
                        </div>
                    </div>
                </div>

                {/* Quick Stats Cards */}
                {dashboardSettings.showQuickStats && (
                  <QuickStatsCards reportData={reportData} />
                )}

                {/* Comparison Chart */}
                {dashboardSettings.showComparison && (selectedDatePreset === 'thisMonth' || selectedDatePreset === 'prevMonth' || selectedDatePreset === 'thisYear') && reportData.comparisonData && (
                    <MonthComparisonChart
                        data={reportData.comparisonData}
                        config={reportData.comparisonConfig}
                        type={reportData.comparisonType || 'daily'}
                    />
                )}

                {/* Pie Chart Section */}
                {dashboardSettings.showPieChart && (
                  <div>
                     <PieChartSection
                       categories={reportData.categories}
                       onCategoryClick={handleCategoryClick}
                     />
                  </div>
                )}

                {/* Category List */}
                {dashboardSettings.showCategories && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4 pb-12">
                      {reportData.categories.map((cat, index) => (
                          <CategoryCard
                              key={cat.categoryId}
                              category={cat}
                              gradientClass={RICH_GRADIENTS[index % RICH_GRADIENTS.length]}
                          />
                      ))}
                  </div>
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