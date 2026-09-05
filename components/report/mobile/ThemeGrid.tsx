import React from 'react';
import { Check } from 'lucide-react';
import { THEMES, THEME_IDS, ThemeMode } from '../../../utils/themes';
import { playUISound } from '../../../utils/uiSound';

interface ThemeModeToggleProps {
  mode: ThemeMode;
  onChange: (mode: ThemeMode) => void;
  themeId?: string;
}

/** Aydınlık / Karanlık segmented control. Shared by the mobile sheet and the desktop popover. */
export const ThemeModeToggle: React.FC<ThemeModeToggleProps> = ({ mode, onChange, themeId }) => {
  const supportsAmoled = Boolean(themeId && THEMES[themeId]?.amoled);
  const buttonStyle = (active: boolean): React.CSSProperties => ({
    flex: 1,
    minHeight: 44,
    padding: 8,
    borderRadius: 10,
    border: `1px solid ${active ? 'var(--theme-accent)' : 'var(--ledger-hairline)'}`,
    background: active
      ? 'color-mix(in srgb, var(--theme-accent) 10%, var(--ledger-surface))'
      : 'var(--ledger-surface)',
    color: active ? 'var(--theme-accent)' : 'var(--ledger-ink-2)',
    fontFamily: 'var(--font-body)',
    fontSize: 13,
    fontWeight: 700,
    cursor: 'pointer',
  });

  return (
    <div className="flex gap-2" role="group" aria-label="Aydınlık, karanlık veya AMOLED mod">
      <button type="button" onClick={() => { if (mode !== 'light') playUISound('select'); onChange('light'); }} aria-pressed={mode === 'light'} style={buttonStyle(mode === 'light')}>
        ☀ Aydınlık
      </button>
      <button type="button" onClick={() => { if (mode !== 'dark') playUISound('select'); onChange('dark'); }} aria-pressed={mode === 'dark'} style={buttonStyle(mode === 'dark')}>
        ☾ Karanlık
      </button>
      {supportsAmoled ? (
        <button type="button" onClick={() => { if (mode !== 'amoled') playUISound('select'); onChange('amoled'); }} aria-pressed={mode === 'amoled'} style={buttonStyle(mode === 'amoled')}>
          ◉ AMOLED
        </button>
      ) : null}
    </div>
  );
};

interface ThemeGridProps {
  activeThemeId: string;
  mode: ThemeMode;
  onPick: (themeId: string) => void;
  /** Tightens padding for the desktop popover. */
  compact?: boolean;
}

/**
 * The nine palette cards. Each previews its own palette in the currently
 * selected mode; typography is selected independently in FontPairingGrid.
 */
export const ThemeGrid: React.FC<ThemeGridProps> = ({ activeThemeId, mode, onPick, compact = false }) => {
  const swatch = (background: string, bordered = false): React.CSSProperties => ({
    width: compact ? 14 : 16,
    height: compact ? 14 : 16,
    borderRadius: 6,
    background,
    border: bordered ? '1px solid rgba(128,128,128,0.3)' : 'none',
    display: 'inline-block',
    flex: 'none',
  });

  return (
    <div className="grid grid-cols-2 gap-2">
      {THEME_IDS.map((id) => {
        const theme = THEMES[id];
        const palette = mode === 'amoled' && theme.amoled ? theme.amoled : mode === 'dark' ? theme.dark : theme.light;
        const isActive = id === activeThemeId;
        return (
          <button
            key={id}
            type="button"
            onClick={() => { if (!isActive) playUISound('select'); onPick(id); }}
            aria-pressed={isActive}
            aria-label={`${theme.label} renk paleti`}
            style={{
              textAlign: 'left',
              minHeight: compact ? 62 : 74,
              padding: compact ? '9px 10px' : '10px 12px',
              borderRadius: 12,
              background: palette.bg,
              border: isActive ? '2px solid var(--theme-accent)' : '1px solid var(--ledger-hairline)',
              cursor: 'pointer',
              transition: 'transform 140ms ease',
            }}
          >
            <span className="mb-1.5 flex items-center gap-1">
              <span style={swatch(palette.accent)} />
              <span style={swatch(palette.surface, true)} />
              <span style={swatch(palette.ink1)} />
              {isActive ? (
                <Check size={13} color={palette.accent} strokeWidth={3} style={{ marginLeft: 'auto' }} aria-hidden="true" />
              ) : null}
            </span>
            <span
              style={{
                display: 'block',
                fontSize: compact ? 11.5 : 12,
                fontWeight: 800,
                color: palette.ink1,
                fontFamily: 'var(--font-title)',
              }}
            >
              {theme.label}
            </span>
            <span
              style={{
                display: 'block',
                fontSize: 9,
                marginTop: 2,
                color: palette.ink3,
                fontFamily: 'var(--font-body)',
              }}
            >
              {mode === 'amoled' && theme.amoled ? 'AMOLED renk paleti' : mode === 'dark' ? 'Karanlık renk paleti' : 'Aydınlık renk paleti'}
            </span>
          </button>
        );
      })}
    </div>
  );
};
