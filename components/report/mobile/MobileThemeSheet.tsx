import React from 'react';
import { MobileLedgerSheet } from './MobileLedgerSheet';
import { ThemeGrid, ThemeModeToggle } from './ThemeGrid';
import { FontPairingGrid } from './FontPairingGrid';
import { FontPairingId, ThemeMode } from '../../../utils/themes';
import { SoundPreferenceToggle } from '../../ui/SoundPreferenceToggle';

interface MobileThemeSheetProps {
  isOpen: boolean;
  onClose: () => void;
  theme: string;
  themeMode: ThemeMode;
  toggleTheme: (themeId: string) => void;
  setThemeMode: (mode: ThemeMode) => void;
  fontPairingId?: FontPairingId;
  setFontPairingId?: (fontPairingId: FontPairingId) => void;
}

export const MobileThemeSheet: React.FC<MobileThemeSheetProps> = ({
  isOpen,
  onClose,
  theme,
  themeMode,
  toggleTheme,
  setThemeMode,
  fontPairingId,
  setFontPairingId,
}) => (
  <MobileLedgerSheet isOpen={isOpen} onClose={onClose} title="Tema">
    <ThemeModeToggle themeId={theme} mode={themeMode} onChange={setThemeMode} />
    <SoundPreferenceToggle />
    <div className="mt-3">
      <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: 'var(--ledger-ink-3)', fontFamily: 'var(--font-body)' }}>Renk paleti</p>
      <ThemeGrid activeThemeId={theme} mode={themeMode} onPick={toggleTheme} />
    </div>
    {fontPairingId && setFontPairingId ? (
      <div className="mt-4 border-t pt-4" style={{ borderColor: 'var(--ledger-hairline)' }}>
        <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: 'var(--ledger-ink-3)', fontFamily: 'var(--font-body)' }}>Yazı karakteri</p>
        <FontPairingGrid activeFontPairingId={fontPairingId} onPick={setFontPairingId} />
      </div>
    ) : null}
  </MobileLedgerSheet>
);
