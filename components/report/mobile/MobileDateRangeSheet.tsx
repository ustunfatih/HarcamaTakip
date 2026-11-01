import React, { useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import { DATE_OPTIONS } from './constants';
import { MobileLedgerSheet } from './MobileLedgerSheet';
import { useStatementDays } from '../../../hooks/useStatementDays';
import { statementWindow } from '../../../utils/statementWindow';

interface MobileDateRangeSheetProps {
  isOpen: boolean;
  onClose: () => void;
  selectedFlag: string;
  selectedDatePreset: string;
  handleDatePreset: (preset: string, customRange?: { start: string; end: string }) => void;
  /** Current window, used to seed the custom start/end inputs. */
  startDate: string;
  endDate: string;
}

export const MobileDateRangeSheet: React.FC<MobileDateRangeSheetProps> = ({
  isOpen,
  onClose,
  selectedFlag,
  selectedDatePreset,
  handleDatePreset,
  startDate,
  endDate,
}) => {
  const statementDays = useStatementDays();
  const statementDay = selectedFlag ? statementDays[selectedFlag] : undefined;
  const [customStart, setCustomStart] = useState(startDate);
  const [customEnd, setCustomEnd] = useState(endDate);

  const options = useMemo(
    () => DATE_OPTIONS.filter((option) => option.id !== 'custom' && (option.id !== 'ekstre' || statementDay !== undefined)),
    [statementDay]
  );

  const pick = (id: string) => {
    if (id === 'ekstre' && statementDay !== undefined) {
      handleDatePreset('ekstre', statementWindow(statementDay));
    } else {
      handleDatePreset(id);
    }
    onClose();
  };

  const applyCustom = () => {
    if (!customStart || !customEnd || customStart > customEnd) return;
    handleDatePreset('custom', { start: customStart, end: customEnd });
    onClose();
  };

  const customIsValid = Boolean(customStart && customEnd && customStart <= customEnd);

  return (
    <MobileLedgerSheet isOpen={isOpen} onClose={onClose} title="Tarih aralığı">
      {options.map((option) => {
        const isActive = option.id === selectedDatePreset;
        return (
          <button
            key={option.id}
            type="button"
            onClick={() => pick(option.id)}
            aria-pressed={isActive}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              width: '100%',
              minHeight: 'var(--ledger-mobile-sheet-row-height)',
              padding: '11px 14px',
              marginBottom: 6,
              borderRadius: 'var(--ledger-radius-md)',
              border: `1px solid ${isActive ? 'var(--theme-accent)' : 'var(--ledger-hairline)'}`,
              background: isActive
                ? 'color-mix(in srgb, var(--theme-accent) 10%, var(--ledger-surface))'
                : 'var(--ledger-surface)',
              color: 'var(--ledger-ink-1)',
              fontFamily: 'var(--font-body)',
              textAlign: 'left',
            }}
          >
            <span className="flex-1">
              <span style={{ display: 'block', fontSize: 14, fontWeight: 700 }}>{option.label}</span>
              <span style={{ fontSize: 11, opacity: 0.65 }}>{option.desc}</span>
            </span>
            {isActive ? <Check size={16} color="var(--theme-accent)" /> : null}
          </button>
        );
      })}

      <div className="mt-2.5 flex gap-2">
        <label className="flex-1">
          <span
            style={{ display: 'block', fontSize: 10, fontWeight: 700, color: 'var(--ledger-ink-3)', marginBottom: 4 }}
          >
            BAŞLANGIÇ
          </span>
          <input
            type="date"
            value={customStart}
            max={customEnd || undefined}
            onChange={(event) => setCustomStart(event.target.value)}
            style={{
              width: '100%',
              boxSizing: 'border-box',
              minHeight: 'var(--ledger-mobile-touch-target)',
              padding: '9px 10px',
              borderRadius: 'var(--ledger-radius-sm)',
              border: '1px solid var(--ledger-hairline)',
              background: 'var(--ledger-surface)',
              color: 'var(--ledger-ink-1)',
              fontSize: 12,
            }}
          />
        </label>
        <label className="flex-1">
          <span
            style={{ display: 'block', fontSize: 10, fontWeight: 700, color: 'var(--ledger-ink-3)', marginBottom: 4 }}
          >
            BİTİŞ
          </span>
          <input
            type="date"
            value={customEnd}
            min={customStart || undefined}
            onChange={(event) => setCustomEnd(event.target.value)}
            style={{
              width: '100%',
              boxSizing: 'border-box',
              minHeight: 'var(--ledger-mobile-touch-target)',
              padding: '9px 10px',
              borderRadius: 'var(--ledger-radius-sm)',
              border: '1px solid var(--ledger-hairline)',
              background: 'var(--ledger-surface)',
              color: 'var(--ledger-ink-1)',
              fontSize: 12,
            }}
          />
        </label>
      </div>

      <button
        type="button"
        onClick={applyCustom}
        disabled={!customIsValid}
        style={{
          width: '100%',
          minHeight: 'var(--ledger-mobile-touch-target)',
          marginTop: 10,
          borderRadius: 'var(--ledger-radius-md)',
          border: 'none',
          background: 'var(--theme-accent)',
          color: 'var(--theme-on-accent)',
          fontFamily: 'var(--font-body)',
          fontSize: 13,
          fontWeight: 700,
          opacity: customIsValid ? 1 : 0.4,
        }}
      >
        Özel aralığı uygula
      </button>
    </MobileLedgerSheet>
  );
};
