
import React, { useState, useEffect } from 'react';
import { YNABService } from './services/ynabService';
import { YNABBudgetSummary, YNABAccount, ReportData, CategorySpending, YNABTransaction, ComparisonDataPoint } from './types';
import { CategoryCard } from './components/CategoryCard';
import { PieChartSection } from './components/PieChartSection';
import { MonthComparisonChart } from './components/MonthComparisonChart';
import { formatCurrency, formatDateRange, decompressData } from './utils';
import { Loader2, Wallet, Key, AlertCircle, HelpCircle, CalendarDays, CalendarRange, History, SlidersHorizontal } from 'lucide-react';

// Default token provided by user
const DEFAULT_TOKEN = 'g7lIv1H9ZuRqnpHGVgGWkblg4HPMCugg-89lZ_RvRnE';

// Customized Flags with distinct Active/Inactive styles
const FLAGS = [
  { 
    value: '', 
    label: 'Tümü', 
    activeClass: 'bg-slate-700 text-white shadow-lg shadow-slate-700/30 ring-0',
    inactiveClass: 'bg-white/40 text-slate-600 hover:bg-white/60 border border-white/50'
  },
  { 
    value: 'orange', 
    label: 'Barış Sinan', 
    activeClass: 'bg-orange-500 text-white shadow-lg shadow-orange-500/30 ring-0', 
    inactiveClass: 'bg-orange-50/40 text-orange-700 hover:bg-orange-100/50 border border-orange-200/30'
  },
  { 
    value: 'purple', 
    label: 'Şengül', 
    activeClass: 'bg-purple-600 text-white shadow-lg shadow-purple-500/30 ring-0', 
    inactiveClass: 'bg-purple-50/40 text-purple-700 hover:bg-purple-100/50 border border-purple-200/30'
  },
  { 
    value: 'fatih', 
    label: 'Fatih', 
    activeClass: 'bg-blue-600 text-white shadow-lg shadow-blue-500/30 ring-0', 
    inactiveClass: 'bg-blue-50/40 text-blue-700 hover:bg-blue-100/50 border border-blue-200/30'
  },
];

// Rich Gradients specifically ordered to alternate temperatures (Cold -> Hot -> Nature -> Deep)
// to ensure neighboring cards are visually distinct.
const RICH_GRADIENTS = [
    // 1. Deep Blue/Indigo (Cold/Professional)
    'bg-gradient-to-br from-blue-600 via-indigo-600 to-indigo-800 shadow-indigo-500/30',
    // 2. Vibrant Orange/Red (Hot/Energetic)
    'bg-gradient-to-br from-orange-500 via-red-500 to-rose-600 shadow-orange-500/30',
    // 3. Teal/Emerald (Nature/Fresh)
    'bg-gradient-to-br from-teal-500 via-emerald-500 to-green-600 shadow-emerald-500/30',
    // 4. Purple/Pink (Creative/Playful)
    'bg-gradient-to-br from-purple-600 via-fuchsia-600 to-pink-600 shadow-purple-500/30',
    // 5. Slate/Dark (Neutral/Strong)
    'bg-gradient-to-br from-slate-600 via-slate-700 to-gray-800 shadow-slate-500/30',
    // 6. Cyan/Blue (Bright/Clear)
    'bg-gradient-to-br from-cyan-500 via-blue-500 to-blue-600 shadow-cyan-500/30',
    // 7. Amber/Yellow (Warm/Caution)
    'bg-gradient-to-br from-amber-500 via-orange-400 to-yellow-600 shadow-amber-500/30',
    // 8. Violet/Deep Purple (Mysterious)
    'bg-gradient-to-br from-violet-600 via-purple-700 to-indigo-900 shadow-violet-500/30',
];

const MONTH_NAMES = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];

