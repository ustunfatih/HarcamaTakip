import React, { useMemo } from 'react';
import { ArrowRight, Bell, Check, Sparkles, Target, TrendingUp } from 'lucide-react';
import { ReportBrief, ReportData } from '../../../types';

const formatWholeCurrency = (value: number) =>
  `₺${Math.round(value).toLocaleString('tr-TR', { maximumFractionDigits: 0 })}`;

interface MobileZekaTabProps {
  reportData: ReportData;
  reportBrief: ReportBrief | null;
}

export const MobileZekaTab: React.FC<MobileZekaTabProps> = ({ reportData, reportBrief }) => {
  const latestComparison = reportData.comparisonData?.[reportData.comparisonData.length - 1];
  const comparisonDelta = (latestComparison?.current ?? reportData.totalSpent) - (latestComparison?.previous ?? 0);
  const budgetOverrun = reportData.budgetOverview?.categories.reduce((sum, category) => {
    const spent = Math.abs(category.activity || 0);
    const budgeted = Math.abs(category.budgeted || 0);
    return spent > budgeted ? sum + (spent - budgeted) : sum;
  }, 0) ?? 0;
  const forecast = reportData.historicalMonthlyAverage || reportData.totalSpent;

  const insights = useMemo(() => [
    {
      kind: 'win',
      tag: 'KAZANÇ',
      color: 'var(--ledger-pos)',
      Icon: Check,
      title: comparisonDelta < 0 ? 'Geçen aya göre daha dengeli gidiyor' : 'Tasarruf fırsatı oluşuyor',
      body: `${formatWholeCurrency(Math.abs(comparisonDelta))} seviyesinde dönem farkı görünüyor.`,
    },
    {
      kind: 'watch',
      tag: 'DİKKAT',
      color: 'var(--ledger-warn)',
      Icon: Bell,
      title: 'Bütçe baskısı izlenmeli',
      body: budgetOverrun > 0 ? `Aşılan bütçe toplamı ${formatWholeCurrency(budgetOverrun)} civarında.` : 'Şimdilik belirgin bir aşım görünmüyor.',
    },
    {
      kind: 'trend',
      tag: 'DESEN',
      color: 'var(--theme-accent)',
      Icon: TrendingUp,
      title: 'Harcama deseni oluşuyor',
      body: reportBrief?.fixedWeeklyComparison.summaryText || 'Haftalık ritim harcamayı birkaç günde yoğunlaştırıyor.',
    },
    {
      kind: 'forecast',
      tag: 'TAHMİN',
      color: 'var(--ledger-ink-2)',
      Icon: Target,
      title: 'Ay sonu tahmini hazır',
      body: `${formatWholeCurrency(forecast)} seviyesinde kapanış tahmini öne çıkıyor.`,
    },
  ], [budgetOverrun, comparisonDelta, forecast, reportBrief?.fixedWeeklyComparison.summaryText]);

  return (
    <div className="px-4 pb-24">
      <div
        className="mb-2 rounded-[24px] p-[22px] text-white"
        style={{
          background: 'linear-gradient(135deg, var(--theme-accent), color-mix(in srgb, var(--theme-accent) 78%, black))',
        }}
      >
        <div className="mb-3 flex items-center gap-1.5 opacity-90">
          <Sparkles size={14} />
          <span className="text-[10px] font-extrabold uppercase tracking-[0.5px]">BU AY NASIL GİDİYOR</span>
        </div>
        <div className="text-[22px] font-bold leading-[1.25] tracking-[-0.3px]">
          Geçen aya göre <span style={{ textDecoration: 'underline', textDecorationThickness: '2px', textUnderlineOffset: 3 }}>{formatWholeCurrency(Math.abs(comparisonDelta))} {comparisonDelta <= 0 ? 'daha az' : 'daha fazla'}</span> harcadın. {budgetOverrun > 0 ? 'Bütçe aşımı izlenmeli.' : 'Bütçe dengesi korunuyor.'}
        </div>
        <div className="mt-4 flex gap-4 border-t border-white/20 pt-3.5">
          {[
            { label: 'KAZANÇ', value: Math.max(0, -comparisonDelta) },
            { label: 'AŞIM', value: budgetOverrun },
            { label: 'TAHMİN', value: forecast },
          ].map((stat) => (
            <div key={stat.label}>
              <div className="font-ledger-mono text-[9px] uppercase tracking-[0.5px] opacity-80">{stat.label}</div>
              <div className="mt-1 font-ledger-mono text-[15px] font-bold">{formatWholeCurrency(stat.value)}</div>
            </div>
          ))}
        </div>
      </div>

      {insights.map((insight, index) => (
        <div
          key={insight.kind}
          className="mb-2 flex gap-3 rounded-2xl p-4"
          style={{ background: 'var(--ledger-surface)' }}
        >
          <div
            className="grid h-9 w-9 place-items-center shrink-0"
            style={{
              borderRadius: 12,
              background: `color-mix(in srgb, ${insight.color} 16%, transparent)`,
              color: insight.color,
            }}
          >
            <insight.Icon size={16} strokeWidth={2.25} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="mb-1 flex items-center gap-2">
              <span className="text-[9px] font-extrabold uppercase tracking-[0.6px]" style={{ color: insight.color }}>{insight.tag}</span>
              <span className="font-ledger-mono text-[9px]" style={{ color: 'var(--ledger-ink-3)' }}>0{index + 1}</span>
            </div>
            <div className="mb-0.5 text-[14px] font-bold" style={{ color: 'var(--ledger-ink-1)' }}>{insight.title}</div>
            <div className="text-[12px] leading-6" style={{ color: 'var(--ledger-ink-3)' }}>{insight.body}</div>
          </div>
        </div>
      ))}

      <button
        type="button"
        className="mt-3 flex w-full items-center gap-2 rounded-full px-4 py-3"
        style={{ background: 'var(--ledger-surface)' }}
      >
        <Sparkles size={14} color="var(--theme-accent)" />
        <span className="flex-1 text-left text-[13px]" style={{ color: 'var(--ledger-ink-3)' }}>
          Harcamalarınız hakkında sorun…
        </span>
        <span
          className="grid h-[30px] w-[30px] place-items-center rounded-full"
          style={{ background: 'var(--theme-accent)' }}
        >
          <ArrowRight size={14} color="white" strokeWidth={2.25} />
        </span>
      </button>
    </div>
  );
};
