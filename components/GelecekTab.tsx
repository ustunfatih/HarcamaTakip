import React, { useState, useEffect, useMemo } from 'react';
import { YNABService } from '../services/ynabService';
import { FuturePaymentMonth, FutureCategoryBreakdown, ExpandedScheduledTransaction } from '../types';
import { FuturePaymentsChart, MonthDetail } from './FuturePaymentsChart';
import { formatCurrency } from '../utils';
import { Loader2, Calendar, TrendingUp, AlertTriangle, RefreshCw, Clock, Wallet } from 'lucide-react';
import { AnimatedCounter } from './AnimatedCounter';
import HapticButton from './HapticButton';

interface GelecekTabProps { token: string; budgetId: string; selectedFlag: string; accountId: string; }

const COLORS = ['#0075FF', '#00C853', '#FF3B30', '#FF9500', '#AF52DE', '#5856D6', '#FF2D55', '#34C759', '#5AC8FA'];
const MONTHS = ['OCAK', 'ŞUBAT', 'MART', 'NİSAN', 'MAYIS', 'HAZİRAN', 'TEMMUZ', 'AĞUSTOS', 'EYLÜL', 'EKİM', 'KASIM', 'ARALIK'];

export const GelecekTab: React.FC<GelecekTabProps> = ({ token, budgetId, selectedFlag, accountId }) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<ExpandedScheduledTransaction[]>([]);
  const [selected, setSelected] = useState<FuturePaymentMonth | null>(null);
  const [monthsAhead, setMonthsAhead] = useState(6);

  const fetchData = async () => {
    setLoading(true); setError(null);
    try {
      const service = new YNABService(token);
      const scheduled = await service.getScheduledTransactions(budgetId, accountId, selectedFlag || null);
      setExpanded(service.expandScheduledTransactions(scheduled, monthsAhead));
    } catch (err: any) { setError(err.message || 'Hata oluştu.'); } finally { setLoading(false); }
  };

  useEffect(() => { if (token && budgetId) fetchData(); }, [token, budgetId, selectedFlag, accountId, monthsAhead]);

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

  if (loading) return <div className="py-20 flex flex-col items-center justify-center"><Loader2 className="w-10 h-10 animate-spin text-blue-500 mb-4" /><span className="text-xs font-black text-gray-400">YÜKLENİYOR...</span></div>;
  if (error) return <div className="p-8 text-center text-red-500 font-bold fintech-card">{error}<HapticButton onClick={fetchData} className="mt-4 px-6 py-2 bg-blue-500 text-white rounded-full mx-auto">TEKRAR DENE</HapticButton></div>;

  return (
    <div className="space-y-6 animate-spring-in pb-24">
      <div className="px-1 pt-4">
        <h1 className="text-3xl font-black tracking-tight mb-2">Gelecek Tahmini</h1>
        <p className="text-gray-400 font-bold text-xs uppercase tracking-widest">PLANLANAN ÖDEMELER</p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="fintech-card p-6 bg-blue-600 text-white"><div className="text-[10px] font-black uppercase opacity-60 mb-1 leading-none">TOPLAM ÖNGÖRÜ</div><AnimatedCounter value={stats.total} format="currency" className="text-2xl font-black tracking-tighter" /></div>
        <div className="fintech-card p-6"><div className="text-[10px] font-black uppercase text-gray-400 mb-1 leading-none">AYLIK ORTALAMA</div><AnimatedCounter value={stats.avg} format="currency" className="text-2xl font-black tracking-tighter" /></div>
      </div>

      <div className="flex gap-2 p-1 bg-black/5 dark:bg-white/5 rounded-full w-fit mx-auto">
        {[3, 6, 12].map(m => (
          <button key={m} onClick={() => setMonthsAhead(m)} className={`px-5 py-1.5 rounded-full text-[11px] font-black transition-all ${monthsAhead === m ? 'bg-white dark:bg-zinc-800 text-blue-600 shadow-sm' : 'text-gray-400'}`}>
            {m} AY
          </button>
        ))}
      </div>

      <div className="fintech-card p-6">
        <div className="flex items-center gap-2 mb-6 text-gray-400"><Clock size={14} /> <span className="text-[10px] font-black uppercase tracking-widest">NAKİT AKIŞI PROJEKSİYONU</span></div>
        <FuturePaymentsChart monthlyData={monthlyData} onMonthSelect={setSelected} selectedMonth={selected} />
      </div>

      {selected && <MonthDetail month={selected} categoryColorMap={COLORS.reduce((a, c, i) => ({ ...a, [i]: c }), {})} onClose={() => setSelected(null)} />}

      <div className="responsive-grid">
        <div className="fintech-card p-6 flex flex-col justify-center">
          <div className="text-[10px] font-black uppercase text-gray-400 mb-1">EN YÜKSEK AY</div>
          <div className="text-lg font-black">{stats.max.label}</div>
          <div className="text-blue-600 font-black text-xs">{formatCurrency(stats.max.total)}</div>
        </div>
        <div className="fintech-card p-6 flex flex-col justify-center">
          <div className="text-[10px] font-black uppercase text-gray-400 mb-1">TEKRARLAYAN</div>
          <div className="text-2xl font-black">{stats.recurring} <span className="text-xs text-gray-400 font-bold uppercase tracking-tight">ÖDEME</span></div>
        </div>
      </div>
    </div>
  );
};
export default GelecekTab;
