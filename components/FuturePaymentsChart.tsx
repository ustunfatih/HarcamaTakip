import React, { useState, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts';
import { FuturePaymentMonth, ExpandedScheduledTransaction } from '../types';
import { formatCurrency } from '../utils';
import { ChevronDown, ChevronUp, RefreshCw, Calendar } from 'lucide-react';

interface FuturePaymentsChartProps { monthlyData: FuturePaymentMonth[]; onMonthSelect?: (month: FuturePaymentMonth | null) => void; selectedMonth?: FuturePaymentMonth | null; }

const COLORS = ['#007AFF', '#FF9500', '#34C759', '#FF3B30', '#AF52DE', '#5856D6', '#FF2D55', '#00C7BE', '#FFD60A', '#8E8E93'];

export const FuturePaymentsChart: React.FC<FuturePaymentsChartProps> = ({ monthlyData, onMonthSelect, selectedMonth }) => {
  const allCats = useMemo(() => Array.from(new Set(monthlyData.flatMap(m => m.categories.map(c => c.categoryName)))), [monthlyData]);
  const cColorMap = useMemo(() => allCats.reduce((a, c, i) => ({ ...a, [c]: COLORS[i % COLORS.length] }), {} as any), [allCats]);
  const chartData = useMemo(() => monthlyData.map(m => ({ month: m.month, label: m.label, total: m.total, _original: m, ...m.categories.reduce((a, c) => ({ ...a, [c.categoryName]: Math.abs(c.amount) }), {}) })), [monthlyData]);

  const CustomTooltip = ({ active, payload }: any) => {
    if (!active || !payload?.length) return null;
    const m = payload[0].payload._original as FuturePaymentMonth;
    return (
      <div className="bg-white dark:bg-zinc-800 p-3 rounded-xl shadow-xl border border-black/5 min-w-[180px]">
        <div className="text-[13px] font-bold mb-2">{m.label}</div>
        <div className="space-y-1">
          {m.categories.slice(0, 5).map(c => (
            <div key={c.categoryId} className="flex justify-between text-[11px]"><div className="flex items-center gap-1.5"><div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: cColorMap[c.categoryName] }} />{c.categoryName}</div><span>{formatCurrency(c.amount)}</span></div>
          ))}
        </div>
        <div className="mt-2 pt-2 border-t border-black/5 flex justify-between font-bold text-[13px]"><span>Toplam</span><span>{formatCurrency(m.total)}</span></div>
      </div>
    );
  };

  if (!monthlyData.length) return <div className="liquid-glass p-8 text-center"><Calendar className="mx-auto text-gray-400 mb-2" /><p>Ödeme bulunamadı.</p></div>;

  return (
    <div className="liquid-glass p-5">
      <div className="flex justify-between mb-4"><div><span className="text-xs font-bold text-gray-500 uppercase">Aylık Ödemeler</span></div><div className="text-right"><div className="text-xs text-gray-500 uppercase">Toplam</div><div className="text-lg font-bold">{formatCurrency(monthlyData.reduce((s, m) => s + m.total, 0))}</div></div></div>
      <div className="h-40"><ResponsiveContainer><BarChart data={chartData} onClick={e => onMonthSelect?.(e?.activePayload?.[0]?.payload?._original)} margin={{ left: -20 }}><XAxis dataKey="label" tick={{ fontSize: 10 }} height={30} /><YAxis hide /><Tooltip content={<CustomTooltip />} /><Bar dataKey="total" fill="#007AFF" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div>
      <div className="text-center mt-2 text-[10px] text-gray-400">Detay için dokunun</div>
    </div>
  );
};

export const MonthDetail: React.FC<{ month: FuturePaymentMonth; categoryColorMap: any; onClose: () => void }> = ({ month, onClose }) => {
  const [exp, setExp] = useState<string | null>(null);
  const freqMap = (f: string) => ({ 'never': 'Tek', 'daily': 'Günlük', 'weekly': 'Haftalık', 'monthly': 'Aylık', 'yearly': 'Yıllık' }[f] || f);

  return (
    <div className="liquid-glass overflow-hidden animate-spring-in">
      <div className="p-4 bg-blue-500/10 border-b border-black/5 flex justify-between"><div className="font-bold">{month.label}</div><div className="font-bold text-lg">{formatCurrency(month.total)}</div></div>
      <div className="divide-y divide-black/5 max-h-60 overflow-y-auto">
        {month.categories.map(c => (
          <div key={c.categoryId}>
            <button onClick={() => setExp(exp === c.categoryId ? null : c.categoryId)} className="w-full p-3 flex justify-between text-sm">
              <span className="font-semibold">{c.categoryName}</span><span className="font-bold">{formatCurrency(c.amount)}</span>
            </button>
            {exp === c.categoryId && (
              <div className="px-3 pb-3 space-y-1">
                {c.transactions.map((t: any, i: number) => (
                  <div key={i} className="p-2 bg-gray-50 dark:bg-zinc-800 rounded-lg flex justify-between text-xs">
                    <div><div>{t.payee_name || 'Bilinmeyen'}</div><div className="text-[10px] text-gray-400">{freqMap(t.frequency)}</div></div>
                    <span className="font-bold">{formatCurrency(Math.abs(t.amount) / 1000)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="p-3"><button onClick={onClose} className="w-full py-2 bg-gray-100 dark:bg-zinc-800 rounded-xl font-bold">Kapat</button></div>
    </div>
  );
};
export default FuturePaymentsChart;
