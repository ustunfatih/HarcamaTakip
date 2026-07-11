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
  /** 8-color palette for pie/donut charts, harmonised with the theme accent */
  chartPalette?: string[];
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
    chartPalette: ['#E8855A', '#2EC4B6', '#FFE45E', '#EF6351', '#9B5DE5', '#00BBF9', '#F7B267', '#7BC67E'],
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
    chartPalette: ['#BAFF29', '#FF29BA', '#29BAFF', '#FFD700', '#FF6B29', '#29FFD4', '#D429FF', '#FFFFFF'],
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
    chartPalette: ['#D4628A', '#E8B845', '#4ABCD4', '#D46262', '#6A5ACD', '#45D4A8', '#E87B45', '#C4A8D4'],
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
    chartPalette: ['#C2678D', '#6DBFB8', '#F5A623', '#C26767', '#5B9BD5', '#95C462', '#C299C4', '#F0C040'],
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
    chartPalette: ['#7BAFD4', '#D4A87B', '#8DC87B', '#D4C47B', '#CB7BB0', '#7BD4C4', '#B07BD4', '#D4A455'],
  },

  /** Bordo — Warm white, deep crimson. Bold and elegant. */
  bordo: {
    id: 'bordo',
    label: 'Bordo',
    icon: '🍷',
    isDark: false,
    accent: '#cc0033',
    accentRgb: '204, 0, 51',
    background: '#fdf5f7',
    surface: 'rgba(253, 245, 247, 0.90)',
    textPrimary: '#2d0012',
    textSecondary: '#8b1a3a',
    blob1: '#a8002b',
    blob2: '#cc0033',
    blob3: '#e87a9a',
    metaThemeColor: '#fdf5f7',
    gradient: 'linear-gradient(135deg, #fdf5f7, #f9eaf0)',
    heroGradient: 'linear-gradient(135deg, #800020 0%, #a8002b 50%, #cc0033 100%)',
    animatedGradient: 'linear-gradient(135deg, #fdf5f7, #f9eaf0, #fdf0f5, #fdf5f7)',
    chartPalette: ['#cc0033', '#0090b0', '#d09820', '#c05500', '#7830b0', '#30a860', '#d04060', '#a06020'],
  },

  /** Kızıl — True black, vivid crimson. Dark and dramatic. */
  kizil: {
    id: 'kizil',
    label: 'Kızıl',
    icon: '🔴',
    isDark: true,
    accent: '#cc0033',
    accentRgb: '204, 0, 51',
    background: '#0a0306',
    surface: 'rgba(20, 5, 10, 0.80)',
    textPrimary: '#ffe8ed',
    textSecondary: '#e87a9a',
    blob1: '#7a0018',
    blob2: '#cc0033',
    blob3: '#ff4060',
    metaThemeColor: '#0a0306',
    gradient: 'linear-gradient(135deg, #0a0306, #150508)',
    heroGradient: 'linear-gradient(135deg, #150508 0%, #5a0015 50%, #a80028 100%)',
    animatedGradient: 'linear-gradient(135deg, #0a0306, #150508, #1e0810, #0a0306)',
    chartPalette: ['#ff4060', '#40d0ff', '#ffd040', '#ff8040', '#c840ff', '#40ff90', '#ff80a0', '#c0ff40'],
  },

  /** Altın — Cream white, rich gold. Opulent and warm. */
  altin: {
    id: 'altin',
    label: 'Altın',
    icon: '✨',
    isDark: false,
    accent: '#d4af37',
    accentRgb: '212, 175, 55',
    background: '#fdf8ec',
    surface: 'rgba(253, 248, 236, 0.90)',
    textPrimary: '#2a1f00',
    textSecondary: '#8a6f20',
    blob1: '#a88028',
    blob2: '#d4af37',
    blob3: '#f0d080',
    metaThemeColor: '#fdf8ec',
    gradient: 'linear-gradient(135deg, #fdf8ec, #f8f0d0)',
    heroGradient: 'linear-gradient(135deg, #705010 0%, #a88028 50%, #d4af37 100%)',
    animatedGradient: 'linear-gradient(135deg, #fdf8ec, #f8f0d0, #fdf5e0, #fdf8ec)',
    chartPalette: ['#d4af37', '#4888cc', '#cc6644', '#88aa44', '#8844aa', '#44aacc', '#cc8844', '#44cc88'],
  },

  /** Amber — Near-black, burnished gold. Rich and mysterious. */
  amber: {
    id: 'amber',
    label: 'Amber',
    icon: '🌟',
    isDark: true,
    accent: '#d4af37',
    accentRgb: '212, 175, 55',
    background: '#090704',
    surface: 'rgba(20, 16, 5, 0.82)',
    textPrimary: '#fff8e8',
    textSecondary: '#c49a2a',
    blob1: '#5a4010',
    blob2: '#d4af37',
    blob3: '#f0c040',
    metaThemeColor: '#090704',
    gradient: 'linear-gradient(135deg, #090704, #130f05)',
    heroGradient: 'linear-gradient(135deg, #130f05 0%, #5a4010 50%, #a88028 100%)',
    animatedGradient: 'linear-gradient(135deg, #090704, #130f05, #1e1808, #090704)',
    chartPalette: ['#d4af37', '#40b0ff', '#ff6040', '#a0cc40', '#a040d4', '#40d4c0', '#f08040', '#c040c0'],
  },

  /** Orman — Soft white, forest green. Natural and earthy. */
  orman: {
    id: 'orman',
    label: 'Orman',
    icon: '🌿',
    isDark: false,
    accent: '#4a7c59',
    accentRgb: '74, 124, 89',
    background: '#f2f7f4',
    surface: 'rgba(242, 247, 244, 0.90)',
    textPrimary: '#0d2418',
    textSecondary: '#3a6248',
    blob1: '#2d5e3c',
    blob2: '#4a7c59',
    blob3: '#92c4a4',
    metaThemeColor: '#f2f7f4',
    gradient: 'linear-gradient(135deg, #f2f7f4, #e8f2ec)',
    heroGradient: 'linear-gradient(135deg, #1a4028 0%, #2d5e3c 50%, #4a7c59 100%)',
    animatedGradient: 'linear-gradient(135deg, #f2f7f4, #e8f2ec, #eef5f0, #f2f7f4)',
    chartPalette: ['#4a7c59', '#c8603a', '#d4a830', '#5a8ab0', '#8a60b0', '#38a0a0', '#d06060', '#a08040'],
  },

  /** Cam — Deep black, emerald green. Dark and lush. */
  cam: {
    id: 'cam',
    label: 'Cam',
    icon: '🌲',
    isDark: true,
    accent: '#5d9970',
    accentRgb: '93, 153, 112',
    background: '#040a06',
    surface: 'rgba(8, 18, 10, 0.82)',
    textPrimary: '#e8f5ed',
    textSecondary: '#6ab088',
    blob1: '#1e4428',
    blob2: '#4a7c59',
    blob3: '#5d9970',
    metaThemeColor: '#040a06',
    gradient: 'linear-gradient(135deg, #040a06, #08120a)',
    heroGradient: 'linear-gradient(135deg, #08120a 0%, #1e4428 50%, #2d5e3c 100%)',
    animatedGradient: 'linear-gradient(135deg, #040a06, #08120a, #0e1e12, #040a06)',
    chartPalette: ['#5d9970', '#e07050', '#d4b040', '#6898c0', '#a870c0', '#48c0b0', '#e06870', '#b09040'],
  },

  /** Lavanta — Pale lavender, soft violet. Dreamy and gentle. */
  lavanta: {
    id: 'lavanta',
    label: 'Lavanta',
    icon: '💜',
    isDark: false,
    accent: '#9b7fd4',
    accentRgb: '155, 127, 212',
    background: '#f5f0fb',
    surface: 'rgba(245, 240, 251, 0.90)',
    textPrimary: '#1e0838',
    textSecondary: '#6b4a9e',
    blob1: '#c4a8e8',
    blob2: '#d8c8f0',
    blob3: '#e8d8f8',
    metaThemeColor: '#f5f0fb',
    gradient: 'linear-gradient(135deg, #f5f0fb, #ede4f8)',
    heroGradient: 'linear-gradient(135deg, #4a2080 0%, #6b4a9e 50%, #9b7fd4 100%)',
    animatedGradient: 'linear-gradient(135deg, #f5f0fb, #ede4f8, #f0e8fc, #f5f0fb)',
    chartPalette: ['#9b7fd4', '#d49b38', '#58a868', '#d45880', '#5898d4', '#d4a858', '#8888d4', '#58d498'],
  },

  /** Mor — True black, electric violet. Dark and electric. */
  mor: {
    id: 'mor',
    label: 'Mor',
    icon: '🌌',
    isDark: true,
    accent: '#a855f7',
    accentRgb: '168, 85, 247',
    background: '#07040e',
    surface: 'rgba(14, 8, 22, 0.80)',
    textPrimary: '#f0e8ff',
    textSecondary: '#c084fc',
    blob1: '#4a1080',
    blob2: '#a855f7',
    blob3: '#c084fc',
    metaThemeColor: '#07040e',
    gradient: 'linear-gradient(135deg, #07040e, #0e0818)',
    heroGradient: 'linear-gradient(135deg, #0e0818 0%, #4a1080 50%, #7c28c8 100%)',
    animatedGradient: 'linear-gradient(135deg, #07040e, #0e0818, #160c28, #07040e)',
    chartPalette: ['#a855f7', '#f7a855', '#55f7a8', '#f75580', '#55a8f7', '#f7d455', '#d455f7', '#55f7d4'],
  },

  /** Lacivert — Near-black, cobalt blue. Deep ocean and night sky. */
  lacivert: {
    id: 'lacivert',
    label: 'Lacivert',
    icon: '🌊',
    isDark: true,
    accent: '#4a7fcb',
    accentRgb: '74, 127, 203',
    background: '#040814',
    surface: 'rgba(8, 14, 28, 0.82)',
    textPrimary: '#e8f0ff',
    textSecondary: '#7ba8e0',
    blob1: '#1a3870',
    blob2: '#4a7fcb',
    blob3: '#7ba8e0',
    metaThemeColor: '#040814',
    gradient: 'linear-gradient(135deg, #040814, #080e20)',
    heroGradient: 'linear-gradient(135deg, #080e20 0%, #1a3870 50%, #2e5caa 100%)',
    animatedGradient: 'linear-gradient(135deg, #040814, #080e20, #0c1430, #040814)',
    chartPalette: ['#4a7fcb', '#cb7a4a', '#c8b840', '#5ab060', '#a050b0', '#40b8c0', '#c05060', '#90a040'],
  },

  /** Safran — Warm cream, saffron orange. Spiced and inviting. */
  safran: {
    id: 'safran',
    label: 'Safran',
    icon: '🍂',
    isDark: false,
    accent: '#d4700a',
    accentRgb: '212, 112, 10',
    background: '#fdf6ec',
    surface: 'rgba(253, 246, 236, 0.90)',
    textPrimary: '#2a1200',
    textSecondary: '#8a5010',
    blob1: '#c06010',
    blob2: '#d4700a',
    blob3: '#f0a060',
    metaThemeColor: '#fdf6ec',
    gradient: 'linear-gradient(135deg, #fdf6ec, #f8ecd8)',
    heroGradient: 'linear-gradient(135deg, #703800 0%, #a85010 50%, #d4700a 100%)',
    animatedGradient: 'linear-gradient(135deg, #fdf6ec, #f8ecd8, #fdf0e0, #fdf6ec)',
    chartPalette: ['#d4700a', '#0a70d4', '#8ab020', '#a04400', '#7040b0', '#0aa090', '#d44060', '#409040'],
  },

  /** Kağıt — warm paper, near-black ink, deep-teal accent. Default light editorial finance. */
  paper: {
    id: 'paper',
    label: 'Kağıt',
    icon: '▤',
    isDark: false,
    accent: '#176B5B',
    accentRgb: '23, 107, 91',
    background: '#F4F1EA',
    surface: 'rgba(255, 255, 255, 0.94)',
    textPrimary: '#141414',
    textSecondary: '#6E6A5E',
    blob1: '#D8DEE8',
    blob2: '#E9E1D2',
    blob3: '#C7D8CE',
    metaThemeColor: '#F4F1EA',
    gradient: 'linear-gradient(135deg, #F4F1EA, #ECE8DD)',
    heroGradient: 'linear-gradient(135deg, #123A32 0%, #176B5B 58%, #69A99A 100%)',
    chartPalette: ['#176B5B', '#597A9B', '#C97A2B', '#8B6FB5', '#6B8C94', '#A35B5B', '#B59A41', '#4D6B55'],
  },

  /** Gece — neutral near-black canvas, signal-red accent. Default dark editorial finance. */
  ink: {
    id: 'ink',
    label: 'Gece',
    icon: '◐',
    isDark: true,
    accent: '#FF4D3D',
    accentRgb: '255, 77, 61',
    background: '#0B0B0C',
    surface: 'rgba(21, 21, 23, 0.88)',
    textPrimary: '#FFFFFF',
    textSecondary: '#9A9AA0',
    blob1: '#3D1512',
    blob2: '#FF4D3D',
    blob3: '#2A2A2E',
    metaThemeColor: '#0B0B0C',
    gradient: 'linear-gradient(135deg, #0B0B0C, #151517)',
    heroGradient: 'linear-gradient(135deg, #0B0B0C 0%, #7A1F16 58%, #FF4D3D 100%)',
    chartPalette: ['#FF4D3D', '#86D9B8', '#F2B45F', '#7EA7FF', '#C8A7FF', '#71D3E8', '#E8D36D', '#F5F4F0'],
  },

  /** Forest — focused green for calmer financial planning. */
  forest: {
    id: 'forest',
    label: 'Forest',
    icon: '◆',
    isDark: false,
    accent: '#2F6D4F',
    accentRgb: '47, 109, 79',
    background: '#F2F6EF',
    surface: 'rgba(255, 255, 255, 0.9)',
    textPrimary: '#112117',
    textSecondary: '#587063',
    blob1: '#A9C7B3',
    blob2: '#2F6D4F',
    blob3: '#D7C88E',
    metaThemeColor: '#F2F6EF',
    gradient: 'linear-gradient(135deg, #F2F6EF, #E7F0E8)',
    heroGradient: 'linear-gradient(135deg, #112117 0%, #2F6D4F 62%, #9BC8A8 100%)',
    chartPalette: ['#2F6D4F', '#B66C45', '#C5A64A', '#4D7E9A', '#8B6DA8', '#5E9D8C', '#C96E78', '#829552'],
  },

  /** Rose Night — retained dark rose option with a clearer name. */
  roseNight: {
    id: 'roseNight',
    label: 'Rose Night',
    icon: '●',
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
    chartPalette: ['#D4628A', '#E8B845', '#4ABCD4', '#D46262', '#6A5ACD', '#45D4A8', '#E87B45', '#C4A8D4'],
  },

  // Backwards-compat aliases so saved localStorage values still resolve
  glacier:    { id: 'glacier',    label: 'Glacier',   icon: '◇', isDark: false, accent: '#7BAFD4',  accentRgb: '123, 175, 212', background: '#F0F4F7',  surface: 'rgba(240,246,250,0.88)', textPrimary: '#2A3C50',  textSecondary: '#6B90AB', blob1: '#A5CCDF', blob2: '#A8D5B2', blob3: '#F5E0A0', metaThemeColor: '#F0F4F7', gradient: 'linear-gradient(135deg,#F0F4F7,#E8EFF5)', heroGradient: 'linear-gradient(135deg,#4D8AB0,#6BAED4,#7BAFD4)' },
  light:      { id: 'light',      label: 'Huzur',     icon: '🕊️', isDark: false, accent: '#7BAFD4',  accentRgb: '123, 175, 212', background: '#F0F4F7',  surface: 'rgba(240,246,250,0.88)', textPrimary: '#2A3C50',  textSecondary: '#6B90AB', blob1: '#A5CCDF', blob2: '#A8D5B2', blob3: '#F5E0A0', metaThemeColor: '#F0F4F7', gradient: 'linear-gradient(135deg,#F0F4F7,#E8EFF5)', heroGradient: 'linear-gradient(135deg,#4D8AB0,#6BAED4,#7BAFD4)' },
  dark:       { id: 'dark',       label: 'Gece Gülü', icon: '🌹', isDark: true,  accent: '#D4628A',  accentRgb: '212, 98, 138',  background: '#0A0510',  surface: 'rgba(20,10,28,0.78)',    textPrimary: '#FFE8F0',  textSecondary: '#D490B0', blob1: '#801848', blob2: '#D4628A', blob3: '#9B3060', metaThemeColor: '#0A0510', gradient: 'linear-gradient(135deg,#0A0510,#160818)',  heroGradient: 'linear-gradient(135deg,#160818,#620830,#A01858)' },
  blue:       { id: 'blue',       label: 'Huzur',     icon: '🕊️', isDark: false, accent: '#7BAFD4',  accentRgb: '123, 175, 212', background: '#F0F4F7',  surface: 'rgba(240,246,250,0.88)', textPrimary: '#2A3C50',  textSecondary: '#6B90AB', blob1: '#A5CCDF', blob2: '#A8D5B2', blob3: '#F5E0A0', metaThemeColor: '#F0F4F7', gradient: 'linear-gradient(135deg,#F0F4F7,#E8EFF5)', heroGradient: 'linear-gradient(135deg,#4D8AB0,#6BAED4,#7BAFD4)' },
  red:        { id: 'red',        label: 'Bordo',     icon: '🍷', isDark: false, accent: '#cc0033',  accentRgb: '204, 0, 51',    background: '#fdf5f7',  surface: 'rgba(253,245,247,0.90)', textPrimary: '#2d0012',  textSecondary: '#8b1a3a', blob1: '#a8002b', blob2: '#cc0033', blob3: '#e87a9a', metaThemeColor: '#fdf5f7', gradient: 'linear-gradient(135deg,#fdf5f7,#f9eaf0)',  heroGradient: 'linear-gradient(135deg,#800020,#a8002b,#cc0033)' },
  yellow:     { id: 'yellow',     label: 'Altın',     icon: '✨', isDark: false, accent: '#d4af37',  accentRgb: '212, 175, 55',  background: '#fdf8ec',  surface: 'rgba(253,248,236,0.90)', textPrimary: '#2a1f00',  textSecondary: '#8a6f20', blob1: '#a88028', blob2: '#d4af37', blob3: '#f0d080', metaThemeColor: '#fdf8ec', gradient: 'linear-gradient(135deg,#fdf8ec,#f8f0d0)',  heroGradient: 'linear-gradient(135deg,#705010,#a88028,#d4af37)' },
  orange:     { id: 'orange',     label: 'Safran',    icon: '🍂', isDark: false, accent: '#d4700a',  accentRgb: '212, 112, 10',  background: '#fdf6ec',  surface: 'rgba(253,246,236,0.90)', textPrimary: '#2a1200',  textSecondary: '#8a5010', blob1: '#c06010', blob2: '#d4700a', blob3: '#f0a060', metaThemeColor: '#fdf6ec', gradient: 'linear-gradient(135deg,#fdf6ec,#f8ecd8)',  heroGradient: 'linear-gradient(135deg,#703800,#a85010,#d4700a)' },
  green:      { id: 'green',      label: 'Orman',     icon: '🌿', isDark: false, accent: '#4a7c59',  accentRgb: '74, 124, 89',   background: '#f2f7f4',  surface: 'rgba(242,247,244,0.90)', textPrimary: '#0d2418',  textSecondary: '#3a6248', blob1: '#2d5e3c', blob2: '#4a7c59', blob3: '#92c4a4', metaThemeColor: '#f2f7f4', gradient: 'linear-gradient(135deg,#f2f7f4,#e8f2ec)',  heroGradient: 'linear-gradient(135deg,#1a4028,#2d5e3c,#4a7c59)' },
  turquoise:  { id: 'turquoise',  label: 'Huzur',     icon: '🕊️', isDark: false, accent: '#7BAFD4',  accentRgb: '123, 175, 212', background: '#F0F4F7',  surface: 'rgba(240,246,250,0.88)', textPrimary: '#2A3C50',  textSecondary: '#6B90AB', blob1: '#A5CCDF', blob2: '#A8D5B2', blob3: '#F5E0A0', metaThemeColor: '#F0F4F7', gradient: 'linear-gradient(135deg,#F0F4F7,#E8EFF5)', heroGradient: 'linear-gradient(135deg,#4D8AB0,#6BAED4,#7BAFD4)' },
  navy:       { id: 'navy',       label: 'Lacivert',  icon: '🌊', isDark: true,  accent: '#4a7fcb',  accentRgb: '74, 127, 203',  background: '#040814',  surface: 'rgba(8,14,28,0.82)',     textPrimary: '#e8f0ff',  textSecondary: '#7ba8e0', blob1: '#1a3870', blob2: '#4a7fcb', blob3: '#7ba8e0', metaThemeColor: '#040814', gradient: 'linear-gradient(135deg,#040814,#080e20)',  heroGradient: 'linear-gradient(135deg,#080e20,#1a3870,#2e5caa)' },
  nebula:     { id: 'nebula',     label: 'Gece Gülü', icon: '🌹', isDark: true,  accent: '#D4628A',  accentRgb: '212, 98, 138',  background: '#0A0510',  surface: 'rgba(20,10,28,0.78)',    textPrimary: '#FFE8F0',  textSecondary: '#D490B0', blob1: '#801848', blob2: '#D4628A', blob3: '#9B3060', metaThemeColor: '#0A0510', gradient: 'linear-gradient(135deg,#0A0510,#160818)',  heroGradient: 'linear-gradient(135deg,#160818,#620830,#A01858)' },
};

export const THEME_IDS = ['paper', 'ink', 'glacier', 'forest', 'safran', 'roseNight'];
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
