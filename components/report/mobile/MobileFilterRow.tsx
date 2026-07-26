import React from 'react';
import { Calendar, Search } from 'lucide-react';
import { ReportFlagOption } from './types';

interface MobileFilterRowProps {
  selectedFlag: string;
  handleFlagChange: (flag: string) => void;
  FLAGS: ReportFlagOption[];
  /** Label of the active date range, e.g. "Bu Ay". */
  dateLabel: string;
  /** Two-letter shorthand rendered in the mono face, e.g. "BA". */
  dateCompact: string;
  onOpenDateSheet: () => void;
  onSearchClick: () => void;
  /** Collapses the whole row into a single summary pill once the body scrolls. */
  isCompact: boolean;
}

export const MobileFilterRow: React.FC<MobileFilterRowProps> = ({
  selectedFlag,
  handleFlagChange,
  FLAGS,
  dateLabel,
  dateCompact,
  onOpenDateSheet,
  onSearchClick,
  isCompact,
}) => {
  const selectedFlagOption = FLAGS.find((flag) => flag.value === selectedFlag);
  const userLabel = selectedFlagOption && selectedFlagOption.value !== '' ? selectedFlagOption.label : 'Tümü';

  if (isCompact) {
    return (
      <div className="px-4 pb-2">
        <button
          type="button"
          onClick={onOpenDateSheet}
          aria-label={`Filtreler: ${userLabel}, ${dateLabel}. Değiştirmek için dokunun.`}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 5,
            minHeight: 32,
            padding: '5px 12px',
            borderRadius: 999,
            background: 'var(--ledger-surface)',
            color: 'var(--ledger-ink-2)',
            fontFamily: 'var(--font-body)',
            fontSize: 12,
            fontWeight: 700,
          }}
        >
          {userLabel} · {dateLabel}
        </button>
      </div>
    );
  }

  return (
    <div className="px-4 pb-3">
      <div className="flex items-center gap-1.5">
        {/* Segmented person filter — one rounded track, thumb on the active chip. */}
        <div
          className="no-scrollbar flex min-w-0 flex-1 gap-1 overflow-x-auto"
          style={{ background: 'var(--ledger-surface)', borderRadius: 999, padding: 3 }}
        >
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
                  minHeight: 38,
                  padding: '4px 14px',
                  borderRadius: 999,
                  background: isActive ? 'var(--ledger-ink-1)' : 'transparent',
                  color: isActive ? 'var(--ledger-bg)' : 'var(--ledger-ink-2)',
                  fontFamily: 'var(--font-body)',
                  fontSize: 13,
                  fontWeight: 700,
                  transition: 'background-color 200ms ease, color 200ms ease',
                }}
              >
                {flag.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onOpenDateSheet}
          aria-haspopup="dialog"
          aria-label={`Tarih aralığı: ${dateLabel}. Değiştirmek için dokunun.`}
          className="shrink-0 whitespace-nowrap"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            minHeight: 44,
            padding: '6px 12px',
            borderRadius: 999,
            background: 'var(--ledger-surface)',
            color: 'var(--ledger-ink-1)',
            fontFamily: 'var(--font-body)',
            fontSize: 12,
            fontWeight: 700,
          }}
        >
          <Calendar size={13} color="var(--ledger-ink-2)" />
          {dateLabel}
          <span
            style={{
              fontFamily: 'var(--ledger-font-mono, var(--font-financial))',
              fontSize: 10,
              color: 'var(--ledger-ink-3)',
              fontWeight: 500,
            }}
          >
            {dateCompact}
          </span>
        </button>

        <button
          type="button"
          onClick={onSearchClick}
          aria-label="İşlem, satıcı veya kategori ara"
          className="shrink-0"
          style={{
            display: 'grid',
            placeItems: 'center',
            width: 44,
            height: 44,
            borderRadius: 999,
            background: 'var(--ledger-surface)',
            color: 'var(--ledger-ink-2)',
          }}
        >
          <Search size={14} />
        </button>

      </div>
    </div>
  );
};
