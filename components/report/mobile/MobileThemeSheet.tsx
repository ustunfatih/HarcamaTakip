import React from 'react';
import { MobileLedgerSheet } from './MobileLedgerSheet';
import { ThemeGrid, ThemeModeToggle } from './ThemeGrid';
import { ThemeMode } from '../../../utils/themes';

interface MobileThemeSheetProps {
  isOpen: boolean;
  onClose: () => void;
  theme: string;
  themeMode: ThemeMode;
  toggleTheme: (themeId: string) => void;
  setThemeMode: (mode: ThemeMode) => void;
}

export const MobileThemeSheet: React.FC<MobileThemeSheetProps> = ({
  isOpen,
  onClose,
  theme,
  themeMode,
  toggleTheme,
  setThemeMode,
}) => (
  <MobileLedgerSheet isOpen={isOpen} onClose={onClose} title="Tema">
    <ThemeModeToggle themeId={theme} mode={themeMode} onChange={setThemeMode} />
    <div className="mt-3">
      <ThemeGrid activeThemeId={theme} mode={themeMode} onPick={toggleTheme} />
    </div>
  </MobileLedgerSheet>
);
