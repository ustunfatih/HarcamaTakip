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
import { Loader2, Key, AlertCircle, CalendarDays, CalendarRange, History, SlidersHorizontal, Sun, Moon, ArrowLeft, CalendarMinus, Check, Share2, Download, Bell, Zap, Gauge, TrendingUp, PieChart, LayoutGrid, Calendar, Activity, Clock, Beaker } from 'lucide-react';
import { GelecekTab } from './components/GelecekTab';

// YNAB token should be provided via environment variable or user input
// Never commit API tokens to source code
const DEFAULT_TOKEN = import.meta.env?.VITE_YNAB_TOKEN || '';

// Flags with iOS Colors
const FLAGS = [
  { value: '', label: 'Tümü', color: 'bg-dssSecondaryLabel' },
  { value: 'orange', label: 'Barış Sinan', color: 'bg-orange-500' },
  { value: 'purple', label: 'Şengül', color: 'bg-purple-500' },
  { value: 'fatih', label: 'Fatih', color: 'bg-blue-500' },
];

const RICH_GRADIENTS = [
    'bg-gradient-to-br from-blue-600 via-indigo-600 to-indigo-800',
    'bg-gradient-to-br from-orange-500 via-red-500 to-rose-600',
    'bg-gradient-to-br from-teal-500 via-emerald-500 to-green-600',
    'bg-gradient-to-br from-purple-600 via-fuchsia-600 to-pink-600',
    'bg-gradient-to-br from-slate-600 via-slate-700 to-gray-800',
    'bg-gradient-to-br from-cyan-500 via-blue-500 to-blue-600',
    'bg-gradient-to-br from-amber-500 via-orange-400 to-yellow-600',
    'bg-gradient-to-br from-violet-600 via-purple-700 to-indigo-900',
];

const MONTH_NAMES = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
type Theme = 'light' | 'dark';

