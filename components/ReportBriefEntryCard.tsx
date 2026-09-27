import React from 'react';
import { ArrowUpRight, FileSearch } from 'lucide-react';
import { ReportBrief } from '../types';
import { GlassButton } from './ui/GlassButton';
import { GlassEffect } from './ui/GlassEffect';
import { Heading, Text } from './ui/Typography';

type ReportBriefEntryCardProps = {
  brief: ReportBrief | null;
  onOpen: () => void;
};

const moneyFormatter = new Intl.NumberFormat('tr-TR', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const formatMoney = (amount: number, symbol = '₺') => `${symbol}${moneyFormatter.format(Math.round(amount))}`;

export const ReportBriefEntryCard: React.FC<ReportBriefEntryCardProps> = ({ brief, onOpen }) => (
  <GlassEffect variant="prominent" className="p-4 rounded-[24px] border border-black/5 dark:border-white/10 shadow-sm">
    <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="space-y-2 min-w-0">
        <div className="inline-flex items-center gap-2 rounded-full bg-blue-500/10 px-3 py-1 text-[10px] font-black uppercase tracking-[0.22em] text-blue-600 dark:text-blue-300">
          <FileSearch size={12} />
          Rapor Özeti
        </div>
        <div>
          <Heading level={2} variant="title3" className="font-black tracking-tight">
            Harcama hikayesini tek akışta gör
          </Heading>
          <Text as="p" variant="subheadline" color="secondary" className="mt-1 leading-relaxed">
            Yönetici özeti, dönem karşılaştırmaları, sık işlem örüntüleri ve uygun olduğunda bütçe hızı aynı yerde.
          </Text>
        </div>
        {brief ? (
          <div className="flex flex-wrap gap-2 text-[11px] font-semibold text-gray-500 dark:text-gray-400">
            <span className="rounded-full bg-black/5 dark:bg-white/8 px-3 py-1">{brief.selectedRangeSummary.periodLabel}</span>
            <span className="rounded-full bg-black/5 dark:bg-white/8 px-3 py-1">{formatMoney(brief.selectedRangeSummary.totalSpent, brief.currencySymbol)} toplam</span>
            <span className="rounded-full bg-black/5 dark:bg-white/8 px-3 py-1">{brief.growthDrivers.length} artış sürücüsü</span>
          </div>
        ) : (
          <div className="text-xs font-semibold text-gray-400">Rapor özeti hazırlanıyor...</div>
        )}
      </div>
      <GlassButton
        variant="primary"
        icon={<ArrowUpRight size={16} />}
        onClick={onOpen}
        className="md:min-w-[180px]"
      >
        Özeti Aç
      </GlassButton>
    </div>
  </GlassEffect>
);

export default ReportBriefEntryCard;
