/**
 * HarcamaTakip 3 theme system: a *style* (typography and shape) combined with
 * a *palette* (color). Seven styles × eleven palettes, chosen independently.
 *
 * Each palette is one complete look, so there is no separate light/dark
 * switch: Antrasit, Gece and Orman are the dark palettes.
 *
 * Styles only change fonts here; their shapes live in
 * components/report/v2/styles-v3.css, keyed off `data-style` on <html>.
 *
 * `public/theme-init.js` mirrors this data so the first paint matches. Any
 * change to STYLES, PALETTES or the CSS variables written by `applyTheme`
 * must be mirrored there too.
 */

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
  /** Second accent for highlights, stars and the second data series. */
  accent2: string;
  /** Text and icons placed on the accent. */
  onAccent: string;
  pos: string;
  neg: string;
  warn: string;
  dark: boolean;
}

export const PALETTE_IDS = ['kul', 'grafit', 'petrol', 'murdum', 'pudra', 'antrasit', 'kobalt', 'erik', 'gece', 'mercan', 'orman'] as const;
export type PaletteId = (typeof PALETTE_IDS)[number];

export interface PaletteDefinition {
  id: PaletteId;
  label: string;
  colors: ThemePalette;
}

export const PALETTES: Record<PaletteId, PaletteDefinition> = {
  kul: {
    id: 'kul',
    label: 'Kül',
    colors: { bg: '#E9EBEE', surface: '#F8F9FA', sunken: '#DEE1E6', hairline: '#CDD1D8', ink1: '#1A1E26', ink2: '#454C59', ink3: '#5C6370', accent: '#2C4A9E', accent2: '#B97F24', onAccent: '#FFFFFF', pos: '#17704F', neg: '#B3263A', warn: '#8A5A05', dark: false },
  },
  grafit: {
    id: 'grafit',
    label: 'Grafit',
    colors: { bg: '#E5E4E2', surface: '#F6F5F3', sunken: '#DAD9D6', hairline: '#C8C6C2', ink1: '#1B1C1E', ink2: '#44464A', ink3: '#5C5E62', accent: '#222428', accent2: '#D2601F', onAccent: '#F6F5F3', pos: '#196A48', neg: '#A5123F', warn: '#855505', dark: false },
  },
  petrol: {
    id: 'petrol',
    label: 'Petrol',
    colors: { bg: '#E6EAEA', surface: '#F7F9F9', sunken: '#DAE0E0', hairline: '#C7D0D0', ink1: '#14211F', ink2: '#3E4F4E', ink3: '#556665', accent: '#0D5560', accent2: '#B38219', onAccent: '#FFFFFF', pos: '#35701F', neg: '#B02A37', warn: '#855505', dark: false },
  },
  murdum: {
    id: 'murdum',
    label: 'Mürdüm',
    colors: { bg: '#EAE8EB', surface: '#F9F8FA', sunken: '#DFDBE2', hairline: '#CEC9D2', ink1: '#1F1725', ink2: '#4B4152', ink3: '#62586A', accent: '#4B2A63', accent2: '#BE6F82', onAccent: '#FFFFFF', pos: '#166C4C', neg: '#B3261E', warn: '#855505', dark: false },
  },
  pudra: {
    id: 'pudra',
    label: 'Pudra',
    colors: { bg: '#EFEEF3', surface: '#FBFAFC', sunken: '#E4E2EC', hairline: '#D6D3E0', ink1: '#23222F', ink2: '#4C4A5C', ink3: '#615F72', accent: '#5A55A0', accent2: '#CC7A5E', onAccent: '#FFFFFF', pos: '#1E7156', neg: '#B02A4A', warn: '#85580F', dark: false },
  },
  antrasit: {
    id: 'antrasit',
    label: 'Antrasit',
    colors: { bg: '#17181B', surface: '#212226', sunken: '#2B2D32', hairline: '#393B41', ink1: '#ECEDEF', ink2: '#BDBFC5', ink3: '#979AA2', accent: '#9DB7EA', accent2: '#E3B566', onAccent: '#14161B', pos: '#6FCF9F', neg: '#F58A94', warn: '#E3B566', dark: true },
  },
  kobalt: {
    id: 'kobalt',
    label: 'Kobalt',
    colors: { bg: '#F3F5FA', surface: '#FFFFFF', sunken: '#E6EBF7', hairline: '#D3DAEA', ink1: '#0D1430', ink2: '#4A5475', ink3: '#6B7594', accent: '#2340F5', accent2: '#FFB21E', onAccent: '#FFFFFF', pos: '#0E8F62', neg: '#D9304A', warn: '#A86A08', dark: false },
  },
  erik: {
    id: 'erik',
    label: 'Erik',
    colors: { bg: '#F6EFF8', surface: '#FFFFFF', sunken: '#EBDCF1', hairline: '#DCC9E4', ink1: '#290A37', ink2: '#5E4669', ink3: '#7B6486', accent: '#7A1FB8', accent2: '#FF6B4A', onAccent: '#FFFFFF', pos: '#12805B', neg: '#CF2B53', warn: '#A8650A', dark: false },
  },
  gece: {
    id: 'gece',
    label: 'Gece',
    colors: { bg: '#0B1022', surface: '#121A35', sunken: '#1B2549', hairline: '#263160', ink1: '#E8ECFF', ink2: '#B3BBDD', ink3: '#8D97C0', accent: '#8EA6FF', accent2: '#FFC857', onAccent: '#0B1022', pos: '#5EE0A8', neg: '#FF7D8C', warn: '#FFC857', dark: true },
  },
  mercan: {
    id: 'mercan',
    label: 'Mercan',
    colors: { bg: '#FFF0EC', surface: '#FFFFFF', sunken: '#FFDFD7', hairline: '#F2CBC2', ink1: '#3A0B12', ink2: '#6E3C44', ink3: '#8C5860', accent: '#E3324B', accent2: '#136F63', onAccent: '#FFFFFF', pos: '#136F63', neg: '#7D1150', warn: '#A8650A', dark: false },
  },
  orman: {
    id: 'orman',
    label: 'Orman',
    colors: { bg: '#0E1C17', surface: '#152821', sunken: '#1D392E', hairline: '#28473A', ink1: '#EAF3EC', ink2: '#BCD1C3', ink3: '#93AE9F', accent: '#FF9E7A', accent2: '#D8E36B', onAccent: '#2A0E04', pos: '#72D6A3', neg: '#FF6FB0', warn: '#D8E36B', dark: true },
  },
};

