import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown } from 'lucide-react';

interface CollapsibleSectionProps {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  defaultExpanded?: boolean;
  children: React.ReactNode;
  badge?: string;
  badgeColor?: string;
  storageKey?: string;
}

export const CollapsibleSection: React.FC<CollapsibleSectionProps> = ({
  title,
  subtitle,
  icon,
  defaultExpanded = true,
  children,
  badge,
  badgeColor = 'bg-ios-blue',
  storageKey,
}) => {
  const [isExpanded, setIsExpanded] = useState(() => {
    if (storageKey && typeof window !== 'undefined') {
      const stored = localStorage.getItem(`section_${storageKey}`);
      if (stored !== null) return stored === 'true';
    }
    return defaultExpanded;
  });

  const contentRef = useRef<HTMLDivElement>(null);
  const [contentHeight, setContentHeight] = useState<number | 'auto'>('auto');

  useEffect(() => {
    if (contentRef.current) {
      if (isExpanded) {
        setContentHeight(contentRef.current.scrollHeight);
        const timer = setTimeout(() => setContentHeight('auto'), 300);
        return () => clearTimeout(timer);
      } else {
        setContentHeight(contentRef.current.scrollHeight);
        requestAnimationFrame(() => setContentHeight(0));
      }
    }
  }, [isExpanded]);

  useEffect(() => {
    if (storageKey && typeof window !== 'undefined') {
      localStorage.setItem(`section_${storageKey}`, String(isExpanded));
    }
  }, [isExpanded, storageKey]);

  const toggleExpanded = () => setIsExpanded(!isExpanded);

  return (
    <div className="mb-4">
      {/* Header Button - 56px min height for touch target */}
      <button
        onClick={toggleExpanded}
        aria-expanded={isExpanded}
        aria-controls={`section-content-${storageKey || title}`}
        className="w-full flex items-center justify-between p-4 min-h-[56px] bg-white/60 dark:bg-[#1C1C1E]/60 backdrop-blur-xl border border-black/5 dark:border-white/10 rounded-2xl hover:bg-white/80 dark:hover:bg-[#1C1C1E]/80 active:scale-[0.99] transition-all duration-200 group"
      >
        <div className="flex items-center gap-3">
          {icon && (
            <div className="w-9 h-9 flex items-center justify-center rounded-xl bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[#6E6E73] dark:text-[#8E8E93] group-hover:scale-105 transition-transform">
              {icon}
            </div>
          )}
          <div className="text-left">
            <div className="flex items-center gap-2">
              <span className="text-[15px] font-semibold text-[#1D1D1F] dark:text-white">
                {title}
              </span>
              {badge && (
                <span className={`px-2 py-0.5 text-[11px] font-bold text-white rounded-full ${badgeColor}`}>
                  {badge}
                </span>
              )}
            </div>
            {subtitle && (
              <span className="text-[12px] text-[#6E6E73] dark:text-[#8E8E93]">
                {subtitle}
              </span>
            )}
          </div>
        </div>

        {/* Chevron */}
        <div
          className={`w-8 h-8 flex items-center justify-center rounded-full bg-[#F5F5F7] dark:bg-[#2C2C2E] transition-all duration-300 ${
            isExpanded ? 'rotate-180' : 'rotate-0'
          }`}
        >
          <ChevronDown className="w-4 h-4 text-[#6E6E73] dark:text-[#8E8E93]" />
        </div>
      </button>

      {/* Content */}
      <div
        id={`section-content-${storageKey || title}`}
        className="overflow-hidden transition-all duration-300 ease-out"
        style={{
          maxHeight: isExpanded ? (contentHeight === 'auto' ? '5000px' : `${contentHeight}px`) : '0px',
          opacity: isExpanded ? 1 : 0,
        }}
      >
        <div ref={contentRef} className="pt-3">
          {children}
        </div>
      </div>
    </div>
  );
};

export default CollapsibleSection;
