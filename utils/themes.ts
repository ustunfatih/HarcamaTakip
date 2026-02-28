export interface ThemeDefinition {
  id: string;
  label: string;
  icon: string;
  isDark: boolean;
  accent: string;
  accentRgb: string;
  background: string;
  surface: string;
  textPrimary: string;
  textSecondary: string;
  blob1: string;
  blob2: string;
  blob3: string;
  metaThemeColor: string;
  gradient: string;
  /** Optional subtle animated gradient for the background */
  animatedGradient?: string;
}

export const THEMES: Record<string, ThemeDefinition> = {
  light: {
    id: 'light',
    label: 'Aydınlık',
    icon: '☀️',
    isDark: false,
    accent: '#007AFF',
    accentRgb: '0, 122, 255',
    background: '#F5F5F7',
    surface: 'rgba(255, 255, 255, 0.72)',
    textPrimary: '#1D1D1F',
    textSecondary: '#8E8E93',
    blob1: '#4A90E2',
    blob2: '#FF6B6B',
    blob3: '#51CF66',
    metaThemeColor: '#F7FAFF',
    gradient: 'linear-gradient(135deg, #F5F5F7, #E8ECEF)',
  },
  dark: {
    id: 'dark',
    label: 'Karanlık',
    icon: '🌙',
    isDark: true,
    accent: '#0A84FF',
    accentRgb: '10, 132, 255',
    background: '#000000',
    surface: 'rgba(38, 38, 40, 0.65)',
    textPrimary: '#FFFFFF',
    textSecondary: '#AEAEB2',
    blob1: '#0A84FF',
    blob2: '#FF453A',
    blob3: '#30D158',
    metaThemeColor: '#1C1C1E',
    gradient: 'linear-gradient(135deg, #000000, #1C1C1E)',
  },
  blue: {
    id: 'blue',
    label: 'Okyanus',
    icon: '🌊',
    isDark: true,
    accent: '#38BDF8',
    accentRgb: '56, 189, 248',
    background: '#0C1929',
    surface: 'rgba(15, 36, 64, 0.75)',
    textPrimary: '#E0F2FE',
    textSecondary: '#7DD3FC',
    blob1: '#0284C7',
    blob2: '#38BDF8',
    blob3: '#0EA5E9',
    metaThemeColor: '#0C1929',
    gradient: 'linear-gradient(135deg, #0C1929, #1E3A5F)',
    animatedGradient: 'linear-gradient(135deg, #0C1929, #1E3A5F, #0F2847, #0C1929)',
  },
  red: {
    id: 'red',
    label: 'Volkan',
    icon: '🌋',
    isDark: true,
    accent: '#F87171',
    accentRgb: '248, 113, 113',
    background: '#1A0A0A',
    surface: 'rgba(64, 15, 15, 0.7)',
    textPrimary: '#FEE2E2',
    textSecondary: '#FCA5A5',
    blob1: '#DC2626',
    blob2: '#F87171',
    blob3: '#991B1B',
    metaThemeColor: '#1A0A0A',
    gradient: 'linear-gradient(135deg, #1A0A0A, #3B0D0D)',
    animatedGradient: 'linear-gradient(135deg, #1A0A0A, #3B0D0D, #2A0808, #1A0A0A)',
  },
  yellow: {
    id: 'yellow',
    label: 'Güneş',
    icon: '🌻',
    isDark: false,
    accent: '#D97706',
    accentRgb: '217, 119, 6',
    background: '#FFFBEB',
    surface: 'rgba(255, 251, 235, 0.85)',
    textPrimary: '#451A03',
    textSecondary: '#92400E',
    blob1: '#F59E0B',
    blob2: '#FBBF24',
    blob3: '#D97706',
    metaThemeColor: '#FFFBEB',
    gradient: 'linear-gradient(135deg, #FFFBEB, #FEF3C7)',
  },
  orange: {
    id: 'orange',
    label: 'Gün Batımı',
    icon: '🌅',
    isDark: false,
    accent: '#EA580C',
    accentRgb: '234, 88, 12',
    background: '#FFF7ED',
    surface: 'rgba(255, 247, 237, 0.85)',
    textPrimary: '#431407',
    textSecondary: '#9A3412',
    blob1: '#F97316',
    blob2: '#FB923C',
    blob3: '#EA580C',
    metaThemeColor: '#FFF7ED',
    gradient: 'linear-gradient(135deg, #FFF7ED, #FFEDD5)',
  },
  green: {
    id: 'green',
    label: 'Orman',
    icon: '🌲',
    isDark: true,
    accent: '#4ADE80',
    accentRgb: '74, 222, 128',
    background: '#052E16',
    surface: 'rgba(5, 46, 22, 0.75)',
    textPrimary: '#DCFCE7',
    textSecondary: '#86EFAC',
    blob1: '#16A34A',
    blob2: '#4ADE80',
    blob3: '#15803D',
    metaThemeColor: '#052E16',
    gradient: 'linear-gradient(135deg, #052E16, #14532D)',
    animatedGradient: 'linear-gradient(135deg, #052E16, #14532D, #0A3B1E, #052E16)',
  },
  turquoise: {
    id: 'turquoise',
    label: 'Turkuaz',
    icon: '💎',
    isDark: false,
    accent: '#0891B2',
    accentRgb: '8, 145, 178',
    background: '#ECFEFF',
    surface: 'rgba(236, 254, 255, 0.85)',
    textPrimary: '#134E4A',
    textSecondary: '#0E7490',
    blob1: '#06B6D4',
    blob2: '#22D3EE',
    blob3: '#0891B2',
    metaThemeColor: '#ECFEFF',
    gradient: 'linear-gradient(135deg, #ECFEFF, #CFFAFE)',
  },
  navy: {
    id: 'navy',
    label: 'Gece',
    icon: '🌌',
    isDark: true,
    accent: '#818CF8',
    accentRgb: '129, 140, 248',
    background: '#0F0F23',
    surface: 'rgba(23, 23, 54, 0.75)',
    textPrimary: '#E0E7FF',
    textSecondary: '#A5B4FC',
    blob1: '#4338CA',
    blob2: '#818CF8',
    blob3: '#6366F1',
    metaThemeColor: '#0F0F23',
    gradient: 'linear-gradient(135deg, #0F0F23, #1E1B4B)',
    animatedGradient: 'linear-gradient(135deg, #0F0F23, #1E1B4B, #171538, #0F0F23)',
  },
};

