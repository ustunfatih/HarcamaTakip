import React, { useMemo, useState } from 'react';
import { ReportData, CategorySpending } from '../types';
import { formatCurrency } from '../utils';
import { CollapsibleSection } from './CollapsibleSection';
import { SpendingAlerts } from './SpendingAlerts';
import { SpendingVelocityMeter } from './SpendingVelocityMeter';
import { SpendingHeatmapCalendar } from './SpendingHeatmapCalendar';
import {
  Bell, TrendingUp, Activity, AlertTriangle,
  ShoppingBag, ArrowUp, ArrowDown, Minus, Sparkles, BarChart3,
  Clock, CalendarClock, Smile, Target, Trophy, Flame, Utensils, Coins, Scale
} from 'lucide-react';

interface DeneyselTabProps { reportData: ReportData; personName?: string; }

const FinancialPersonalitySection: React.FC<{ reportData: ReportData; personName?: string }> = ({ reportData, personName }) => {
  const personality = useMemo(() => {
    const { categories, totalSpent } = reportData;
    let weekendSpend = 0; let foodSpend = 0; let smallTxCount = 0;
    categories.forEach(cat => {
      const isFood = ['yeme', 'içme', 'gıda', 'restoran', 'yemek', 'market', 'dining', 'food', 'groceries'].some(k => cat.categoryName.toLowerCase().includes(k));
      if (isFood) foodSpend += cat.totalAmount;
      cat.transactions?.forEach(tx => {
        if (!tx.date) return;
        const amount = Math.abs(-tx.amount / 1000);
        const dateParts = tx.date.split('-').map(Number);
        if (dateParts.length === 3 && !isNaN(dateParts[0]) && !isNaN(dateParts[1]) && !isNaN(dateParts[2])) {
          const d = new Date(dateParts[0], dateParts[1] - 1, dateParts[2]);
          if (!isNaN(d.getTime())) {
            const day = d.getDay();
            if (day === 0 || day === 6) weekendSpend += amount;
            if (amount < 50) smallTxCount++;
          }
        }
      });
    });
    const wRatio = weekendSpend / totalSpent; const fRatio = foodSpend / totalSpent;
    if (wRatio > 0.40) return { title: 'Hafta Sonu Savaşçısı', desc: 'Harcamalarının %40\'ından fazlasını hafta sonu yapıyorsun.', icon: <Sparkles className="text-yellow-500" /> };
    if (fRatio > 0.30) return { title: 'Gurme Kaşif', desc: 'Bütçenin %30\'u midesine gidiyor. Lezzet senin için tutku!', icon: <Utensils className="text-orange-500" /> };
    if (smallTxCount > 40) return { title: 'Ufak Tefekçi', desc: "40'tan fazla küçük harcaman var. Damla damla göl olur!", icon: <Coins className="text-blue-500" /> };
    return { title: 'Dengeli Bütçeci', desc: 'Harcamaların oldukça dengeli dağılmış.', icon: <Scale className="text-green-500" /> };
  }, [reportData]);

  return (
    <div className="fintech-card p-6 bg-blue-50 dark:bg-blue-900/10 border-blue-100 dark:border-blue-900/20 relative overflow-hidden group">
      <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity transform scale-[3] rotate-12">{personality.icon}</div>
      <div className="relative z-10 flex gap-4">
        <div className="w-12 h-12 bg-white dark:bg-zinc-800 rounded-2xl flex items-center justify-center shadow-sm">{personality.icon}</div>
        <div>
          <div className="text-[10px] font-black uppercase tracking-widest text-[#191919]/40 dark:text-white/40 mb-1">FİNANSAL KİMLİK</div>
          <div className="text-xl font-black text-[#191919] dark:text-white mb-1">{personality.title}</div>
          <div className="text-[13px] text-gray-500 font-medium leading-snug">{personality.desc}</div>
        </div>
      </div>
    </div>
  );
};

const CashFlowSection: React.FC<{ stats: any }> = ({ stats }) => {
  const max = Math.max(stats.income, stats.expense);
  return (
    <div className="fintech-card p-6 space-y-6">
      <div className="flex justify-between items-end">
        <div><div className="text-[10px] font-black uppercase text-gray-400 mb-1">NET DURUM</div><div className={`text-3xl font-black tracking-tighter ${stats.net >= 0 ? 'text-green-600' : 'text-red-500'}`}>{stats.net >= 0 ? '+' : ''}{formatCurrency(stats.net)}</div></div>
        <div className="text-right"><div className="text-[10px] font-black uppercase text-gray-400 mb-1">TASARRUF ORANI</div><div className="text-xl font-black text-blue-600">%{stats.savingsRate.toFixed(1)}</div></div>
      </div>
      <div className="space-y-4 pt-4 border-t border-black/5 dark:border-white/5">
        <div><div className="flex justify-between text-xs font-bold mb-2"><span>GELİR</span><span className="text-green-600">{formatCurrency(stats.income)}</span></div><div className="h-2 bg-gray-100 dark:bg-zinc-800 rounded-full overflow-hidden"><div className="h-full bg-green-500" style={{ width: `${(stats.income / max) * 100}%` }} /></div></div>
        <div><div className="flex justify-between text-xs font-bold mb-2"><span>GİDER</span><span className="text-red-500">{formatCurrency(stats.expense)}</span></div><div className="h-2 bg-gray-100 dark:bg-zinc-800 rounded-full overflow-hidden"><div className="h-full bg-red-500" style={{ width: `${(stats.expense / max) * 100}%` }} /></div></div>
      </div>
    </div>
  );
};

