import React, { useCallback, useMemo, useState } from 'react';
import { Bell, Check, MessageCircle, Target, TrendingUp } from 'lucide-react';
import { ReportBrief, ReportData } from '../../../types';
import { QAPair, buildQueryPrompt, callAI } from '../../../utils/aiQuery';
import { formatWholeCurrency } from '../mobile/ledgerFormat';

export const ASSISTANT_SUGGESTIONS = [
  'Neden bu ay daha fazla harcadım?',
  'Nerede tasarruf edebilirim?',
  'Bütçe içinde kalacak mıyım?',
  'Yaklaşan ödemelerim neler?',
];

/** Chat state + AI call, shared by the mobile composer and the desktop column. */
export const useAssistantChat = (reportData: ReportData) => {
  const [queryText, setQueryText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [qaPairs, setQaPairs] = useState<QAPair[]>([]);

  const ask = useCallback(async (question: string) => {
    const trimmed = question.trim();
    if (!trimmed || isLoading) return;
    setIsLoading(true);
    setQueryText('');
    try {
      const prompt = buildQueryPrompt(reportData, '', trimmed);
      const answer = (await callAI(prompt)).trim();
      setQaPairs((prev) => [...prev, { soru: trimmed, cevap: answer }].slice(-3));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Bilinmeyen bir hata oluştu.';
      setQaPairs((prev) => [...prev, { soru: trimmed, cevap: `Hata: ${msg}` }].slice(-3));
    } finally {
      setIsLoading(false);
    }
  }, [isLoading, reportData]);

  return { queryText, setQueryText, isLoading, qaPairs, ask };
};

export const useAssistantModel = (reportData: ReportData, reportBrief: ReportBrief | null) => {
  const latestComparison = reportData.comparisonData?.[reportData.comparisonData.length - 1];
  const comparisonDelta = (latestComparison?.current ?? reportData.totalSpent) - (latestComparison?.previous ?? 0);
  const budgetOverrun = reportData.budgetOverview?.categories.reduce((sum, category) => {
    const spent = Math.abs(category.activity || 0);
    const budgeted = Math.abs(category.budgeted || 0);
    return spent > budgeted ? sum + (spent - budgeted) : sum;
  }, 0) ?? 0;
  const forecast = reportData.historicalMonthlyAverage || reportData.totalSpent;
  const patternText = reportBrief?.fixedWeeklyComparison.summaryText;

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
      body: budgetOverrun > 0
        ? `Aşılan bütçe toplamı ${formatWholeCurrency(budgetOverrun)} civarında.`
        : 'Şimdilik belirgin bir aşım görünmüyor.',
    },
    {
      kind: 'trend',
      tag: 'DESEN',
      color: 'var(--theme-accent)',
      Icon: TrendingUp,
      title: 'Harcama deseni oluşuyor',
      body: patternText || 'Haftalık ritim harcamayı birkaç günde yoğunlaştırıyor.',
    },
    {
      kind: 'forecast',
      tag: 'TAHMİN',
      color: 'var(--ledger-ink-2)',
      Icon: Target,
      title: 'Ay sonu tahmini hazır',
      body: `${formatWholeCurrency(forecast)} seviyesinde kapanış tahmini öne çıkıyor.`,
    },
  ], [budgetOverrun, comparisonDelta, forecast, patternText]);

  return { comparisonDelta, budgetOverrun, forecast, insights };
};

type AssistantModel = ReturnType<typeof useAssistantModel>;

/** "Bu ay nasıl gidiyor?" headline card. */
export const AssistantHeadlineCard: React.FC<{ model: AssistantModel; titleSize?: number }> = ({
  model,
  titleSize = 22,
}) => (
  <div
    className="rounded-[24px] p-[22px]"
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
    <div
      className="font-bold leading-[1.25] tracking-[-0.3px]"
      style={{ fontSize: titleSize, fontFamily: 'var(--font-title)' }}
    >
      Geçen aya göre{' '}
      <span style={{ textDecoration: 'underline', textDecorationThickness: '2px', textUnderlineOffset: 3 }}>
        {formatWholeCurrency(Math.abs(model.comparisonDelta))} {model.comparisonDelta <= 0 ? 'daha az' : 'daha fazla'}
      </span>{' '}
      harcadın. {model.budgetOverrun > 0 ? 'Bütçe aşımı izlenmeli.' : 'Bütçe dengesi korunuyor.'}
    </div>
    <div className="mt-4 flex gap-4 border-t pt-3.5" style={{ borderColor: 'var(--ledger-hairline)' }}>
      {[
        { label: 'kazanç', value: Math.max(0, -model.comparisonDelta) },
        { label: 'aşım', value: model.budgetOverrun },
        { label: 'tahmin', value: model.forecast },
      ].map((stat) => (
        <div key={stat.label}>
          <div className="text-[11px] font-semibold" style={{ color: 'var(--ledger-ink-3)' }}>{stat.label}</div>
          <div className="mt-1 font-ledger-mono text-[15px] font-bold">{formatWholeCurrency(stat.value)}</div>
        </div>
      ))}
    </div>
  </div>
);

/** The four tagged insight cards. */
export const AssistantInsightCard: React.FC<{
  insight: AssistantModel['insights'][number];
  index: number;
}> = ({ insight, index }) => (
  <div className="flex gap-3 rounded-2xl p-4" style={{ background: 'var(--ledger-surface)' }}>
    <div
      className="grid h-9 w-9 shrink-0 place-items-center"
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
        <span
          className="text-[9px] font-extrabold uppercase tracking-[0.6px]"
          style={{ color: insight.color }}
        >
          {insight.tag}
        </span>
        <span className="font-ledger-mono text-[9px]" style={{ color: 'var(--ledger-ink-3)' }}>
          {String(index + 1).padStart(2, '0')}
        </span>
      </div>
      <div className="mb-0.5 text-[14px] font-bold" style={{ color: 'var(--ledger-ink-1)' }}>{insight.title}</div>
      <div className="text-[12px] leading-6" style={{ color: 'var(--ledger-ink-3)' }}>{insight.body}</div>
    </div>
  </div>
);

/** Q&A transcript, shared between the mobile scroll and the desktop column. */
export const AssistantTranscript: React.FC<{ qaPairs: QAPair[] }> = ({ qaPairs }) => (
  <>
    {qaPairs.map((pair, index) => (
      <div key={index} className="mb-3 space-y-2">
        <div className="flex justify-end">
          <div
            className="max-w-[88%] rounded-2xl rounded-tr-sm px-3 py-2 text-[13px] font-medium text-white"
            style={{ background: 'var(--theme-accent)' }}
          >
            {pair.soru}
          </div>
        </div>
        <div className="flex justify-start">
          <div
            className="max-w-[92%] rounded-2xl rounded-tl-sm px-3 py-2 text-[13px] leading-relaxed"
            style={{
              background: 'var(--ledger-sunken)',
              color: 'var(--ledger-ink-2)',
              border: '1px solid var(--ledger-hairline)',
            }}
          >
            {pair.cevap}
          </div>
        </div>
      </div>
    ))}
  </>
);
