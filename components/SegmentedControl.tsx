import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { useReducedMotion } from '../hooks/useAccessibility';

interface Option {
  id: string;
  label: string;
}

interface SegmentedControlProps {
  options: Option[];
  selectedId: string;
  onChange: (id: string) => void;
  className?: string;
  ariaLabel?: string;
}

export const SegmentedControl: React.FC<SegmentedControlProps> = ({
  options,
  selectedId,
  onChange,
  className = '',
  ariaLabel = 'Sekme seçici',
}) => {
  const prefersReducedMotion = useReducedMotion();

  const focusById = (id: string) => {
    const target = document.querySelector<HTMLButtonElement>(`button[data-segment-id="${id}"]`);
    target?.focus();
  };

  const selectedIndex = useMemo(
    () => options.findIndex((opt) => opt.id === selectedId),
    [options, selectedId]
  );

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (options.length === 0) return;
    const currentIndex = options.findIndex((opt) => opt.id === selectedId);
    if (currentIndex === -1) return;

    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      const nextIndex = (currentIndex + 1) % options.length;
      const nextId = options[nextIndex].id;
      onChange(nextId);
      focusById(nextId);
    }

    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      const prevIndex = (currentIndex - 1 + options.length) % options.length;
      const prevId = options[prevIndex].id;
      onChange(prevId);
      focusById(prevId);
    }
  };

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`relative flex items-center p-1 bg-white/70 dark:bg-zinc-900/50 border border-white/60 dark:border-white/10 rounded-2xl overflow-x-auto no-scrollbar scroll-fade-x ${className}`}
      style={{ WebkitOverflowScrolling: 'touch' }}
    >
      {options.map((opt) => (
        <button
          key={opt.id}
          data-segment-id={opt.id}
          onClick={() => onChange(opt.id)}
          type="button"
          role="tab"
          aria-selected={selectedId === opt.id}
          tabIndex={selectedId === opt.id ? 0 : -1}
          onKeyDown={handleKeyDown}
          className={`relative z-10 flex-1 flex items-center justify-center px-4 py-2.5 text-hig-caption2 font-black uppercase transition-colors duration-200 whitespace-nowrap font-display rounded-xl ${
            selectedId === opt.id ? 'text-[#2F6BFF]' : 'text-gray-400'
          }`}
        >
          {selectedId === opt.id && (
            <motion.span
              layoutId="segment-indicator"
              className="absolute inset-0 bg-white/90 dark:bg-zinc-800/80 rounded-xl shadow-sm"
              transition={prefersReducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 360, damping: 30 }}
            />
          )}
          <span className="relative z-10">{opt.label}</span>
        </button>
      ))}
      <span className="sr-only">Seçili segment: {options[selectedIndex]?.label}</span>
    </div>
  );
};

export default SegmentedControl;
