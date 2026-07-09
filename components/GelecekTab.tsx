import React, { useState, useEffect, useMemo, useRef, memo } from 'react';
import { YNABService } from '../services/ynabService';
import { FuturePaymentMonth, FutureCategoryBreakdown, ExpandedScheduledTransaction } from '../types';
import { FuturePaymentsChart, MonthDetail } from './FuturePaymentsChart';
import { formatCurrency } from '../utils';
import { fetchScheduledTransactionsShared, getCachedExpandedScheduledTransactions } from '../hooks/useReportData';
import { Calendar, RefreshCw, Clock } from 'lucide-react';
import { AnimatedCounter } from './AnimatedCounter';
import HapticButton from './HapticButton';
import { SegmentedControl } from './SegmentedControl';
import Loader from './ui/Loader';

interface GelecekTabProps { budgetId: string; selectedFlag: string; accountId: string; }

const COLORS = ['#0075FF', '#00C853', '#FF3B30', '#FF9500', '#AF52DE', '#5856D6', '#FF2D55', '#34C759', '#5AC8FA'];
const MONTHS = ['OCAK', 'ŞUBAT', 'MART', 'NİSAN', 'MAYIS', 'HAZİRAN', 'TEMMUZ', 'AĞUSTOS', 'EYLÜL', 'EKİM', 'KASIM', 'ARALIK'];