export const STYLE_IDS = ['defter', 'pano', 'yumusak', 'terminal', 'dergi', 'bento', 'kokpit', 'cam'] as const;
export type StyleId = (typeof STYLE_IDS)[number];

export interface FontSample {
  label: string;
  fontFamily: string;
  fontStretch?: string;
  fontWeight?: number;
}

export interface StyleDefinition {
  id: StyleId;
  label: string;
  /** Font families shown in their own faces in the picker. */
  fontSamples: FontSample[];
  fonts: {
    title: string;
    body: string;
    mono: string;
  };
  /** Palette the style was designed around; suggested in the picker. */
  suggestedPalette: PaletteId;
}

const SANS_FALLBACK = "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
const MONO_FALLBACK = 'ui-monospace, SFMono-Regular, Menlo, monospace';

export const STYLES: Record<StyleId, StyleDefinition> = {
  defter: {
    id: 'defter',
    label: 'Defter',
    fontSamples: [{ label: 'IBM Plex Sans', fontFamily: `'IBM Plex Sans', ${SANS_FALLBACK}` }, { label: 'IBM Plex Mono', fontFamily: `'IBM Plex Mono', ${MONO_FALLBACK}` }],
    fonts: { title: `'IBM Plex Sans', ${SANS_FALLBACK}`, body: `'IBM Plex Sans', ${SANS_FALLBACK}`, mono: `'IBM Plex Mono', ${MONO_FALLBACK}` },
    suggestedPalette: 'kul',
  },
  pano: {
    id: 'pano',
    label: 'Pano',
    fontSamples: [{ label: 'Archivo Expanded', fontFamily: `'Archivo', ${SANS_FALLBACK}`, fontStretch: '125%', fontWeight: 800 }, { label: 'Archivo', fontFamily: `'Archivo', ${SANS_FALLBACK}` }],
    fonts: { title: `'Archivo', ${SANS_FALLBACK}`, body: `'Archivo', ${SANS_FALLBACK}`, mono: `'Archivo', ${SANS_FALLBACK}` },
    suggestedPalette: 'grafit',
  },
  yumusak: {
    id: 'yumusak',
    label: 'Yumuşak',
    fontSamples: [{ label: 'Allo', fontFamily: `'Allo', ${SANS_FALLBACK}` }],
    fonts: { title: `'Allo', ${SANS_FALLBACK}`, body: `'Allo', ${SANS_FALLBACK}`, mono: `'Allo', ${SANS_FALLBACK}` },
    suggestedPalette: 'erik',
  },
  terminal: {
    id: 'terminal',
    label: 'Terminal',
    fontSamples: [{ label: 'Space Mono', fontFamily: `'Space Mono', ${MONO_FALLBACK}` }, { label: 'Chivo', fontFamily: `'Chivo', ${SANS_FALLBACK}` }],
    fonts: { title: `'Space Mono', ${MONO_FALLBACK}`, body: `'Chivo', ${SANS_FALLBACK}`, mono: `'Space Mono', ${MONO_FALLBACK}` },
    suggestedPalette: 'gece',
  },
  dergi: {
    id: 'dergi',
    label: 'Dergi',
    fontSamples: [{ label: 'Bricolage Grotesque', fontFamily: `'Bricolage Grotesque', ${SANS_FALLBACK}`, fontWeight: 600 }, { label: 'Instrument Sans', fontFamily: `'Instrument Sans', ${SANS_FALLBACK}` }],
    fonts: { title: `'Bricolage Grotesque', ${SANS_FALLBACK}`, body: `'Instrument Sans', ${SANS_FALLBACK}`, mono: `'Bricolage Grotesque', ${SANS_FALLBACK}` },
    suggestedPalette: 'mercan',
  },
  bento: {
    id: 'bento',
    label: 'Bento',
    fontSamples: [{ label: 'Unbounded', fontFamily: `'Unbounded', ${SANS_FALLBACK}` }, { label: 'Onest', fontFamily: `'Onest', ${SANS_FALLBACK}` }],
    fonts: { title: `'Unbounded', ${SANS_FALLBACK}`, body: `'Onest', ${SANS_FALLBACK}`, mono: `'Unbounded', ${SANS_FALLBACK}` },
    suggestedPalette: 'orman',
  },
  kokpit: {
    id: 'kokpit',
    label: 'Kokpit',
    fontSamples: [{ label: 'Schibsted Grotesk', fontFamily: `'Schibsted Grotesk', ${SANS_FALLBACK}` }, { label: 'JetBrains Mono', fontFamily: `'JetBrains Mono', ${MONO_FALLBACK}` }],
    fonts: { title: `'Schibsted Grotesk', ${SANS_FALLBACK}`, body: `'Schibsted Grotesk', ${SANS_FALLBACK}`, mono: `'JetBrains Mono', ${MONO_FALLBACK}` },
    suggestedPalette: 'kul',
  },
  cam: {
    id: 'cam',
    label: 'Cam',
    fontSamples: [{ label: 'Sistem (SF Pro)', fontFamily: SANS_FALLBACK, fontWeight: 600 }],
    fonts: { title: SANS_FALLBACK, body: SANS_FALLBACK, mono: SANS_FALLBACK },
    suggestedPalette: 'kobalt',
  },
};

