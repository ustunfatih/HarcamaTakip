import React from 'react';
import { MessageCircle, RefreshCw, Send } from 'lucide-react';
import Loader from '../../ui/Loader';
import { ReportBrief, ReportData } from '../../../types';
import { ReportFlagOption } from '../mobile/types';
import { MobilePulseCards } from '../mobile/MobilePulseCards';
import { formatWholeCurrency } from '../mobile/ledgerFormat';
import { formatCurrency } from '../../../utils';
import { useUpcomingPayments } from '../shared/useUpcomingPayments';
import {
  FutureMonthsCard,
  GelecekNarrative,
  PaymentScheduleCard,
  UpcomingFortnightCard,
} from '../shared/GelecekCards';
import {
  useBusiestDay,
  useDayOfWeek,
  useWhoSplit,
  WeekRhythmCard,
  WhoSpentCard,
} from '../shared/NabizCards';
import {
  ASSISTANT_SUGGESTIONS,
  AssistantHeadlineCard,
  AssistantInsightCard,
  AssistantTranscript,
  useAssistantChat,
  useAssistantModel,
} from '../shared/AsistanCards';
import { SpendingForecastPanel } from '../shared/SpendingForecastPanel';

/** The prototype's ~1020px content column with its 12-col-derived splits. */
export const DesktopContentColumn: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div style={{ maxWidth: 'var(--ledger-desktop-content-max)', margin: '0 auto', width: '100%' }}>{children}</div>
);

const grid = (columns: string): React.CSSProperties => ({
  display: 'grid',
  gridTemplateColumns: columns,
  gap: 'var(--ledger-desktop-grid-gap)',
  alignItems: 'start',
});

// ─── Nabız ────────────────────────────────────────────────────────────────────

export const DesktopNabizView: React.FC<{ reportData: ReportData; FLAGS: ReportFlagOption[]; selectedFlag?: string }> = ({
  reportData,
  FLAGS,
  selectedFlag = '',
}) => {
  const daySummary = useDayOfWeek(reportData);
  const busiestDay = useBusiestDay(daySummary);
  const whoSplit = useWhoSplit(reportData, FLAGS, selectedFlag);
  const weekdayMeasure = daySummary.source === 'transactions' ? 'harcama' : 'harcama özeti';

  return (
    <DesktopContentColumn>
      {busiestDay ? (
        <p
          className="mb-4"
          style={{
            fontFamily: 'var(--font-title)',
            fontSize: 24,
            fontWeight: 700,
            lineHeight: 1.4,
            letterSpacing: '-0.01em',
            maxWidth: 640,
          }}
        >
          <span style={{ color: 'var(--ink-narrative)' }}>Bu dönemde en yüksek günlük ortalama {weekdayMeasure}: </span>
          <span style={{ color: 'var(--ledger-ink-1)' }}>{busiestDay.name}</span>
          <span style={{ color: 'var(--ink-narrative)' }}> — {formatCurrency(busiestDay.average, reportData.currencySymbol)} / gün, </span>
          <span style={{ color: 'var(--ledger-ink-1)' }}>{busiestDay.occurrences} gün</span>
          {busiestDay.transactionCount !== null ? (
            <span style={{ color: 'var(--ink-narrative)' }}> · {busiestDay.transactionCount} işlem</span>
          ) : null}
          <span style={{ color: 'var(--ink-narrative)' }}>.</span>
        </p>
      ) : null}

      {/* Pulse cards in two columns, as in the prototype's desktop Nabız. */}
      <div style={{ ...grid('1fr 1fr'), gap: 'var(--ledger-desktop-grid-gap)' }}>
        <MobilePulseCards intelligence={reportData.monthlyIntelligence} />
      </div>

      <div style={{ ...grid('7fr 5fr'), gap: 'var(--ledger-desktop-grid-gap)', marginTop: 'var(--ledger-desktop-grid-gap)' }}>
        <WeekRhythmCard summary={daySummary} height={130} periodLabel={`${reportData.startDate} — ${reportData.endDate}`} />
        <WhoSpentCard rows={whoSplit} currencySymbol={reportData.currencySymbol} />
      </div>

      <div style={{ marginTop: 'var(--ledger-desktop-grid-gap)' }}>
        <SpendingForecastPanel reportData={reportData} />
      </div>
    </DesktopContentColumn>
  );
};

// ─── Gelecek ──────────────────────────────────────────────────────────────────

