/**
 * Ledger theme system — nine palettes, each with a light and a dark face.
 * Font pairing is selected independently so typography can evolve without
 * coupling a type decision to a color theme.
 *
 * A theme is chosen independently of the light/dark mode: `themeId` picks the
 * palette family, `mode` picks which face of it is applied.
 *
 * `public/theme-init.js` mirrors this data so the first paint matches. Any
 * change to THEMES, LEGACY_THEME_MAP or the CSS variables written by
 * `applyTheme` must be mirrored there too.
 */

export type ThemeMode = 'light' | 'dark' | 'amoled';

export interface ThemePalette {
  /** Canvas */
  bg: string;
  /** Raised card */
  surface: string;
  /** Recessed well (tracks, tiles) */
  sunken: string;
  /** Hairline dividers */
  hairline: string;
  /** Primary / secondary / tertiary ink */
  ink1: string;
  ink2: string;
  ink3: string;
  accent: string;
  /** Brighter data-visualization accent, when the theme needs one. */
  bar?: string;
  pos: string;
  neg: string;
  warn: string;
  /** Muted ink used for narrative connective text */
  narrative: string;
}

export interface ThemeDefinition {
  id: string;
  label: string;
  /** Historical pairing metadata retained for palette provenance. */
  fontNote: string;
  fonts: {
    title: string;
    body: string;
    mono: string;
  };
  light: ThemePalette;
  dark: ThemePalette;
  /** Optional true-black face, currently available for the Contra theme. */
  amoled?: ThemePalette;
}

