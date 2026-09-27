import React, { useMemo } from 'react';
import { TrendingUp, TrendingDown, Target, CheckCircle, AlertCircle } from 'lucide-react';
import { ReportData } from '../types';
import { formatCurrency } from '../utils';

export const SpendingAlerts: React.FC<{ reportData: ReportData }> = ({ reportData }) => {
  const alerts = useMemo(() => {
    const list: any[] = [];
    const { categories, comparisonData, potentialDuplicates } = reportData;

    if (comparisonData?.length) {
      const last = comparisonData[comparisonData.length - 1];
      if (last.current !== null) {
        const delta = last.current - last.previous;
        if (last.previous > 0) {
          const change = (delta / last.previous) * 100;
          if (change > 20) list.push({ type: 'danger', title: 'Harcama artışı', msg: `%${change.toFixed(0)} artış`, icon: TrendingUp, val: `+${formatCurrency(delta)}` });
          else if (change < -10) list.push({ type: 'info', title: 'Harcama azalışı', msg: `%${Math.abs(change).toFixed(0)} azalış; tek başına tasarrufun nedenini göstermez`, icon: TrendingDown, val: formatCurrency(Math.abs(delta)) });
        } else if (last.current > 0) {
          list.push({ type: 'info', title: 'Yeni karşılaştırma dönemi', msg: 'Önceki dönemde harcama olmadığı için yüzde değişim hesaplanamıyor.', icon: TrendingUp, val: formatCurrency(last.current) });
        }
      }
    }
    const positiveCategories = categories.filter((category) => category.totalAmount > 0).sort((a, b) => b.totalAmount - a.totalAmount);
    const categoryTotal = positiveCategories.reduce((sum, category) => sum + category.totalAmount, 0);
    if (positiveCategories.length && categoryTotal > 0 && (positiveCategories[0].totalAmount / categoryTotal) > 0.4) {
      const topCategory = positiveCategories[0];
      list.push({ type: 'warning', title: 'Kategori yoğunluğu', msg: `"${topCategory.categoryName}" kategori giderlerinin %${((topCategory.totalAmount / categoryTotal) * 100).toFixed(0)}'ini oluşturuyor. Bu oran tek başına aşırı harcama anlamına gelmez.`, icon: Target, val: formatCurrency(topCategory.totalAmount) });
    }
    if (potentialDuplicates?.length) list.push({ type: 'danger', title: 'Mükerrer?', msg: `${potentialDuplicates.length} şüpheli işlem`, icon: AlertCircle, val: formatCurrency(potentialDuplicates.reduce((s, i) => s + i.amount, 0)) });
    if (!list.length) list.push({ type: 'info', title: 'Belirgin uyarı yok', msg: 'Mevcut kuralların eşiklerini aşan bir durum bulunmadı.', icon: CheckCircle });
    return list;
  }, [reportData]);

  const styleMap: Record<string, React.CSSProperties> = {
    danger: { background: 'color-mix(in srgb, var(--ledger-neg) 12%, transparent)', color: 'var(--ledger-neg)' },
    success: { background: 'color-mix(in srgb, var(--ledger-pos) 12%, transparent)', color: 'var(--ledger-pos)' },
    warning: { background: 'color-mix(in srgb, var(--ledger-warn) 14%, transparent)', color: 'var(--ledger-warn)' },
    info: { background: 'color-mix(in srgb, var(--theme-accent) 12%, transparent)', color: 'var(--theme-accent)' },
  };

  return (
    <div className="space-y-3">
      {alerts.map((a, i) => (
        <div key={i} className="rounded-2xl p-4 flex gap-3" style={styleMap[a.type]}>
          <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0"><a.icon size={20} /></div>
          <div className="flex-1">
            <div className="flex justify-between font-bold text-sm"><span>{a.title}</span>{a.val && <span className="font-financial">{a.val}</span>}</div>
            <p className="text-xs opacity-80">
              {a.msg}
              {a.msgValue && <> <span className="font-financial">{a.msgValue}</span></>}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
};
export default SpendingAlerts;
