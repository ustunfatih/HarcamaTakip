import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ReportData } from '../../types';
import {
  detectSubscriptions,
  getSubscriptionFrequencyLabel,
  getSubscriptionFrequencyColor,
  Subscription
} from '../../utils/subscriptions/detectSubscriptions';
import {
  loadSubscriptionStates,
  markSubscriptionCancelled,
  toggleSubscriptionReminder,
  SubscriptionState
} from '../../utils/subscriptions/subscriptionStorage';
import { formatCurrency } from '../../utils';
import { GlassEffect } from '../ui/GlassEffect';
import { SegmentedControl } from '../SegmentedControl';
import { CreditCard, Calendar, TrendingUp, AlertCircle, CheckCircle, Repeat, XCircle, RotateCcw, Bell, BellOff } from 'lucide-react';

interface SubscriptionsDashboardProps {
  reportData: ReportData;
  subscriptions?: Subscription[];
}

interface SubscriptionCardProps {
  subscription: Subscription;
  index: number;
  state: SubscriptionState | null;
  onToggleCancelled: (subscription: Subscription) => void;
  onToggleReminder: (subscription: Subscription) => void;
}

const SubscriptionCard: React.FC<SubscriptionCardProps> = ({ subscription, index, state, onToggleCancelled, onToggleReminder }) => {
  const isCancelled = state?.markedAsCancelled || !subscription.isActive;
  const hasReminder = state?.reminderEnabled;
  const frequencyColors = getSubscriptionFrequencyColor(subscription.frequency);
  const frequencyLabel = getSubscriptionFrequencyLabel(subscription.frequency);

  const isUpcoming = subscription.daysUntilNext <= 7;
  const isOverdue = subscription.daysUntilNext < 0 && subscription.isActive;

  return (
    <GlassEffect
      className={`p-4 border ${!subscription.isActive ? 'border-gray-200 dark:border-gray-800 opacity-60' : 'border-black/5 dark:border-white/10'} animate-spring-in neo-glass`}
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
              <span className={`px-2 py-0.5 rounded-full text-hig-caption2 font-black uppercase tracking-widest ${frequencyColors.bg} ${frequencyColors.text}`}>
                {frequencyLabel}
              </span>
              {!subscription.isActive && (
                <span className="px-2 py-0.5 rounded-full text-hig-caption2 font-black uppercase tracking-widest bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400">
                  İptal Edilmiş
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="text-right">
          <div className="text-lg font-black text-gray-900 dark:text-white font-financial">
            {formatCurrency(subscription.amount)}
          </div>
          <div className="text-hig-caption2 text-gray-500 dark:text-gray-400">
            {frequencyLabel}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 mb-3">
        <div className="text-center p-2 rounded-lg bg-gray-50 dark:bg-gray-800/50">
          <div className="text-hig-caption2 font-bold text-gray-500 dark:text-gray-400 mb-1">
            TOPLAM ÖDENDİ
          </div>
          <div className="text-xs font-black text-gray-900 dark:text-white font-financial">
            {formatCurrency(subscription.totalPaid)}
          </div>
        </div>
        <div className="text-center p-2 rounded-lg bg-gray-50 dark:bg-gray-800/50">
          <div className="text-hig-caption2 font-bold text-gray-500 dark:text-gray-400 mb-1">
            ÖDEME SAYISI
          </div>
          <div className="text-xs font-black text-gray-900 dark:text-white">
            {subscription.paymentCount}
          </div>
        </div>
        <div className="text-center p-2 rounded-lg bg-gray-50 dark:bg-gray-800/50">
          <div className="text-hig-caption2 font-bold text-gray-500 dark:text-gray-400 mb-1">
            SON ÖDEME
          </div>
          <div className="text-hig-caption2 font-black text-gray-900 dark:text-white">
            {subscription.lastPaymentDate}
          </div>
        </div>
      </div>

      {subscription.isActive && !isCancelled && (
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
              <div className="text-hig-caption2 text-gray-600 dark:text-gray-400">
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

      {/* Action Buttons */}
      <div className="flex gap-2 mt-3 pt-3 border-t border-black/5 dark:border-white/5">
        <button
          onClick={() => onToggleCancelled(subscription)}
          className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
            isCancelled
              ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 hover:bg-green-100 dark:hover:bg-green-900/30'
              : 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/30'
          }`}
        >
          {isCancelled ? (
            <>
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Yeniden Aktifleştir</span>
            </>
          ) : (
            <>
              <XCircle className="w-3.5 h-3.5" />
              <span>İptal Edildi İşaretle</span>
            </>
          )}
        </button>

        <button
          onClick={() => onToggleReminder(subscription)}
          className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
            hasReminder
              ? 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/30'
              : 'bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
          }`}
        >
          {hasReminder ? (
            <>
              <Bell className="w-3.5 h-3.5" />
              <span>Hatırlatıcı Aktif</span>
            </>
          ) : (
            <>
              <BellOff className="w-3.5 h-3.5" />
              <span>Hatırlatıcı Kur</span>
            </>
          )}
        </button>
      </div>
    </GlassEffect>
  );
};

export const SubscriptionsDashboard: React.FC<SubscriptionsDashboardProps> = ({ reportData, subscriptions: precomputedSubscriptions }) => {
  const [statesById, setStatesById] = useState<Record<string, SubscriptionState>>({});
  const [visibleCount, setVisibleCount] = useState(12);
  const [view, setView] = useState<'list' | 'calendar'>('list');

  const subscriptions = useMemo(() => {
    return precomputedSubscriptions ?? detectSubscriptions(reportData);
  }, [precomputedSubscriptions, reportData]);

  useEffect(() => {
    const seed = loadSubscriptionStates();
    const nextMap: Record<string, SubscriptionState> = {};
    seed.forEach((state) => {
      nextMap[state.id] = state;
    });
    setStatesById(nextMap);

    const handleStorage = (event: StorageEvent) => {
      if (event.key !== 'harcama-takip-subscriptions') return;
      const refreshed = loadSubscriptionStates();
      const refreshedMap: Record<string, SubscriptionState> = {};
      refreshed.forEach((state) => {
        refreshedMap[state.id] = state;
      });
      setStatesById(refreshedMap);
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  useEffect(() => {
    setVisibleCount(12);
  }, [subscriptions.length, view]);

  const handleToggleCancelled = useCallback((subscription: Subscription) => {
    const nextState = markSubscriptionCancelled(
      subscription.id,
      subscription.merchant,
      !statesById[subscription.id]?.markedAsCancelled
    );
    setStatesById((prev) => ({ ...prev, [subscription.id]: nextState }));
  }, [statesById]);

  const handleToggleReminder = useCallback((subscription: Subscription) => {
    const nextState = toggleSubscriptionReminder(
      subscription.id,
      subscription.merchant,
      !statesById[subscription.id]?.reminderEnabled
    );
    setStatesById((prev) => ({ ...prev, [subscription.id]: nextState }));
  }, [statesById]);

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

  const calendarView = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const monthLabel = now.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' });
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const startDay = new Date(year, month, 1).getDay();

    const paymentsByDate = new Map<string, Subscription[]>();
    activeSubscriptions.forEach((subscription) => {
      if (!subscription.nextPaymentDate) return;
      const dateKey = subscription.nextPaymentDate;
      if (!paymentsByDate.has(dateKey)) paymentsByDate.set(dateKey, []);
      paymentsByDate.get(dateKey)?.push(subscription);
    });

    const cells = [];
    for (let i = 0; i < startDay; i += 1) {
      cells.push({ day: null, dateKey: null, payments: [] as Subscription[] });
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      cells.push({
        day,
        dateKey,
        payments: paymentsByDate.get(dateKey) || [],
      });
    }

    const upcomingWithin30 = activeSubscriptions.filter((subscription) => subscription.daysUntilNext <= 30);
    const upcomingTotal = upcomingWithin30.reduce((sum, sub) => sum + sub.amount, 0);

    return {
      monthLabel,
      cells,
      upcomingWithin30,
      upcomingTotal,
    };
  }, [activeSubscriptions]);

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
  const visibleSubscriptions = view === 'list'
    ? subscriptions.slice(0, visibleCount)
    : subscriptions;

  return (
    <div className="space-y-4">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-3">
        <GlassEffect className="p-4 border border-black/5 dark:border-white/10 neo-glass">
          <div className="flex items-center gap-2 mb-2">
            <CheckCircle className="w-5 h-5 text-[color:var(--neo-lime)]" />
            <span className="text-hig-caption2 font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest">
              Aktif Abonelik
            </span>
          </div>
          <div className="text-lg sm:text-2xl font-black text-gray-900 dark:text-white">
            {activeSubscriptions.length}
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Toplam {subscriptions.length} tespit edildi
          </div>
        </GlassEffect>

        <GlassEffect className="p-4 border border-black/5 dark:border-white/10 neo-glass">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp className="w-5 h-5 text-[color:var(--neo-coral)]" />
            <span className="text-hig-caption2 font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest">
              Aylık Toplam
            </span>
          </div>
          <div className="text-lg sm:text-2xl font-black text-gray-900 dark:text-white font-financial">
            {formatCurrency(totalMonthlySpend)}
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Yaklaşık tutar
          </div>
        </GlassEffect>
      </div>

      {/* Upcoming Payments Alert */}
      {upcomingPayments > 0 && (
        <GlassEffect className="p-4 border border-[color:var(--neo-amber)]/40 bg-[color:var(--neo-amber)]/15 dark:border-[color:var(--neo-amber)]/40">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-6 h-6 text-[color:var(--neo-amber)]" />
            <div>
              <div className="text-sm font-bold text-[#191919] dark:text-white">
                {upcomingPayments} Yaklaşan Ödeme
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400">
                Bu hafta içinde ödenecek abonelikler var
              </div>
            </div>
          </div>
        </GlassEffect>
      )}

      {/* View Toggle */}
      <div className="flex items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-2 text-gray-400">
          <Calendar className="w-4 h-4" />
          <span className="text-hig-caption2 font-black uppercase tracking-widest">GÖRÜNÜM</span>
        </div>
        <SegmentedControl
          options={[
            { id: 'list', label: 'Liste' },
            { id: 'calendar', label: 'Takvim' },
          ]}
          selectedId={view}
          onChange={(id) => setView(id as 'list' | 'calendar')}
          ariaLabel="Abonelik görünümü"
        />
      </div>

      <AnimatePresence mode="wait">
        {view === 'list' ? (
          <motion.div
            key="list-view"
            className="space-y-3"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.2 }}
          >
            {visibleSubscriptions.map((subscription, index) => (
              <SubscriptionCard
                key={subscription.id}
                subscription={subscription}
                index={index}
                state={statesById[subscription.id] ?? null}
                onToggleCancelled={handleToggleCancelled}
                onToggleReminder={handleToggleReminder}
              />
            ))}
            {subscriptions.length > visibleSubscriptions.length && (
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => Math.min(prev + 12, subscriptions.length))}
                className="w-full py-3 rounded-xl bg-gray-100 dark:bg-zinc-800 text-xs font-bold uppercase tracking-widest text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-zinc-700 transition-colors"
              >
                12 Daha Yükle
              </button>
            )}
          </motion.div>
        ) : (
          <motion.div
            key="calendar-view"
            className="space-y-3"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.2 }}
          >
            <GlassEffect className="p-4 border border-black/5 dark:border-white/10">
              <div className="flex items-center justify-between mb-3">
                <div className="text-[12px] font-black uppercase tracking-widest text-gray-500 dark:text-gray-400">
                  {calendarView.monthLabel}
                </div>
                <div className="text-hig-caption2 text-gray-400">
                  {calendarView.upcomingWithin30.length} ödeme · <span className="font-financial">{formatCurrency(calendarView.upcomingTotal)}</span>
                </div>
              </div>
              <div className="grid grid-cols-7 gap-1 text-hig-caption2 text-gray-400 uppercase tracking-widest mb-2">
                {['P', 'S', 'Ç', 'P', 'C', 'C', 'P'].map((label, index) => (
                  <div key={`${label}-${index}`} className="text-center">{label}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {calendarView.cells.map((cell, index) => {
                  const hasPayments = cell.payments.length > 0;
                  const total = cell.payments.reduce((sum, sub) => sum + sub.amount, 0);
                  return (
                    <div
                      key={`${cell.dateKey || 'empty'}-${index}`}
                      className={`h-12 rounded-xl flex flex-col items-center justify-center text-hig-caption2 font-bold ${cell.day ? 'text-gray-900 dark:text-white' : 'text-transparent'} ${hasPayments ? 'bg-[color:var(--neo-blue)]/15 border border-[color:var(--neo-blue)]/40' : 'bg-black/5 dark:bg-white/5'}`}
                    >
                      <span>{cell.day || ''}</span>
                      {hasPayments && (
                        <span className="text-hig-caption2 text-[color:var(--neo-blue)] font-financial">{formatCurrency(total).split(',')[0]}</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </GlassEffect>

            <GlassEffect className="p-4 border border-black/5 dark:border-white/10">
              <div className="text-hig-caption2 font-black uppercase tracking-widest text-gray-400 mb-3">Yaklaşan Ödemeler</div>
              {calendarView.upcomingWithin30.length === 0 ? (
                <div className="text-xs text-gray-400">Önümüzdeki 30 gün içinde ödeme yok.</div>
              ) : (
                <div className="space-y-2">
                  {calendarView.upcomingWithin30.slice(0, 6).map((subscription) => (
                    <div key={subscription.id} className="flex items-center justify-between px-3 py-2 rounded-xl bg-black/5 dark:bg-white/5">
                      <div className="min-w-0">
                        <div className="text-[12px] font-black text-[#191919] dark:text-white truncate">{subscription.merchant}</div>
                        <div className="text-hig-caption2 text-gray-400">{subscription.nextPaymentDate}</div>
                      </div>
                      <div className="text-[12px] font-black text-[#191919] dark:text-white font-financial">
                        {formatCurrency(subscription.amount)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </GlassEffect>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