export const DEFAULT_STYLE_ID: StyleId = 'defter';
export const DEFAULT_PALETTE_ID: PaletteId = 'kul';

/** localStorage keys. New keys, so HarcamaTakip 2 preferences start fresh on the default. */
export const STYLE_STORAGE_KEY = 'ht3-style';
export const PALETTE_STORAGE_KEY = 'ht3-palette';

export const resolveStyle = (stored: string | null | undefined): StyleId => (
  stored && (STYLE_IDS as readonly string[]).includes(stored) ? stored as StyleId : DEFAULT_STYLE_ID
);

export const resolvePalette = (stored: string | null | undefined): PaletteId => (
  stored && (PALETTE_IDS as readonly string[]).includes(stored) ? stored as PaletteId : DEFAULT_PALETTE_ID
);

const hexToRgb = (hex: string): string => {
  const match = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex.trim());
  if (!match) return '35, 64, 245';
  return `${parseInt(match[1], 16)}, ${parseInt(match[2], 16)}, ${parseInt(match[3], 16)}`;
};

/**
 * Writes the palette and fonts to the document root as inline custom
 * properties. Inline styles beat the stylesheet defaults in index.css, so this
 * is what actually drives every `--ledger-*` consumer at runtime.
 */
export const applyTheme = (styleId: StyleId, paletteId: PaletteId): void => {
  const style = STYLES[styleId] || STYLES[DEFAULT_STYLE_ID];
  const palette = (PALETTES[paletteId] || PALETTES[DEFAULT_PALETTE_ID]).colors;
  const root = document.documentElement;
  const isDark = palette.dark;

  root.classList.toggle('dark', isDark);
  root.setAttribute('data-theme', isDark ? 'dark' : 'light');
  root.setAttribute('data-style', style.id);
  root.setAttribute('data-palette', paletteId);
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
  set('--ink-narrative', palette.ink3);

  // Legacy aliases still referenced by older components
  set('--ledger-ink', palette.ink1);
  set('--ledger-ink2', palette.ink2);
  set('--ledger-ink3', palette.ink3);
  set('--ledger-ink4', palette.ink3);
  set('--ledger-bar', palette.accent);

  // Accent + generic theme tokens
  set('--theme-accent', palette.accent);
  set('--theme-accent-2', palette.accent2);
  set('--theme-on-accent', palette.onAccent);
  set('--theme-accent-strong', palette.accent);
  set('--chart-current', palette.accent);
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

  set('--font-title', style.fonts.title);
  set('--font-body', style.fonts.body);
  set('--font-financial', style.fonts.mono);
  set('--ledger-font-mono', style.fonts.mono);

  const themeColorMeta = document.getElementById('theme-color-meta');
  const colorSchemeMeta = document.getElementById('color-scheme-meta');
  if (themeColorMeta) themeColorMeta.setAttribute('content', palette.bg);
  if (colorSchemeMeta) colorSchemeMeta.setAttribute('content', isDark ? 'dark' : 'light');
};
