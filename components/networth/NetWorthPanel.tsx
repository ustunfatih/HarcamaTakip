import React, { useMemo } from 'react';
import { NetWorthSnapshot } from '../../types';
import { formatCurrency } from '../../utils';
import { GlassEffect } from '../ui/GlassEffect';
import { Wallet, CreditCard, ShieldCheck } from 'lucide-react';

interface NetWorthPanelProps {
  netWorth?: NetWorthSnapshot;
}

export const NetWorthPanel: React.FC<NetWorthPanelProps> = ({ netWorth }) => {
  const accounts = useMemo(() => {
    if (!netWorth) return [];
    return [...netWorth.accounts].sort((a, b) => Math.abs(b.balance) - Math.abs(a.balance));
  }, [netWorth]);

  if (!netWorth) {
    return (
      <GlassEffect className="p-6 text-center border border-black/5 dark:border-white/10">
        <Wallet className="w-10 h-10 text-gray-300 dark:text-gray-700 mx-auto mb-2" />
        <p className="text-sm font-bold text-gray-500 dark:text-gray-400 mb-1">
          Net Deger Hazir Degil
        </p>
        <p className="text-xs text-gray-400">
          Hesap bakiyeleri yuklenemedi.
        </p>
      </GlassEffect>
    );
  }

  return (
    <div className="space-y-4">
      <GlassEffect className="p-5 border border-black/5 dark:border-white/10">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span className="text-hig-caption2 font-black uppercase tracking-widest text-gray-400">
              NET DEGER VE SAGLIK
            </span>
          </div>
          <div className="text-sm font-black text-gray-900 dark:text-white font-financial">
            {formatCurrency(netWorth.total)}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-emerald-50 dark:bg-emerald-900/20 p-3">
            <div className="text-hig-caption2 font-bold text-emerald-600 uppercase tracking-widest mb-1">
              NAKIT
            </div>
            <div className="text-sm font-black text-emerald-700 dark:text-emerald-400 font-financial">
              {formatCurrency(netWorth.cash)}
            </div>
          </div>
          <div className="rounded-xl bg-rose-50 dark:bg-rose-900/20 p-3">
            <div className="text-hig-caption2 font-bold text-rose-600 uppercase tracking-widest mb-1">
              BORC
            </div>
            <div className="text-sm font-black text-rose-600 dark:text-rose-400 font-financial">
              {formatCurrency(netWorth.debt)}
            </div>
          </div>
        </div>
      </GlassEffect>

      <div className="space-y-2">
        {accounts.map((account) => (
          <GlassEffect key={account.id} className="p-4 border border-black/5 dark:border-white/10">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                  account.balance >= 0 ? 'bg-emerald-50 dark:bg-emerald-900/20' : 'bg-rose-50 dark:bg-rose-900/20'
                }`}>
                  {account.balance >= 0 ? <Wallet className="w-4 h-4 text-emerald-600" /> : <CreditCard className="w-4 h-4 text-rose-500" />}
                </div>
                <div>
                  <div className="text-xs font-bold text-gray-900 dark:text-white">{account.name}</div>
                  <div className="text-hig-caption2 text-gray-400 uppercase tracking-widest">{account.type}</div>
                </div>
              </div>
              <div className={`text-sm font-black font-financial ${account.balance >= 0 ? 'text-emerald-600' : 'text-rose-500'}`}>
                {formatCurrency(account.balance)}
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3 text-hig-caption2 text-gray-500 font-bold">
              <div>
                Temiz: <span className="text-gray-900 dark:text-white font-financial">{formatCurrency(account.clearedBalance)}</span>
              </div>
              <div className="text-right">
                Bekleyen: <span className="text-gray-900 dark:text-white font-financial">{formatCurrency(account.unclearedBalance)}</span>
              </div>
            </div>
          </GlassEffect>
        ))}
      </div>
    </div>
  );
};

export default NetWorthPanel;
