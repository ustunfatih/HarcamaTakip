import React from 'react';
import { Check } from 'lucide-react';
import { FONT_PAIRINGS, FONT_PAIRING_IDS, FontPairingId } from '../../../utils/themes';
import { playUISound } from '../../../utils/uiSound';

interface FontPairingGridProps {
  activeFontPairingId: FontPairingId;
  onPick: (fontPairingId: FontPairingId) => void;
  compact?: boolean;
}

/** The five approved font options, independent of the selected palette. */
export const FontPairingGrid: React.FC<FontPairingGridProps> = ({ activeFontPairingId, onPick, compact = false }) => (
  <div className={`grid ${compact ? 'grid-cols-2' : 'grid-cols-1'} gap-2`} role="group" aria-label="Yazı karakteri seçimi">
    {FONT_PAIRING_IDS.map((id) => {
      const pairing = FONT_PAIRINGS[id];
      const isActive = id === activeFontPairingId;
      return (
        <button
          key={id}
          type="button"
          onClick={() => { if (!isActive) playUISound('select'); onPick(id); }}
          aria-pressed={isActive}
          aria-label={`${pairing.number}. ${pairing.label} — ${pairing.note}`}
          style={{
            minHeight: compact ? 74 : 68,
            padding: compact ? '9px 10px' : '10px 12px',
            borderRadius: 12,
            border: isActive ? '2px solid var(--theme-accent)' : '1px solid var(--ledger-hairline)',
            background: 'var(--ledger-surface)',
            color: 'var(--ledger-ink-1)',
            textAlign: 'left',
            cursor: 'pointer',
          }}
        >
          <span className="flex items-center gap-2">
            <span style={{ color: 'var(--theme-accent)', fontFamily: pairing.fonts.mono, fontSize: 10, fontWeight: 700 }}>
              {String(pairing.number).padStart(2, '0')}
            </span>
            <span style={{ fontFamily: pairing.fonts.title, fontSize: compact ? 12.5 : 14, fontWeight: 750, letterSpacing: '-0.025em' }}>
              {pairing.label}
            </span>
            {isActive ? <Check size={14} color="var(--theme-accent)" strokeWidth={3} style={{ marginLeft: 'auto' }} aria-hidden="true" /> : null}
          </span>
          <span style={{ display: 'block', marginTop: 4, color: 'var(--ledger-ink-3)', fontFamily: pairing.fonts.body, fontSize: compact ? 9 : 10 }}>
            {pairing.note}
          </span>
          <span style={{ display: 'block', marginTop: 3, color: 'var(--ledger-ink-2)', fontFamily: pairing.fonts.mono, fontSize: compact ? 9 : 10, fontVariantNumeric: 'tabular-nums' }}>
            ₺58.420 · İçgörü · Ödeme
          </span>
        </button>
      );
    })}
  </div>
);
