import React from 'react';
import { ArrowLeft, Moon, Settings, Sun } from 'lucide-react';
import { ReportData } from '../../../types';
import { ThemePicker } from '../../ThemePicker';

const turkishMonth = (value: string | Date) =>
  new Date(value).toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' }).toUpperCase();

interface MobileHeaderProps {
  reportData: ReportData;
  setStep: (step: number) => void;
  toggleTheme: (themeId: string) => void;
  theme: string;
  onOpenBudgetSettings?: () => void;
}

export const MobileHeader: React.FC<MobileHeaderProps> = ({
  reportData,
  setStep,
  toggleTheme,
  theme,
  onOpenBudgetSettings,
}) => {
  const isDark = theme === 'dark' || theme === 'void' || theme === 'midnightRose' || theme === 'dusk';

  return (
    <div
      className="sticky top-0 z-40 px-4 pt-1 pb-3"
      style={{ background: 'var(--ledger-bg)' }}
    >
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setStep(2)}
          aria-label="Geri"
          style={{
            width: 36,
            height: 36,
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
              fontSize: 10,
              color: 'var(--ledger-ink-3)',
              fontWeight: 600,
              letterSpacing: 0.5,
              textTransform: 'uppercase',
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

        {onOpenBudgetSettings && (
          <button
            type="button"
            onClick={onOpenBudgetSettings}
            aria-label="Bütçe ayarları"
            style={{
              width: 36,
              height: 36,
              borderRadius: 12,
              background: 'var(--ledger-surface)',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <Settings size={16} color="var(--ledger-ink-2)" />
          </button>
        )}

        <div
          className="flex items-center justify-center"
          style={{
            width: 36,
            height: 36,
            borderRadius: 12,
            background: 'var(--ledger-surface)',
          }}
        >
          <ThemePicker currentTheme={theme} onThemeChange={toggleTheme} />
        </div>

        <button
          type="button"
          onClick={() => toggleTheme(isDark ? 'light' : 'dark')}
          aria-label="Temayı değiştir"
          style={{
            width: 36,
            height: 36,
            borderRadius: 12,
            background: 'var(--ledger-surface)',
            display: 'grid',
            placeItems: 'center',
          }}
        >
          {isDark ? <Sun size={16} color="var(--ledger-ink-2)" /> : <Moon size={16} color="var(--ledger-ink-2)" />}
        </button>
      </div>
    </div>
  );
};

