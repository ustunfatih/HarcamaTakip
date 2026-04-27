import React, { useState, useRef, useEffect } from 'react';
import { Palette } from 'lucide-react';
import { THEMES, THEME_IDS, type ThemeId } from '../utils/themes';

interface ThemePickerProps {
  currentTheme: string;
  onThemeChange: (themeId: string) => void;
}

export const ThemePicker: React.FC<ThemePickerProps> = ({ currentTheme, onThemeChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Close on outside click
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node) &&
          buttonRef.current && !buttonRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [isOpen]);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [isOpen]);

  const theme = THEMES[currentTheme] || THEMES.light;

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Tema seç"
        aria-expanded={isOpen}
        className="w-10 h-10 flex items-center justify-center rounded-full bg-black/5 dark:bg-white/10 transition-all hover:scale-105 active:scale-95"
        style={{ color: theme.accent }}
      >
        <Palette size={18} />
      </button>

      {isOpen && (
        <>
          {/* Backdrop */}
          <div className="fixed inset-0 z-40" aria-hidden="true" />

          {/* Panel */}
          <div
            ref={panelRef}
            role="listbox"
            aria-label="Tema seçenekleri"
            className="absolute right-0 top-12 z-50 w-72 rounded-2xl p-3 shadow-xl border border-white/10 dark:border-white/5 backdrop-blur-xl animate-spring-in max-h-[480px] overflow-y-auto"
            style={{
              background: 'var(--theme-surface, rgba(255,255,255,0.85))',
            }}
          >
            <div className="text-hig-caption2 font-black uppercase tracking-widest mb-2 px-1" style={{ color: 'var(--theme-text-secondary)' }}>
              Tema
            </div>
            <div className="grid grid-cols-3 gap-2">
              {THEME_IDS.map((id) => {
                const t = THEMES[id as ThemeId];
                const isActive = id === currentTheme;
                return (
                  <button
                    key={id}
                    role="option"
                    aria-selected={isActive}
                    onClick={() => {
                      onThemeChange(id);
                      setIsOpen(false);
                    }}
                    className={`group relative flex flex-col items-center gap-1.5 rounded-xl p-2 transition-all hover:scale-105 active:scale-95 ${
                      isActive ? 'ring-2 ring-offset-1' : ''
                    }`}
                    style={{
                      background: t.gradient,
                      '--tw-ring-color': isActive ? t.accent : 'transparent',
                      '--tw-ring-offset-color': 'var(--theme-bg, #F5F5F7)',
                    } as React.CSSProperties}
                  >
                    {/* Mini preview */}
                    <div className="w-full aspect-square rounded-lg overflow-hidden relative" style={{ background: t.gradient }}>
                      {/* Mini blob previews */}
                      <div className="absolute w-6 h-6 rounded-full blur-md opacity-40 top-0 left-0" style={{ background: t.blob1 }} />
                      <div className="absolute w-5 h-5 rounded-full blur-md opacity-30 bottom-0 right-0" style={{ background: t.blob2 }} />
                      {/* Accent dot */}
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="w-3 h-3 rounded-full" style={{ background: t.accent, boxShadow: `0 0 8px ${t.accent}60` }} />
                      </div>
                    </div>
                    <span className="text-[10px] font-bold truncate w-full text-center" style={{ color: isActive ? 'var(--theme-text-primary)' : 'var(--theme-text-secondary)' }}>
                      {t.icon} {t.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default ThemePicker;