const GelecekTabComponent: React.FC<GelecekTabProps> = ({ budgetId, selectedFlag, accountId }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<ExpandedScheduledTransaction[]>([]);
  const [selected, setSelected] = useState<FuturePaymentMonth | null>(null);
  const [monthsAhead, setMonthsAhead] = useState(6);

  // Cache key to prevent unnecessary refetches
  const cacheKeyRef = useRef<string>('');
  const latestRequestIdRef = useRef(0);
  const hasInitializedRef = useRef(false);

  const fetchData = async () => {
    const requestId = ++latestRequestIdRef.current;

    const normalizedFlag = selectedFlag || null;
    const cacheKey = `${budgetId}-${accountId}-${selectedFlag}-${monthsAhead}`;

    // Skip if we already have this data
    if (cacheKeyRef.current === cacheKey && expanded.length > 0) {
      if (requestId === latestRequestIdRef.current) {
        setLoading(false);
      }
      return;
    }

    // Reuse shared scheduled cache populated by core report generation when available
    const cachedExpanded = getCachedExpandedScheduledTransactions(
      budgetId,
      accountId,
      normalizedFlag,
      monthsAhead
    );
    if (cachedExpanded) {
      if (requestId === latestRequestIdRef.current) {
        setExpanded(cachedExpanded);
        cacheKeyRef.current = cacheKey;
        hasInitializedRef.current = true;
        setError(null);
        setLoading(false);
      }
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const service = new YNABService();
      const scheduled = await fetchScheduledTransactionsShared(service, budgetId, accountId, normalizedFlag);
      const expandedTxs = getCachedExpandedScheduledTransactions(
        budgetId,
        accountId,
        normalizedFlag,
        monthsAhead
      ) || service.expandScheduledTransactions(scheduled, monthsAhead);
      if (requestId !== latestRequestIdRef.current) return;

      setExpanded(expandedTxs);
      cacheKeyRef.current = cacheKey;
      hasInitializedRef.current = true;
    } catch (err: any) {
      if (requestId !== latestRequestIdRef.current) return;
      setError(err.message || 'Hata oluştu.');
      console.error('[GelecekTab] Error fetching data:', err);
    } finally {
      if (requestId === latestRequestIdRef.current) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    if (budgetId) {
      fetchData();
    }
  }, [budgetId, selectedFlag, accountId, monthsAhead]);

  const monthlyData = useMemo(() => {
    const map: Record<string, any> = {};
    expanded.forEach(t => {
      if (t.amount >= 0) return;
      const d = new Date(t.date); const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (!map[k]) map[k] = { txs: [], total: 0 };
      map[k].txs.push(t); map[k].total += Math.abs(t.amount) / 1000;
    });
    return Object.keys(map).sort().map(k => {
      const [y, mN] = k.split('-').map(Number);
      const d = map[k]; const cMap: Record<string, FutureCategoryBreakdown> = {};
      d.txs.forEach((t: any) => {
        const cId = t.category_id || 'un';
        if (!cMap[cId]) cMap[cId] = { categoryId: cId, categoryName: t.category_name || 'Kategorisiz', amount: 0, color: COLORS[Object.keys(cMap).length % COLORS.length], transactions: [] };
        cMap[cId].amount += Math.abs(t.amount) / 1000; cMap[cId].transactions.push(t);
      });
      return { month: k, label: `${MONTHS[mN - 1]} ${y}`, total: d.total, categories: Object.values(cMap).sort((a, b) => b.amount - a.amount) };
    });
  }, [expanded]);

  const stats = useMemo(() => {
    const total = monthlyData.reduce((s, m) => s + m.total, 0); const recurring = expanded.filter(t => t.isRecurring && t.amount < 0).length;
    return {
      total,
      avg: monthlyData.length ? total / monthlyData.length : 0,
      recurring,
      oneTime: expanded.filter(t => !t.isRecurring && t.amount < 0).length,
      max: monthlyData.reduce((max, m) => m.total > max.total ? m : max, { total: 0, label: '-' })
    };
  }, [monthlyData, expanded]);

  const next30DaysTransactions = useMemo(() => {
    const now = new Date();
    const thirtyDaysLater = new Date();
    thirtyDaysLater.setDate(now.getDate() + 30);

    return expanded
      .filter(t => {
        const d = new Date(t.date);
        return t.amount < 0 && d >= now && d <= thirtyDaysLater;
      })
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [expanded]);

  const next30Total = useMemo(() =>
    next30DaysTransactions.reduce((s, t) => s + Math.abs(t.amount) / 1000, 0),
    [next30DaysTransactions]);

  if (loading) return <div className="py-20 flex flex-col items-center justify-center"><Loader size={40} className="mb-6" /><span className="text-xs font-black text-gray-400 uppercase tracking-widest">YÜKLENİYOR...</span></div>;
  if (error) return <div className="p-8 text-center text-red-500 font-bold fintech-card">{error}<HapticButton onClick={fetchData} className="mt-4 px-6 py-2 bg-orange-500 text-white rounded-full mx-auto">TEKRAR DENE</HapticButton></div>;

  // Handle empty state - only check for expense transactions (amount < 0)
  const expenseTransactions = expanded.filter(t => t.amount < 0);
  if (expenseTransactions.length === 0) {
    return (
      <div className="py-20 flex flex-col items-center justify-center space-y-4">
        <div className="w-20 h-20 rounded-full bg-gray-100 dark:bg-zinc-800 flex items-center justify-center">
          <Calendar size={32} className="text-gray-400" />
        </div>
        <div className="text-center space-y-2">
          <h3 className="text-lg font-black text-gray-900 dark:text-white uppercase tracking-wide">
            Gelecek Ödeme Yok
          </h3>
          <p className="text-xs font-bold text-gray-400 max-w-xs">
            {expanded.length === 0
              ? 'Planlanmış işlem bulunamadı. YNAB\'de zamanlanmış işlem ekleyin.'
              : 'Seçili hesap ve filtrelere göre planlanmış gider bulunamadı. Filtre ayarlarınızı kontrol edin.'}
          </p>
        </div>
        <HapticButton onClick={fetchData} className="mt-4 px-6 py-3 bg-orange-500 text-white rounded-2xl font-black text-xs uppercase tracking-widest flex items-center gap-2">
          <RefreshCw size={16} />
          YENİLE
        </HapticButton>
      </div>
    );
  }

  return (
    <div className="animate-spring-in space-y-8 pb-24 lg:space-y-9">
      {/* Hero Header */}
      <section className="dashboard-panel overflow-hidden px-5 py-6 md:px-6 md:py-7">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(300px,0.9fr)] lg:items-end">
          <div className="space-y-4 text-center lg:text-left">
            <div>
              <span className="mb-2 inline-flex rounded-full bg-orange-500/10 px-3 py-1 text-hig-caption2 font-black uppercase tracking-[0.22em] text-orange-600">
                Önümüzdeki {monthsAhead} Ay
              </span>
              <div className="text-3xl font-black tracking-tighter text-[#191919] dark:text-white sm:text-5xl md:text-6xl">
                <AnimatedCounter value={stats.total} format="currency" smallDecimals={true} />
              </div>
              <p className="mt-2 text-sm font-semibold text-gray-500 dark:text-gray-400 lg:max-w-xl">
                Yaklaşan ödemeleri erken görüp aylık yükü ve tekrarlayan gider yoğunluğunu tek bakışta takip edin.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 lg:justify-start">
              <span className="rounded-full bg-orange-500/10 px-3 py-1.5 text-hig-caption2 font-black uppercase tracking-widest leading-none text-orange-600">
                {expanded.filter(t => t.amount < 0).length} ödeme bekleniyor
              </span>
              <span className="rounded-full bg-black/5 px-3 py-1.5 text-hig-caption2 font-black uppercase tracking-widest leading-none text-gray-500 dark:bg-white/5 dark:text-gray-400">
                {stats.recurring} tekrar eden
              </span>
            </div>
          </div>

          <div className="space-y-3">
            <div className="text-hig-caption2 font-black uppercase tracking-[0.24em] text-gray-400 lg:text-right">Görünüm Aralığı</div>
            <SegmentedControl
              options={[
                { id: '3', label: '3 AY' },
                { id: '6', label: '6 AY' },
                { id: '12', label: '12 AY' }
              ]}
              ariaLabel="Gelecek ay aralığı"
              selectedId={monthsAhead.toString()}
              onChange={(id) => setMonthsAhead(Number(id))}
            />
          </div>
        </div>
      </section>

      {/* Main Overview */}
      <section className="grid gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)] lg:items-start">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="fintech-card p-6 bg-white dark:bg-zinc-900 border border-black/5 dark:border-white/10 shadow-sm">
            <div className="text-hig-caption2 font-black uppercase text-gray-400 mb-1 leading-none tracking-widest">AYLIK ORTALAMA</div>
            <div className="text-xl font-black tracking-tight"><AnimatedCounter value={stats.avg} format="currency" smallDecimals={true} /></div>
          </div>
          <div className="fintech-card p-6 bg-white dark:bg-zinc-900 border border-black/5 dark:border-white/10 shadow-sm">
            <div className="text-hig-caption2 font-black uppercase text-gray-400 mb-1 leading-none tracking-widest">EN YÜKSEK AY</div>
            <div className="text-xl font-black tracking-tight">{stats.max.label}</div>
            <div className="text-orange-600 font-black text-hig-caption2 mt-1 uppercase tracking-widest font-financial">{formatCurrency(stats.max.total)}</div>
          </div>
        </div>

        <div className="space-y-4 lg:sticky lg:top-6">
          <div className="fintech-card p-5 bg-white dark:bg-zinc-900 border border-black/5 dark:border-white/10 shadow-sm">
            <div className="text-hig-caption2 font-black uppercase text-gray-400 mb-1 leading-none tracking-widest">ÖNÜMÜZDEKİ 30 GÜN</div>
            <div className="text-lg sm:text-2xl font-black tracking-tight font-financial">{formatCurrency(next30Total)}</div>
            <p className="text-hig-caption2 text-gray-400 font-semibold mt-2">
              Yaklaşan {next30DaysTransactions.length} gideri bu rakamın içinde görebilirsiniz.
            </p>
          </div>
          <div className="fintech-card p-5 bg-white dark:bg-zinc-900 border border-black/5 dark:border-white/10 shadow-sm">
            <div className="text-hig-caption2 font-black uppercase text-gray-400 mb-1 leading-none tracking-widest">PLAN DURUMU</div>
            <div className="text-lg font-black tracking-tight">{expanded.length} zamanlanmış işlem</div>
            <p className="text-hig-caption2 text-gray-400 font-semibold mt-2">
              Hesap ve kullanıcı filtresine göre projeksiyon güncelleniyor.
            </p>
          </div>
        </div>
      </section>

      {/* Cash Flow Projection */}
      <section>
        <div className="flex items-center gap-2 mb-4 px-1 text-gray-400">
          <Clock size={14} />
          <span className="text-hig-caption2 font-black uppercase tracking-[0.15em]">NAKİT AKIŞI PROJEKSİYONU</span>
        </div>
        <div className="fintech-card p-2 bg-white dark:bg-zinc-900 border border-black/5 dark:border-white/10 shadow-sm overflow-hidden">
          <FuturePaymentsChart monthlyData={monthlyData} onMonthSelect={setSelected} selectedMonth={selected} />
        </div>
      </section>

      {/* Upcoming Detail Section */}
      {selected && (
        <section className="animate-spring-in">
          <MonthDetail month={selected} categoryColorMap={COLORS.reduce((a, c, i) => ({ ...a, [i]: c }), {})} onClose={() => setSelected(null)} />
        </section>
      )}

      {/* Transaction List */}
      <section className="grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(320px,0.8fr)] lg:gap-5 lg:items-start">
        <div className="space-y-4">
          <div className="flex justify-between items-center px-1">
            <div className="flex items-center gap-2 text-gray-400">
              <Calendar size={14} />
              <span className="text-hig-caption2 font-black uppercase tracking-[0.15em]">YAKLAŞAN İŞLEMLER</span>
            </div>
            <span className="text-hig-caption2 font-black text-orange-600 uppercase tracking-widest bg-orange-50 dark:bg-orange-900/30 px-2 py-1 rounded-md">
              {expanded.length} TOPLAM
            </span>
          </div>

          <div className="space-y-2">
            {next30DaysTransactions.slice(0, 10).map((t, i) => (
              <div key={`${t.id}-${i}`} className="fintech-card flex items-center justify-between p-4 bg-white dark:bg-zinc-900 border border-black/5 dark:border-white/10 shadow-sm group active:scale-[0.98] transition-all">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-orange-50 dark:bg-orange-900/20 flex items-center justify-center text-orange-600 flex-shrink-0">
                    {t.isRecurring ? <RefreshCw size={18} /> : <Calendar size={18} />}
                  </div>
                  <div className="min-w-0">
                    <div className="max-w-[180px] truncate text-[14px] font-black uppercase text-[#191919] dark:text-white md:max-w-[280px] xl:max-w-none">
                      {t.payee_name || 'BİLINMEYEN'}
                    </div>
                    <div className="text-hig-caption2 font-black text-gray-400 uppercase tracking-tighter">
                      {new Date(t.date).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }).toUpperCase()} • {t.category_name || 'KATEGORİSİZ'}
                    </div>
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  <div className="text-[14px] font-black text-[#191919] dark:text-white font-financial">
                    -{formatCurrency(Math.abs(t.amount) / 1000)}
                  </div>
                  {t.isRecurring && (
                    <div className="text-hig-caption2 font-black text-orange-500 uppercase tracking-widest leading-none mt-0.5">TEKRARLAYAN</div>
                  )}
                </div>
              </div>
            ))}

            {next30DaysTransactions.length > 10 && (
              <div className="text-center py-4">
                <span className="text-hig-caption2 font-black text-gray-400 uppercase tracking-widest">VE {next30DaysTransactions.length - 10} DİĞER ÖDEME</span>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-4 lg:sticky lg:top-6">
          <div className="fintech-card p-5 bg-white dark:bg-zinc-900 border border-black/5 dark:border-white/10 shadow-sm">
            <div className="text-hig-caption2 font-black uppercase text-gray-400 mb-2 leading-none tracking-widest">AY ÖZETİ</div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl bg-black/5 dark:bg-white/5 p-3">
                <div className="text-[10px] font-black uppercase tracking-widest text-gray-400">TEKRARLAYAN</div>
                <div className="text-base font-black mt-1">{stats.recurring}</div>
              </div>
              <div className="rounded-2xl bg-black/5 dark:bg-white/5 p-3">
                <div className="text-[10px] font-black uppercase tracking-widest text-gray-400">TEK SEFERLİK</div>
                <div className="text-base font-black mt-1">{stats.oneTime}</div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

// Memoize the component to prevent unnecessary re-renders
export const GelecekTab = memo(GelecekTabComponent);
export default GelecekTab;
