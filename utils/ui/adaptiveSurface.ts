export type AdaptiveTone =
  | 'blue'
  | 'orange'
  | 'purple'
  | 'green'
  | 'teal'
  | 'red'
  | 'neutral';

export type AdaptiveSurfaceStrength = 'soft' | 'solid';

const softSurfaceClasses: Record<AdaptiveTone, string> = {
  blue: 'bg-blue-100/85 text-blue-700 border border-blue-300/60 dark:bg-blue-500/20 dark:text-blue-200 dark:border-blue-400/35',
  orange: 'bg-orange-100/90 text-orange-700 border border-orange-300/60 dark:bg-orange-500/20 dark:text-orange-200 dark:border-orange-400/35',
  purple: 'bg-purple-100/85 text-purple-700 border border-purple-300/60 dark:bg-purple-500/20 dark:text-purple-200 dark:border-purple-400/35',
  green: 'bg-emerald-100/85 text-emerald-700 border border-emerald-300/60 dark:bg-emerald-500/20 dark:text-emerald-200 dark:border-emerald-400/35',
  teal: 'bg-teal-100/85 text-teal-700 border border-teal-300/60 dark:bg-teal-500/20 dark:text-teal-200 dark:border-teal-400/35',
  red: 'bg-red-100/85 text-red-700 border border-red-300/60 dark:bg-red-500/20 dark:text-red-200 dark:border-red-400/35',
  neutral: 'bg-slate-100/90 text-slate-700 border border-slate-300/60 dark:bg-slate-500/20 dark:text-slate-200 dark:border-slate-400/35',
};

const solidSurfaceClasses: Record<AdaptiveTone, string> = {
  blue: 'bg-blue-600 text-white border border-blue-500/55 dark:bg-blue-500 dark:border-blue-400/40',
  orange: 'bg-orange-600 text-white border border-orange-500/55 dark:bg-orange-500 dark:border-orange-400/40',
  purple: 'bg-purple-600 text-white border border-purple-500/55 dark:bg-purple-500 dark:border-purple-400/40',
  green: 'bg-emerald-600 text-white border border-emerald-500/55 dark:bg-emerald-500 dark:border-emerald-400/40',
  teal: 'bg-teal-600 text-white border border-teal-500/55 dark:bg-teal-500 dark:border-teal-400/40',
  red: 'bg-red-600 text-white border border-red-500/55 dark:bg-red-500 dark:border-red-400/40',
  neutral: 'bg-slate-600 text-white border border-slate-500/55 dark:bg-slate-500 dark:border-slate-400/40',
};

const softMutedTextClasses: Record<AdaptiveTone, string> = {
  blue: 'text-blue-600/80 dark:text-blue-200/80',
  orange: 'text-orange-600/80 dark:text-orange-200/80',
  purple: 'text-purple-600/80 dark:text-purple-200/80',
  green: 'text-emerald-600/80 dark:text-emerald-200/80',
  teal: 'text-teal-600/80 dark:text-teal-200/80',
  red: 'text-red-600/80 dark:text-red-200/80',
  neutral: 'text-slate-600/80 dark:text-slate-200/80',
};

const solidMutedTextClasses: Record<AdaptiveTone, string> = {
  blue: 'text-white/80',
  orange: 'text-white/80',
  purple: 'text-white/80',
  green: 'text-white/80',
  teal: 'text-white/80',
  red: 'text-white/80',
  neutral: 'text-white/80',
};

export function getAdaptiveSurfaceClasses(
  tone: AdaptiveTone,
  strength: AdaptiveSurfaceStrength = 'soft'
): string {
  return strength === 'soft' ? softSurfaceClasses[tone] : solidSurfaceClasses[tone];
}

export function getAdaptiveMutedTextClasses(
  tone: AdaptiveTone,
  strength: AdaptiveSurfaceStrength = 'soft'
): string {
  return strength === 'soft' ? softMutedTextClasses[tone] : solidMutedTextClasses[tone];
}

interface RgbColor {
  r: number;
  g: number;
  b: number;
}

function parseHexColor(color: string): RgbColor | null {
  const hex = color.trim().replace('#', '');
  if (!/^[\da-fA-F]{3}$|^[\da-fA-F]{6}$/.test(hex)) return null;
  const normalized = hex.length === 3
    ? hex.split('').map(ch => `${ch}${ch}`).join('')
    : hex;
  return {
    r: Number.parseInt(normalized.slice(0, 2), 16),
    g: Number.parseInt(normalized.slice(2, 4), 16),
    b: Number.parseInt(normalized.slice(4, 6), 16),
  };
}

function parseRgbColor(color: string): RgbColor | null {
  const match = color.match(/^rgba?\((\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (!match) return null;
  return {
    r: Number.parseInt(match[1], 10),
    g: Number.parseInt(match[2], 10),
    b: Number.parseInt(match[3], 10),
  };
}

function toRelativeLuminance(value: number): number {
  const channel = value / 255;
  return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}

function getLuminance({ r, g, b }: RgbColor): number {
  return 0.2126 * toRelativeLuminance(r)
    + 0.7152 * toRelativeLuminance(g)
    + 0.0722 * toRelativeLuminance(b);
}

export function getAdaptiveTextColorForBackground(
  background: string,
  lightText = '#FFFFFF',
  darkText = '#0B0D12',
): string {
  const rgb = parseHexColor(background) ?? parseRgbColor(background);
  if (!rgb) return darkText;
  return getLuminance(rgb) > 0.46 ? darkText : lightText;
}
