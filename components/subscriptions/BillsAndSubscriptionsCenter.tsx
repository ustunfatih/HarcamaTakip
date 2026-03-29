import React, { useMemo } from 'react';
import { ReportData } from '../../types';
import { detectSubscriptions, Subscription } from '../../utils/subscriptions/detectSubscriptions';
import { formatCurrency } from '../../utils';
import { GlassEffect } from '../ui/GlassEffect';
import { Calendar, Repeat, CreditCard } from 'lucide-react';
import { SubscriptionsDashboard } from './SubscriptionsDashboard';

interface BillsAndSubscriptionsCenterProps {
  reportData: ReportData;
  subscriptions?: Subscription[];
}

export const BillsAndSubscriptionsCenter: React.FC<BillsAndSubscriptionsCenterProps> = ({ reportData, subscriptions: precomputedSubscriptions }) => {
  const subscriptions = useMemo(
    () => precomputedSubscriptions ?? detectSubscriptions(reportData),
    [precomputedSubscriptions, reportData]
  );
  const activeSubscriptions = subscriptions.filter(sub => sub.isActive);
  const upcomingBills = (reportData.upcomingScheduled || [])
    .filter(tx => tx.amount < 0)
    .slice(0, 6);
  const recurringHighlights = useMemo(() => {
    const recurring = reportData.recurringItems || [];
    if (recurring.length === 0) return null;

    const topRecurring = [...recurring]
      .sort((a, b) => b.averageAmount - a.averageAmount)
      .slice(0, 3);

    const upcomingSubscriptions = subscriptions.filter((sub) => sub.daysUntilNext <= 30);
    const upcomingTotal = upcomingSubscriptions.reduce((sum, sub) => sum + sub.amount, 0);

    return {
      topRecurring,
      upcomingCount: upcomingSubscriptions.length,
      upcomingTotal,
    };
  }, [reportData.recurringItems, subscriptions]);

  const monthlyTotal = useMemo(() => {
    return activeSubscriptions.reduce((sum, sub) => {
      const multipliers = { weekly: 4.33, monthly: 1, quarterly: 0.33, annual: 0.083 };
      return sum + (sub.amount * multipliers[sub.frequency]);
    }, 0);
  }, [activeSubscriptions]);

  return (
    <div className="space-y-4">
      <GlassEffect className="p-4 border border-black/5 dark:border-white/10">
        <div className="flex items-center gap-2 mb-3">
          <Repeat className="w-4 h-4 text-[color:var(--neo-blue)]" />
          <span className="text-hig-caption2 font-black uppercase tracking-widest text-gray-400">
            ABONELIK & FATURA MERKEZI
          </span>
        </div>
        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="rounded-xl bg-[color:var(--neo-blue)]/15 p-3">
            <div className="text-hig-caption2 font-bold text-[color:var(--neo-blue)] uppercase tracking-widest">Aktif</div>
            <div className="text-lg font-black text-[color:var(--neo-blue)]">{activeSubscriptions.length}</div>
          </div>
          <div className="rounded-xl bg-[color:var(--neo-amber)]/15 p-3">
            <div className="text-hig-caption2 font-bold text-[color:var(--neo-amber)] uppercase tracking-widest">Aylik</div>
            <div className="text-xs font-black text-[color:var(--neo-amber)] font-financial">{formatCurrency(monthlyTotal)}</div>
          </div>
          <div className="rounded-xl bg-[color:var(--neo-coral)]/15 p-3">
            <div className="text-hig-caption2 font-bold text-[color:var(--neo-coral)] uppercase tracking-widest">Yakinda</div>
            <div className="text-lg font-black text-[color:var(--neo-coral)]">{upcomingBills.length}</div>
          </div>
        </div>
      </GlassEffect>

      {recurringHighlights && (
        <GlassEffect className="p-4 border border-black/5 dark:border-white/10 neo-glass">
          <div className="flex items-center gap-2 mb-3">
            <Repeat className="w-4 h-4 text-[color:var(--neo-magenta)]" />
            <span className="text-hig-caption2 font-black uppercase tracking-widest text-gray-400">
              TEKRARLAYAN HARCAMA ÖNERİSİ
            </span>
          </div>
          <div className="text-[12px] font-semibold text-gray-500 dark:text-gray-400 mb-3">
            Önümüzdeki 30 günde {recurringHighlights.upcomingCount} otomatik ödeme görünüyor. Tahmini toplam <span className="font-financial">{formatCurrency(recurringHighlights.upcomingTotal)}</span>.
          </div>
          <div className="space-y-2">
            {recurringHighlights.topRecurring.map((item) => (
              <div key={item.payee} className="flex items-center justify-between px-3 py-2 rounded-xl bg-black/5 dark:bg-white/5">
                <div className="text-hig-caption2 font-bold text-[#191919] dark:text-white truncate">{item.payee}</div>
                <div className="text-hig-caption2 font-black text-[#191919] dark:text-white font-financial">{formatCurrency(item.averageAmount)}</div>
              </div>
            ))}
          </div>
        </GlassEffect>
      )}

      <GlassEffect className="p-4 border border-black/5 dark:border-white/10">
        <div className="flex items-center gap-2 mb-3">
          <Calendar className="w-4 h-4 text-[color:var(--neo-amber)]" />
          <span className="text-hig-caption2 font-black uppercase tracking-widest text-gray-400">
            YAKLASAN FATURALAR
          </span>
        </div>
        {upcomingBills.length === 0 ? (
          <div className="text-center text-xs text-gray-400">Yaklasan fatura bulunamadi.</div>
        ) : (
          <div className="space-y-2">
            {upcomingBills.map((bill) => (
              <div key={`${bill.id}-${bill.date}`} className="flex items-center justify-between p-2.5 rounded-xl bg-black/5 dark:bg-white/5">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-[color:var(--neo-amber)]/15 flex items-center justify-center">
                    <CreditCard className="w-4 h-4 text-[color:var(--neo-amber)]" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-gray-900 dark:text-white">
                      {(bill.payee_name || 'Bilinmeyen').toUpperCase()}
                    </div>
                    <div className="text-hig-caption2 text-gray-400 uppercase tracking-widest">
                      {bill.date} • {bill.category_name || 'Kategorisiz'}
                    </div>
                  </div>
                </div>
                <div className="text-xs font-black text-gray-900 dark:text-white font-financial">
                  -{formatCurrency(Math.abs(bill.amount) / 1000)}
                </div>
              </div>
            ))}
          </div>
        )}
      </GlassEffect>

      <SubscriptionsDashboard reportData={reportData} subscriptions={subscriptions} />
    </div>
  );
};

export default BillsAndSubscriptionsCenter;
