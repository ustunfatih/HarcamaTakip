import React from 'react';
import { motion } from 'framer-motion';
import { Moon, Sun } from 'lucide-react';
import { useReducedMotion } from '../../hooks/useAccessibility';
import { playUISound } from '../../utils/uiSound';

interface ThemeSwitchProps {
  theme: 'light' | 'dark';
  onToggle: () => void;
  className?: string;
}

export const ThemeSwitch: React.FC<ThemeSwitchProps> = ({ theme, onToggle, className = '' }) => {
  const prefersReducedMotion = useReducedMotion();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      onClick={() => {
        playUISound(isDark ? 'toggle-off' : 'toggle-on');
        onToggle();
      }}
      aria-label={isDark ? 'Açık temaya geç' : 'Koyu temaya geç'}
      className={`relative inline-flex h-8 w-[52px] items-center rounded-full p-[3px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 ${className}`}
    >
      <motion.span
        className="absolute inset-0 rounded-full"
        animate={{
          background: isDark
            ? 'linear-gradient(120deg, rgba(32,217,255,0.26), rgba(255,90,182,0.25))'
            : 'linear-gradient(120deg, rgba(47,107,255,0.24), rgba(32,217,255,0.2))',
          boxShadow: isDark
            ? 'inset 0 1px 0 rgba(255,255,255,0.15), 0 8px 18px rgba(32,217,255,0.22)'
            : 'inset 0 1px 0 rgba(255,255,255,0.45), 0 8px 18px rgba(47,107,255,0.2)',
        }}
        transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.28, ease: 'easeInOut' }}
      />

      <motion.span
        className="relative z-10 h-6 w-6 rounded-full bg-white dark:bg-zinc-900 flex items-center justify-center"
        animate={{
          x: isDark ? 22 : 0,
          boxShadow: isDark
            ? '0 4px 14px rgba(32,217,255,0.4), inset 0 1px 0 rgba(255,255,255,0.15)'
            : '0 4px 14px rgba(47,107,255,0.32), inset 0 1px 0 rgba(255,255,255,0.65)',
        }}
        transition={prefersReducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 30 }}
      >
        <motion.span
          className="absolute"
          animate={isDark ? { opacity: 0, scale: 0.75, rotate: -35 } : { opacity: 1, scale: 1, rotate: 0 }}
          transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.2 }}
        >
          <Moon size={14} className="text-slate-700" />
        </motion.span>
        <motion.span
          className="absolute"
          animate={isDark ? { opacity: 1, scale: 1, rotate: 0 } : { opacity: 0, scale: 0.75, rotate: 35 }}
          transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.2 }}
        >
          <Sun size={14} className="text-amber-500" />
        </motion.span>
      </motion.span>
    </button>
  );
};

export default ThemeSwitch;