const SavingsChallengeSection: React.FC<{ reportData: ReportData }> = ({ reportData }) => {
  const challenge = useMemo(() => {
    const topCat = reportData.categories[0]; if (!topCat) return null;
    return { title: `${topCat.categoryName} Detoksu`, desc: `Gelecek ay %10 azaltarak ${formatCurrency(topCat.totalAmount * 0.1)} tasarruf edebilirsin.`, target: topCat.totalAmount * 0.1 };
  }, [reportData]);
  if (!challenge) return null;
  return (
    <div className="fintech-card p-6 bg-zinc-900 dark:bg-white text-white dark:text-black shadow-2xl relative overflow-hidden group">
      <div className="absolute top-0 right-0 p-8 opacity-10 transform scale-[4] rotate-45 group-hover:rotate-[60deg] transition-transform"><Trophy size={24} /></div>
      <div className="relative z-10">
        <div className="flex items-center gap-2 mb-4"><Trophy size={16} className="text-yellow-400" /><span className="text-[10px] font-black uppercase tracking-widest opacity-60">MEYDAN OKUMA</span></div>
        <h3 className="text-2xl font-black mb-2">{challenge.title}</h3>
        <p className="text-sm opacity-80 mb-6 font-medium leading-relaxed">{challenge.desc}</p>
        <button className="w-full py-3 bg-blue-600 text-white rounded-full font-black text-sm active:scale-95 transition-all">MEYDAN OKUMAYI BAŞLAT</button>
      </div>
    </div>
  );
};

const TopMerchantsSection: React.FC<{ categories: CategorySpending[] }> = ({ categories }) => {
  const merchantData = useMemo(() => {
    const map: Record<string, any> = {};
    categories.forEach(cat => cat.transactions.forEach(tx => {
      const p = tx.payee_name || 'Bilinmeyen';
      if (!map[p]) map[p] = { total: 0, count: 0, txs: [] };
      map[p].total += Math.abs(-tx.amount / 1000); map[p].count++; map[p].txs.push(tx);
    }));
    return Object.entries(map).map(([n, d]) => ({ name: n, ...d as any })).sort((a, b) => b.total - a.total).slice(0, 8);
  }, [categories]);
  return (
    <div className="space-y-1">
      {merchantData.map((m, i) => (
        <div key={m.name} className="flex items-center gap-4 p-3 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 transition-colors group">
          <div className="w-10 h-10 rounded-full bg-gray-100 dark:bg-zinc-800 flex items-center justify-center text-xs font-black">{i + 1}</div>
          <div className="flex-1 min-w-0">
            <div className="flex justify-between items-start"><span className="text-[15px] font-bold truncate text-[#191919] dark:text-white uppercase tracking-tight">{m.name}</span><span className="text-[15px] font-black">{formatCurrency(m.total)}</span></div>
            <div className="text-[11px] text-gray-400 font-bold">{m.count} İŞLEM</div>
          </div>
        </div>
      ))}
    </div>
  );
};

export const DeneyselTab: React.FC<DeneyselTabProps> = ({ reportData, personName }) => {
  if (!reportData) return null;
  return (
    <div className="space-y-6 pb-20 animate-spring-in">
      <div className="px-1 pt-4">
        <h1 className="text-3xl font-black tracking-tight mb-2">Finansal Lab</h1>
        <p className="text-gray-400 font-bold text-xs uppercase tracking-widest">{personName && personName !== 'Tümü' ? `${personName} ANALİZİ` : 'AKILLI ANALİZLER'}</p>
      </div>
      <FinancialPersonalitySection reportData={reportData} personName={personName} />
      <CashFlowSection stats={reportData.cashFlowStats} />
      <SavingsChallengeSection reportData={reportData} />
      <div className="responsive-grid">
        <CollapsibleSection title="Harcama Mekanları" subtitle="En çok harcanan yerler" icon={<ShoppingBag size={14} />} defaultExpanded={true} storageKey="merch"><TopMerchantsSection categories={reportData.categories} /></CollapsibleSection>
        <CollapsibleSection title="Harcama Hızı" icon={<TrendingUp size={14} />} defaultExpanded={true} storageKey="velo"><SpendingVelocityMeter reportData={reportData} monthlyBudget={reportData.historicalMonthlyAverage || 50000} /></CollapsibleSection>
        <CollapsibleSection title="Kalıplar" icon={<BarChart3 size={14} />} defaultExpanded={true} storageKey="patt"><SpendingHeatmapCalendar reportData={reportData} /></CollapsibleSection>
      </div>
      <CollapsibleSection title="Uyarılar" icon={<Bell size={14} />} defaultExpanded={false} storageKey="alerts"><SpendingAlerts reportData={reportData} /></CollapsibleSection>
    </div>
  );
};
export default DeneyselTab;
