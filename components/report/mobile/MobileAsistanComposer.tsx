import React from 'react';
import { createPortal } from 'react-dom';
import { MessageCircle, RefreshCw, Send } from 'lucide-react';

interface MobileAsistanComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  isLoading: boolean;
  suggestions: string[];
  onPickSuggestion: (suggestion: string) => void;
}

/**
 * Chat composer docked above the tab bar, as in the prototype: suggestion chips
 * on a scrolling row with the input pill beneath, over a fade to the canvas.
 */
export const MobileAsistanComposer: React.FC<MobileAsistanComposerProps> = ({
  value,
  onChange,
  onSubmit,
  isLoading,
  suggestions,
  onPickSuggestion,
}) => {
  const composer = (
    <div
      className="mobile-asistan-composer fixed inset-x-0 z-40 px-3 pb-2.5 pt-2"
      style={{
        bottom: 'calc(58px + max(22px, env(safe-area-inset-bottom)))',
        background: 'linear-gradient(transparent, var(--ledger-bg) 35%)',
      }}
    >
      {suggestions.length > 0 ? (
        <div className="no-scrollbar mb-2 flex gap-1.5 overflow-x-auto">
          {suggestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => onPickSuggestion(suggestion)}
              className="shrink-0 whitespace-nowrap"
              style={{
                minHeight: 32,
                padding: '6px 11px',
                borderRadius: 999,
                background: 'var(--ledger-surface)',
                border: '1px solid var(--ledger-hairline)',
                color: 'var(--ledger-ink-2)',
                fontFamily: 'var(--font-body)',
                fontSize: 11,
                fontWeight: 600,
              }}
            >
              {suggestion}
            </button>
          ))}
        </div>
      ) : null}

      <div
        className="flex items-center gap-2 py-1.5 pl-3.5 pr-1.5"
        style={{
          background: 'var(--ledger-surface)',
          border: '1px solid var(--ledger-hairline)',
          borderRadius: 999,
          boxShadow: '0 4px 16px rgba(0,0,0,0.08)',
        }}
      >
        <MessageCircle size={14} color="var(--theme-accent)" className="shrink-0" aria-hidden="true" />
        <input
          type="text"
          className="flex-1 bg-transparent text-[13px] outline-none"
          style={{ color: 'var(--ledger-ink-1)', minHeight: 32 }}
          placeholder="Harcamaların hakkında sor…"
          aria-label="Harcamaların hakkında sor"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault();
              onSubmit();
            }
          }}
          disabled={isLoading}
        />
        <button
          type="button"
          onClick={onSubmit}
          disabled={isLoading || !value.trim()}
          aria-label="Gönder"
          className="grid shrink-0 place-items-center rounded-full transition-opacity disabled:opacity-30"
          style={{ width: 34, height: 34, background: 'var(--theme-accent)' }}
        >
          {isLoading ? (
            <RefreshCw size={14} color="white" className="animate-spin" />
          ) : (
            <Send size={14} color="white" />
          )}
        </button>
      </div>
    </div>
  );

  return typeof document === 'undefined' ? composer : createPortal(composer, document.body);
};