export const THEMES: Record<string, ThemeDefinition> = {
  kagit: {
    id: 'kagit',
    label: 'Kağıt',
    fontNote: 'Geist + Geist Mono',
    fonts: {
      title: "'Geist', -apple-system, BlinkMacSystemFont, sans-serif",
      body: "'Geist', -apple-system, BlinkMacSystemFont, sans-serif",
      mono: "'Geist Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
    },
    light: { bg: '#F4F1EA', surface: '#FFFFFF', sunken: '#ECE8DD', hairline: 'rgba(20,20,20,0.10)', ink1: '#141414', ink2: '#5F5B50', ink3: '#98937F', accent: '#176B5B', pos: '#167458', neg: '#C23E2E', warn: '#A56A08', narrative: '#8A8578' },
    dark: { bg: '#0B0B0C', surface: '#151517', sunken: '#060607', hairline: 'rgba(255,255,255,0.10)', ink1: '#FFFFFF', ink2: '#C9C7C1', ink3: '#9A9AA0', accent: '#3FA88E', pos: '#30D158', neg: '#FF6B5E', warn: '#E8A13C', narrative: '#9A9AA0' },
  },
  murekkep: {
    id: 'murekkep',
    label: 'Mürekkep',
    fontNote: 'Newsreader + Plex Mono',
    fonts: {
      title: "'Newsreader', Georgia, 'Times New Roman', serif",
      body: "'Albert Sans', -apple-system, sans-serif",
      mono: "'IBM Plex Mono', ui-monospace, Menlo, monospace",
    },
    light: { bg: '#F7F3E8', surface: '#FFFDF6', sunken: '#EDE6D2', hairline: 'rgba(46,28,18,0.12)', ink1: '#221408', ink2: '#5C4A38', ink3: '#9C8A72', accent: '#8E2F22', pos: '#3D6B35', neg: '#B0301F', warn: '#9A6B10', narrative: '#8E7E66' },
    dark: { bg: '#14100C', surface: '#1E1913', sunken: '#0C0906', hairline: 'rgba(255,240,220,0.11)', ink1: '#F5EBDC', ink2: '#C9B9A4', ink3: '#8F8170', accent: '#D96C52', pos: '#7FC77A', neg: '#F08070', warn: '#E0B060', narrative: '#8F8170' },
  },
  lacivert: {
    id: 'lacivert',
    label: 'Lacivert',
    fontNote: 'Space Grotesk + JetBrains',
    fonts: {
      title: "'Space Grotesk', -apple-system, sans-serif",
      body: "'Space Grotesk', -apple-system, sans-serif",
      mono: "'JetBrains Mono', ui-monospace, Menlo, monospace",
    },
    light: { bg: '#F2F4F8', surface: '#FFFFFF', sunken: '#E5E9F1', hairline: 'rgba(20,30,60,0.10)', ink1: '#101A30', ink2: '#48546E', ink3: '#8B94A9', accent: '#3B66D4', pos: '#1E7E5A', neg: '#C33E4B', warn: '#A06B0A', narrative: '#828BA0' },
    dark: { bg: '#080B12', surface: '#11151F', sunken: '#04060A', hairline: 'rgba(200,215,255,0.10)', ink1: '#EFF3FF', ink2: '#B4BDD2', ink3: '#7A8299', accent: '#7FA4FF', pos: '#4ADE93', neg: '#FF7080', warn: '#E8B44C', narrative: '#7A8299' },
  },
  bahce: {
    id: 'bahce',
    label: 'Bahçe',
    fontNote: 'Bricolage + Red Hat Mono',
    fonts: {
      title: "'Bricolage Grotesque', -apple-system, sans-serif",
      body: "'Hanken Grotesk', -apple-system, sans-serif",
      mono: "'Red Hat Mono', ui-monospace, Menlo, monospace",
    },
    light: { bg: '#F1F6EF', surface: '#FFFFFF', sunken: '#E2ECDE', hairline: 'rgba(15,40,20,0.10)', ink1: '#122417', ink2: '#3F5C48', ink3: '#84997F', accent: '#3E7C4F', pos: '#2E7C46', neg: '#BC4430', warn: '#997710', narrative: '#7F9280' },
    dark: { bg: '#0A0F0A', surface: '#131A13', sunken: '#050805', hairline: 'rgba(210,240,215,0.10)', ink1: '#EBF5EC', ink2: '#B5C9B8', ink3: '#748A77', accent: '#6DBB7F', pos: '#5FD489', neg: '#F07A62', warn: '#DDB050', narrative: '#748A77' },
  },
  kehribar: {
    id: 'kehribar',
    label: 'Kehribar',
    fontNote: 'Sora + Spline Mono',
    fonts: {
      title: "'Sora', -apple-system, sans-serif",
      body: "'Sora', -apple-system, sans-serif",
      mono: "'Spline Sans Mono', ui-monospace, Menlo, monospace",
    },
    light: { bg: '#FAF5EC', surface: '#FFFDF8', sunken: '#F0E7D4', hairline: 'rgba(60,40,5,0.11)', ink1: '#241A05', ink2: '#635230', ink3: '#A08F68', accent: '#B87F1E', pos: '#4C7C34', neg: '#BE4128', warn: '#A06A08', narrative: '#93835F' },
    dark: { bg: '#100C05', surface: '#1A150B', sunken: '#080604', hairline: 'rgba(255,235,190,0.10)', ink1: '#FCF2DC', ink2: '#CBBA94', ink3: '#8F8163', accent: '#E8B45A', pos: '#8ACB6E', neg: '#F27F62', warn: '#E5B252', narrative: '#8F8163' },
  },
  gul: {
    id: 'gul',
    label: 'Gül',
    fontNote: 'Gantari + Space Mono',
    fonts: {
      title: "'Gantari', -apple-system, sans-serif",
      body: "'Gantari', -apple-system, sans-serif",
      mono: "'Space Mono', ui-monospace, Menlo, monospace",
    },
    light: { bg: '#FAF2F4', surface: '#FFFDFD', sunken: '#F1E2E7', hairline: 'rgba(60,15,30,0.10)', ink1: '#2A0E18', ink2: '#6C4553', ink3: '#A98793', accent: '#C25B7C', pos: '#2F7C57', neg: '#BE3A3A', warn: '#9C6C10', narrative: '#9C8189' },
    dark: { bg: '#120A0E', surface: '#1C1216', sunken: '#090507', hairline: 'rgba(255,215,230,0.10)', ink1: '#FBEDF2', ink2: '#D2B4BF', ink3: '#8F757E', accent: '#E4849F', pos: '#5FD494', neg: '#FF7A70', warn: '#E2AF54', narrative: '#8F757E' },
  },
  elektrik: {
    id: 'elektrik',
    label: 'Elektrik',
    fontNote: 'Archivo + Fragment Mono',
    fonts: {
      title: "'Archivo', -apple-system, sans-serif",
      body: "'Archivo', -apple-system, sans-serif",
      mono: "'Fragment Mono', ui-monospace, Menlo, monospace",
    },
    light: { bg: '#F3F4F1', surface: '#FFFFFF', sunken: '#E5E7E0', hairline: 'rgba(25,30,15,0.11)', ink1: '#171A12', ink2: '#4E543F', ink3: '#8B9278', accent: '#5F8F12', pos: '#3E7C2E', neg: '#C2452B', warn: '#98700C', narrative: '#868D74' },
    dark: { bg: '#0A0C08', surface: '#13160F', sunken: '#050604', hairline: 'rgba(230,255,190,0.10)', ink1: '#F1F7E4', ink2: '#C0C9AB', ink3: '#7D8569', accent: '#9BE334', pos: '#7ADE5A', neg: '#F07456', warn: '#E0C24E', narrative: '#7D8569' },
  },
  deniz: {
    id: 'deniz',
    label: 'Deniz',
    fontNote: 'Hanken Grotesk + DM Mono',
    fonts: {
      title: "'Hanken Grotesk', -apple-system, sans-serif",
      body: "'Hanken Grotesk', -apple-system, sans-serif",
      mono: "'DM Mono', ui-monospace, Menlo, monospace",
    },
    // ink3 darkened from the prototype's #7E9C9C, which lands at 2.95:1 on the
    // white surface — two steps down clears the 3:1 floor for meta text.
    light: { bg: '#EFF6F6', surface: '#FFFFFF', sunken: '#DEEBEB', hairline: 'rgba(10,45,45,0.10)', ink1: '#0C2626', ink2: '#3E5F5F', ink3: '#7C9A9A', accent: '#1E8E9E', pos: '#1E8060', neg: '#C0453C', warn: '#9A6E0C', narrative: '#7A9494' },
    dark: { bg: '#06100F', surface: '#0F1A19', sunken: '#030808', hairline: 'rgba(200,245,240,0.10)', ink1: '#E8F7F5', ink2: '#AECCC8', ink3: '#6E8B88', accent: '#4FC6D4', pos: '#4ADEA0', neg: '#F5766A', warn: '#E0B455', narrative: '#6E8B88' },
  },
  contra: {
    id: 'contra',
    label: 'Contra',
    fontNote: 'Bricolage + Albert + Plex Mono',
    fonts: {
      title: "'Bricolage Grotesque', -apple-system, sans-serif",
      body: "'Albert Sans', -apple-system, sans-serif",
      mono: "'IBM Plex Mono', ui-monospace, Menlo, monospace",
    },
    light: { bg: '#F7F7F4', surface: '#FFFFFF', sunken: '#F0F0EC', hairline: 'rgba(24,25,31,0.18)', ink1: '#18191F', ink2: '#595C66', ink3: '#8D919D', accent: '#267C70', bar: '#3D9D8C', pos: '#157762', neg: '#C74C4A', warn: '#9A7100', narrative: '#737782' },
    dark: { bg: '#17181D', surface: '#23252C', sunken: '#1D1F25', hairline: 'rgba(244,243,238,0.18)', ink1: '#F4F3EE', ink2: '#B0B1B6', ink3: '#7E838E', accent: '#3FA88E', bar: '#72F2CE', pos: '#72E0BD', neg: '#FF9C9A', warn: '#FFD45B', narrative: '#8E929B' },
    amoled: { bg: '#000000', surface: '#0D0E10', sunken: '#090A0C', hairline: 'rgba(245,246,238,0.16)', ink1: '#F5F6EE', ink2: '#A5AAA4', ink3: '#5F655F', accent: '#6B8D0D', bar: '#B8FF31', pos: '#B8FF31', neg: '#FF6B6B', warn: '#FFE45C', narrative: '#7A8078' },
  },
};

