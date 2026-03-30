import React from 'react';
import { GlassEffect } from './ui/GlassEffect';
import { formatCurrency } from '../utils';

interface GroupBreakdownCardProps {
  name: string;
  amount: number;
  percentage: number;
  accentColor: string;
}

export const GroupBreakdownCard: React.FC<GroupBreakdownCardProps> = ({ name, amount, percentage, accentColor }) => {
  return (
    <GlassEffect className="p-4 border border-black/5 dark:border-white/10 neo-glass">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: accentColor }} />
          <div className="min-w-0">
            <div className="text-[12px] font-black uppercase tracking-widest text-gray-400">GRUP</div>
            <div className="text-[15px] font-black text-[#191919] dark:text-white uppercase truncate font-display">
              {name}
            </div>
          </div>
        </div>
        <div className="text-right">
          <div className="text-[15px] font-black text-[#191919] dark:text-white font-financial">
            {formatCurrency(amount)}
          </div>
          <div className="text-hig-caption2 font-black text-gray-400">%{percentage.toFixed(1)}</div>
        </div>
      </div>
    </GlassEffect>
  );
};

export default GroupBreakdownCard;
