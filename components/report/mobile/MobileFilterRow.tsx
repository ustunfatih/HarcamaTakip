import React, { useMemo } from 'react';
import { Calendar, Search } from 'lucide-react';
import { DATE_OPTIONS } from './constants';
import { ReportFlagOption } from './types';
import { useStatementDays } from '../../../hooks/useStatementDays';
import { statementWindow } from '../../../utils/statementWindow';

interface MobileFilterRowProps {
  selectedFlag: string;
  handleFlagChange: (flag: string) => void;
  FLAGS: ReportFlagOption[];
  selectedDatePreset: string;
  handleDatePreset: (preset: string, customRange?: { start: string; end: string }) => void;
  onSearchClick: () => void;
}

export const MobileFilterRow: React.FC<MobileFilterRowProps> = ({
  selectedFlag,
  handleFlagChange,
  FLAGS,
  selectedDatePreset,
  handleDatePreset,
  onSearchClick,
}) => {
  const statementDays = useStatementDays();
  const statementDay = selectedFlag ? statementDays[selectedFlag] : undefined;

  const dateOptions = useMemo(
    () => DATE_OPTIONS.filter((option) => option.id !== 'ekstre' || statementDay !== undefined),
    [statementDay]
  );
  const selectedDate = dateOptions.find((option) => option.id === selectedDatePreset) ?? dateOptions[0];
  const dateIndex = dateOptions.findIndex((option) => option.id === selectedDate.id);
  const nextDate = dateOptions[(dateIndex + 1) % dateOptions.length];

  const onDatePress = () => {
    if (nextDate.id === 'ekstre' && statementDay !== undefined) {
      handleDatePreset('ekstre', statementWindow(statementDay));
      return;
    }
    handleDatePreset(nextDate.id);
  };

  return (
    <div className="px-4 pb-3">
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
        {FLAGS.map((flag) => {
          const isActive = selectedFlag === flag.value;
          return (
            <button
              key={flag.value}
              type="button"
              onClick={() => handleFlagChange(flag.value)}
              className="shrink-0 whitespace-nowrap"
              aria-pressed={isActive}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                minHeight: 44,
                padding: '8px 12px',
                borderRadius: 999,
                background: isActive ? 'var(--ledger-ink-1)' : 'var(--ledger-surface)',
                color: isActive ? 'var(--ledger-bg)' : 'var(--ledger-ink-2)',
                fontFamily: 'var(--font-body)',
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              <span
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: 9,
                  display: 'grid',
                  placeItems: 'center',
                  background: isActive ? 'var(--ledger-bg)' : 'var(--ledger-sunken)',
                  color: isActive ? 'var(--ledger-ink-1)' : 'var(--ledger-ink-3)',
                  fontSize: 10,
                  fontWeight: 700,
                }}
              >
                {flag.label.slice(0, 1)}
              </span>
              {flag.label}
            </button>
          );
        })}
      </div>

      <div className="mt-2.5 flex items-center gap-2">
        <button
          type="button"
          onClick={onDatePress}
          aria-label={`Tarih aralığı: ${selectedDate.label}. Değiştirmek için dokunun.`}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            minHeight: 44,
            padding: '8px 12px',
            borderRadius: 999,
            background: 'var(--ledger-surface)',
            color: 'var(--ledger-ink-1)',
            fontFamily: 'var(--font-body)',
            fontSize: 12,
            fontWeight: 600,
          }}
        >
          <Calendar size={13} color="var(--ledger-ink-2)" />
          {selectedDate.label}
          <span
            style={{
              fontFamily: 'var(--ledger-font-mono, var(--font-financial))',
              fontSize: 10,
              color: 'var(--ledger-ink-3)',
              fontWeight: 500,
            }}
          >
            {selectedDate.compact}
          </span>
        </button>

        <button
          type="button"
          onClick={onSearchClick}
          aria-label="İşlem, satıcı veya kategori ara"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            minHeight: 44,
            padding: '8px 12px',
            borderRadius: 999,
            background: 'var(--ledger-surface)',
            color: 'var(--ledger-ink-2)',
            fontFamily: 'var(--font-body)',
            fontSize: 12,
            fontWeight: 600,
          }}
        >
          <Search size={12} />
          Ara
        </button>

        <div className="flex-1" />
      </div>
    </div>
  );
};
