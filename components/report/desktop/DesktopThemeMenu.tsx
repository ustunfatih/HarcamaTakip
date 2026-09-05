import React, { useEffect, useRef, useState } from 'react';
import { Palette } from 'lucide-react';
import { DEFAULT_THEME_ID, THEMES, type FontPairingId, type ThemeMode } from '../../../utils/themes';
import { FontPairingGrid } from '../mobile/FontPairingGrid';
import { ThemeGrid, ThemeModeToggle } from '../mobile/ThemeGrid';
import { SoundPreferenceToggle } from '../../ui/SoundPreferenceToggle';
import { useFocusTrap } from '../../../hooks/useFocusTrap';

interface DesktopThemeMenuProps {
  theme: string;
  themeMode: ThemeMode;
  toggleTheme: (themeId: string) => void;
  setThemeMode: (mode: ThemeMode) => void;
  fontPairingId: FontPairingId;
  setFontPairingId: (fontPairingId: FontPairingId) => void;
}

/**
 * Desktop counterpart to the mobile theme sheet: one labelled button in the
 * topbar opens a popover with the shared mode toggle, palette grid, and
 * approved independent font-pairing grid.
 */
export const DesktopThemeMenu: React.FC<DesktopThemeMenuProps> = ({
  theme,
  themeMode,
  toggleTheme,
  setThemeMode,
  fontPairingId,
  setFontPairingId,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  useFocusTrap(panelRef, isOpen);
  const label = (THEMES[theme] || THEMES[DEFAULT_THEME_ID]).label;

  useEffect(() => {
    if (!isOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) setIsOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen]);

  return (
    <div ref={containerRef} style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 8 }}>
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-label="Tema ve yazı karakteri seç"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          height: 30,
          padding: '0 11px',
          borderRadius: 15,
          background: 'transparent',
          border: '0.5px solid var(--ledger-hairline)',
          color: 'var(--ledger-ink-2)',
          fontFamily: 'var(--font-body)',
          fontSize: 11.5,
          fontWeight: 700,
          cursor: 'pointer',
        }}
      >
        <Palette size={13} />
        {label}
      </button>

      {isOpen ? (
        <div
          ref={panelRef}
          role="dialog"
          aria-label="Tema"
          tabIndex={-1}
          className="ledger-rise"
          style={{
            position: 'absolute',
            top: 38,
            right: 0,
            width: 320,
            zIndex: 60,
            background: 'var(--ledger-bg)',
            border: '1px solid var(--ledger-hairline)',
            borderRadius: 16,
            boxShadow: '0 16px 40px rgba(0,0,0,0.18)',
            padding: 14,
            maxHeight: 'min(720px, calc(100vh - 56px))',
            overflowY: 'auto',
            outline: 'none',
          }}
        >
          <div
            style={{
              fontFamily: 'var(--font-title)',
              fontSize: 14,
              fontWeight: 800,
              color: 'var(--ledger-ink-1)',
              marginBottom: 10,
            }}
          >
            Tema
          </div>
          <ThemeModeToggle themeId={theme} mode={themeMode} onChange={setThemeMode} />
          <SoundPreferenceToggle />
          <div style={{ marginTop: 10 }}>
            <ThemeGrid activeThemeId={theme} mode={themeMode} onPick={(id) => { toggleTheme(id); setIsOpen(false); }} compact />
          </div>
          <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--ledger-hairline)' }}>
            <div
              style={{
                fontFamily: 'var(--font-body)',
                fontSize: 10,
                fontWeight: 800,
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
                color: 'var(--ledger-ink-3)',
                marginBottom: 8,
              }}
            >
              Yazı karakteri
            </div>
            <FontPairingGrid
              activeFontPairingId={fontPairingId}
              onPick={(id) => { setFontPairingId(id); setIsOpen(false); }}
              compact
            />
          </div>
        </div>
      ) : null}
    </div>
  );
};
