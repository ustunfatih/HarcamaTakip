/**
 * NOTE: Tailwind v4 does NOT load this file. index.css uses `@import 'tailwindcss'`
 * with no `@config` directive, so everything below is reference-only design intent.
 * Tokens that are actually applied live in index.css (@theme block + hand-written rules).
 * Do not add tokens here expecting them to work.
 */
/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Color system: prefer 'dss.*' tokens for new components.
        // neo.*, primary.*, accent.*, ios.* are legacy namespaces kept for backward compatibility.
        neo: {
          ink: '#0B0D12',
          surface: '#F4F7FF',
          glass: 'rgba(255,255,255,0.65)',
          blue: '#007AFF',
          cyan: '#20D9FF',
          lime: '#7CFF6B',
          coral: '#FF6B6B',
          amber: '#FFB547',
          magenta: '#FF5AB6',
        },
        // NEW PRIMARY COLORS - Vibrant yet minimalistic (NO PURPLE)
        primary: {
          coral: '#FF6B6B',      // Warm, energetic - replaces purple
          ocean: '#4A90E2',      // Blue - trustworthy, calm
          mint: '#51CF66',       // Green - success, growth
          amber: '#FFB84D',      // Orange/Yellow - warning
          crimson: '#E74C3C',    // Red - critical
          sky: '#3BC9DB',        // Cyan - insights, data
        },
        // ACCENT COLORS for variety
        accent: {
          peach: '#FFA07A',      // Soft orange
          lime: '#94D82D',       // Fresh green
          rose: '#FF6B9D',       // Pink
          gold: '#FFD93D',       // Bright yellow
          indigo: '#6366F1',     // Blue-purple (only for variety, not primary)
        },
        // iOS System Colors (keeping for compatibility)
        ios: {
          blue: '#007AFF',
          green: '#34C759',
          orange: '#FF9500',
          red: '#FF3B30',
          pink: '#FF2D55',
          yellow: '#FFCC00',
          teal: '#5AC8FA',
        },
        // Design System Semantic Colors
        dss: {
          primary: '#007AFF',    // iOS HIG standard blue (standardized)
          success: '#51CF66',     // Changed to mint
          warning: '#FFB84D',     // Changed to amber
          error: '#E74C3C',       // Changed to crimson
          // Labels
          label: '#1D1D1F',
          secondaryLabel: '#6E6E73',
          tertiaryLabel: '#AEAEB2',
          // Backgrounds
          background: '#F5F5F7',
          secondaryBg: '#FFFFFF',
          groupedBg: '#F2F2F7',
          // Dark mode
          darkBg: '#1C1C1E',
          darkSecondaryBg: '#2C2C2E',
          darkTertiaryBg: '#3A3A3C',
        },
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['JetBrains Mono', 'IBM Plex Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
        display: ['Plus Jakarta Sans', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        financial: ['JetBrains Mono', 'IBM Plex Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
        serif: ['Instrument Serif', 'Georgia', 'Times New Roman', 'serif'],
      },
      fontSize: {
        // HIG Typography Scale (Dynamic Type - Large/Default)
        'hig-largeTitle': ['34px', { lineHeight: '41px', fontWeight: '700' }],
        'hig-title1': ['28px', { lineHeight: '34px', fontWeight: '700' }],
        'hig-title2': ['22px', { lineHeight: '28px', fontWeight: '700' }],
        'hig-title3': ['20px', { lineHeight: '25px', fontWeight: '600' }],
        'hig-headline': ['17px', { lineHeight: '22px', fontWeight: '600' }],
        'hig-body': ['17px', { lineHeight: '22px', fontWeight: '400' }],
        'hig-callout': ['16px', { lineHeight: '21px', fontWeight: '400' }],
        'hig-subheadline': ['15px', { lineHeight: '20px', fontWeight: '400' }],
        'hig-footnote': ['13px', { lineHeight: '18px', fontWeight: '400' }],
        'hig-caption1': ['12px', { lineHeight: '16px', fontWeight: '400' }],
        'hig-caption2': ['11px', { lineHeight: '13px', fontWeight: '400' }],
      },
      boxShadow: {
        // Glass shadows (iOS 26)
        'glass-sm': '0 4px 16px rgba(0, 0, 0, 0.08)',
        'glass': '0 8px 32px rgba(0, 0, 0, 0.12)',
        'glass-lg': '0 16px 48px rgba(0, 0, 0, 0.16)',
        'glass-xl': '0 24px 64px rgba(0, 0, 0, 0.20)',
        'glass-dark': '0 4px 30px rgba(0, 0, 0, 0.3)',
        // Card shadows
        'card': '0 2px 12px rgba(0, 0, 0, 0.08)',
        'card-hover': '0 8px 24px rgba(0, 0, 0, 0.12)',
        // Colored glows
        'glow-coral': '0 4px 20px rgba(255, 107, 107, 0.3)',
        'glow-ocean': '0 4px 20px rgba(74, 144, 226, 0.3)',
        'glow-mint': '0 4px 20px rgba(81, 207, 102, 0.3)',
        'glow-sky': '0 4px 20px rgba(59, 201, 219, 0.3)',
        'glow-magenta': '0 6px 24px rgba(255, 90, 182, 0.35)',
        'glow-lime': '0 6px 24px rgba(124, 255, 107, 0.35)',
      },
      backgroundImage: {
        'neo-radial': 'radial-gradient(circle at 20% 20%, rgba(47, 107, 255, 0.18), transparent 45%), radial-gradient(circle at 80% 0%, rgba(32, 217, 255, 0.18), transparent 40%), radial-gradient(circle at 90% 80%, rgba(255, 107, 107, 0.15), transparent 45%)',
      },
      backdropBlur: {
        'glass': '20px',
        'glass-clear': '12px',
        'glass-prominent': '28px',
      },
      animation: {
        // Fast, subtle animations
        'fade-in': 'fadeIn 200ms ease-out',
        'fade-out': 'fadeOut 150ms ease-in',
        'slide-up': 'slideUp 250ms cubic-bezier(0.16, 1, 0.3, 1)',
        'slide-down': 'slideDown 250ms cubic-bezier(0.16, 1, 0.3, 1)',
        'slide-left': 'slideLeft 300ms cubic-bezier(0.16, 1, 0.3, 1)',
        'slide-right': 'slideRight 300ms cubic-bezier(0.16, 1, 0.3, 1)',
        'scale-in': 'scaleIn 200ms cubic-bezier(0.16, 1, 0.3, 1)',
        'scale-out': 'scaleOut 150ms cubic-bezier(0.4, 0, 1, 1)',

        // Micro-interactions
        'bounce-subtle': 'bounceSubtle 400ms cubic-bezier(0.34, 1.56, 0.64, 1)',
        'pulse-soft': 'pulseSoft 2s ease-in-out infinite',
        'shimmer': 'shimmer 2s linear infinite',
        'progress-fill': 'progressFill 800ms cubic-bezier(0.16, 1, 0.3, 1)',

        // Success/feedback
        'success-bounce': 'successBounce 500ms cubic-bezier(0.34, 1.56, 0.64, 1)',
        'checkmark': 'checkmark 400ms cubic-bezier(0.16, 1, 0.3, 1)',

        // Loading
        'spin-slow': 'spin 1.5s linear infinite',
        'spin-fast': 'spin 0.6s linear infinite',
        'skeleton': 'skeleton 1.5s ease-in-out infinite',

        // Page transitions
        'page-enter': 'pageEnter 300ms cubic-bezier(0.16, 1, 0.3, 1)',
        'page-exit': 'pageExit 200ms cubic-bezier(0.4, 0, 1, 1)',

        // Staggered animations
        'stagger-1': 'fadeUp 300ms cubic-bezier(0.16, 1, 0.3, 1) 50ms forwards',
        'stagger-2': 'fadeUp 300ms cubic-bezier(0.16, 1, 0.3, 1) 100ms forwards',
        'stagger-3': 'fadeUp 300ms cubic-bezier(0.16, 1, 0.3, 1) 150ms forwards',

        // Glass effects
        'glass-morph': 'glassMorph 250ms cubic-bezier(0.16, 1, 0.3, 1)',
        'glass-glow': 'glassGlow 300ms ease-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        fadeOut: {
          '0%': { opacity: '1' },
          '100%': { opacity: '0' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideDown: {
          '0%': { opacity: '0', transform: 'translateY(-10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideLeft: {
          '0%': { opacity: '0', transform: 'translateX(20px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        slideRight: {
          '0%': { opacity: '0', transform: 'translateX(-20px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.95)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        scaleOut: {
          '0%': { opacity: '1', transform: 'scale(1)' },
          '100%': { opacity: '0', transform: 'scale(0.95)' },
        },
        bounceSubtle: {
          '0%': { transform: 'scale(0.95)' },
          '50%': { transform: 'scale(1.02)' },
          '100%': { transform: 'scale(1)' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.7' },
        },
        shimmer: {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(100%)' },
        },
        progressFill: {
          '0%': { width: '0%' },
          '100%': { width: 'var(--progress-width)' },
        },
        successBounce: {
          '0%': { transform: 'scale(0.8)' },
          '50%': { transform: 'scale(1.05)' },
          '100%': { transform: 'scale(1)' },
        },
        checkmark: {
          '0%': { strokeDashoffset: '100' },
          '100%': { strokeDashoffset: '0' },
        },
        skeleton: {
          '0%': { backgroundPosition: '200% 0' },
          '100%': { backgroundPosition: '-200% 0' },
        },
        pageEnter: {
          '0%': { opacity: '0', transform: 'translateX(10px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        pageExit: {
          '0%': { opacity: '1', transform: 'translateX(0)' },
          '100%': { opacity: '0', transform: 'translateX(-10px)' },
        },
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        glassMorph: {
          '0%': { opacity: '0', transform: 'scale(0.96)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        glassGlow: {
          '0%': { boxShadow: '0 0 0 0 rgba(74, 144, 226, 0.4)' },
          '100%': { boxShadow: '0 0 0 8px rgba(74, 144, 226, 0)' },
        },
      },
      borderRadius: {
        'ios': '12px',
        'ios-lg': '16px',
        'ios-xl': '20px',
        'ios-2xl': '24px',
      },
      spacing: {
        '18': '4.5rem',
        '88': '22rem',
      },
      transitionTimingFunction: {
        'smooth': 'cubic-bezier(0.16, 1, 0.3, 1)',
        'bounce': 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      },
    },
  },
  plugins: [],
}
