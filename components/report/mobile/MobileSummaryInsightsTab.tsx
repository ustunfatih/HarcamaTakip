import React, { useMemo } from 'react';
import { AlertTriangle, ArrowDownRight, ArrowUpRight, CalendarDays, CheckCircle2, Clock3, Gauge, Landmark, Target } from 'lucide-react';
import { ReportBrief, ReportData } from '../../../types';
import { buildSummaryInsights, SummaryInsight, SummaryInsightTone } from '../../../utils/summaryInsights';

interface MobileSummaryInsightsTabProps {
  reportData: ReportData;
  reportBrief: ReportBrief | null;
}

const toneStyles: Record<SummaryInsightTone, { color: string; bg: string; Icon: typeof Gauge }> = {
  good: { color: 'var(--ledger-pos)', bg: 'color-mix(in srgb, var(--ledger-pos) 13%, transparent)', Icon: CheckCircle2 },
  watch: { color: 'var(--ledger-warn)', bg: 'color-mix(in srgb, var(--ledger-warn) 14%, transparent)', Icon: AlertTriangle },
  bad: { color: 'var(--ledger-neg)', bg: 'color-mix(in srgb, var(--ledger-neg) 13%, transparent)', Icon: ArrowUpRight },
  neutral: { color: 'var(--ledger-ink-3)', bg: 'var(--ledger-sunken)', Icon: CalendarDays },
  accent: { color: 'var(--theme-accent)', bg: 'color-mix(in srgb, var(--theme-accent) 14%, transparent)', Icon: Gauge },
};

const iconForInsight = (id: string, tone: SummaryInsightTone) => {
  if (id === 'pace') return Gauge;
  if (id === 'month-to-date') return ArrowDownRight;
  if (id === 'ytd') return Landmark;
  if (id === 'budget-risk') return Target;
  if (id === 'upcoming') return Clock3;
  return toneStyles[tone].Icon;
};

const InsightCard: React.FC<{ insight: SummaryInsight; featured?: boolean }> = ({ insight, featured = false }) => {
  const tone = toneStyles[insight.tone];
  const Icon = iconForInsight(insight.id, insight.tone);

  return (
    <article
      className={featured ? 'rounded-[24px] p-5' : 'rounded-[20px] p-4'}
      style={{
        background: featured
          ? 'linear-gradient(135deg, var(--theme-accent), color-mix(in srgb, var(--theme-accent) 72%, black))'
          : 'var(--ledger-surface)',
        color: featured ? '#fff' : 'var(--ledger-ink-1)',
        boxShadow: featured ? '0 18px 38px rgba(15, 23, 42, 0.12)' : '0 1px 2px rgba(15, 23, 42, 0.03)',
      }}
    >
      <div className="flex items-start gap-3">
        <div
          className="grid h-9 w-9 shrink-0 place-items-center rounded-[13px]"
          style={{
            background: featured ? 'rgba(255,255,255,0.16)' : tone.bg,
            color: featured ? '#fff' : tone.color,
          }}
        >
          <Icon size={17} strokeWidth={2.25} />
        </div>
        <div className="min-w-0 flex-1">
          <div
            className="text-[9px] font-black uppercase tracking-[0.22em]"
            style={{ color: featured ? 'rgba(255,255,255,0.72)' : tone.color }}
          >
            {insight.eyebrow}
          </div>
          <div
            className={featured ? 'mt-2 text-[22px] font-black leading-[1.12] tracking-[-0.5px]' : 'mt-1 text-[15px] font-black leading-snug tracking-[-0.15px]'}
            style={{ color: featured ? '#fff' : 'var(--ledger-ink-1)' }}
          >
            {insight.title}
          </div>
          <p
            className={featured ? 'mt-3 text-[13px] font-semibold leading-6' : 'mt-1.5 text-[12px] font-semibold leading-5'}
            style={{ color: featured ? 'rgba(255,255,255,0.78)' : 'var(--ledger-ink-3)' }}
          >
            {insight.body}
          </p>
        </div>
      </div>

      {(insight.value || insight.detail) && (
        <div
          className="mt-4 flex items-end justify-between gap-3 border-t pt-3"
          style={{ borderColor: featured ? 'rgba(255,255,255,0.18)' : 'var(--ledger-hairline)' }}
        >
          {insight.value ? (
            <div
              className={featured ? 'font-ledger-mono text-[24px] font-black tracking-[-0.4px]' : 'font-ledger-mono text-[18px] font-black tracking-[-0.2px]'}
              style={{ color: featured ? '#fff' : tone.color }}
            >
              {insight.value}
            </div>
          ) : <span />}
          {insight.detail ? (
            <div
              className="max-w-[52%] text-right text-[10px] font-bold uppercase leading-4 tracking-[0.08em]"
              style={{ color: featured ? 'rgba(255,255,255,0.65)' : 'var(--ledger-ink-3)' }}
            >
              {insight.detail}
            </div>
          ) : null}
        </div>
      )}
    </article>
  );
};

export const MobileSummaryInsightsTab: React.FC<MobileSummaryInsightsTabProps> = ({ reportData, reportBrief }) => {
  const model = useMemo(
    () => buildSummaryInsights({ reportData, reportBrief, ytdContext: reportData.ytdContext }),
    [reportBrief, reportData]
  );
  const [paceInsight, monthInsight, ytdInsight, budgetInsight, upcomingInsight] = model.insights;

  return (
    <div className="px-4 pb-24">
      <section className="pt-1">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <div className="text-[10px] font-black uppercase tracking-[0.24em]" style={{ color: 'var(--ledger-ink-3)' }}>
              {model.greeting}
            </div>
            <h1
              className="mt-1 max-w-[18rem] text-[33px] font-black leading-[0.98] tracking-[-1.1px]"
              style={{ color: 'var(--ledger-ink-1)' }}
            >
              {model.headline}
            </h1>
          </div>
          <div
            className="hidden h-14 w-14 place-items-center rounded-[18px] sm:grid"
            style={{
              background: 'color-mix(in srgb, var(--theme-accent) 12%, transparent)',
              color: 'var(--theme-accent)',
            }}
            aria-hidden="true"
          >
            <Gauge size={24} />
          </div>
        </div>
        <p className="mb-4 max-w-[22rem] text-[14px] font-semibold leading-6" style={{ color: 'var(--ledger-ink-3)' }}>
          {model.subline}
        </p>
      </section>

      {paceInsight ? <div className="mb-2"><InsightCard insight={paceInsight} featured /></div> : null}

      <div className="grid grid-cols-1 gap-2">
        {[monthInsight, ytdInsight, budgetInsight, upcomingInsight].filter(Boolean).map((insight) => (
          <InsightCard key={insight.id} insight={insight} />
        ))}
      </div>

      <div className="mt-2">
        <InsightCard insight={model.action} />
      </div>
    </div>
  );
};

export default MobileSummaryInsightsTab;
