import React, { useCallback, useMemo, useState } from 'react';
import { Bell, Check, MessageCircle, Target, TrendingUp } from 'lucide-react';
import { ReportBrief, ReportData } from '../../../types';
import { QAPair, buildQueryPrompt, callAI } from '../../../utils/aiQuery';
import { MobileAsistanComposer } from './MobileAsistanComposer';
import { formatWholeCurrency } from './ledgerFormat';

const SUGGESTIONS = [
  'Neden bu ay daha fazla harcadım?',
  'Nerede tasarruf edebilirim?',
  'Bütçe içinde kalacak mıyım?',
  'Yaklaşan ödemelerim neler?',
];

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

  // Query state
  const [queryText, setQueryText] = useState('');
  const [queryLoading, setQueryLoading] = useState(false);
  const [qaPairs, setQaPairs] = useState<QAPair[]>([]);

  const ask = useCallback(async (question: string) => {
    const trimmed = question.trim();
    if (!trimmed || queryLoading) return;

    setQueryLoading(true);
    setQueryText('');

    try {
      const prompt = buildQueryPrompt(reportData, '', trimmed);
      const answer = (await callAI(prompt)).trim();
      setQaPairs((prev) => [...prev, { soru: trimmed, cevap: answer }].slice(-3));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Bilinmeyen bir hata oluştu.';
      setQaPairs((prev) => [...prev, { soru: trimmed, cevap: `Hata: ${msg}` }].slice(-3));
    } finally {
      setQueryLoading(false);
    }
  }, [queryLoading, reportData]);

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
    <div className="ledger-rise px-4" style={{ paddingBottom: 168 }}>
      <div
        className="mb-3 rounded-[24px] p-[22px]"
        style={{
          background: 'color-mix(in srgb, var(--theme-accent) 12%, var(--ledger-surface))',
          border: '1px solid color-mix(in srgb, var(--theme-accent) 22%, transparent)',
          color: 'var(--ledger-ink-1)',
        }}
      >
        <div className="mb-3 flex items-center gap-2" style={{ color: 'var(--theme-accent)' }}>
          <MessageCircle size={17} />
          <span className="text-[13px] font-bold">Bu ay nasıl gidiyor?</span>
        </div>
        <div className="text-[22px] font-bold leading-[1.25] tracking-[-0.3px]">
          Geçen aya göre <span style={{ textDecoration: 'underline', textDecorationThickness: '2px', textUnderlineOffset: 3 }}>{formatWholeCurrency(Math.abs(comparisonDelta))} {comparisonDelta <= 0 ? 'daha az' : 'daha fazla'}</span> harcadın. {budgetOverrun > 0 ? 'Bütçe aşımı izlenmeli.' : 'Bütçe dengesi korunuyor.'}
        </div>
        <div className="mt-4 flex gap-4 border-t pt-3.5" style={{ borderColor: 'var(--ledger-hairline)' }}>
          {[
            { label: 'KAZANÇ', value: Math.max(0, -comparisonDelta) },
            { label: 'AŞIM', value: budgetOverrun },
            { label: 'TAHMİN', value: forecast },
          ].map((stat) => (
            <div key={stat.label}>
              <div className="text-[11px] font-semibold" style={{ color: 'var(--ledger-ink-3)' }}>{stat.label.toLocaleLowerCase('tr-TR')}</div>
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

      {/* Q&A history */}
      {qaPairs.length > 0 && (
        <div className="mb-2 space-y-3 rounded-2xl p-4" style={{ background: 'var(--ledger-surface)' }}>
          {qaPairs.map((pair, i) => (
            <div key={i} className="space-y-2">
              <div className="flex justify-end">
                <div
                  className="max-w-[88%] rounded-2xl rounded-tr-sm px-3 py-2 text-[13px] font-medium text-white"
                  style={{ background: 'linear-gradient(135deg, var(--theme-accent) 0%, rgba(255,255,255,0.05) 100%)' }}
                >
                  {pair.soru}
                </div>
              </div>
              <div className="flex justify-start">
                <div
                  className="max-w-[88%] rounded-2xl rounded-tl-sm px-3 py-2 text-[13px] leading-relaxed"
                  style={{ background: 'var(--ledger-bg)', color: 'var(--ledger-ink-2)', border: '1px solid rgba(0,0,0,0.06)' }}
                >
                  <div className="mb-1 flex items-center gap-1">
                    <MessageCircle size={12} color="var(--theme-accent)" />
                    <span className="text-[11px] font-bold" style={{ color: 'var(--theme-accent)' }}>Zeka</span>
                  </div>
                  {pair.cevap}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <MobileAsistanComposer
        value={queryText}
        onChange={setQueryText}
        onSubmit={() => ask(queryText)}
        isLoading={queryLoading}
        suggestions={qaPairs.length === 0 && !queryLoading ? SUGGESTIONS : []}
        onPickSuggestion={(suggestion) => ask(suggestion)}
      />
    </div>
  );
};