const SkeletonReport = () => (
  <div className="w-full max-w-[480px] mt-4 px-4 mx-auto animate-pulse">
    <div className="grid grid-cols-2 gap-4 mb-4">
      <div className="h-32 bg-gray-200/50 dark:bg-zinc-800/50 rounded-[16px]"></div>
      <div className="h-32 bg-gray-200/50 dark:bg-zinc-800/50 rounded-[16px]"></div>
    </div>
    <div className="h-64 bg-gray-200/50 dark:bg-zinc-800/50 rounded-[16px] mb-4"></div>
    <div className="h-72 bg-gray-200/50 dark:bg-zinc-800/50 rounded-[16px] mb-4"></div>
    <div className="space-y-4">
      {[1, 2, 3].map(i => (
        <div key={i} className="h-28 bg-gray-200/50 dark:bg-zinc-800/50 rounded-[16px]"></div>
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

      const categoryMap: { [key: string]: CategorySpending } = {};
      let totalSpent = 0;
      transactions.forEach(t => {
        const catName = t.category_name || 'Kategorisiz';
        if (catName === 'Split') return;
        const realAmount = -t.amount / 1000; 
        totalSpent += realAmount;
        const catId = t.category_id || 'uncategorized';
        if (!categoryMap[catId]) { categoryMap[catId] = { categoryId: catId, categoryName: catName, totalAmount: 0, transactions: [], color: '' }; }
        categoryMap[catId].totalAmount += realAmount;
        categoryMap[catId].transactions.push(t);
      });

      setReportData({
        totalSpent, startDate: useStart, endDate: useEnd, categories: Object.values(categoryMap).sort((a, b) => b.totalAmount - a.totalAmount),
        comparisonData: comparisonData.length > 0 ? comparisonData : undefined, comparisonConfig, comparisonType: comparisonConfig?.type || 'daily'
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

  // --- RENDERERS ---

  const renderTokenInput = () => (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white dark:bg-zinc-900 rounded-[24px] p-8 shadow-glass dark:shadow-glass-dark border border-black/5 dark:border-white/10">
        <div className="flex flex-col items-center mb-8">
            <div className="w-20 h-20 bg-dssPrimary/10 rounded-full flex items-center justify-center mb-4">
                <Key className="w-8 h-8 text-dssPrimary" />
            </div>
            <h1 className="text-[28px] font-bold text-dssLabel dark:text-white tracking-tight">YNAB'a Bağlan</h1>
            <p className="text-dssSecondaryLabel text-center mt-2 leading-relaxed">
              Kişisel Erişim Token'ınızı girerek harcamalarınızı analiz edin.
            </p>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); loadInitialData(token); }} className="space-y-6">
          <div className="space-y-2">
            <input 
              type="password" value={token} onChange={(e) => setToken(e.target.value)}
              className="w-full h-[50px] px-4 bg-dssBackground dark:bg-black border-none rounded-[12px] text-[17px] text-dssLabel dark:text-white placeholder-dssTertiaryLabel focus:ring-2 focus:ring-dssPrimary/50 outline-none transition-all"
              placeholder="Token giriniz..." required
            />
          </div>
          {error && <div className="p-4 bg-dssError/10 text-dssError rounded-[12px] text-sm flex items-center"><AlertCircle className="w-4 h-4 mr-2"/> {error}</div>}
          <button type="submit" disabled={isLoading} className="w-full h-[50px] bg-dssPrimary hover:bg-blue-600 text-white font-semibold rounded-[12px] text-[17px] transition-transform active:scale-95 flex justify-center items-center">
            {isLoading ? <Loader2 className="animate-spin" /> : 'Devam Et'}
          </button>
        </form>
      </div>
    </div>
  );

  const renderConfig = () => (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white dark:bg-zinc-900 rounded-[24px] shadow-glass dark:shadow-glass-dark border border-black/5 dark:border-white/10 overflow-hidden">
        <div className="p-6 border-b border-black/5 dark:border-white/10">
            <h2 className="text-[22px] font-bold text-dssLabel dark:text-white">Yapılandırma</h2>
            <p className="text-dssSecondaryLabel text-sm mt-1">Raporunuz için kaynak seçin.</p>
        </div>
        <div className="p-0">
            {/* iOS List Style Config */}
            <div className="divide-y divide-black/5 dark:divide-white/10">
                <div className="p-4 flex flex-col space-y-2">
                    <label className="text-[13px] font-semibold text-dssSecondaryLabel uppercase">Bütçe</label>
                    <select value={selectedBudget} onChange={(e) => { setSelectedBudget(e.target.value); const s = new YNABService(token); fetchAccounts(s, e.target.value); }}
                        className="w-full h-[44px] bg-transparent text-[17px] text-dssPrimary outline-none">
                        {budgets.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                    </select>
                </div>
                <div className="p-4 flex flex-col space-y-2">
                    <label className="text-[13px] font-semibold text-dssSecondaryLabel uppercase">Hesap</label>
                    <select value={selectedAccount} onChange={(e) => setSelectedAccount(e.target.value)}
                        className="w-full h-[44px] bg-transparent text-[17px] text-dssPrimary outline-none">
                        <option value="all">Tüm Hesaplar</option>
                        {accounts.map(a => <option key={a.id} value={a.id}>{a.name} ({formatCurrency(a.balance / 1000)})</option>)}
                    </select>
                </div>
            </div>
        </div>
        <div className="p-6 bg-dssBackground dark:bg-black/50 border-t border-black/5 dark:border-white/10">
            {error && <div className="mb-4 text-dssError text-sm flex items-center"><AlertCircle className="w-4 h-4 mr-2"/> {error}</div>}
            <button onClick={() => generateReport()} disabled={isLoading} className="w-full h-[50px] bg-dssSuccess hover:bg-green-600 text-white font-bold rounded-[12px] text-[17px] transition-transform active:scale-95 flex justify-center items-center shadow-lg shadow-green-500/20">
                {isLoading ? <Loader2 className="animate-spin" /> : 'Raporu Oluştur'}
            </button>
        </div>
      </div>
    </div>
  );

  const renderReport = () => {
    if (isLoading || !reportData) {
        return <div className="min-h-screen flex flex-col items-center pb-12"><div className="sticky top-0 z-30 w-full h-20 bg-white/80 dark:bg-black/80 backdrop-blur-xl"></div><SkeletonReport /></div>;
    }

    return (
      <div className="min-h-screen flex flex-col items-center pb-12">
        {/* Sticky Header - Liquid Glass */}
        <div className="sticky top-0 z-30 w-full bg-white/75 dark:bg-black/75 backdrop-blur-xl border-b border-black/5 dark:border-white/10 transition-all pt-[calc(env(safe-area-inset-top)+8px)] pb-3 px-4">
            <div className="w-full max-w-[480px] mx-auto">
                <div className="flex justify-between items-center mb-4">
                    {!isSharedView ? (
                        <button onClick={() => setStep(2)} className="flex items-center text-dssPrimary font-medium text-[17px]">
                            <ArrowLeft className="w-5 h-5 mr-1" /> Ayarlar
                        </button>
                    ) : <span className="text-xs font-bold text-dssSecondaryLabel bg-black/5 px-2 py-1 rounded">Salt Okunur</span>}
                    
                    <div className="flex items-center space-x-2">
                        {/* Share Button */}
                        <button 
                            onClick={handleShare}
                            disabled={copySuccess}
                            className={`w-8 h-8 flex items-center justify-center rounded-full transition-all ${
                                copySuccess 
                                    ? 'bg-dssSuccess text-white' 
                                    : 'bg-black/5 dark:bg-white/10 text-dssLabel dark:text-white hover:bg-black/10 dark:hover:bg-white/20'
                            }`}
                        >
                            {copySuccess ? <Check size={16} /> : <Share2 size={16} />}
                        </button>

                         {/* Download Button */}
                        <button 
                            onClick={handleDownload}
                            className="w-8 h-8 flex items-center justify-center rounded-full bg-black/5 dark:bg-white/10 text-dssLabel dark:text-white hover:bg-black/10 dark:hover:bg-white/20 transition-all"
                        >
                            <Download size={16} />
                        </button>

                        {/* Theme Toggle */}
                        <button onClick={toggleTheme} className="w-8 h-8 flex items-center justify-center rounded-full bg-black/5 dark:bg-white/10 text-dssLabel dark:text-white hover:bg-black/10 dark:hover:bg-white/20 transition-all">
                            {theme === 'dark' ? <Moon size={16}/> : <Sun size={16}/>}
                        </button>
                    </div>
                </div>

                {/* Tab Navigation */}
                {!isSharedView && (
                  <div className="flex items-center justify-center gap-1 p-1 bg-[#F5F5F7] dark:bg-[#2C2C2E] rounded-[10px] mb-4">
                    <button
                      onClick={() => setActiveTab('ana')}
                      className={`flex-1 flex items-center justify-center gap-1.5 h-[32px] rounded-[8px] text-[13px] font-semibold transition-all ${
                        activeTab === 'ana'
                          ? 'bg-white dark:bg-[#3C3C3E] text-[#1D1D1F] dark:text-white shadow-sm'
                          : 'text-[#6E6E73] dark:text-[#8E8E93]'
                      }`}
                    >
                      <PieChart size={14} />
                      <span>Ana Rapor</span>
                    </button>
                    <button
                      onClick={() => setActiveTab('gelecek')}
                      className={`flex-1 flex items-center justify-center gap-1.5 h-[32px] rounded-[8px] text-[13px] font-semibold transition-all ${
                        activeTab === 'gelecek'
                          ? 'bg-white dark:bg-[#3C3C3E] text-[#1D1D1F] dark:text-white shadow-sm'
                          : 'text-[#6E6E73] dark:text-[#8E8E93]'
                      }`}
                    >
                      <Clock size={14} />
                      <span>Gelecek</span>
                    </button>
                    <button
                      onClick={() => setActiveTab('deneysel')}
                      className={`flex-1 flex items-center justify-center gap-1.5 h-[32px] rounded-[8px] text-[13px] font-semibold transition-all ${
                        activeTab === 'deneysel'
                          ? 'bg-white dark:bg-[#3C3C3E] text-[#1D1D1F] dark:text-white shadow-sm'
                          : 'text-[#6E6E73] dark:text-[#8E8E93]'
                      }`}
                    >
                      <Beaker size={14} />
                      <span>Deneysel</span>
                    </button>
                  </div>
                )}

                {!isSharedView && (
                  <div className="space-y-4">
                     {/* Flag Selector - Pill Style (shown for all tabs) */}
                     <div className="flex space-x-2 overflow-x-auto pb-1 no-scrollbar -mx-2 px-2 snap-x">
                        {FLAGS.map(flag => {
                            const active = selectedFlag === flag.value;
                            return (
                                <button key={flag.value} onClick={() => handleFlagChange(flag.value)}
                                    className={`flex-shrink-0 snap-start h-[32px] px-4 rounded-full text-[13px] font-medium transition-all border border-transparent
                                        ${active
                                            ? `${flag.color} text-white shadow-md`
                                            : 'bg-white dark:bg-zinc-800 text-dssSecondaryLabel border-black/5 dark:border-white/10'
                                        }`}
                                >
                                    {flag.label}
                                </button>
                            );
                        })}
                     </div>

                     {/* Date Presets - Only show for Ana Rapor tab */}
                     {activeTab === 'ana' && (
                       <>
                         <div className="flex space-x-3 overflow-x-auto pb-1 no-scrollbar -mx-2 px-2 snap-x">
                            {[
                              { id: 'custom', icon: SlidersHorizontal, label: 'Özel' },
                              { id: 'prevMonth', icon: CalendarMinus, label: 'Geçen Ay' },
                              { id: 'thisMonth', icon: CalendarDays, label: 'Bu Ay' },
                              { id: 'thisYear', icon: CalendarRange, label: 'Bu Yıl' },
                              { id: 'lastYear', icon: History, label: 'Son 1 Yıl' }
                            ].map((btn) => {
                               const isActive = selectedDatePreset === btn.id;
                               return (
                                 <button key={btn.id} onClick={() => handleDatePreset(btn.id as any)}
                                    className={`flex-shrink-0 snap-start h-[36px] px-3.5 rounded-[10px] flex items-center space-x-2 transition-all border
                                        ${isActive
                                            ? 'bg-dssLabel dark:bg-white text-white dark:text-black border-transparent shadow-lg'
                                            : 'bg-white/60 dark:bg-zinc-900/60 text-dssLabel dark:text-white border-black/5 dark:border-white/10 hover:bg-white dark:hover:bg-zinc-800'
                                        }
                                    `}
                                 >
                                    <btn.icon size={14} className={isActive ? 'opacity-100' : 'opacity-60'} />
                                    <span className="text-[13px] font-semibold whitespace-nowrap">{btn.label}</span>
                                 </button>
                               );
                            })}
                         </div>

                         {/* Custom Date Input */}
                         {showCustomDateInput && (
                            <div className="bg-white dark:bg-zinc-900 p-4 rounded-[16px] border border-black/5 dark:border-white/10 shadow-lg animate-in fade-in slide-in-from-top-2">
                               <div className="grid grid-cols-2 gap-3 mb-3">
                                  <div><label className="text-[11px] font-bold text-dssSecondaryLabel uppercase mb-1 block">Başlangıç</label><input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full p-2 bg-dssBackground dark:bg-black rounded-[8px] text-sm" /></div>
                                  <div><label className="text-[11px] font-bold text-dssSecondaryLabel uppercase mb-1 block">Bitiş</label><input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-full p-2 bg-dssBackground dark:bg-black rounded-[8px] text-sm" /></div>
                               </div>
                               <button onClick={() => generateReport()} className="w-full bg-dssPrimary text-white h-[44px] rounded-[12px] text-sm font-bold">Uygula</button>
                            </div>
                         )}
                       </>
                     )}
                  </div>
                )}
            </div>
        </div>

        {/* Report Content */}
        <div className="w-full max-w-[480px] p-4 mx-auto space-y-4 safe-area-bottom">
            {error && <div className="p-4 bg-red-100 text-red-700 rounded-[16px] text-sm flex items-center"><AlertCircle className="w-4 h-4 mr-2"/> {error}</div>}

            {/* Gelecek Tab Content */}
            {activeTab === 'gelecek' && !isSharedView && (
              <GelecekTab
                token={token}
                budgetId={selectedBudget}
                selectedFlag={selectedFlag}
              />
            )}

            {/* Deneysel Tab Content */}
            {activeTab === 'deneysel' && !isSharedView && (
              <div className="py-12 text-center">
                <Beaker className="w-16 h-16 mx-auto text-[#8E8E93] mb-4 opacity-50" />
                <div className="text-[17px] font-semibold text-[#1D1D1F] dark:text-white mb-2">
                  Deneysel Özellikler
                </div>
                <div className="text-[14px] text-[#6E6E73] dark:text-[#8E8E93] max-w-[280px] mx-auto">
                  Yakında yeni deneysel özellikler burada yer alacak.
                </div>
              </div>
            )}

            {/* Ana Rapor Tab Content */}
            {(activeTab === 'ana' || isSharedView) && (
              <>
                {/* Summary Cards with Animated Counter */}
                <div className="grid grid-cols-2 gap-4">
                    <div className="glass-panel rounded-[16px] p-5 shadow-glass dark:shadow-glass-dark">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-dssSecondaryLabel mb-1">Toplam</div>
                        <AnimatedCounter
                            value={reportData.totalSpent}
                            format="currency"
                            className="text-[22px] sm:text-[26px] font-bold tracking-tight text-dssLabel dark:text-white leading-none"
                        />
                    </div>
                    <div className="glass-panel rounded-[16px] p-5 shadow-glass dark:shadow-glass-dark">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-dssSecondaryLabel mb-1">Aralık</div>
                        <div className="text-[15px] sm:text-[17px] font-semibold tracking-tight text-dssLabel dark:text-white leading-tight">
                            {formatDateRange(reportData.startDate, reportData.endDate)}
                        </div>
                    </div>
                </div>

                {/* Spending Alerts - Collapsible */}
                <CollapsibleSection
                title="Uyarılar ve Bildirimler"
                subtitle="Harcama analizi"
                icon={<Bell className="w-4 h-4" />}
                defaultExpanded={true}
                storageKey="alerts"
            >
                <SpendingAlerts reportData={reportData} />
            </CollapsibleSection>

            {/* Quick Stats - Collapsible */}
            <CollapsibleSection
                title="Hızlı İstatistikler"
                subtitle="Özet bilgiler"
                icon={<Zap className="w-4 h-4" />}
                defaultExpanded={true}
                storageKey="quick_stats"
            >
                <QuickStatsCards reportData={reportData} />
            </CollapsibleSection>

            {/* Budget Gauge - Collapsible */}
            <CollapsibleSection
                title="Bütçe Durumu"
                subtitle="Aylık hedef takibi"
                icon={<Gauge className="w-4 h-4" />}
                defaultExpanded={true}
                storageKey="budget_gauge"
            >
                <RadialBudgetGauge
                    spent={reportData.totalSpent}
                    budget={50000}
                    label="Aylık Bütçe"
                />
            </CollapsibleSection>

            {/* Spending Velocity - Collapsible */}
            <CollapsibleSection
                title="Harcama Hızı"
                subtitle="Tempo analizi"
                icon={<Zap className="w-4 h-4" />}
                defaultExpanded={true}
                storageKey="velocity"
            >
                <SpendingVelocityMeter reportData={reportData} monthlyBudget={50000} />
            </CollapsibleSection>

            {/* Goal Progress - Collapsible */}
            <CollapsibleSection
                title="Tasarruf Hedefleri"
                subtitle="İlerleme takibi"
                icon={<TrendingUp className="w-4 h-4" />}
                defaultExpanded={false}
                storageKey="goals"
            >
                <GoalProgressTracker />
            </CollapsibleSection>

            {/* Comparison Chart - Collapsible */}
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

            {/* Day of Week Chart - Collapsible */}
            <CollapsibleSection
                title="Haftalık Dağılım"
                subtitle="Günlere göre harcama"
                icon={<Calendar className="w-4 h-4" />}
                defaultExpanded={true}
                storageKey="day_of_week"
            >
                <DayOfWeekChart reportData={reportData} />
            </CollapsibleSection>

            {/* Spending Heatmap - Collapsible */}
            <CollapsibleSection
                title="Harcama Haritası"
                subtitle="Günlük yoğunluk"
                icon={<Activity className="w-4 h-4" />}
                defaultExpanded={false}
                storageKey="heatmap"
            >
                <SpendingHeatmapCalendar reportData={reportData} />
            </CollapsibleSection>

            {/* Comparative Spending Rings - Collapsible */}
            <CollapsibleSection
                title="Kategori Halkaları"
                subtitle="Apple Watch tarzı"
                icon={<Gauge className="w-4 h-4" />}
                defaultExpanded={false}
                storageKey="spending_rings"
            >
                <ComparativeSpendingRings reportData={reportData} />
            </CollapsibleSection>

            {/* Pie Chart - Collapsible */}
            <CollapsibleSection
                title="Kategori Dağılımı"
                subtitle="Pasta grafik"
                icon={<PieChart className="w-4 h-4" />}
                defaultExpanded={true}
                storageKey="pie_chart"
            >
                <PieChartSection categories={reportData.categories} />
            </CollapsibleSection>

            {/* Category Details - Collapsible */}
            <CollapsibleSection
                title="Kategori Detayları"
                subtitle={`${reportData.categories.length} kategori`}
                icon={<LayoutGrid className="w-4 h-4" />}
                defaultExpanded={true}
                storageKey="categories"
            >
                <div className="space-y-4">
                    {reportData.categories.map((cat, index) => (
                        <CategoryCard key={cat.categoryId} category={cat} gradientClass={RICH_GRADIENTS[index % RICH_GRADIENTS.length]} />
                    ))}
                </div>
            </CollapsibleSection>

                <div className="pt-8 pb-4 text-center opacity-40">
                    <p className="text-[10px] font-semibold uppercase tracking-widest">YNAB ile Güvenli Veri</p>
                </div>
              </>
            )}
        </div>
      </div>
    );
  };

  return <div className="min-h-screen font-sans">{step === 1 && renderTokenInput()}{step === 2 && renderConfig()}{step === 3 && renderReport()}</div>;
};

export default App;