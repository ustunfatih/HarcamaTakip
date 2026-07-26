import React, { useMemo } from 'react';
import { MobileLedgerSheet } from './MobileLedgerSheet';
import { THEMES, THEME_IDS } from '../../../utils/themes';

const DEFAULT_LIGHT = 'paper';
const DEFAULT_DARK = 'ink';

interface MobileThemeSheetProps {
  isOpen: boolean;
  onClose: () => void;
  theme: string;
  toggleTheme: (themeId: string) => void;
}

export const MobileThemeSheet: React.FC<MobileThemeSheetProps> = ({
  isOpen,
  onClose,
  theme,
  toggleTheme,
}) => {
  const isDark = (THEMES[theme] || THEMES[DEFAULT_LIGHT]).isDark;

  /**
   * The prototype's eight palettes each carry a light and a dark face. Here each
   * theme is already one or the other, so the mode buttons filter the grid and
   * jump to that mode's default when the current pick belongs to the other side.
   */
  const cards = useMemo(
    () =>
      THEME_IDS.map((id) => THEMES[id])
        .filter((definition) => Boolean(definition) && definition.isDark === isDark),
    [isDark]
  );

  const modeButtonStyle = (active: boolean): React.CSSProperties => ({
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
  });

  const swatch = (background: string, border?: string): React.CSSProperties => ({
    width: 16,
    height: 16,
    borderRadius: 6,
    background,
    border: border ?? '1px solid rgba(128,128,128,0.25)',
    display: 'inline-block',
  });

  return (
    <MobileLedgerSheet isOpen={isOpen} onClose={onClose} title="Tema">
      <div className="mb-3 flex gap-2">
        <button
          type="button"
          onClick={() => !isDark || toggleTheme(DEFAULT_LIGHT)}
          aria-pressed={!isDark}
          style={modeButtonStyle(!isDark)}
        >
          ☀ Aydınlık
        </button>
        <button
          type="button"
          onClick={() => isDark || toggleTheme(DEFAULT_DARK)}
          aria-pressed={isDark}
          style={modeButtonStyle(isDark)}
        >
          ☾ Karanlık
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {cards.map((definition) => {
          const isActive = definition.id === theme;
          return (
            <button
              key={definition.id}
              type="button"
              onClick={() => {
                toggleTheme(definition.id);
                onClose();
              }}
              aria-pressed={isActive}
              style={{
                textAlign: 'left',
                minHeight: 72,
                padding: '10px 12px',
                borderRadius: 12,
                background: definition.background,
                border: isActive
                  ? '2px solid var(--theme-accent)'
                  : '1px solid var(--ledger-hairline)',
              }}
            >
              <span className="mb-1.5 flex gap-1">
                <span style={swatch(definition.accent, 'none')} />
                <span style={swatch(definition.surface)} />
                <span style={swatch(definition.textPrimary, 'none')} />
              </span>
              <span
                style={{
                  display: 'block',
                  fontSize: 12,
                  fontWeight: 800,
                  color: definition.textPrimary,
                  fontFamily: 'var(--font-title)',
                }}
              >
                {definition.label}
              </span>
              <span
                style={{
                  display: 'block',
                  fontSize: 9,
                  marginTop: 2,
                  color: definition.textSecondary,
                }}
              >
                {definition.isDark ? 'Karanlık' : 'Aydınlık'} · {definition.icon}
              </span>
            </button>
          );
        })}
      </div>
    </MobileLedgerSheet>
  );
};