export interface FontPairingDefinition {
  id: string;
  number: number;
  label: string;
  note: string;
  fonts: {
    title: string;
    body: string;
    mono: string;
  };
}

/** Approved font options from the mobile review; kept independent of color themes. */
export const FONT_PAIRINGS: Record<string, FontPairingDefinition> = {
  'geist-signal': {
    id: 'geist-signal',
    number: 1,
    label: 'Geist Signal',
    note: 'Neutral, compact, current baseline',
    fonts: {
      title: "'Geist', -apple-system, BlinkMacSystemFont, sans-serif",
      body: "'Geist', -apple-system, BlinkMacSystemFont, sans-serif",
      mono: "'Geist Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
    },
  },
  'newsreader-albert': {
    id: 'newsreader-albert',
    number: 3,
    label: 'Editorial Ledger',
    note: 'Newsreader lead, Albert Sans interface',
    fonts: {
      title: "'Newsreader', Georgia, 'Times New Roman', serif",
      body: "'Albert Sans', -apple-system, BlinkMacSystemFont, sans-serif",
      mono: "'IBM Plex Mono', ui-monospace, Menlo, monospace",
    },
  },
  'archivo-fragment': {
    id: 'archivo-fragment',
    number: 7,
    label: 'Confident Utility',
    note: 'Archivo structure, Fragment Mono detail',
    fonts: {
      title: "'Archivo', -apple-system, BlinkMacSystemFont, sans-serif",
      body: "'Archivo', -apple-system, BlinkMacSystemFont, sans-serif",
      mono: "'Fragment Mono', ui-monospace, Menlo, monospace",
    },
  },
  'news-space': {
    id: 'news-space',
    number: 9,
    label: 'Magazine + App',
    note: 'Newsreader narrative, Space Grotesk interface',
    fonts: {
      title: "'Newsreader', Georgia, 'Times New Roman', serif",
      body: "'Space Grotesk', -apple-system, BlinkMacSystemFont, sans-serif",
      mono: "'DM Mono', ui-monospace, Menlo, monospace",
    },
  },
  'space-albert': {
    id: 'space-albert',
    number: 10,
    label: 'Modern Balance',
    note: 'Space Grotesk display, Albert Sans body',
    fonts: {
      title: "'Space Grotesk', -apple-system, BlinkMacSystemFont, sans-serif",
      body: "'Albert Sans', -apple-system, BlinkMacSystemFont, sans-serif",
      mono: "'JetBrains Mono', ui-monospace, Menlo, monospace",
    },
  },
};

