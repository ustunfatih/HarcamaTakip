import React, { useState, useRef, useEffect, useId } from 'react';
import { ChevronRight } from 'lucide-react';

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
  const uniqueId = useId();
  const sectionId = storageKey || `section-${uniqueId}`;

  const [isExpanded, setIsExpanded] = useState(() => {
    if (storageKey && typeof window !== 'undefined') {
      const stored = localStorage.getItem(`section_${storageKey}`);
      if (stored !== null) return stored === 'true';
    }
    return defaultExpanded;
  });

  const contentRef = useRef<HTMLDivElement>(null);
  const [contentHeight, setContentHeight] = useState<number | 'auto'>('auto');
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    if (contentRef.current) {
      setIsAnimating(true);
      if (isExpanded) {
        setContentHeight(contentRef.current.scrollHeight);
        const timer = setTimeout(() => {
          setContentHeight('auto');
          setIsAnimating(false);
        }, 350);
        return () => clearTimeout(timer);
      } else {
        setContentHeight(contentRef.current.scrollHeight);
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            setContentHeight(0);
            setTimeout(() => setIsAnimating(false), 350);
          });
        });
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
    <div className="mb-4" role="region" aria-labelledby={`header-${sectionId}`}>
      {/* Header Button - HIG Disclosure Style */}
      <button
        id={`header-${sectionId}`}
        onClick={toggleExpanded}
        aria-expanded={isExpanded}
        aria-controls={`content-${sectionId}`}
        aria-label={`${title} bölümünü ${isExpanded ? 'daralt' : 'genişlet'}`}
        className="hig-disclosure-button w-full flex items-center justify-between p-4 min-h-[56px] liquid-glass hover:bg-white/80 dark:hover:bg-[#1C1C1E]/80 active:scale-[0.99] group"
      >
        <div className="flex items-center gap-3">
          {/* Icon Container with HIG styling */}
          {icon && (
            <div
              className="w-9 h-9 flex items-center justify-center rounded-xl bg-[var(--hig-secondarySystemBackground)] text-[var(--hig-secondaryLabel)] group-hover:scale-105 transition-transform duration-200"
              aria-hidden="true"
            >
              {icon}
            </div>
          )}
          <div className="text-left">
            <div className="flex items-center gap-2">
              <span className="text-hig-body font-semibold text-[var(--hig-label)]">
                {title}
              </span>
              {badge && (
                <span
                  className={`px-2 py-0.5 text-[11px] font-bold text-white rounded-full ${badgeColor}`}
                  aria-label={`${badge} öğe`}
                >
                  {badge}
                </span>
              )}
            </div>
            {subtitle && (
              <span className="text-hig-caption1 text-[var(--hig-secondaryLabel)]">
                {subtitle}
              </span>
            )}
          </div>
        </div>

        {/* iOS-style Chevron Disclosure - rotates 90° */}
        <div
          className={`w-8 h-8 flex items-center justify-center rounded-full bg-[var(--hig-secondarySystemBackground)] transition-all duration-300 ease-[cubic-bezier(0.175,0.885,0.32,1.275)] ${isExpanded ? 'rotate-90 bg-[var(--hig-blue)]/10' : 'rotate-0'
            }`}
          aria-hidden="true"
        >
          <ChevronRight
            className={`w-4 h-4 transition-colors duration-200 ${isExpanded ? 'text-[var(--hig-blue)]' : 'text-[var(--hig-tertiaryLabel)]'
              }`}
          />
        </div>
      </button>

      {/* Expandable Content with spring animation */}
      <div
        id={`content-${sectionId}`}
        role="region"
        aria-hidden={!isExpanded}
        className={`overflow-hidden transition-all duration-350 ease-[cubic-bezier(0.175,0.885,0.32,1.275)] ${isAnimating ? '' : ''
          }`}
        style={{
          maxHeight: isExpanded ? (contentHeight === 'auto' ? '5000px' : `${contentHeight}px`) : '0px',
          opacity: isExpanded ? 1 : 0,
          transform: isExpanded ? 'translateY(0)' : 'translateY(-8px)',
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

