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
  /** Hero gradient — full-bleed bold gradient for the hero section */
  heroGradient: string;
  /** Optional subtle animated gradient for the background */
  animatedGradient?: string;
}

export const THEMES: Record<string, ThemeDefinition> = {
  /** Dusk — Warm near-black, vivid coral-amber. Sunset over water. */
  dusk: {
    id: 'dusk',
    label: 'Alacakaranlık',
    icon: '🌅',
    isDark: true,
    accent: '#E8855A',
    accentRgb: '232, 133, 90',
    background: '#0E0A06',
    surface: 'rgba(26, 18, 10, 0.75)',
    textPrimary: '#FFF3EC',
    textSecondary: '#FDBA8A',
    blob1: '#C2541E',
    blob2: '#E8855A',
    blob3: '#F9A870',
    metaThemeColor: '#0E0A06',
    gradient: 'linear-gradient(135deg, #0E0A06, #1C1208)',
    heroGradient: 'linear-gradient(135deg, #1C1208 0%, #7A3415 50%, #C2541E 100%)',
    animatedGradient: 'linear-gradient(135deg, #0E0A06, #1C1208, #2E1B0C, #0E0A06)',
  },

  /** Void — True black, acid lime. Maximum contrast. Cyberpunk-lite. */
  void: {
    id: 'void',
    label: 'Karanlık',
    icon: '⚡',
    isDark: true,
    accent: '#BAFF29',
    accentRgb: '186, 255, 41',
    background: '#060606',
    surface: 'rgba(12, 14, 10, 0.82)',
    textPrimary: '#F0FFD4',
    textSecondary: '#8ECC1F',
    blob1: '#5A8A00',
    blob2: '#BAFF29',
    blob3: '#88CC00',
    metaThemeColor: '#060606',
    gradient: 'linear-gradient(135deg, #060606, #0C0E0A)',
    heroGradient: 'linear-gradient(135deg, #0C0E0A 0%, #1E3300 50%, #3A6600 100%)',
    animatedGradient: 'linear-gradient(135deg, #060606, #0C0E0A, #101805, #060606)',
  },

  /** Midnight Rose — Deep night purple, rose gold. Luxurious and dramatic. */
  midnightRose: {
    id: 'midnightRose',
    label: 'Gece Gülü',
    icon: '🌹',
    isDark: true,
    accent: '#D4628A',
    accentRgb: '212, 98, 138',
    background: '#0A0510',
    surface: 'rgba(20, 10, 28, 0.78)',
    textPrimary: '#FFE8F0',
    textSecondary: '#D490B0',
    blob1: '#801848',
    blob2: '#D4628A',
    blob3: '#9B3060',
    metaThemeColor: '#0A0510',
    gradient: 'linear-gradient(135deg, #0A0510, #160818)',
    heroGradient: 'linear-gradient(135deg, #160818 0%, #620830 50%, #A01858 100%)',
    animatedGradient: 'linear-gradient(135deg, #0A0510, #160818, #200C26, #0A0510)',
  },

  /** Sakura — Warm blush white, cherry pink. Soft and seasonal. */
  sakura: {
    id: 'sakura',
    label: 'Kiraz',
    icon: '🌸',
    isDark: false,
    accent: '#C2678D',
    accentRgb: '194, 103, 141',
    background: '#FDF4F7',
    surface: 'rgba(253, 244, 247, 0.88)',
    textPrimary: '#3A1020',
    textSecondary: '#9B4870',
    blob1: '#F0A0C0',
    blob2: '#F4BDD0',
    blob3: '#F7D4A8',
    metaThemeColor: '#FDF4F7',
    gradient: 'linear-gradient(135deg, #FDF4F7, #FAEEF4)',
    heroGradient: 'linear-gradient(135deg, #7A1840 0%, #B04070 50%, #C2678D 100%)',
    animatedGradient: 'linear-gradient(135deg, #FDF4F7, #FAEEF4, #FFF4EC, #FDF4F7)',
  },

  /** Glacier — Cool white, ice blue. Clinical precision. Icy calm. */
  glacier: {
    id: 'glacier',
    label: 'Buzul',
    icon: '🧊',
    isDark: false,
    accent: '#4A9EBA',
    accentRgb: '74, 158, 186',
    background: '#F5F9FC',
    surface: 'rgba(245, 249, 252, 0.90)',
    textPrimary: '#0E2836',
    textSecondary: '#3A7A96',
    blob1: '#8EC8DB',
    blob2: '#B8E0EA',
    blob3: '#D0ECEE',
    metaThemeColor: '#F5F9FC',
    gradient: 'linear-gradient(135deg, #F5F9FC, #EBF4F8)',
    heroGradient: 'linear-gradient(135deg, #1A5870 0%, #2E7FA0 50%, #4A9EBA 100%)',
    animatedGradient: 'linear-gradient(135deg, #F5F9FC, #EBF4F8, #EAF5F0, #F5F9FC)',
  },

  /** Serenity — Off-white, muted pastel blue. Light, airy & calm. (Huzur) */
  serenity: {
    id: 'serenity',
    label: 'Huzur',
    icon: '🕊️',
    isDark: false,
    accent: '#7BAFD4',
    accentRgb: '123, 175, 212',
    background: '#F0F4F7',
    surface: 'rgba(240, 246, 250, 0.88)',
    textPrimary: '#2A3C50',
    textSecondary: '#6B90AB',
    blob1: '#A5CCDF',
    blob2: '#A8D5B2',
    blob3: '#F5E0A0',
    metaThemeColor: '#F0F4F7',
    gradient: 'linear-gradient(135deg, #F0F4F7, #E8EFF5)',
    heroGradient: 'linear-gradient(135deg, #4D8AB0 0%, #6BAED4 50%, #7BAFD4 100%)',
    animatedGradient: 'linear-gradient(135deg, #F0F4F7, #E8EFF5, #EAF4EC, #F0F4F7)',
  },

  // Backwards-compat aliases so saved localStorage values still resolve
  light:      { id: 'light',       label: 'Huzur',         icon: '🕊️', isDark: false, accent: '#7BAFD4',  accentRgb: '123, 175, 212', background: '#F0F4F7',  surface: 'rgba(240,246,250,0.88)', textPrimary: '#2A3C50',  textSecondary: '#6B90AB', blob1: '#A5CCDF', blob2: '#A8D5B2', blob3: '#F5E0A0', metaThemeColor: '#F0F4F7', gradient: 'linear-gradient(135deg,#F0F4F7,#E8EFF5)', heroGradient: 'linear-gradient(135deg,#4D8AB0,#6BAED4,#7BAFD4)' },
  dark:       { id: 'dark',        label: 'Gece Gülü',     icon: '🌹', isDark: true,  accent: '#D4628A',  accentRgb: '212, 98, 138',  background: '#0A0510',  surface: 'rgba(20,10,28,0.78)',    textPrimary: '#FFE8F0',  textSecondary: '#D490B0', blob1: '#801848', blob2: '#D4628A', blob3: '#9B3060', metaThemeColor: '#0A0510', gradient: 'linear-gradient(135deg,#0A0510,#160818)',  heroGradient: 'linear-gradient(135deg,#160818,#620830,#A01858)' },
  blue:       { id: 'blue',        label: 'Buzul',         icon: '🧊', isDark: false, accent: '#4A9EBA',  accentRgb: '74, 158, 186',  background: '#F5F9FC',  surface: 'rgba(245,249,252,0.90)', textPrimary: '#0E2836',  textSecondary: '#3A7A96', blob1: '#8EC8DB', blob2: '#B8E0EA', blob3: '#D0ECEE', metaThemeColor: '#F5F9FC', gradient: 'linear-gradient(135deg,#F5F9FC,#EBF4F8)',  heroGradient: 'linear-gradient(135deg,#1A5870,#2E7FA0,#4A9EBA)' },
  red:        { id: 'red',         label: 'Gece Gülü',     icon: '🌹', isDark: true,  accent: '#D4628A',  accentRgb: '212, 98, 138',  background: '#0A0510',  surface: 'rgba(20,10,28,0.78)',    textPrimary: '#FFE8F0',  textSecondary: '#D490B0', blob1: '#801848', blob2: '#D4628A', blob3: '#9B3060', metaThemeColor: '#0A0510', gradient: 'linear-gradient(135deg,#0A0510,#160818)',  heroGradient: 'linear-gradient(135deg,#160818,#620830,#A01858)' },
  yellow:     { id: 'yellow',      label: 'Alacakaranlık', icon: '🌅', isDark: true,  accent: '#E8855A',  accentRgb: '232, 133, 90',  background: '#0E0A06',  surface: 'rgba(26,18,10,0.75)',    textPrimary: '#FFF3EC',  textSecondary: '#FDBA8A', blob1: '#C2541E', blob2: '#E8855A', blob3: '#F9A870', metaThemeColor: '#0E0A06', gradient: 'linear-gradient(135deg,#0E0A06,#1C1208)',  heroGradient: 'linear-gradient(135deg,#1C1208,#7A3415,#C2541E)' },
  orange:     { id: 'orange',      label: 'Alacakaranlık', icon: '🌅', isDark: true,  accent: '#E8855A',  accentRgb: '232, 133, 90',  background: '#0E0A06',  surface: 'rgba(26,18,10,0.75)',    textPrimary: '#FFF3EC',  textSecondary: '#FDBA8A', blob1: '#C2541E', blob2: '#E8855A', blob3: '#F9A870', metaThemeColor: '#0E0A06', gradient: 'linear-gradient(135deg,#0E0A06,#1C1208)',  heroGradient: 'linear-gradient(135deg,#1C1208,#7A3415,#C2541E)' },
  green:      { id: 'green',       label: 'Karanlık',      icon: '⚡', isDark: true,  accent: '#BAFF29',  accentRgb: '186, 255, 41',  background: '#060606',  surface: 'rgba(12,14,10,0.82)',    textPrimary: '#F0FFD4',  textSecondary: '#8ECC1F', blob1: '#5A8A00', blob2: '#BAFF29', blob3: '#88CC00', metaThemeColor: '#060606', gradient: 'linear-gradient(135deg,#060606,#0C0E0A)',  heroGradient: 'linear-gradient(135deg,#0C0E0A,#1E3300,#3A6600)' },
  turquoise:  { id: 'turquoise',   label: 'Buzul',         icon: '🧊', isDark: false, accent: '#4A9EBA',  accentRgb: '74, 158, 186',  background: '#F5F9FC',  surface: 'rgba(245,249,252,0.90)', textPrimary: '#0E2836',  textSecondary: '#3A7A96', blob1: '#8EC8DB', blob2: '#B8E0EA', blob3: '#D0ECEE', metaThemeColor: '#F5F9FC', gradient: 'linear-gradient(135deg,#F5F9FC,#EBF4F8)',  heroGradient: 'linear-gradient(135deg,#1A5870,#2E7FA0,#4A9EBA)' },
  navy:       { id: 'navy',        label: 'Gece Gülü',     icon: '🌹', isDark: true,  accent: '#D4628A',  accentRgb: '212, 98, 138',  background: '#0A0510',  surface: 'rgba(20,10,28,0.78)',    textPrimary: '#FFE8F0',  textSecondary: '#D490B0', blob1: '#801848', blob2: '#D4628A', blob3: '#9B3060', metaThemeColor: '#0A0510', gradient: 'linear-gradient(135deg,#0A0510,#160818)',  heroGradient: 'linear-gradient(135deg,#160818,#620830,#A01858)' },
  nebula:     { id: 'nebula',      label: 'Gece Gülü',     icon: '🌹', isDark: true,  accent: '#D4628A',  accentRgb: '212, 98, 138',  background: '#0A0510',  surface: 'rgba(20,10,28,0.78)',    textPrimary: '#FFE8F0',  textSecondary: '#D490B0', blob1: '#801848', blob2: '#D4628A', blob3: '#9B3060', metaThemeColor: '#0A0510', gradient: 'linear-gradient(135deg,#0A0510,#160818)',  heroGradient: 'linear-gradient(135deg,#160818,#620830,#A01858)' },
};

export const THEME_IDS = ['dusk', 'void', 'midnightRose', 'sakura', 'glacier', 'serenity'];
export type ThemeId = keyof typeof THEMES;

/** Apply a theme to the document root */
export const applyTheme = (themeId: string): void => {
  const theme = THEMES[themeId] || THEMES.midnightRose;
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
  root.style.setProperty('--theme-hero-gradient', theme.heroGradient);

  // Meta tags
  const themeColorMeta = document.getElementById('theme-color-meta');
  const colorSchemeMeta = document.getElementById('color-scheme-meta');
  if (themeColorMeta) themeColorMeta.setAttribute('content', theme.metaThemeColor);
  if (colorSchemeMeta) colorSchemeMeta.setAttribute('content', theme.isDark ? 'dark' : 'light');
};
