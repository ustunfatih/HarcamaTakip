import React, { useMemo } from 'react';
import { ReportData } from '../../types';
import { detectSubscriptions } from '../../utils/subscriptions/detectSubscriptions';
import { formatCurrency } from '../../utils';
import { GlassEffect } from '../ui/GlassEffect';
import { Calendar, Repeat, CreditCard } from 'lucide-react';
import { SubscriptionsDashboard } from './SubscriptionsDashboard';

interface BillsAndSubscriptionsCenterProps {
  reportData: ReportData;
}

export const BillsAndSubscriptionsCenter: React.FC<BillsAndSubscriptionsCenterProps> = ({ reportData }) => {
  const subscriptions = useMemo(() => detectSubscriptions(reportData), [reportData]);
  const activeSubscriptions = subscriptions.filter(sub => sub.isActive);
  const upcomingBills = (reportData.upcomingScheduled || [])
    .filter(tx => tx.amount < 0)
    .slice(0, 6);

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
          <Repeat className="w-4 h-4 text-purple-600 dark:text-purple-400" />
          <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">
            ABONELIK & FATURA MERKEZI
          </span>
        </div>
        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="rounded-xl bg-purple-50 dark:bg-purple-900/20 p-3">
            <div className="text-[10px] font-bold text-purple-600 uppercase tracking-widest">Aktif</div>
            <div className="text-lg font-black text-purple-600">{activeSubscriptions.length}</div>
          </div>
          <div className="rounded-xl bg-blue-50 dark:bg-blue-900/20 p-3">
            <div className="text-[10px] font-bold text-blue-600 uppercase tracking-widest">Aylik</div>
            <div className="text-xs font-black text-blue-600">{formatCurrency(monthlyTotal)}</div>
          </div>
          <div className="rounded-xl bg-orange-50 dark:bg-orange-900/20 p-3">
            <div className="text-[10px] font-bold text-orange-600 uppercase tracking-widest">Yakinda</div>
            <div className="text-lg font-black text-orange-600">{upcomingBills.length}</div>
          </div>
        </div>
      </GlassEffect>

      <GlassEffect className="p-4 border border-black/5 dark:border-white/10">
        <div className="flex items-center gap-2 mb-3">
          <Calendar className="w-4 h-4 text-orange-500" />
          <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">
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
                  <div className="w-9 h-9 rounded-full bg-orange-50 dark:bg-orange-900/20 flex items-center justify-center">
                    <CreditCard className="w-4 h-4 text-orange-600" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-gray-900 dark:text-white">
                      {(bill.payee_name || 'Bilinmeyen').toUpperCase()}
                    </div>
                    <div className="text-[10px] text-gray-400 uppercase tracking-widest">
                      {bill.date} • {bill.category_name || 'Kategorisiz'}
                    </div>
                  </div>
                </div>
                <div className="text-xs font-black text-gray-900 dark:text-white">
                  -{formatCurrency(Math.abs(bill.amount) / 1000)}
                </div>
              </div>
            ))}
          </div>
        )}
      </GlassEffect>

      <SubscriptionsDashboard reportData={reportData} />
    </div>
  );
};

export default BillsAndSubscriptionsCenter;