const App: React.FC = () => {
  // Setup State
  const [token, setToken] = useState<string>(DEFAULT_TOKEN);
  const [step, setStep] = useState<number>(DEFAULT_TOKEN ? 2 : 1);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSharedView, setIsSharedView] = useState(false);

  // YNAB Data State
  const [budgets, setBudgets] = useState<YNABBudgetSummary[]>([]);
  const [selectedBudget, setSelectedBudget] = useState<string>('');
  const [accounts, setAccounts] = useState<YNABAccount[]>([]);
  const [selectedAccount, setSelectedAccount] = useState<string>('all');
  const [selectedFlag, setSelectedFlag] = useState<string>('');
  
  // Date Helper: Formats Date object to YYYY-MM-DD using Local Time (not UTC)
  const toLocalDateString = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const today = new Date();
  // Initial State: First day of current month to Last day of current month
  const initialStart = toLocalDateString(new Date(today.getFullYear(), today.getMonth(), 1));
  const initialEnd = toLocalDateString(new Date(today.getFullYear(), today.getMonth() + 1, 0));
  
  const [startDate, setStartDate] = useState<string>(initialStart);
  const [endDate, setEndDate] = useState<string>(initialEnd);
  
  // UI State for Custom Date Picker in Report View
  const [showCustomDateInput, setShowCustomDateInput] = useState(false);
  // Track which preset is active for visual highlighting
  const [selectedDatePreset, setSelectedDatePreset] = useState<string>('thisMonth');

  // Report Data State
  const [reportData, setReportData] = useState<ReportData | null>(null);

  // Check for shared data in URL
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
      
      // 1. Fetch Main Transactions
      const transactions = await service.getTransactions(
          useBudget, 
          useAccount, 
          useStart, 
          useEnd,
          useFlag || null
      );
      
      // 2. Comparison Logic (Cumulative)
      let comparisonData: ComparisonDataPoint[] = [];
      let comparisonType: 'daily' | 'monthly' = 'daily';

      // --- LOGIC FOR THIS MONTH (Cumulative Daily) ---
      if (usePreset === 'thisMonth') {
         comparisonType = 'daily';
         
         // Previous Month Calculation
         const currStart = new Date(useStart);
         const prevStart = new Date(currStart.getFullYear(), currStart.getMonth() - 1, 1);
         const prevEnd = new Date(currStart.getFullYear(), currStart.getMonth(), 0);
         
         const prevTransactions = await service.getTransactions(
            useBudget,
            useAccount,
            toLocalDateString(prevStart),
            toLocalDateString(prevEnd),
            useFlag || null
         );

         // Raw Spending Maps
         const dailySpending: Record<number, number> = {};
         const prevSpending: Record<number, number> = {};
         
         // Fill Current
         transactions.forEach(t => {
            if (t.category_name === 'Split') return;
            const d = new Date(t.date).getDate();
            const amt = Math.abs(t.amount / 1000);
            dailySpending[d] = (dailySpending[d] || 0) + amt;
         });

         // Fill Previous
         prevTransactions.forEach(t => {
            if (t.category_name === 'Split') return;
            const d = new Date(t.date).getDate();
            const amt = Math.abs(t.amount / 1000);
            prevSpending[d] = (prevSpending[d] || 0) + amt;
         });

         // Calculate Cumulative Totals for 31 days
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
      // --- LOGIC FOR THIS YEAR (Cumulative Monthly) ---
      else if (usePreset === 'thisYear') {
          comparisonType = 'monthly';

          // Current Start is Jan 1 of Current Year
          const currDate = new Date(useStart);
          const currentYear = currDate.getFullYear();

          // Previous Year Full Range (Jan 1 - Dec 31)
          const prevStart = new Date(currentYear - 1, 0, 1);
          const prevEnd = new Date(currentYear - 1, 11, 31);
          
          const prevTransactions = await service.getTransactions(
              useBudget,
              useAccount,
              toLocalDateString(prevStart),
              toLocalDateString(prevEnd),
              useFlag || null
          );

          // Raw Spending Maps
          const monthlySpending: Record<number, number> = {};
          const prevMonthlySpending: Record<number, number> = {};

          // Fill Current (useStart to useEnd covers Jan 1 to Now)
          transactions.forEach(t => {
              if (t.category_name === 'Split') return;
              const m = new Date(t.date).getMonth(); // 0-11
              const amt = Math.abs(t.amount / 1000);
              monthlySpending[m] = (monthlySpending[m] || 0) + amt;
          });

          // Fill Previous (Full Year)
          prevTransactions.forEach(t => {
              if (t.category_name === 'Split') return;
              const m = new Date(t.date).getMonth(); // 0-11
              const amt = Math.abs(t.amount / 1000);
              prevMonthlySpending[m] = (prevMonthlySpending[m] || 0) + amt;
          });

          // Calculate Cumulative Totals for 12 months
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

      // 3. Process Main Report Data
      const categoryMap: { [key: string]: CategorySpending } = {};
      let totalSpent = 0;

      transactions.forEach(t => {
        const catName = t.category_name || 'Kategorisiz';
        
        // --- Logic: Ignore 'Split' category ---
        if (catName === 'Split') return;
        // ---------------------------------------------

        const realAmount = Math.abs(t.amount / 1000); 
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
        comparisonType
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

  const handleDatePreset = (preset: 'custom' | 'thisMonth' | 'thisYear' | 'lastYear') => {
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
      // Pass the preset explicitly to ensure logic in generateReport catches it immediately
      generateReport(s, e, undefined, undefined, undefined, preset);
  };

  const handleFlagChange = (newFlagValue: string) => {
      setSelectedFlag(newFlagValue);
      generateReport(startDate, endDate, newFlagValue);
  };

  // --- Views ---

  const renderTokenInput = () => (
    <div className="max-w-md mx-auto mt-20 p-8 bg-white/70 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/40">
      <div className="flex flex-col items-center mb-6">
        <div className="w-16 h-16 bg-blue-100/50 rounded-full flex items-center justify-center mb-4 backdrop-blur-sm">
            <Key className="w-8 h-8 text-blue-600" />
        </div>
        <h1 className="text-2xl font-bold text-gray-800">YNAB ile Bağlan</h1>
        <p className="text-gray-500 text-center mt-2">
          Devam etmek için YNAB Personal Access Token giriniz.
        </p>
      </div>
      
      <form onSubmit={handleTokenSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Personal Access Token</label>
          <input 
            type="password" 
            value={token}
            onChange={(e) => setToken(e.target.value)}
            className="w-full p-3 bg-white/50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
            placeholder="Token buraya yapıştırın"
            required
          />
        </div>
        
        {error && (
            <div className="p-3 bg-red-50/80 backdrop-blur-sm text-red-600 rounded-xl text-sm flex items-center border border-red-100">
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
          <p className="text-gray-600 font-medium">Bütçeler yükleniyor...</p>
        </div>
      );
    }

    return (
      <div className="max-w-xl mx-auto mt-10 p-8 bg-white/70 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/40">
        <h2 className="text-xl font-bold mb-6 flex items-center text-gray-800">
           <Wallet className="mr-2 text-blue-500"/> Manuel Ayarlar
        </h2>
        
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Bütçe Seçin</label>
            <select 
              value={selectedBudget} 
              onChange={(e) => handleBudgetChange(e.target.value)}
              className="w-full p-3 bg-white/50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
            >
              {budgets.map(b => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </div>
  
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Hesap / Kart Seçin</label>
            <select 
              value={selectedAccount} 
              onChange={(e) => setSelectedAccount(e.target.value)}
              className="w-full p-3 bg-white/50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
            >
              <option value="all">Tüm Hesaplar</option>
              {accounts.map(a => (
                <option key={a.id} value={a.id}>{a.name} ({formatCurrency(a.balance / 1000)})</option>
              ))}
            </select>
          </div>
  
          {error && (
              <div className="p-3 bg-red-50 text-red-600 rounded-lg text-sm flex items-center">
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
    if (!reportData) return null;

    return (
      <div className="min-h-screen flex flex-col items-center pb-12">
        
        {/* STICKY HEADER - LIQUID GLASS EFFECT */}
        {/* Transparency increased: bg-white/80 instead of bg-gray-50/95 */}
        <div className="sticky top-0 z-30 w-full flex flex-col items-center bg-white/80 backdrop-blur-xl border-b border-white/50 shadow-sm transition-all pb-3 pt-4 px-2 sm:px-0">
            <div className="w-full max-w-[480px]">
                
                {/* Toolbar */}
                <div className="w-full mb-3 flex flex-col sm:flex-row justify-between items-center gap-3">
                    {!isSharedView ? (
                        <button onClick={() => setStep(2)} className="text-gray-500 hover:text-black font-medium text-sm self-start sm:self-center transition-colors">
                            &larr; Ayarlar
                        </button>
                    ) : (
                        <div className="text-xs font-bold text-blue-600 bg-blue-100/50 border border-blue-200 px-3 py-1 rounded-full backdrop-blur-sm">
                            Salt Okunur
                        </div>
                    )}
                </div>

                {/* Quick Filters Section */}
                {!isSharedView && (
                  <div className="space-y-3">
                     
                     {/* Flag Selector - Glass Container */}
                     <div className="bg-white/40 p-1.5 rounded-xl shadow-sm border border-white/60 flex space-x-2 backdrop-blur-md">
                        {FLAGS.map(flag => (
                            <button
                               key={flag.value}
                               onClick={() => handleFlagChange(flag.value)}
                               className={`flex-1 py-2 px-1 rounded-lg text-sm font-semibold transition-all ${
                                   selectedFlag === flag.value 
                                   ? flag.activeClass
                                   : flag.inactiveClass
                               }`}
                            >
                               {flag.label}
                            </button>
                        ))}
                     </div>

                     {/* Date Presets - Glass Buttons */}
                     <div className="grid grid-cols-4 gap-2">
                        {[
                          { id: 'custom', icon: SlidersHorizontal, label: 'Özel', sub: 'Tarih' },
                          { id: 'thisMonth', icon: CalendarDays, label: 'Bu', sub: 'Ay' },
                          { id: 'thisYear', icon: CalendarRange, label: 'Bu', sub: 'Yıl' },
                          { id: 'lastYear', icon: History, label: 'Son', sub: '1 Yıl' }
                        ].map((btn) => {
                           const isActive = selectedDatePreset === btn.id;
                           return (
                             <button 
                                key={btn.id}
                                onClick={() => handleDatePreset(btn.id as any)} 
                                className={`flex flex-col items-center justify-center p-2 rounded-xl transition-all duration-200 group
                                    ${isActive 
                                        ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30' 
                                        : 'bg-white/50 text-slate-600 hover:bg-white/80 hover:text-blue-600 border border-white/50 backdrop-blur-sm'
                                    }
                                `}
                             >
                                <btn.icon className={`w-5 h-5 mb-1 opacity-90 ${isActive ? 'text-white' : ''}`} />
                                <span className="text-[10px] font-bold text-center leading-tight">{btn.label}<br/>{btn.sub}</span>
                             </button>
                           );
                        })}
                     </div>

                     {/* Collapsible Custom Date Input */}
                     {showCustomDateInput && (
                        <div className="bg-white/80 p-4 rounded-2xl shadow-lg border border-white/60 backdrop-blur-md animate-in fade-in slide-in-from-top-2">
                           <div className="grid grid-cols-2 gap-3 mb-3">
                              <div>
                                <label className="text-xs font-bold text-gray-500 block mb-1 ml-1">Başlangıç</label>
                                <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full text-sm p-2 bg-white border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500/50" />
                              </div>
                              <div>
                                <label className="text-xs font-bold text-gray-500 block mb-1 ml-1">Bitiş</label>
                                <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-full text-sm p-2 bg-white border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500/50" />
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
        <div className="report-container w-full max-w-[480px] p-2 sm:p-0 mt-4 px-2 sm:px-0">
            
            {error && (
              <div className="mb-4 p-4 bg-red-100/80 border border-red-200/50 backdrop-blur-sm text-red-700 rounded-2xl text-sm flex items-center shadow-sm">
                  <AlertCircle className="w-4 h-4 mr-2 flex-shrink-0"/> {error}
              </div>
            )}
            
            {isLoading && !error && (
               <div className="mb-4 p-8 bg-white/40 backdrop-blur-md border border-white/50 rounded-2xl flex justify-center items-center shadow-sm">
                  <Loader2 className="animate-spin text-blue-600 w-8 h-8"/>
               </div>
            )}

            {/* Top Row: Total & Date Range - UPDATED TO LIQUID GLASS */}
            <div className={`grid grid-cols-2 gap-4 mb-4 ${isLoading ? 'opacity-50 pointer-events-none' : ''}`}>
                <div className="bg-white/65 backdrop-blur-xl border border-white/50 rounded-2xl p-6 text-slate-800 shadow-xl shadow-slate-200/50 flex flex-col justify-center relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-16 h-16 bg-blue-400/10 rounded-full blur-xl -mr-8 -mt-8"></div>
                    <div className="text-xs font-bold uppercase tracking-wider opacity-50 mb-1">Toplam Harcama</div>
                    <div className="text-2xl sm:text-3xl font-black tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-slate-900 to-slate-700">
                        {formatCurrency(reportData.totalSpent)}
                    </div>
                </div>
                
                <div className="bg-white/65 backdrop-blur-xl border border-white/50 rounded-2xl p-6 text-slate-800 shadow-xl shadow-slate-200/50 flex flex-col justify-center relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-16 h-16 bg-purple-400/10 rounded-full blur-xl -mr-8 -mt-8"></div>
                    <div className="text-xs font-bold uppercase tracking-wider opacity-50 mb-1">Tarih Aralığı</div>
                    <div className="text-lg font-bold tracking-tight leading-snug">
                        {formatDateRange(reportData.startDate, reportData.endDate)}
                    </div>
                </div>
            </div>

            {/* Comparison Chart (Cumulative, for This Month or This Year) */}
            {(selectedDatePreset === 'thisMonth' || selectedDatePreset === 'thisYear') && reportData.comparisonData && !isLoading && (
                <MonthComparisonChart 
                    data={reportData.comparisonData} 
                    type={reportData.comparisonType || 'daily'}
                />
            )}

            {/* Pie Chart Section */}
            <div className={isLoading ? 'opacity-50 pointer-events-none' : ''}>
               <PieChartSection categories={reportData.categories} />
            </div>

            {/* Category List */}
            <div className={`space-y-4 pb-8 ${isLoading ? 'opacity-50 pointer-events-none' : ''}`}>
                {reportData.categories.map((cat, index) => (
                    <CategoryCard 
                        key={cat.categoryId} 
                        category={cat}
                        gradientClass={RICH_GRADIENTS[index % RICH_GRADIENTS.length]}
                    />
                ))}
            </div>

            <div className="mt-8 mb-4 text-gray-400 text-[10px] font-medium tracking-widest text-center uppercase opacity-60">
                YNAB Verileriyle Oluşturulmuştur
            </div>
        </div>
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
