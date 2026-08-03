import React from 'react';
import { ArrowLeft, Circle, Moon, Palette, RefreshCw, Settings, Sun } from 'lucide-react';
import { ReportData } from '../../../types';
import { THEMES, ThemeMode } from '../../../utils/themes';

const turkishMonth = (value: string | Date) =>
  new Date(value).toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' }).toUpperCase();

interface MobileHeaderProps {
  reportData: ReportData;
  setStep: (step: number) => void;
  toggleTheme: (themeId: string) => void;
  theme: string;
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  onOpenThemeSheet: () => void;
  onOpenBudgetSettings?: () => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  /** Trims the header's vertical padding once the body scrolls. */
  isCompact?: boolean;
}

export const MobileHeader: React.FC<MobileHeaderProps> = ({
  reportData,
  setStep,
  toggleTheme,
  theme,
  themeMode,
  setThemeMode,
  onOpenThemeSheet,
  onOpenBudgetSettings,
  onRefresh,
  isRefreshing = false,
  isCompact = false,
}) => {
  const isDark = themeMode !== 'light';
  const supportsAmoled = Boolean(THEMES[theme]?.amoled);
  const nextMode: ThemeMode = themeMode === 'light'
    ? 'dark'
    : supportsAmoled && themeMode === 'dark'
      ? 'amoled'
      : 'light';
  const nextModeLabel = nextMode === 'amoled' ? 'AMOLED moda geç' : nextMode === 'dark' ? 'Karanlık moda geç' : 'Aydınlık moda geç';

  return (
    <div
      className="px-4"
      style={{
        background: 'var(--ledger-bg)',
        paddingTop: isCompact ? 2 : 4,
        paddingBottom: isCompact ? 4 : 12,
        transition: 'padding 220ms ease',
      }}
    >
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setStep(2)}
          aria-label="Geri"
          style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            background: 'var(--ledger-surface)',
            display: 'grid',
            placeItems: 'center',
          }}
        >
          <ArrowLeft size={16} color="var(--ledger-ink-2)" />
        </button>

        <div className="min-w-0 flex-1">
          <div
            style={{
              fontFamily: 'var(--font-title)',
              fontSize: 12,
              color: 'var(--ledger-ink-3)',
              fontWeight: 600,
              letterSpacing: 0.1,
            }}
          >
            {turkishMonth(reportData.startDate)}
          </div>
          <div
            style={{
              fontFamily: 'var(--font-title)',
              fontSize: 20,
              fontWeight: 800,
              color: 'var(--ledger-ink-1)',
              letterSpacing: -0.3,
              lineHeight: 1.1,
            }}
          >
            Harcama
          </div>
        </div>

        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            aria-label="Verileri yenile"
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: 'var(--ledger-surface)',
              display: 'grid',
              placeItems: 'center',
              opacity: isRefreshing ? 0.5 : 1,
            }}
          >
            <span className={isRefreshing ? 'animate-spin' : ''} style={{ display: 'flex' }}>
              <RefreshCw size={16} color="var(--ledger-ink-2)" />
            </span>
          </button>
        )}

        {onOpenBudgetSettings && (
          <button
            type="button"
            onClick={onOpenBudgetSettings}
            aria-label="Bütçe ayarları"
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: 'var(--ledger-surface)',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <Settings size={16} color="var(--ledger-ink-2)" />
          </button>
        )}

        <button
          type="button"
          onClick={onOpenThemeSheet}
          aria-label="Tema seç"
          aria-haspopup="dialog"
          style={{
            width: 36,
            height: 36,
            borderRadius: 12,
            background: 'var(--ledger-surface)',
            display: 'grid',
            placeItems: 'center',
          }}
        >
          <Palette size={16} color="var(--ledger-ink-2)" />
        </button>

        <button
          type="button"
          onClick={() => setThemeMode(nextMode)}
          aria-label={nextModeLabel}
          style={{
            width: 36,
            height: 36,
            borderRadius: 12,
            background: 'var(--ledger-surface)',
            display: 'grid',
            placeItems: 'center',
          }}
        >
          {themeMode === 'amoled' ? <Circle size={16} color="var(--ledger-ink-2)" /> : isDark ? <Sun size={16} color="var(--ledger-ink-2)" /> : <Moon size={16} color="var(--ledger-ink-2)" />}
        </button>
      </div>
    </div>
  );
};
