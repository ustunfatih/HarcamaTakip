import React, { useEffect, useRef, useState } from 'react';
import { Circle, Moon, Palette, Sun } from 'lucide-react';
import { THEMES, ThemeMode, DEFAULT_THEME_ID } from '../../../utils/themes';
import { ThemeGrid, ThemeModeToggle } from '../mobile/ThemeGrid';

interface DesktopThemeMenuProps {
  theme: string;
  themeMode: ThemeMode;
  toggleTheme: (themeId: string) => void;
  setThemeMode: (mode: ThemeMode) => void;
}

/**
 * Desktop counterpart to the mobile theme sheet: one labelled button in the
 * topbar opens a popover with the same mode toggle and nine-theme grid, plus a
 * standalone sun/moon quick toggle beside it.
 */
export const DesktopThemeMenu: React.FC<DesktopThemeMenuProps> = ({
  theme,
  themeMode,
  toggleTheme,
  setThemeMode,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isDark = themeMode !== 'light';
  const supportsAmoled = Boolean(THEMES[theme]?.amoled);
  const nextMode: ThemeMode = themeMode === 'light'
    ? 'dark'
    : supportsAmoled && themeMode === 'dark'
      ? 'amoled'
      : 'light';
  const nextModeLabel = nextMode === 'amoled' ? 'AMOLED moda geç' : nextMode === 'dark' ? 'Karanlık moda geç' : 'Aydınlık moda geç';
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

  const iconButtonStyle: React.CSSProperties = {
    width: 30,
    height: 30,
    borderRadius: 15,
    background: 'transparent',
    border: '0.5px solid var(--ledger-hairline)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'var(--ledger-ink-2)',
    cursor: 'pointer',
  };

  return (
    <div ref={containerRef} style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 8 }}>
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-label="Tema seç"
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

      <button
        type="button"
        onClick={() => setThemeMode(nextMode)}
        aria-label={nextModeLabel}
        style={iconButtonStyle}
      >
        {themeMode === 'amoled' ? <Circle size={13} /> : isDark ? <Sun size={13} /> : <Moon size={13} />}
      </button>

      {isOpen ? (
        <div
          role="dialog"
          aria-label="Tema"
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
          <div style={{ marginTop: 10 }}>
            <ThemeGrid activeThemeId={theme} mode={themeMode} onPick={(id) => { toggleTheme(id); setIsOpen(false); }} compact />
          </div>
        </div>
      ) : null}
    </div>
  );
};
