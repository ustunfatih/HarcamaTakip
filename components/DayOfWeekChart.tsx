import React, { useMemo, useState } from 'react';
import { ReportData } from '../types';
import { formatCurrency } from '../utils';
import { Calendar } from 'lucide-react';

const DAYS = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
const FULL = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

export const DayOfWeekChart: React.FC<{ reportData: ReportData }> = ({ reportData }) => {
  const [sel, setSel] = useState<number | null>(null);
  const data = useMemo(() => {
    const s = reportData.dayOfWeekStats || Array(7).fill(0);
    const c = Array(7).fill(0);
    if (!reportData.dayOfWeekStats) {
      reportData.categories.forEach(cat => cat.transactions.forEach(t => { const p = t.date.split('-').map(Number); if (p.length === 3) { const d = new Date(p[0], p[1] - 1, p[2]); s[d.getDay()] += (-t.amount / 1000); c[d.getDay()]++; } }));
    }
    const max = Math.max(...s, 1);
    return DAYS.map((n, i) => ({ n, full: FULL[i], amt: s[i], count: c[i], perc: (s[i] / max) * 100 }));
  }, [reportData]);

  const avg = data.reduce((s, d) => s + d.amt, 0) / 7;

  return (
    <div className="liquid-glass p-5">
      <div className="flex justify-between items-center mb-5"><span className="text-[10px] font-bold text-gray-500 uppercase">Haftalık Dağılım</span><span className="text-[10px] text-gray-500">Ort: {formatCurrency(avg)}</span></div>
      <div className="flex items-end gap-1.5 h-24 mb-4">
        {data.map((d, i) => (
          <button key={i} onClick={() => setSel(sel === i ? null : i)} className={`flex-1 flex flex-col items-center group touch-none pt-2 pb-1 rounded-lg transition-all ${sel === i ? 'bg-gray-100 dark:bg-zinc-800' : ''}`}>
            <div className="w-full flex items-end justify-center h-full px-1"><div className={`w-full max-w-[20px] rounded-t-sm transition-all duration-500 ${d.perc < 30 ? 'bg-gray-400' : d.perc < 70 ? 'bg-sky-400' : 'bg-blue-600'}`} style={{ height: `${Math.max(d.perc, 10)}%` }} /></div>
            <span className="text-[10px] font-bold mt-1 text-gray-500">{d.n}</span>
          </button>
        ))}
      </div>
      {sel !== null && (
        <div className="p-3 bg-gray-50 dark:bg-zinc-800 rounded-xl animate-spring-in">
          <div className="flex justify-between items-center"><div><div className="font-bold">{data[sel].full}</div><div className="text-[10px] text-gray-400">{data[sel].count} işlem</div></div><div className="text-right"><div className="text-lg font-bold">{formatCurrency(data[sel].amt)}</div><div className={`text-[10px] font-bold ${data[sel].amt > avg ? 'text-orange-500' : 'text-green-500'}`}>{data[sel].amt > avg ? 'Yüksek' : 'Düşük'}</div></div></div>
        </div>
      )}
    </div>
  );
};
export default DayOfWeekChart;
