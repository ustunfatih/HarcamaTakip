import React from 'react';
import { MessageCircle } from 'lucide-react';
import { ReportBrief, ReportData } from '../../../types';
import { MobileAsistanComposer } from './MobileAsistanComposer';
import {
  ASSISTANT_SUGGESTIONS,
  AssistantHeadlineCard,
  AssistantInsightCard,
  useAssistantChat,
  useAssistantModel,
} from '../shared/AsistanCards';

interface MobileZekaTabProps {
  reportData: ReportData;
  reportBrief: ReportBrief | null;
}

export const MobileZekaTab: React.FC<MobileZekaTabProps> = ({ reportData, reportBrief }) => {
  const model = useAssistantModel(reportData, reportBrief);
  const { queryText, setQueryText, isLoading, qaPairs, ask } = useAssistantChat(reportData);

  return (
    <div className="ledger-rise px-4" style={{ paddingBottom: 168 }}>
      <div className="mb-3">
        <AssistantHeadlineCard model={model} />
      </div>

      {model.insights.map((insight, index) => (
        <div key={insight.kind} className="mb-2">
          <AssistantInsightCard insight={insight} index={index} />
        </div>
      ))}

      {qaPairs.length > 0 ? (
        <div className="mb-2 space-y-3 rounded-2xl p-4" style={{ background: 'var(--ledger-surface)' }}>
          {qaPairs.map((pair, index) => (
            <div key={index} className="space-y-2">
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
                  className="max-w-[88%] rounded-2xl rounded-tl-sm px-3 py-2 text-[13px] leading-relaxed"
                  style={{
                    background: 'var(--ledger-bg)',
                    color: 'var(--ledger-ink-2)',
                    border: '1px solid var(--ledger-hairline)',
                  }}
                >
                  <div className="mb-1 flex items-center gap-1">
                    <MessageCircle size={12} color="var(--theme-accent)" />
                    <span className="text-[11px] font-bold" style={{ color: 'var(--theme-accent)' }}>Asistan</span>
                  </div>
                  {pair.cevap}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      <MobileAsistanComposer
        value={queryText}
        onChange={setQueryText}
        onSubmit={() => ask(queryText)}
        isLoading={isLoading}
        suggestions={qaPairs.length === 0 && !isLoading ? ASSISTANT_SUGGESTIONS : []}
        onPickSuggestion={(suggestion) => ask(suggestion)}
      />
    </div>
  );
};
