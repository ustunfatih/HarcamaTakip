import React, { useMemo } from 'react';
import { X, Calendar, Store, Tag, ArrowDownRight, TrendingUp, Receipt } from 'lucide-react';
import { YNABTransaction, CategorySpending } from '../types';
import { formatCurrency } from '../utils';

interface TransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  transactions: YNABTransaction[];
  category?: CategorySpending;
  type: 'category' | 'merchant' | 'day' | 'general';
}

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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] overflow-hidden border border-white/20 dark:border-white/10">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-white dark:bg-zinc-900 border-b border-slate-200 dark:border-zinc-800">
          <div className="flex items-start justify-between p-4">
            <div>
              <h2 className="text-xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
                {type === 'category' && <Tag className="w-5 h-5 text-blue-500" />}
                {type === 'merchant' && <Store className="w-5 h-5 text-orange-500" />}
                {type === 'day' && <Calendar className="w-5 h-5 text-purple-500" />}
                {type === 'general' && <Receipt className="w-5 h-5 text-emerald-500" />}
                {title}
              </h2>
              {subtitle && (
                <p className="text-sm text-slate-500 dark:text-zinc-400 mt-1">{subtitle}</p>
              )}
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
            >
              <X className="w-5 h-5 text-slate-500 dark:text-zinc-400" />
            </button>
          </div>

          {/* Quick Stats */}
          <div className="px-4 pb-4 grid grid-cols-4 gap-2">
            <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-3 text-center">
              <div className="text-xs font-bold text-blue-600 dark:text-blue-400 uppercase">Toplam</div>
              <div className="text-lg font-bold text-slate-800 dark:text-white">{formatCurrency(stats.total)}</div>
            </div>
            <div className="bg-purple-50 dark:bg-purple-900/20 rounded-xl p-3 text-center">
              <div className="text-xs font-bold text-purple-600 dark:text-purple-400 uppercase">İşlem</div>
              <div className="text-lg font-bold text-slate-800 dark:text-white">{stats.count}</div>
            </div>
            <div className="bg-emerald-50 dark:bg-emerald-900/20 rounded-xl p-3 text-center">
              <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase">Ortalama</div>
              <div className="text-lg font-bold text-slate-800 dark:text-white">{formatCurrency(stats.average)}</div>
            </div>
            <div className="bg-orange-50 dark:bg-orange-900/20 rounded-xl p-3 text-center">
              <div className="text-xs font-bold text-orange-600 dark:text-orange-400 uppercase">En Büyük</div>
              <div className="text-lg font-bold text-slate-800 dark:text-white">{formatCurrency(stats.largest)}</div>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="overflow-y-auto max-h-[calc(85vh-220px)]">
          {/* Top Merchants (if category view) */}
          {type === 'category' && stats.topMerchants.length > 0 && (
            <div className="p-4 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-xs font-bold text-slate-600 dark:text-zinc-400 uppercase tracking-wider mb-3 flex items-center gap-1">
                <TrendingUp className="w-3 h-3" /> En Çok Harcama Yapılan Satıcılar
              </h3>
              <div className="flex flex-wrap gap-2">
                {stats.topMerchants.map((merchant, index) => (
                  <div
                    key={merchant.name}
                    className="flex items-center gap-2 px-3 py-2 bg-slate-100 dark:bg-zinc-800 rounded-lg"
                  >
                    <span className="text-xs font-bold text-slate-400 dark:text-zinc-500">#{index + 1}</span>
                    <div>
                      <div className="text-sm font-semibold text-slate-700 dark:text-zinc-200 truncate max-w-[120px]">
                        {merchant.name}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-zinc-400">
                        {formatCurrency(merchant.total)} • {merchant.count} işlem
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Transaction List */}
          <div className="p-4">
            <h3 className="text-xs font-bold text-slate-600 dark:text-zinc-400 uppercase tracking-wider mb-3 flex items-center gap-1">
              <Receipt className="w-3 h-3" /> Tüm İşlemler ({stats.count})
            </h3>
            <div className="space-y-2">
              {sortedTransactions.map((tx, index) => (
                <div
                  key={tx.id || index}
                  className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-zinc-800/50 rounded-xl hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
                >
                  <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center flex-shrink-0">
                    <ArrowDownRight className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-700 dark:text-white truncate">
                        {tx.payee_name || 'Bilinmeyen Satıcı'}
                      </span>
                      {tx.flag_color && (
                        <span
                          className="w-2 h-2 rounded-full flex-shrink-0"
                          style={{
                            backgroundColor:
                              tx.flag_color === 'orange' ? '#f97316' :
                              tx.flag_color === 'purple' ? '#a855f7' :
                              tx.flag_color === 'blue' ? '#3b82f6' :
                              tx.flag_color === 'red' ? '#ef4444' :
                              tx.flag_color === 'green' ? '#22c55e' :
                              '#6b7280'
                          }}
                        />
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-zinc-400">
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
                  <div className="text-right flex-shrink-0">
                    <div className="text-sm font-bold text-slate-800 dark:text-white">
                      {formatCurrency(-tx.amount / 1000)}
                    </div>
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