export const FONT_PAIRING_IDS = ['geist-signal', 'newsreader-albert', 'archivo-fragment', 'news-space', 'space-albert'] as const;
export type FontPairingId = (typeof FONT_PAIRING_IDS)[number];
export const DEFAULT_FONT_PAIRING_ID: FontPairingId = 'geist-signal';

export const resolveFontPairing = (storedFontPairing: string | null | undefined): FontPairingId => (
  storedFontPairing && (FONT_PAIRING_IDS as readonly string[]).includes(storedFontPairing)
    ? storedFontPairing as FontPairingId
    : DEFAULT_FONT_PAIRING_ID
);

/** Display order in every picker. */
export const THEME_IDS = ['kagit', 'murekkep', 'lacivert', 'bahce', 'kehribar', 'gul', 'elektrik', 'deniz', 'contra'] as const;

export type ThemeId = (typeof THEME_IDS)[number];

export const DEFAULT_THEME_ID: ThemeId = 'kagit';

const isThemeMode = (value: string | null | undefined): value is ThemeMode => (
  value === 'light' || value === 'dark' || value === 'amoled'
);

const normalizeThemeMode = (themeId: ThemeId, mode: ThemeMode): ThemeMode => (
  mode === 'amoled' && !THEMES[themeId].amoled ? 'dark' : mode
);

/**
 * Themes that existed before the redesign, mapped to their closest replacement
 * so a saved preference never resolves to nothing. The second element is the
 * mode the old theme implied (all pre-redesign themes were one or the other).
 */
export const LEGACY_THEME_MAP: Record<string, [ThemeId, ThemeMode]> = {
  paper: ['kagit', 'light'],
  ink: ['kagit', 'dark'],
  glacier: ['deniz', 'light'],
  light: ['deniz', 'light'],
  blue: ['lacivert', 'light'],
  turquoise: ['deniz', 'light'],
  navy: ['lacivert', 'dark'],
  forest: ['bahce', 'light'],
  green: ['bahce', 'light'],
  orman: ['bahce', 'light'],
  safran: ['kehribar', 'light'],
  orange: ['kehribar', 'light'],
  altin: ['kehribar', 'light'],
  yellow: ['kehribar', 'light'],
  amber: ['kehribar', 'dark'],
  dusk: ['kehribar', 'dark'],
  kizil: ['murekkep', 'dark'],
  bordo: ['murekkep', 'light'],
  red: ['murekkep', 'light'],
  roseNight: ['gul', 'dark'],
  midnightRose: ['gul', 'dark'],
  nebula: ['gul', 'dark'],
  dark: ['gul', 'dark'],
  sakura: ['gul', 'light'],
  serenity: ['deniz', 'light'],
  lavanta: ['gul', 'light'],
  mor: ['gul', 'dark'],
  cam: ['lacivert', 'dark'],
  void: ['elektrik', 'dark'],
};

/**
 * Resolves any stored value — a current id, a pre-redesign id, or junk — to a
 * usable theme and mode. `storedMode` wins for current ids; legacy ids carry
 * their own implied mode.
 */
export const resolveTheme = (
  storedTheme: string | null | undefined,
  storedMode: string | null | undefined,
  prefersDark = false
): { themeId: ThemeId; mode: ThemeMode } => {
  const mode: ThemeMode = isThemeMode(storedMode)
    ? storedMode
    : prefersDark ? 'dark' : 'light';

  if (storedTheme && (THEME_IDS as readonly string[]).includes(storedTheme)) {
    const themeId = storedTheme as ThemeId;
    return { themeId, mode: normalizeThemeMode(themeId, mode) };
  }
  if (storedTheme && LEGACY_THEME_MAP[storedTheme]) {
    const [themeId, legacyMode] = LEGACY_THEME_MAP[storedTheme];
    // A legacy id implies its own mode unless the user has since set one.
    return { themeId, mode: normalizeThemeMode(themeId, isThemeMode(storedMode) ? mode : legacyMode) };
  }
  return { themeId: DEFAULT_THEME_ID, mode: normalizeThemeMode(DEFAULT_THEME_ID, mode) };
};

