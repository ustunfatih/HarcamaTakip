import React from 'react';
import { motion } from 'framer-motion';
import { Moon, Sun } from 'lucide-react';
import { useReducedMotion } from '../../hooks/useAccessibility';

interface ThemeSwitchProps {
  theme: 'light' | 'dark';
  onToggle: () => void;
  className?: string;
}

export const ThemeSwitch: React.FC<ThemeSwitchProps> = ({ theme, onToggle, className = '' }) => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={theme === 'dark' ? 'Açık temaya geç' : 'Koyu temaya geç'}
      aria-pressed={theme === 'dark'}
      className={`relative inline-flex h-10 w-10 items-center justify-center rounded-full bg-black/5 dark:bg-white/10 text-[#191919] dark:text-white ${className}`}
    >
      <motion.span
        className="absolute inset-0 rounded-full"
        animate={{
          boxShadow:
            theme === 'dark'
              ? '0 0 0 2px rgba(32,217,255,0.25), 0 8px 20px rgba(32,217,255,0.25)'
              : '0 0 0 2px rgba(47,107,255,0.2), 0 8px 20px rgba(47,107,255,0.22)',
        }}
        transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.25 }}
      />
      <motion.span
        key={theme}
        initial={prefersReducedMotion ? false : { rotate: -90, scale: 0.6, opacity: 0 }}
        animate={{ rotate: 0, scale: 1, opacity: 1 }}
        exit={{ rotate: 90, scale: 0.6, opacity: 0 }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
        className="relative z-10"
      >
        {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
      </motion.span>
    </button>
  );
};

export default ThemeSwitch;
