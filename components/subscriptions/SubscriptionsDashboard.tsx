import React, { useMemo } from 'react';
import { ReportData } from '../../types';
import {
  detectSubscriptions,
  getSubscriptionFrequencyLabel,
  getSubscriptionFrequencyColor,
  Subscription
} from '../../utils/subscriptions/detectSubscriptions';
import { formatCurrency } from '../../utils';
import { GlassEffect } from '../ui/GlassEffect';
import { CreditCard, Calendar, TrendingUp, AlertCircle, CheckCircle, Repeat } from 'lucide-react';

interface SubscriptionsDashboardProps {
  reportData: ReportData;
}

const SubscriptionCard: React.FC<{ subscription: Subscription; index: number }> = ({ subscription, index }) => {
  const frequencyColors = getSubscriptionFrequencyColor(subscription.frequency);
  const frequencyLabel = getSubscriptionFrequencyLabel(subscription.frequency);

  const isUpcoming = subscription.daysUntilNext <= 7;
  const isOverdue = subscription.daysUntilNext < 0 && subscription.isActive;

  return (
    <GlassEffect
      className={`p-4 border ${!subscription.isActive ? 'border-gray-200 dark:border-gray-800 opacity-60' : 'border-black/5 dark:border-white/10'} animate-spring-in`}
      style={{ animationDelay: `${index * 50}ms` }}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-xl ${frequencyColors.bg} flex items-center justify-center`}>
            <CreditCard className={`w-5 h-5 ${frequencyColors.text}`} />
          </div>
          <div>
            <h4 className="text-sm font-bold text-gray-900 dark:text-white">{subscription.merchant}</h4>
            <div className="flex items-center gap-2 mt-0.5">
              <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest ${frequencyColors.bg} ${frequencyColors.text}`}>
                {frequencyLabel}
              </span>
              {!subscription.isActive && (
                <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400">
                  İptal Edilmiş
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="text-right">
          <div className="text-lg font-black text-gray-900 dark:text-white">
            {formatCurrency(subscription.amount)}
          </div>
          <div className="text-[10px] text-gray-500 dark:text-gray-400">
            {frequencyLabel}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 mb-3">
        <div className="text-center p-2 rounded-lg bg-gray-50 dark:bg-gray-800/50">
          <div className="text-[9px] font-bold text-gray-500 dark:text-gray-400 mb-1">
            TOPLAM ÖDENDİ
          </div>
          <div className="text-xs font-black text-gray-900 dark:text-white">
            {formatCurrency(subscription.totalPaid)}
          </div>
        </div>
        <div className="text-center p-2 rounded-lg bg-gray-50 dark:bg-gray-800/50">
          <div className="text-[9px] font-bold text-gray-500 dark:text-gray-400 mb-1">
            ÖDEME SAYISI
          </div>
          <div className="text-xs font-black text-gray-900 dark:text-white">
            {subscription.paymentCount}
          </div>
        </div>
        <div className="text-center p-2 rounded-lg bg-gray-50 dark:bg-gray-800/50">
          <div className="text-[9px] font-bold text-gray-500 dark:text-gray-400 mb-1">
            SON ÖDEME
          </div>
          <div className="text-[10px] font-black text-gray-900 dark:text-white">
            {subscription.lastPaymentDate}
          </div>
        </div>
      </div>

      {subscription.isActive && (
        <div className={`flex items-center justify-between p-3 rounded-xl ${
          isOverdue
            ? 'bg-red-50 dark:bg-red-900/20'
            : isUpcoming
            ? 'bg-orange-50 dark:bg-orange-900/20'
            : 'bg-blue-50 dark:bg-blue-900/20'
        }`}>
          <div className="flex items-center gap-2">
            <Calendar className={`w-4 h-4 ${
              isOverdue
                ? 'text-red-600 dark:text-red-400'
                : isUpcoming
                ? 'text-orange-600 dark:text-orange-400'
                : 'text-blue-600 dark:text-blue-400'
            }`} />
            <div>
              <div className={`text-xs font-bold ${
                isOverdue
                  ? 'text-red-600 dark:text-red-400'
                  : isUpcoming
                  ? 'text-orange-600 dark:text-orange-400'
                  : 'text-blue-600 dark:text-blue-400'
              }`}>
                {isOverdue ? 'Gecikmiş' : isUpcoming ? 'Yaklaşan' : 'Sonraki Ödeme'}
              </div>
              <div className="text-[10px] text-gray-600 dark:text-gray-400">
                {subscription.nextPaymentDate}
              </div>
            </div>
          </div>
          <div className={`text-xs font-black ${
            isOverdue
              ? 'text-red-600 dark:text-red-400'
              : isUpcoming
              ? 'text-orange-600 dark:text-orange-400'
              : 'text-blue-600 dark:text-blue-400'
          }`}>
            {isOverdue ? `${Math.abs(subscription.daysUntilNext)} gün geçti` : `${subscription.daysUntilNext} gün`}
          </div>
        </div>
      )}
    </GlassEffect>
  );
};

export const SubscriptionsDashboard: React.FC<SubscriptionsDashboardProps> = ({ reportData }) => {
  const subscriptions = useMemo(() => {
    return detectSubscriptions(reportData);
  }, [reportData]);

  const activeSubscriptions = subscriptions.filter(s => s.isActive);
  const totalMonthlySpend = useMemo(() => {
    return subscriptions
      .filter(s => s.isActive)
      .reduce((sum, sub) => {
        // Normalize to monthly amount
        const multipliers = { weekly: 4.33, monthly: 1, quarterly: 0.33, annual: 0.083 };
        return sum + (sub.amount * multipliers[sub.frequency]);
      }, 0);
  }, [subscriptions]);

  if (subscriptions.length === 0) {
    return (
      <GlassEffect className="p-6 text-center">
        <Repeat className="w-10 h-10 text-gray-300 dark:text-gray-700 mx-auto mb-2" />
        <p className="text-sm font-bold text-gray-500 dark:text-gray-400 mb-1">
          Abonelik Tespit Edilmedi
        </p>
        <p className="text-xs text-gray-400">
          Düzenli ödemeler burada görünecek.
        </p>
      </GlassEffect>
    );
  }

  const upcomingPayments = activeSubscriptions.filter(s => s.daysUntilNext <= 7).length;

  return (
    <div className="space-y-4">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-3">
        <GlassEffect className="p-4 border border-black/5 dark:border-white/10">
          <div className="flex items-center gap-2 mb-2">
            <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
            <span className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest">
              Aktif Abonelik
            </span>
          </div>
          <div className="text-2xl font-black text-gray-900 dark:text-white">
            {activeSubscriptions.length}
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Toplam {subscriptions.length} tespit edildi
          </div>
        </GlassEffect>

        <GlassEffect className="p-4 border border-black/5 dark:border-white/10">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp className="w-5 h-5 text-purple-600 dark:text-purple-400" />
            <span className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest">
              Aylık Toplam
            </span>
          </div>
          <div className="text-2xl font-black text-gray-900 dark:text-white">
            {formatCurrency(totalMonthlySpend)}
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Yaklaşık tutar
          </div>
        </GlassEffect>
      </div>

      {/* Upcoming Payments Alert */}
      {upcomingPayments > 0 && (
        <GlassEffect className="p-4 border border-orange-200 dark:border-orange-800 bg-orange-50 dark:bg-orange-900/20">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-6 h-6 text-orange-600 dark:text-orange-400" />
            <div>
              <div className="text-sm font-bold text-orange-900 dark:text-orange-100">
                {upcomingPayments} Yaklaşan Ödeme
              </div>
              <div className="text-xs text-orange-700 dark:text-orange-300">
                Bu hafta içinde ödenecek abonelikler var
              </div>
            </div>
          </div>
        </GlassEffect>
      )}

      {/* Subscriptions List */}
      <div className="space-y-3">
        {subscriptions.map((subscription, index) => (
          <SubscriptionCard key={subscription.id} subscription={subscription} index={index} />
        ))}
      </div>
    </div>
  );
};
