import { ReportData } from '../../types';

export type SubscriptionFrequency = 'weekly' | 'monthly' | 'quarterly' | 'annual';

export interface Subscription {
  id: string;
  merchant: string;
  amount: number;
  frequency: SubscriptionFrequency;
  lastPaymentDate: string;
  nextPaymentDate: string;
  daysUntilNext: number;
  totalPaid: number;
  paymentCount: number;
  isActive: boolean;
  priceChanged: boolean;
  previousAmount?: number;
}

export const detectSubscriptions = (reportData: ReportData): Subscription[] => {
  const subscriptions: Subscription[] = [];

  if (!reportData.recurringItems || reportData.recurringItems.length === 0) {
    return subscriptions;
  }

  const now = new Date();

  reportData.recurringItems.forEach((recurring, index) => {
    const lastDate = new Date(recurring.lastDate);
    const daysSinceLast = Math.ceil((now.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24));

    // Determine frequency based on payment pattern
    let frequency: SubscriptionFrequency = 'monthly';
    let daysInterval = 30;

    if (recurring.count >= 4) {
      // Calculate average days between payments
      daysInterval = daysSinceLast / (recurring.count - 1);

      if (daysInterval < 10) {
        frequency = 'weekly';
        daysInterval = 7;
      } else if (daysInterval > 60 && daysInterval < 120) {
        frequency = 'quarterly';
        daysInterval = 90;
      } else if (daysInterval > 300) {
        frequency = 'annual';
        daysInterval = 365;
      } else {
        frequency = 'monthly';
        daysInterval = 30;
      }
    }

    // Calculate next payment date
    const nextPaymentDate = new Date(lastDate);
    nextPaymentDate.setDate(nextPaymentDate.getDate() + daysInterval);

    const daysUntilNext = Math.ceil((nextPaymentDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

    // Determine if subscription is still active (payment within expected window + grace period)
    const isActive = daysSinceLast < daysInterval + 10;

    // Check if price changed (simple check - if average varies significantly from last known amount)
    // This is a placeholder since we don't have detailed history in recurringItems
    const priceChanged = false;

    subscriptions.push({
      id: `sub_${index}`,
      merchant: recurring.payee,
      amount: recurring.averageAmount,
      frequency,
      lastPaymentDate: recurring.lastDate,
      nextPaymentDate: nextPaymentDate.toISOString().split('T')[0],
      daysUntilNext: Math.max(daysUntilNext, 0),
      totalPaid: recurring.averageAmount * recurring.count,
      paymentCount: recurring.count,
      isActive,
      priceChanged,
      previousAmount: undefined
    });
  });

  // Sort by next payment date (soonest first)
  subscriptions.sort((a, b) => a.daysUntilNext - b.daysUntilNext);

  return subscriptions;
};

export const getSubscriptionFrequencyLabel = (frequency: SubscriptionFrequency): string => {
  const labels = {
    weekly: 'Haftalık',
    monthly: 'Aylık',
    quarterly: '3 Aylık',
    annual: 'Yıllık'
  };

  return labels[frequency];
};

export const getSubscriptionFrequencyColor = (frequency: SubscriptionFrequency) => {
  const colors = {
    weekly: {
      bg: 'bg-[color:var(--neo-coral)]/15 dark:bg-[color:var(--neo-coral)]/20',
      text: 'text-[color:var(--neo-coral)]'
    },
    monthly: {
      bg: 'bg-[color:var(--neo-blue)]/15 dark:bg-[color:var(--neo-blue)]/20',
      text: 'text-[color:var(--neo-blue)]'
    },
    quarterly: {
      bg: 'bg-[color:var(--neo-amber)]/15 dark:bg-[color:var(--neo-amber)]/20',
      text: 'text-[color:var(--neo-amber)]'
    },
    annual: {
      bg: 'bg-[color:var(--neo-lime)]/15 dark:bg-[color:var(--neo-lime)]/20',
      text: 'text-[color:var(--neo-lime)]'
    }
  };

  return colors[frequency];
};
