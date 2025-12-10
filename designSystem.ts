/**
 * iOS Design System - Liquid Glass Edition
 * Based on Apple HIG, Gentler Streak, Things 3, and Craft
 *
 * Core Principles:
 * 1. Clarity First - every element serves a purpose
 * 2. Content is King - controls should recede
 * 3. Fluid Hierarchy - elements adapt gracefully
 * 4. Human Touch - warm and inviting design
 * 5. Delight in Details - subtle animations
 */

// ============================================
// COLOR SYSTEM
// ============================================

export const colors = {
  // Primary Palette
  primary: {
    blue: '#007AFF',
    purple: '#5856D6',
    green: '#34C759',
    orange: '#FF9500',
    red: '#FF3B30',
  },

  // Neutral Palette - Light Mode
  light: {
    label: '#1D1D1F',
    secondaryLabel: '#6E6E73',
    tertiaryLabel: '#AEAEB2',
    background: '#F5F5F7',
    secondaryBackground: '#FFFFFF',
    glassTint: '#E8F4FD',
    separator: 'rgba(0, 0, 0, 0.1)',
  },

  // Neutral Palette - Dark Mode
  dark: {
    label: '#FFFFFF',
    secondaryLabel: '#8E8E93',
    tertiaryLabel: '#636366',
    background: '#000000',
    secondaryBackground: '#1C1C1E',
    glassTint: '#1C1C1E',
    separator: 'rgba(255, 255, 255, 0.1)',
  },
};

// ============================================
// TYPOGRAPHY SCALE
// ============================================

export const typography = {
  largeTitle: { size: '34px', weight: '700', lineHeight: '1.2' },
  title1: { size: '28px', weight: '700', lineHeight: '1.2' },
  title2: { size: '22px', weight: '700', lineHeight: '1.25' },
  title3: { size: '20px', weight: '600', lineHeight: '1.25' },
  headline: { size: '17px', weight: '600', lineHeight: '1.3' },
  body: { size: '17px', weight: '400', lineHeight: '1.4' },
  callout: { size: '16px', weight: '400', lineHeight: '1.4' },
  subheadline: { size: '15px', weight: '400', lineHeight: '1.4' },
  footnote: { size: '13px', weight: '400', lineHeight: '1.4' },
  caption1: { size: '12px', weight: '400', lineHeight: '1.3' },
  caption2: { size: '11px', weight: '400', lineHeight: '1.2' },
};

// ============================================
// SPACING SCALE (8pt Grid)
// ============================================

export const spacing = {
  xs: '4px',   // Tight spacing, icon padding
  sm: '8px',   // Related element gaps, compact lists
  md: '16px',  // Standard content padding, card margins
  lg: '24px',  // Section separators, form field gaps
  xl: '32px',  // Major section breaks
  '2xl': '48px', // Page margins, generous whitespace
};

// ============================================
// CORNER RADIUS
// ============================================

export const radius = {
  sm: '8px',   // Buttons, text fields, tags
  md: '12px',  // Cards, list cells, popovers
  lg: '16px',  // Modals, sheets, large containers
  xl: '20px',  // Full-width cards, glass bubbles
  full: '9999px', // Pills, circular elements
};

// ============================================
// SHADOWS
// ============================================

export const shadows = {
  sm: '0 1px 3px rgba(0, 0, 0, 0.08)',
  md: '0 4px 8px rgba(0, 0, 0, 0.04)',
  lg: '0 8px 24px rgba(0, 0, 0, 0.08)',
  xl: '0 16px 48px rgba(0, 0, 0, 0.12)',
};

// ============================================
// ANIMATION TIMING
// ============================================

export const animation = {
  buttonPress: '100ms',
  screenTransition: '300ms',
  modalPresentation: '350ms',
  tabBarMorph: '250ms',
  contentFade: '200ms',
  celebration: '600ms',

  // Easing curves
  easeOut: 'cubic-bezier(0, 0, 0.2, 1)',
  easeIn: 'cubic-bezier(0.4, 0, 1, 1)',
  easeInOut: 'cubic-bezier(0.4, 0, 0.2, 1)',
  spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
};

