import React from 'react';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import { motion, MotionValue } from 'framer-motion';
import HapticButton from '../../HapticButton';
import { AnimatedCounter } from '../../AnimatedCounter';
import { ThemePicker } from '../../ThemePicker';
import { Hamburger } from '../../ui/Hamburger';
import { DATE_OPTIONS } from './constants';
import { ReportFlagOption } from './types';

interface LedgerMobileHeaderProps {
  isScrolled: boolean;
  isSharedView: boolean;
  isCompactMenuOpen: boolean;
  setIsCompactMenuOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setStep: (step: number) => void;
  handleRefresh: () => void;
  isRefreshing: boolean;
  isLoading?: boolean;
  reportTotal: number;
  progressScale: MotionValue<number>;
  selectedFlag: string;
  handleFlagChange: (flag: string) => void;
  FLAGS: ReportFlagOption[];
  selectedDatePreset: string;
  handleDatePreset: (preset: string) => void;
  theme: string;
  toggleTheme: (themeId: string) => void;
}

export const LedgerMobileHeader: React.FC<LedgerMobileHeaderProps> = ({
  isScrolled,
  isSharedView,
  isCompactMenuOpen,
  setIsCompactMenuOpen,
  setStep,
  handleRefresh,
  isRefreshing,
  isLoading,
  reportTotal,
  progressScale,
  selectedFlag,
  handleFlagChange,
  FLAGS,
  selectedDatePreset,
  handleDatePreset,
  theme,
  toggleTheme,
}) => {
  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ease-spring pt-safe ${
        isScrolled
          ? 'pb-2 bg-[var(--ledger-bg)]/95 dark:bg-[var(--ledger-bg)]/95 backdrop-blur-2xl border-b border-black/5 dark:border-white/5 shadow-sm'
          : ''
      }`}
    >
      <motion.div
        className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[color:var(--neo-blue)] via-[color:var(--neo-cyan)] to-[color:var(--neo-magenta)] origin-left"
        style={{ scaleX: progressScale }}
      />

      <div className="content-wrap">
        <div className="flex justify-between items-center py-2 h-12 gap-2">
          {!isSharedView ? (
            <div className="flex items-center gap-1.5">
              <HapticButton
                onClick={() => setStep(2)}
                aria-label="Geri"
                className="w-10 h-10 flex items-center justify-center bg-black/5 dark:bg-white/10 rounded-full transition-all"
              >
                <ArrowLeft size={18} />
              </HapticButton>
              <HapticButton
                onClick={handleRefresh}
                aria-label="Raporu yenile"
                disabled={isRefreshing || isLoading}
                className="w-10 h-10 flex items-center justify-center bg-black/5 dark:bg-white/10 rounded-full transition-all disabled:opacity-40"
              >
                <RefreshCw size={16} className={isRefreshing ? 'animate-spin' : ''} />
              </HapticButton>
            </div>
          ) : (
            <div className="w-10" />
          )}

          {isScrolled && (
            <div className="flex-1 flex items-center justify-center px-4 animate-spring-in">
              <div className="text-base sm:text-xl font-black tracking-tighter text-[#191919] dark:text-white font-display">
                <AnimatedCounter value={reportTotal} format="currency" smallDecimals={true} />
              </div>
            </div>
          )}

          <div className="flex items-center gap-2">
            <div className="xl:hidden">
              <ThemePicker currentTheme={theme} onThemeChange={toggleTheme} />
            </div>
            {!isSharedView && isScrolled && (
              <Hamburger
                open={isCompactMenuOpen}
                onToggle={() => setIsCompactMenuOpen((prev) => !prev)}
                label="Hızlı filtre menüsünü aç/kapat"
                className="xl:hidden"
              />
            )}
          </div>
        </div>

        {isScrolled && !isSharedView && isCompactMenuOpen && (
          <div className="space-y-2 pb-2 animate-spring-in xl:hidden">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5 rounded-full bg-black/5 p-1 dark:bg-white/5">
                {FLAGS.map((flag) => (
                  <button
                    key={flag.value}
                    onClick={() => {
                      if ('vibrate' in navigator) navigator.vibrate(10);
                      handleFlagChange(flag.value);
                    }}
                    type="button"
                    aria-pressed={selectedFlag === flag.value}
                    aria-label={`Kullanıcı: ${flag.label || 'Tümü'}`}
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[9px] font-bold uppercase tracking-[0.16em] transition-all ${
                      selectedFlag === flag.value
                        ? 'bg-white text-blue-600 shadow-sm dark:bg-zinc-800'
                        : 'text-gray-400 dark:text-gray-500'
                    }`}
                  >
                    <span>{flag.icon}</span>
                    {flag.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-1.5 rounded-full bg-black/5 p-1 dark:bg-white/5">
                {DATE_OPTIONS.map((option) => (
                  <button
                    key={option.id}
                    onClick={() => handleDatePreset(option.id)}
                    type="button"
                    aria-pressed={selectedDatePreset === option.id}
                    aria-label={`Tarih aralığı: ${option.label}`}
                    className={`rounded-full px-2 py-1 text-[9px] font-bold uppercase tracking-[0.16em] transition-all ${
                      selectedDatePreset === option.id
                        ? 'bg-white text-blue-600 shadow-sm dark:bg-zinc-800'
                        : 'text-gray-400 dark:text-gray-500'
                    }`}
                  >
                    {option.compact}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};
