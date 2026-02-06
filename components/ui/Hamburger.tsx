import React from 'react';
import { motion } from 'framer-motion';

interface HamburgerProps {
  open: boolean;
  onToggle: () => void;
  className?: string;
  label?: string;
}

export const Hamburger: React.FC<HamburgerProps> = ({ open, onToggle, className = '', label = 'Menüyü aç/kapat' }) => {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={open}
      onClick={onToggle}
      className={`relative inline-flex h-10 w-10 items-center justify-center rounded-full bg-black/5 dark:bg-white/10 ${className}`}
    >
      <div className="relative h-4 w-5">
        <motion.span
          className="absolute left-0 top-0 h-[2px] w-5 rounded-full bg-current"
          animate={open ? { rotate: 45, y: 6 } : { rotate: 0, y: 0 }}
          transition={{ duration: 0.2 }}
        />
        <motion.span
          className="absolute left-0 top-[6px] h-[2px] w-5 rounded-full bg-current"
          animate={open ? { opacity: 0 } : { opacity: 1 }}
          transition={{ duration: 0.15 }}
        />
        <motion.span
          className="absolute left-0 top-[12px] h-[2px] w-5 rounded-full bg-current"
          animate={open ? { rotate: -45, y: -6 } : { rotate: 0, y: 0 }}
          transition={{ duration: 0.2 }}
        />
      </div>
    </button>
  );
};

export default Hamburger;