// ============================================
// TOUCH TARGETS (Fitts's Law)
// ============================================

export const touchTargets = {
  minimum: '44px',
  recommended: '50px',
  comfortable: '60px',
  spacing: '12px', // Minimum spacing between targets
};

// ============================================
// TAILWIND CLASS MAPPINGS
// ============================================

// Glass effect classes for Liquid Glass design
export const glassClasses = {
  light: 'bg-white/70 backdrop-blur-xl border border-white/50',
  dark: 'dark:bg-zinc-900/70 dark:backdrop-blur-xl dark:border-white/10',
  combined: 'bg-white/70 dark:bg-zinc-900/70 backdrop-blur-xl border border-white/50 dark:border-white/10',
};

// Card styles
export const cardClasses = {
  base: 'rounded-xl p-4 transition-all duration-200',
  glass: 'bg-white/70 dark:bg-zinc-900/70 backdrop-blur-xl border border-white/50 dark:border-white/10 shadow-lg',
  solid: 'bg-white dark:bg-zinc-900 shadow-md',
  interactive: 'hover:scale-[1.02] active:scale-[0.98] cursor-pointer',
};

// Button styles following iOS guidelines
export const buttonClasses = {
  primary: 'bg-[#007AFF] text-white font-semibold px-5 py-3 rounded-xl min-h-[50px] hover:bg-[#0066CC] active:opacity-80 transition-all duration-100',
  secondary: 'bg-[#007AFF]/10 text-[#007AFF] font-semibold px-5 py-3 rounded-xl min-h-[50px] hover:bg-[#007AFF]/20 active:opacity-80 transition-all duration-100',
  tertiary: 'text-[#007AFF] font-semibold px-5 py-3 min-h-[44px] hover:bg-[#007AFF]/5 active:opacity-80 transition-all duration-100 rounded-xl',
  destructive: 'bg-[#FF3B30] text-white font-semibold px-5 py-3 rounded-xl min-h-[50px] hover:bg-[#CC2F26] active:opacity-80 transition-all duration-100',
};

// Typography classes
export const textClasses = {
  largeTitle: 'text-[34px] font-bold leading-tight',
  title1: 'text-[28px] font-bold leading-tight',
  title2: 'text-[22px] font-bold leading-snug',
  title3: 'text-[20px] font-semibold leading-snug',
  headline: 'text-[17px] font-semibold leading-normal',
  body: 'text-[17px] font-normal leading-relaxed',
  callout: 'text-[16px] font-normal leading-relaxed',
  subheadline: 'text-[15px] font-normal leading-relaxed',
  footnote: 'text-[13px] font-normal leading-normal',
  caption1: 'text-[12px] font-normal leading-tight',
  caption2: 'text-[11px] font-normal leading-tight',
};

// Label colors
export const labelClasses = {
  primary: 'text-[#1D1D1F] dark:text-white',
  secondary: 'text-[#6E6E73] dark:text-[#8E8E93]',
  tertiary: 'text-[#AEAEB2] dark:text-[#636366]',
};

// Status colors
export const statusClasses = {
  success: 'text-[#34C759]',
  warning: 'text-[#FF9500]',
  error: 'text-[#FF3B30]',
  info: 'text-[#007AFF]',
  successBg: 'bg-[#34C759]/10 text-[#34C759]',
  warningBg: 'bg-[#FF9500]/10 text-[#FF9500]',
  errorBg: 'bg-[#FF3B30]/10 text-[#FF3B30]',
  infoBg: 'bg-[#007AFF]/10 text-[#007AFF]',
};

// ============================================
// UX LAWS REFERENCE
// ============================================

export const uxGuidelines = {
  // Hick's Law: Limit choices to 5-7 items
  maxChoices: 7,

  // Miller's Law: Chunk content into 5-7 items
  chunkSize: 5,

  // Fitts's Law: Minimum touch target
  minTouchTarget: 44,

  // Doherty Threshold: Response time < 400ms
  maxResponseTime: 400,

  // Serial Position: Important items at edges
  // Von Restorff: Make CTAs stand out
  // Goal-Gradient: Show progress to motivate
};
