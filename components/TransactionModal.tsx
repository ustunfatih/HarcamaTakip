import React, { useMemo } from 'react';
import { X, Calendar, Store, Tag, ArrowDownRight, TrendingUp, Receipt } from 'lucide-react';
import { YNABTransaction, CategorySpending } from '../types';
import { formatCurrency } from '../utils';

/**
 * TransactionModal - iOS Design System
 *
 * Design principles applied:
 * - iOS Modal Sheet: Full-width on mobile, centered on desktop
 * - Fitts's Law: 44pt touch targets, close button in corner
 * - Typography: iOS scale (12px caption, 15px body, 17px headline, 22px title)
 * - Liquid Glass: Translucent background with backdrop blur
 * - Miller's Law: Stats limited to 4, top merchants limited to 5
 */

interface TransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  transactions: YNABTransaction[];
  category?: CategorySpending;
  type: 'category' | 'merchant' | 'day' | 'general';
}

// iOS Colors for type icons
const TYPE_COLORS = {
  category: '#007AFF',
  merchant: '#FF9500',
  day: '#5856D6',
  general: '#34C759',
};

export const TransactionModal: React.FC<TransactionModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  transactions,
  category,
  type,
}) => {
  if (!isOpen) return null;

  // Calculate stats
  const stats = useMemo(() => {
    const total = transactions.reduce((sum, t) => sum + (-t.amount / 1000), 0);
    const count = transactions.length;
    const average = count > 0 ? total / count : 0;
    const largest = transactions.length > 0
      ? Math.max(...transactions.map(t => -t.amount / 1000))
      : 0;
    const largestTx = transactions.find(t => -t.amount / 1000 === largest);

    // Group by date
    const byDate: Record<string, YNABTransaction[]> = {};
    transactions.forEach(t => {
      if (!byDate[t.date]) byDate[t.date] = [];
      byDate[t.date].push(t);
    });

    // Group by merchant
    const byMerchant: Record<string, { total: number; count: number }> = {};
    transactions.forEach(t => {
      const merchant = t.payee_name || 'Bilinmeyen';
      if (!byMerchant[merchant]) byMerchant[merchant] = { total: 0, count: 0 };
      byMerchant[merchant].total += -t.amount / 1000;
      byMerchant[merchant].count += 1;
    });

    const topMerchants = Object.entries(byMerchant)
      .map(([name, data]) => ({ name, ...data }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);

    return { total, count, average, largest, largestTx, byDate, topMerchants };
  }, [transactions]);

  // Sort transactions by date (newest first) then by amount
  const sortedTransactions = useMemo(() => {
    return [...transactions].sort((a, b) => {
      const dateCompare = b.date.localeCompare(a.date);
      if (dateCompare !== 0) return dateCompare;
      return Math.abs(b.amount) - Math.abs(a.amount);
    });
  }, [transactions]);

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  const typeColor = TYPE_COLORS[type];

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      {/* Backdrop - iOS style blur */}
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal - iOS Sheet Style */}
      <div className="relative bg-white dark:bg-[#1C1C1E] rounded-t-3xl sm:rounded-2xl shadow-2xl w-full sm:max-w-2xl max-h-[90vh] sm:max-h-[85vh] overflow-hidden border-t border-white/20 dark:border-white/10 sm:border">
        {/* Drag Handle (mobile) */}
        <div className="sm:hidden flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 bg-[#AEAEB2] dark:bg-[#636366] rounded-full" />
        </div>

        {/* Header */}
        <div className="sticky top-0 z-10 bg-white/95 dark:bg-[#1C1C1E]/95 backdrop-blur-xl border-b border-black/5 dark:border-white/10">
          <div className="flex items-start justify-between p-4">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                {/* Type Icon */}
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center"
                  style={{ backgroundColor: `${typeColor}15` }}
                >
                  {type === 'category' && <Tag className="w-4 h-4" style={{ color: typeColor }} />}
                  {type === 'merchant' && <Store className="w-4 h-4" style={{ color: typeColor }} />}
                  {type === 'day' && <Calendar className="w-4 h-4" style={{ color: typeColor }} />}
                  {type === 'general' && <Receipt className="w-4 h-4" style={{ color: typeColor }} />}
                </div>
                {/* Title - 22px */}
                <h2 className="text-[22px] font-bold text-[#1D1D1F] dark:text-white truncate">
                  {title}
                </h2>
              </div>
              {subtitle && (
                <p className="text-[15px] text-[#6E6E73] dark:text-[#8E8E93] ml-10">{subtitle}</p>
              )}
            </div>
            {/* Close Button - 44pt touch target */}
            <button
              onClick={onClose}
              className="w-11 h-11 flex items-center justify-center hover:bg-[#F5F5F7] dark:hover:bg-[#2C2C2E] rounded-full transition-colors -mr-2 -mt-1"
            >
              <X className="w-5 h-5 text-[#6E6E73] dark:text-[#8E8E93]" />
            </button>
          </div>

          {/* Quick Stats - iOS card style */}
          <div className="px-4 pb-4 grid grid-cols-4 gap-2">
            {[
              { label: 'Toplam', value: formatCurrency(stats.total), color: '#007AFF' },
              { label: 'İşlem', value: stats.count.toString(), color: '#5856D6' },
              { label: 'Ortalama', value: formatCurrency(stats.average), color: '#34C759' },
              { label: 'En Büyük', value: formatCurrency(stats.largest), color: '#FF9500' },
            ].map((stat, i) => (
              <div
                key={i}
                className="rounded-xl p-3 text-center"
                style={{ backgroundColor: `${stat.color}10` }}
              >
                <div
                  className="text-[11px] font-semibold uppercase tracking-wide mb-0.5"
                  style={{ color: stat.color }}
                >
                  {stat.label}
                </div>
                <div className="text-[15px] font-bold text-[#1D1D1F] dark:text-white truncate">
                  {stat.value}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="overflow-y-auto max-h-[calc(90vh-220px)] sm:max-h-[calc(85vh-220px)]">
          {/* Top Merchants (if category view) */}
          {type === 'category' && stats.topMerchants.length > 0 && (
            <div className="p-4 border-b border-black/5 dark:border-white/10">
              <h3 className="text-[12px] font-semibold text-[#6E6E73] dark:text-[#8E8E93] uppercase tracking-wider mb-3 flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5" /> En Çok Harcama Yapılan Satıcılar
              </h3>
              <div className="flex flex-wrap gap-2">
                {stats.topMerchants.map((merchant, index) => (
                  <div
                    key={merchant.name}
                    className="flex items-center gap-2 px-3 py-2.5 bg-[#F5F5F7] dark:bg-[#2C2C2E] rounded-xl"
                  >
                    <span className="text-[12px] font-bold text-[#AEAEB2] dark:text-[#636366]">
                      #{index + 1}
                    </span>
                    <div>
                      <div className="text-[14px] font-semibold text-[#1D1D1F] dark:text-white truncate max-w-[120px]">
                        {merchant.name}
                      </div>
                      <div className="text-[12px] text-[#6E6E73] dark:text-[#8E8E93]">
                        {formatCurrency(merchant.total)} • {merchant.count} işlem
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Transaction List - iOS table style */}
          <div className="p-4">
            <h3 className="text-[12px] font-semibold text-[#6E6E73] dark:text-[#8E8E93] uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <Receipt className="w-3.5 h-3.5" /> Tüm İşlemler ({stats.count})
            </h3>
            <div className="space-y-2">
              {sortedTransactions.map((tx, index) => (
                <div
                  key={tx.id || index}
                  className="flex items-center gap-3 p-3 bg-[#F5F5F7] dark:bg-[#2C2C2E] rounded-xl transition-colors min-h-[60px]"
                >
                  {/* Icon */}
                  <div className="w-10 h-10 rounded-full bg-[#007AFF]/10 dark:bg-[#007AFF]/20 flex items-center justify-center flex-shrink-0">
                    <ArrowDownRight className="w-5 h-5 text-[#007AFF]" />
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[15px] font-semibold text-[#1D1D1F] dark:text-white truncate">
                        {tx.payee_name || 'Bilinmeyen Satıcı'}
                      </span>
                      {tx.flag_color && (
                        <span
                          className="w-2 h-2 rounded-full flex-shrink-0"
                          style={{
                            backgroundColor:
                              tx.flag_color === 'orange' ? '#FF9500' :
                              tx.flag_color === 'purple' ? '#5856D6' :
                              tx.flag_color === 'blue' ? '#007AFF' :
                              tx.flag_color === 'red' ? '#FF3B30' :
                              tx.flag_color === 'green' ? '#34C759' :
                              '#8E8E93'
                          }}
                        />
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-[13px] text-[#6E6E73] dark:text-[#8E8E93]">
                      <span>{formatDate(tx.date)}</span>
                      {tx.category_name && type !== 'category' && (
                        <>
                          <span>•</span>
                          <span className="truncate">{tx.category_name}</span>
                        </>
                      )}
                      {tx.memo && (
                        <>
                          <span>•</span>
                          <span className="truncate italic">{tx.memo}</span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Amount */}
                  <div className="text-[15px] font-bold text-[#1D1D1F] dark:text-white tabular-nums">
                    {formatCurrency(-tx.amount / 1000)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