export const getPalette = (themeId: string, mode: ThemeMode): ThemePalette => {
  const theme = THEMES[themeId] || THEMES[DEFAULT_THEME_ID];
  return mode === 'amoled' && theme.amoled ? theme.amoled : mode !== 'light' ? theme.dark : theme.light;
};

const hexToRgb = (hex: string): string => {
  const match = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex.trim());
  if (!match) return '23, 107, 91';
  return `${parseInt(match[1], 16)}, ${parseInt(match[2], 16)}, ${parseInt(match[3], 16)}`;
};

/**
 * Writes the palette to the document root as inline custom properties. Inline
 * styles beat the stylesheet defaults in index.css, so this is what actually
 * drives every `--ledger-*` consumer at runtime.
 */
export const applyTheme = (themeId: string, mode: ThemeMode, fontPairingId: string = DEFAULT_FONT_PAIRING_ID): void => {
  const theme = THEMES[themeId] || THEMES[DEFAULT_THEME_ID];
  const fontPairing = FONT_PAIRINGS[fontPairingId] || FONT_PAIRINGS[DEFAULT_FONT_PAIRING_ID];
  const palette = mode === 'amoled' && theme.amoled ? theme.amoled : mode !== 'light' ? theme.dark : theme.light;
  const root = document.documentElement;
  const isDark = mode !== 'light';

  root.classList.toggle('dark', isDark);
  root.setAttribute('data-theme', isDark ? 'dark' : 'light');
  root.setAttribute('data-theme-mode', mode);
  root.setAttribute('data-accent', theme.id);
  root.setAttribute('data-font-pairing', fontPairing.id);
  root.style.colorScheme = isDark ? 'dark' : 'light';

  const set = (name: string, value: string) => root.style.setProperty(name, value);

  // Ledger surface tokens
  set('--ledger-bg', palette.bg);
  set('--ledger-surface', palette.surface);
  set('--ledger-sunken', palette.sunken);
  set('--ledger-hairline', palette.hairline);
  set('--ledger-ink-1', palette.ink1);
  set('--ledger-ink-2', palette.ink2);
  set('--ledger-ink-3', palette.ink3);
  set('--ledger-ink-inverse', palette.bg);
  set('--ledger-pos', palette.pos);
  set('--ledger-neg', palette.neg);
  set('--ledger-warn', palette.warn);
  set('--ink-narrative', palette.narrative);

  // Legacy aliases still referenced by older components
  set('--ledger-ink', palette.ink1);
  set('--ledger-ink2', palette.ink2);
  set('--ledger-ink3', palette.ink3);
  set('--ledger-ink4', palette.ink3);
  set('--ledger-bar', palette.bar ?? palette.accent);

  // Accent + generic theme tokens
  set('--theme-accent', palette.accent);
  set('--theme-accent-strong', palette.bar ?? palette.accent);
  set('--chart-current', palette.bar ?? palette.accent);
  set('--theme-accent-rgb', hexToRgb(palette.accent));
  set('--theme-bg', palette.bg);
  set('--theme-surface', palette.surface);
  set('--theme-text-primary', palette.ink1);
  set('--theme-text-secondary', palette.ink2);
  set('--theme-gradient', `linear-gradient(135deg, ${palette.bg}, ${palette.sunken})`);
  set('--theme-hero-gradient', `linear-gradient(135deg, ${palette.ink1} 0%, ${palette.accent} 58%, ${palette.surface} 100%)`);
  set('--theme-blob-1', palette.sunken);
  set('--theme-blob-2', palette.accent);
  set('--theme-blob-3', palette.surface);

  // Font trio — selected independently from the palette family.
  set('--font-title', fontPairing.fonts.title);
  set('--font-body', fontPairing.fonts.body);
  set('--font-financial', fontPairing.fonts.mono);
  set('--ledger-font-mono', fontPairing.fonts.mono);

  const themeColorMeta = document.getElementById('theme-color-meta');
  const colorSchemeMeta = document.getElementById('color-scheme-meta');
  if (themeColorMeta) themeColorMeta.setAttribute('content', palette.bg);
  if (colorSchemeMeta) colorSchemeMeta.setAttribute('content', isDark ? 'dark' : 'light');
};
