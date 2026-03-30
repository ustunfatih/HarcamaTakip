import React, { useEffect, useMemo, useRef } from 'react';
import { motion } from 'framer-motion';
import { useReducedMotion } from '../../hooks/useAccessibility';

interface StackAwareTabItem<T extends string> {
  id: T;
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string; strokeWidth?: number }>;
  activeClassName?: string;
}

interface StackAwareTabsProps<T extends string> {
  items: StackAwareTabItem<T>[];
  activeTab: T;
  onChange: (tab: T) => void;
  className?: string;
  enableHistory?: boolean;
}

export function StackAwareTabs<T extends string>({
  items,
  activeTab,
  onChange,
  className = '',
  enableHistory = true,
}: StackAwareTabsProps<T>) {
  const prefersReducedMotion = useReducedMotion();
  const stackRef = useRef<T[]>([activeTab]);

  useEffect(() => {
    if (stackRef.current[stackRef.current.length - 1] !== activeTab) {
      stackRef.current.push(activeTab);
    }
  }, [activeTab]);

  useEffect(() => {
    if (!enableHistory) return;
    const state = { tab: activeTab };
    window.history.replaceState(state, '', `${window.location.pathname}${window.location.search}#tab=${activeTab}`);
  }, [activeTab, enableHistory]);

  useEffect(() => {
    if (!enableHistory) return;

    const onPopState = (event: PopStateEvent) => {
      const tab = event.state?.tab as T | undefined;
      if (!tab || !items.some((item) => item.id === tab)) return;
      onChange(tab);
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [enableHistory, items, onChange]);

  const activeIndex = useMemo(() => items.findIndex((item) => item.id === activeTab), [activeTab, items]);

  return (
    <nav className={`relative max-w-[min(340px,calc(100vw-2rem))] mx-auto bg-white/40 dark:bg-white/5 backdrop-blur-2xl rounded-[32px] p-1.5 flex justify-between shadow-2xl shadow-black/10 dark:shadow-black/40 border border-white/50 dark:border-white/10 ${className}`} role="tablist" aria-label="Ana sekmeler">
      {items.map((tab, index) => {
        const Icon = tab.icon;
        const active = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            id={`tab-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={active}
            aria-controls={`panel-${tab.id}`}
            onClick={() => onChange(tab.id)}
            className={`relative z-10 flex-1 flex flex-col items-center py-3 rounded-[26px] transition-all duration-200 ${
              active
                ? `text-white ${tab.activeClassName ?? ''}`
                : 'text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-400'
            }`}
          >
            {active && (
              <motion.span
                layoutId="stack-tab-indicator"
                className="absolute inset-1 rounded-[26px] z-0 bg-gradient-to-br from-[color:var(--neo-blue)] to-[color:var(--neo-cyan)]"
                transition={prefersReducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 320, damping: 26 }}
              />
            )}
            <Icon
              size={20}
              className={`relative z-10 transition-all duration-200 ${active ? 'scale-110' : ''}`}
              strokeWidth={active ? 2.5 : 2}
            />
            <span className="relative z-10 text-hig-caption2 font-black mt-1 uppercase tracking-widest leading-none transition-all duration-200">
              {tab.label}
            </span>
          </button>
        );
      })}
      <span className="sr-only">Aktif sekme: {items[activeIndex]?.label}</span>
    </nav>
  );
}

export default StackAwareTabs;
