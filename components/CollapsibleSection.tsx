import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown } from 'lucide-react';

/**
 * CollapsibleSection - iOS Design System
 *
 * Progressive disclosure component following Laws of UX:
 * - Hick's Law: Reduces visible choices, shows content on demand
 * - Gestalt Common Region: Groups related content visually
 * - Doherty Threshold: Smooth 300ms animations
 * - Fitts's Law: 44pt minimum touch target for header
 *
 * iOS Design System principles:
 * - 12pt corner radius (cards)
 * - 16pt padding
 * - SF-style typography
 * - Liquid Glass styling
 */

interface CollapsibleSectionProps {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  defaultExpanded?: boolean;
  children: React.ReactNode;
  badge?: string;
  badgeColor?: string;
  storageKey?: string; // Persist state to localStorage
}

export const CollapsibleSection: React.FC<CollapsibleSectionProps> = ({
  title,
  subtitle,
  icon,
  defaultExpanded = true,
  children,
  badge,
  badgeColor = '#007AFF',
  storageKey,
}) => {
  // Initialize state from localStorage if storageKey provided
  const [isExpanded, setIsExpanded] = useState(() => {
    if (storageKey && typeof window !== 'undefined') {
      const stored = localStorage.getItem(`section_${storageKey}`);
      if (stored !== null) {
        return stored === 'true';
      }
    }
    return defaultExpanded;
  });

  const contentRef = useRef<HTMLDivElement>(null);
  const [contentHeight, setContentHeight] = useState<number | 'auto'>('auto');

  // Measure content height for smooth animation
  useEffect(() => {
    if (contentRef.current) {
      const resizeObserver = new ResizeObserver((entries) => {
        for (const entry of entries) {
          if (isExpanded) {
            setContentHeight(entry.contentRect.height);
          }
        }
      });
      resizeObserver.observe(contentRef.current);
      return () => resizeObserver.disconnect();
    }
  }, [isExpanded]);

  // Save state to localStorage
  useEffect(() => {
    if (storageKey && typeof window !== 'undefined') {
      localStorage.setItem(`section_${storageKey}`, String(isExpanded));
    }
  }, [isExpanded, storageKey]);

  const toggleExpanded = () => {
    setIsExpanded(!isExpanded);
  };

  return (
    <div className="mb-4">
      {/* Header - 44pt minimum touch target (Fitts's Law) */}
      <button
        onClick={toggleExpanded}
        className="w-full flex items-center justify-between p-4 min-h-[56px] bg-white/60 dark:bg-[#1C1C1E]/60 backdrop-blur-xl border border-black/5 dark:border-white/10 rounded-2xl hover:bg-white/80 dark:hover:bg-[#1C1C1E]/80 active:scale-[0.99] transition-all duration-200 group"
        aria-expanded={isExpanded}
        aria-controls={`section-content-${storageKey || title}`}
      >
        <div className="flex items-center gap-3">
          {/* Icon */}
          {icon && (
            <div className="w-9 h-9 flex items-center justify-center rounded-xl bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[#6E6E73] dark:text-[#8E8E93] group-hover:scale-105 transition-transform">
              {icon}
            </div>
          )}

          {/* Title & Subtitle */}
          <div className="text-left">
            <div className="flex items-center gap-2">
              <span className="text-[15px] font-semibold text-[#1D1D1F] dark:text-white">
                {title}
              </span>
              {badge && (
                <span
                  className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                  style={{
                    color: badgeColor,
                    backgroundColor: `${badgeColor}15`,
                  }}
                >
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

        {/* Chevron - Animated rotation */}
        <div
          className={`w-8 h-8 flex items-center justify-center rounded-full bg-[#F5F5F7] dark:bg-[#2C2C2E] transition-all duration-300 ${
            isExpanded ? 'rotate-180' : 'rotate-0'
          }`}
        >
          <ChevronDown className="w-4 h-4 text-[#6E6E73] dark:text-[#8E8E93]" />
        </div>
      </button>

      {/* Content - Animated height with Doherty Threshold timing */}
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

/**
 * CollapsibleSectionGroup - Groups multiple collapsible sections
 *
 * Miller's Law: Groups content into 5-7 chunks for better comprehension
 */
interface CollapsibleSectionGroupProps {
  children: React.ReactNode;
  title?: string;
}

export const CollapsibleSectionGroup: React.FC<CollapsibleSectionGroupProps> = ({
  children,
  title,
}) => {
  return (
    <div className="space-y-2">
      {title && (
        <div className="flex items-center gap-2 px-1 mb-3">
          <span className="text-[12px] font-semibold text-[#6E6E73] dark:text-[#8E8E93] uppercase tracking-wider">
            {title}
          </span>
          <div className="flex-1 h-px bg-black/5 dark:bg-white/10" />
        </div>
      )}
      {children}
    </div>
  );
};
