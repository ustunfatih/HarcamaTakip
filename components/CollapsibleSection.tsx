import React, { useState, useRef, useEffect, useId, useCallback } from 'react';
import { ChevronRight } from 'lucide-react';
import { Text } from './ui/Typography';
import { AccessibleIcon } from './ui/AccessibleIcon';
import { useReducedMotion } from '../hooks/useAccessibility';
import { getAdaptiveSurfaceClasses, type AdaptiveSurfaceStrength, type AdaptiveTone } from '../utils/ui/adaptiveSurface';

interface CollapsibleSectionProps {
  /** Section title */
  title: string;
  /** Optional subtitle */
  subtitle?: string;
  /** Optional icon */
  icon?: React.ReactNode;
  /** Whether to expand by default */
  defaultExpanded?: boolean;
  /** Content to show when expanded */
  children: React.ReactNode;
  /** Optional badge text */
  badge?: string;
  /** Custom badge class override (legacy support) */
  badgeColor?: string;
  /** Text class used with custom badgeColor */
  badgeTextColor?: string;
  /** Semantic badge tone when badgeColor is not provided */
  badgeTone?: AdaptiveTone;
  /** Surface strength for semantic badges */
  badgeVariant?: AdaptiveSurfaceStrength;
  /** Key for persisting state to localStorage */
  storageKey?: string;
  /** Unmount children while collapsed to avoid rendering heavy subtrees */
  unmountWhenCollapsed?: boolean;
}

export const CollapsibleSection: React.FC<CollapsibleSectionProps> = ({
  title,
  subtitle,
  icon,
  defaultExpanded = true,
  children,
  badge,
  badgeColor,
  badgeTextColor,
  badgeTone = 'blue',
  badgeVariant = 'soft',
  storageKey,
  unmountWhenCollapsed = false,
}) => {
  const uniqueId = useId();
  const contentId = `collapsible-content-${uniqueId}`;
  const buttonId = `collapsible-button-${uniqueId}`;
  const prefersReducedMotion = useReducedMotion();

  const [isExpanded, setIsExpanded] = useState(() => {
    if (storageKey && typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem(`section_${storageKey}`);
        if (stored === 'true' || stored === 'false') return stored === 'true';
      } catch {
        // localStorage may be blocked
      }
    }
    return defaultExpanded;
  });

  const contentRef = useRef<HTMLDivElement>(null);
  const [contentHeight, setContentHeight] = useState<number | 'auto'>('auto');

  // Handle smooth height animation
  useEffect(() => {
    if (contentRef.current) {
      if (prefersReducedMotion) {
        // Skip animation if user prefers reduced motion
        setContentHeight(isExpanded ? 'auto' : 0);
        return;
      }

      if (isExpanded) {
        setContentHeight(contentRef.current.scrollHeight);
        const timer = setTimeout(() => setContentHeight('auto'), 350);
        return () => clearTimeout(timer);
      } else {
        setContentHeight(contentRef.current.scrollHeight);
        requestAnimationFrame(() => requestAnimationFrame(() => setContentHeight(0)));
      }
    }
  }, [isExpanded, prefersReducedMotion]);

  // Persist state to localStorage
  useEffect(() => {
    if (storageKey && typeof window !== 'undefined') {
      try {
        localStorage.setItem(`section_${storageKey}`, String(isExpanded));
      } catch {
        // localStorage may be blocked
      }
    }
  }, [isExpanded, storageKey]);

  const handleToggle = useCallback(() => {
    setIsExpanded(prev => !prev);
  }, []);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleToggle();
    }
  }, [handleToggle]);

  const badgeClasses = badgeColor
    ? `${badgeColor} ${badgeTextColor ?? 'text-gray-900'}`
    : getAdaptiveSurfaceClasses(badgeTone, badgeVariant);
  const shouldRenderChildren = isExpanded || !unmountWhenCollapsed;

  return (
    <div className="mb-6" role="region" aria-labelledby={buttonId}>
      <button
        id={buttonId}
        onClick={handleToggle}
        onKeyDown={handleKeyDown}
        className="w-full flex items-center justify-between py-2 group focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 rounded-lg touch-target"
        aria-expanded={isExpanded}
        aria-controls={contentId}
      >
        <div className="flex items-center gap-3">
          {icon && (
            <div className="w-8 h-8 flex items-center justify-center rounded-lg bg-black/5 dark:bg-white/5 text-gray-500 group-active:scale-95 transition-transform">
              <AccessibleIcon size={18}>
                {icon}
              </AccessibleIcon>
            </div>
          )}
          <div className="text-left">
            <div className="flex items-center gap-2">
              <Text
                variant="footnote"
                color="tertiary"
                className="font-bold uppercase tracking-widest"
              >
                {title}
              </Text>
              {badge && (
                <span
                  className={`px-2 py-0.5 text-hig-caption2 font-bold rounded-full ${badgeClasses}`}
                  aria-label={`${badge} yeni`}
                >
                  {badge}
                </span>
              )}
            </div>
            {subtitle && (
              <Text
                variant="caption2"
                color="tertiary"
                className="block uppercase tracking-tight opacity-60"
              >
                {subtitle}
              </Text>
            )}
          </div>
        </div>
        <ChevronRight
          size={16}
          className={`text-gray-400 transition-transform duration-300 ${
            isExpanded ? 'rotate-90 text-blue-500' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      <div
        id={contentId}
        className={`overflow-hidden ${
          prefersReducedMotion
            ? ''
            : 'transition-all duration-350 ease-[cubic-bezier(0.175,0.885,0.32,1.275)]'
        }`}
        style={{
          maxHeight: isExpanded
            ? contentHeight === 'auto'
              ? 'none'
              : `${contentHeight}px`
            : '0px',
          opacity: isExpanded ? 1 : 0,
          transform: prefersReducedMotion
            ? undefined
            : isExpanded
            ? 'translateY(0)'
            : 'translateY(-4px)',
        }}
        aria-hidden={!isExpanded}
      >
        {shouldRenderChildren && (
          <div ref={contentRef} className="pt-2">
            {children}
          </div>
        )}
      </div>
    </div>
  );
};

export default CollapsibleSection;
