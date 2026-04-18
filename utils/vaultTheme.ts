/**
 * Vault Theme — Reference Design (NOT implemented)
 *
 * Revolut-inspired: dark-first, card-forward, modular rounded cards,
 * bold monospaced numbers, floating pill nav, accent-tinted category tiles.
 *
 * This file documents the Vault design system for future consideration.
 * The active design is the Ledger theme (see CSS variables: --ledger-*).
 *
 * Color palette source: HarcamaTakip Redesign.html — Variant B
 */

export const VAULT_LIGHT = {
  bg:        '#F3F3F5',
  surface:   '#FFFFFF',
  sunken:    '#E9E9EC',
  elevated:  '#FAFAFB',
  hairline:  'rgba(0,0,0,0.06)',
  ink:       '#0B0B0E',
  ink2:      '#3C3C43',
  ink3:      '#707077',
  ink4:      '#A3A3A8',
  pos:       '#00875F',
  neg:       '#D04437',
  warn:      '#C08A1F',
} as const;

export const VAULT_DARK = {
  bg:        '#000000',
  surface:   '#151518',
  sunken:    '#0B0B0D',
  elevated:  '#1E1E22',
  hairline:  'rgba(255,255,255,0.07)',
  ink:       '#FFFFFF',
  ink2:      '#E2E2E6',
  ink3:      '#9A9AA0',
  ink4:      '#5A5A60',
  pos:       '#42E08E',
  neg:       '#FF6B5E',
  warn:      '#FFB547',
} as const;

/** Vault accent color options */
export const VAULT_ACCENTS = {
  violet:  { light: '#5F46E3', dark: '#9B87F5' },
  lime:    { light: '#5B8F1A', dark: '#C2FF5E' },
  cobalt:  { light: '#1A4DE3', dark: '#6C9BFF' },
  pink:    { light: '#D13A7A', dark: '#FF8FC1' },
  orange:  { light: '#E07A1A', dark: '#FFB15E' },
} as const;

/**
 * Vault visual characteristics (for reference):
 *
 * - Background: near-black (#000) on dark, light gray (#F3F3F5) on light
 * - Cards: rounded-[20-24px], elevated with subtle shadow, no borders
 * - Category tiles: 40×40 icon box tinted with category accent color
 * - Hero: large card with day-progress bar (30 mini bars)
 * - Tab bar: floating glass pill, inverted active tab (white bg on dark)
 * - Filters: full pill chips, active = solid dark/light fill
 * - Numbers: JetBrains Mono, weight 700 (bold, not medium like Ledger)
 * - Typography: Plus Jakarta Sans, weight 800 for headings (vs Ledger's 400 serif)
 * - Analysis tab: cumulative chart, donut, DOW bars, who-spent-what — all in cards
 * - AI tab: gradient hero card + insight cards with icon boxes
 */
