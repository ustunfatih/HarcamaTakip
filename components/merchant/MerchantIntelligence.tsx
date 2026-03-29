import React, { useMemo } from 'react';
import { ReportData } from '../../types';
import { formatCurrency } from '../../utils';
import { GlassEffect } from '../ui/GlassEffect';
import { ShoppingBag, Sparkles } from 'lucide-react';
import { MerchantRulesPanel } from './MerchantRulesPanel';

interface MerchantIntelligenceProps {
  reportData: ReportData;
  onRulesChanged?: () => void;
}

export const MerchantIntelligence: React.FC<MerchantIntelligenceProps> = ({ reportData, onRulesChanged }) => {
  const merchantStats = useMemo(() => {
    const map: Record<string, { total: number; count: number }> = {};
    reportData.categories.forEach((category) => {
      category.transactions.forEach((tx) => {
        const name = tx.payee_name || 'Bilinmeyen';
        const amount = Math.abs(-tx.amount / 1000);
        if (!map[name]) map[name] = { total: 0, count: 0 };
        map[name].total += amount;
        map[name].count += 1;
      });
    });
    const list = Object.entries(map).map(([name, data]) => ({ name, ...data }));
    const sorted = list.sort((a, b) => b.total - a.total);
    return {
      list: sorted.slice(0, 8),
      total: sorted.reduce((sum, row) => sum + row.total, 0),
      top: sorted[0]
    };
  }, [reportData]);

  const topShare = merchantStats.top && merchantStats.total > 0
    ? (merchantStats.top.total / merchantStats.total) * 100
    : 0;

  return (
    <div className="space-y-4">
      <GlassEffect className="p-4 border border-black/5 dark:border-white/10">
        <div className="flex items-center gap-2 mb-3">
          <ShoppingBag className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          <span className="text-hig-caption2 font-black uppercase tracking-widest text-gray-400">
            MERCHANT ZEKA
          </span>
        </div>
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-gray-900 dark:text-white">
              En buyuk pay
            </div>
            <div className="text-hig-caption2 text-gray-400 uppercase tracking-widest">
              {merchantStats.top?.name || '-'}
            </div>
          </div>
          <div className="text-right">
            <div className="text-lg font-black text-blue-600">{topShare.toFixed(0)}%</div>
            <div className="text-hig-caption2 text-gray-400 uppercase tracking-widest">
              {merchantStats.top ? <span className="font-financial">{formatCurrency(merchantStats.top.total)}</span> : '-'}
            </div>
          </div>
        </div>
      </GlassEffect>

      <GlassEffect className="p-4 border border-black/5 dark:border-white/10">
        <div className="flex items-center gap-2 mb-3">
          <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          <span className="text-hig-caption2 font-black uppercase tracking-widest text-gray-400">
            EN COK HARCANANLAR
          </span>
        </div>
        <div className="space-y-2">
          {merchantStats.list.map((merchant, index) => (
            <div key={merchant.name} className="flex items-center gap-3 p-2.5 rounded-xl bg-black/5 dark:bg-white/5">
              <div className="w-7 h-7 rounded-full bg-white dark:bg-zinc-800 flex items-center justify-center text-hig-caption2 font-black">
                {index + 1}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between text-[12px] font-bold text-gray-900 dark:text-white">
                  <span className="truncate">{merchant.name.toUpperCase()}</span>
                  <span className="font-financial">{formatCurrency(merchant.total)}</span>
                </div>
                <div className="text-hig-caption2 text-gray-400 font-bold">
                  {merchant.count} islem
                </div>
              </div>
            </div>
          ))}
        </div>
      </GlassEffect>

      <MerchantRulesPanel reportData={reportData} onRulesChanged={onRulesChanged} />
    </div>
  );
};

export default MerchantIntelligence;
