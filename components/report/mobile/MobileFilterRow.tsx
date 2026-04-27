import React from 'react';
import { Calendar, Search } from 'lucide-react';
import { DATE_OPTIONS } from './constants';
import { ReportFlagOption } from './types';

interface MobileFilterRowProps {
  selectedFlag: string;
  handleFlagChange: (flag: string) => void;
  FLAGS: ReportFlagOption[];
  selectedDatePreset: string;
  handleDatePreset: (preset: string) => void;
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
  const selectedDate = DATE_OPTIONS.find((option) => option.id === selectedDatePreset) ?? DATE_OPTIONS[0];
  const dateIndex = DATE_OPTIONS.findIndex((option) => option.id === selectedDate.id);
  const nextDate = DATE_OPTIONS[(dateIndex + 1) % DATE_OPTIONS.length];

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
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '7px 12px',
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
          onClick={() => handleDatePreset(nextDate.id)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '7px 12px',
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
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '7px 12px',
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
