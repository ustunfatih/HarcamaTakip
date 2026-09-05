import React from 'react';
import { Check } from 'lucide-react';
import { MobileLedgerSheet } from './MobileLedgerSheet';
import { ReportFlagOption } from './types';

interface MobilePersonSheetProps {
  isOpen: boolean;
  onClose: () => void;
  selectedFlag: string;
  handleFlagChange: (flag: string) => void;
  flags: ReportFlagOption[];
}

export const MobilePersonSheet: React.FC<MobilePersonSheetProps> = ({
  isOpen,
  onClose,
  selectedFlag,
  handleFlagChange,
  flags,
}) => {
  const pick = (value: string) => {
    handleFlagChange(value);
    onClose();
  };

  return (
    <MobileLedgerSheet isOpen={isOpen} onClose={onClose} title="Kimin harcamaları?">
      <p
        style={{
          margin: '0 0 12px',
          color: 'var(--ledger-ink-2)',
          fontFamily: 'var(--font-body)',
          fontSize: 14,
          lineHeight: 1.5,
        }}
      >
        Seçtiğin kişinin kart harcamalarını göster.
      </p>
      {flags.map((flag) => {
        const isActive = flag.value === selectedFlag;
        return (
          <button
            key={flag.value}
            type="button"
            onClick={() => pick(flag.value)}
            aria-pressed={isActive}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              width: '100%',
              minHeight: 'var(--ledger-mobile-sheet-row-height)',
              marginTop: 8,
              padding: '11px 14px',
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
            <span
              aria-hidden="true"
              style={{
                display: 'grid',
                placeItems: 'center',
                width: 36,
                height: 36,
                flexShrink: 0,
                borderRadius: 'var(--ledger-radius-md)',
                background: flag.value ? 'color-mix(in srgb, var(--theme-accent) 16%, var(--ledger-sunken))' : 'var(--ledger-sunken)',
                fontSize: 18,
              }}
            >
              {flag.icon}
            </span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: 'block', fontSize: 15, fontWeight: 750 }}>{flag.value ? flag.label : 'Ailenin tamamı'}</span>
              <span style={{ display: 'block', marginTop: 3, color: 'var(--ledger-ink-2)', fontSize: 13, fontWeight: 500 }}>
                {flag.value ? 'Yalnızca kendi kart harcamaları' : 'Tüm kartların toplamı'}
              </span>
            </span>
            {isActive ? <Check size={18} color="var(--theme-accent)" aria-hidden="true" /> : null}
          </button>
        );
      })}
    </MobileLedgerSheet>
  );
};