export const THEME_IDS = Object.keys(THEMES);
export type ThemeId = keyof typeof THEMES;

/** Apply a theme to the document root */
export const applyTheme = (themeId: string): void => {
  const theme = THEMES[themeId] || THEMES.light;
  const root = document.documentElement;

  // Dark/light class
  if (theme.isDark) {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  root.setAttribute('data-theme', theme.isDark ? 'dark' : 'light');
  root.setAttribute('data-accent', themeId);

  // Apply custom properties
  root.style.setProperty('--theme-accent', theme.accent);
  root.style.setProperty('--theme-accent-rgb', theme.accentRgb);
  root.style.setProperty('--theme-bg', theme.background);
  root.style.setProperty('--theme-surface', theme.surface);
  root.style.setProperty('--theme-text-primary', theme.textPrimary);
  root.style.setProperty('--theme-text-secondary', theme.textSecondary);
  root.style.setProperty('--theme-blob-1', theme.blob1);
  root.style.setProperty('--theme-blob-2', theme.blob2);
  root.style.setProperty('--theme-blob-3', theme.blob3);
  root.style.setProperty('--theme-gradient', theme.gradient);

  // Meta tags
  const themeColorMeta = document.getElementById('theme-color-meta');
  const colorSchemeMeta = document.getElementById('color-scheme-meta');
  if (themeColorMeta) themeColorMeta.setAttribute('content', theme.metaThemeColor);
  if (colorSchemeMeta) colorSchemeMeta.setAttribute('content', theme.isDark ? 'dark' : 'light');
};