export const DesktopGelecekView: React.FC<{ reportData: ReportData }> = ({ reportData }) => {
  const model = useUpcomingPayments(reportData);

  if (model.isLoading) {
    return (
      <DesktopContentColumn>
        <div className="grid place-items-center rounded-[20px] p-10" style={{ background: 'var(--ledger-surface)' }}>
          <Loader />
        </div>
      </DesktopContentColumn>
    );
  }

  if (model.items.length === 0) {
    return (
      <DesktopContentColumn>
        <div className="ledger-empty-state">
          <div className="text-[16px] font-bold" style={{ color: 'var(--ledger-ink-1)' }}>Yaklaşan ödeme yok</div>
          <div className="mx-auto mt-2 max-w-[42ch] text-[14px] leading-6">
            Önümüzdeki 30 gün içinde planlanmış veya tekrarlayan bir ödeme görünmüyor.
          </div>
        </div>
      </DesktopContentColumn>
    );
  }

  return (
    <DesktopContentColumn>
      <GelecekNarrative
        model={model}
        className="mb-4"
      />
      <div style={{ ...grid('5fr 7fr'), gap: 'var(--ledger-desktop-grid-gap)' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--ledger-desktop-stack-gap)' }}>
          <UpcomingFortnightCard model={model} />
          <FutureMonthsCard months={reportData.futurePaymentsByMonth ?? []} barHeight={84} />
        </div>
        <PaymentScheduleCard model={model} padX={20} />
      </div>
    </DesktopContentColumn>
  );
};

// ─── Asistan ──────────────────────────────────────────────────────────────────

export const DesktopAsistanView: React.FC<{ reportData: ReportData; reportBrief: ReportBrief | null }> = ({
  reportData,
  reportBrief,
}) => {
  const model = useAssistantModel(reportData, reportBrief);
  const { queryText, setQueryText, isLoading, qaPairs, ask } = useAssistantChat(reportData);

  return (
    <DesktopContentColumn>
      <div style={grid('7fr 5fr')}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--ledger-desktop-stack-gap)' }}>
          <AssistantHeadlineCard model={model} />
          <div style={{ ...grid('1fr 1fr'), gap: 'var(--ledger-desktop-tight-gap)' }}>
            {model.insights.map((insight, index) => (
              <AssistantInsightCard key={insight.kind} insight={insight} index={index} />
            ))}
          </div>
        </div>

        {/* Chat lives as a persistent column rather than a docked bar. */}
        <div
          style={{
            background: 'var(--ledger-surface)',
            borderRadius: 'var(--ledger-desktop-card-radius)',
            display: 'flex',
            flexDirection: 'column',
            minHeight: 'var(--ledger-desktop-assistant-min-height)',
            position: 'sticky',
            top: 0,
          }}
        >
          <div
            className="flex shrink-0 items-center gap-2 px-[18px] py-[15px]"
            style={{ borderBottom: '1px solid var(--ledger-hairline)' }}
          >
            <MessageCircle size={14} color="var(--theme-accent)" />
            <span className="text-[13px] font-extrabold" style={{ color: 'var(--ledger-ink-1)' }}>Asistan</span>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-3.5">
            <AssistantTranscript qaPairs={qaPairs} />
            {qaPairs.length === 0 && !isLoading ? (
              <div className="flex flex-wrap gap-1.5">
                {ASSISTANT_SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => ask(suggestion)}
                    style={{
                      padding: '6px 11px',
                      borderRadius: 999,
                      background: 'var(--ledger-bg)',
                      border: '1px solid var(--ledger-hairline)',
                      color: 'var(--ledger-ink-2)',
                      fontFamily: 'var(--font-body)',
                      fontSize: 11,
                      fontWeight: 600,
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <div className="shrink-0 px-3.5 py-3" style={{ borderTop: '1px solid var(--ledger-hairline)' }}>
            <div
              className="flex items-center gap-2 py-1 pl-3.5 pr-1"
              style={{ background: 'var(--ledger-bg)', border: '1px solid var(--ledger-hairline)', borderRadius: 999 }}
            >
              <input
                type="text"
                className="flex-1 bg-transparent text-[12.5px] outline-none"
                style={{ color: 'var(--ledger-ink-1)', minHeight: 30 }}
                placeholder="Harcamaların hakkında sor…"
                aria-label="Harcamaların hakkında sor"
                value={queryText}
                onChange={(event) => setQueryText(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    ask(queryText);
                  }
                }}
                disabled={isLoading}
              />
              <button
                type="button"
                onClick={() => ask(queryText)}
                disabled={isLoading || !queryText.trim()}
                aria-label="Gönder"
                className="grid shrink-0 place-items-center rounded-full transition-opacity disabled:opacity-30"
                style={{ width: 30, height: 30, background: 'var(--theme-accent)', border: 'none', cursor: 'pointer' }}
              >
                {isLoading ? (
                  <RefreshCw size={13} color="white" className="animate-spin" />
                ) : (
                  <Send size={13} color="white" />
                )}
              </button>
            </div>
            {isLoading ? (
              <div className="mt-1.5 text-[10px]" style={{ color: 'var(--ledger-ink-3)' }}>
                {formatWholeCurrency(reportData.totalSpent)} tutarındaki dönem inceleniyor…
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </DesktopContentColumn>
  );
};
