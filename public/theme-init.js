(function () {
  try {
    // Keep the first paint in sync with utils/themes.ts so hero surfaces
    // have their gradients before React effects run.
    var THEMES = {
      paper: {
        isDark: false,
        accent: '#2457D6',
        accentRgb: '36, 87, 214',
        background: '#F7F5EF',
        surface: 'rgba(255, 255, 255, 0.92)',
        textPrimary: '#161812',
        textSecondary: '#6D7166',
        blob1: '#D8DEE8',
        blob2: '#E9E1D2',
        blob3: '#C7D8CE',
        metaThemeColor: '#F7F5EF',
        gradient: 'linear-gradient(135deg, #F7F5EF, #EFECE3)',
        heroGradient: 'linear-gradient(135deg, #161812 0%, #2457D6 58%, #77A0FF 100%)'
      },
      ink: {
        isDark: true,
        accent: '#7EA7FF',
        accentRgb: '126, 167, 255',
        background: '#08090A',
        surface: 'rgba(18, 19, 21, 0.88)',
        textPrimary: '#F6F2E8',
        textSecondary: '#A6A497',
        blob1: '#1E335E',
        blob2: '#7EA7FF',
        blob3: '#2E4237',
        metaThemeColor: '#08090A',
        gradient: 'linear-gradient(135deg, #08090A, #151719)',
        heroGradient: 'linear-gradient(135deg, #08090A 0%, #1E335E 58%, #7EA7FF 100%)'
      },
      forest: {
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
        heroGradient: 'linear-gradient(135deg, #112117 0%, #2F6D4F 62%, #9BC8A8 100%)'
      },
      roseNight: {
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
        heroGradient: 'linear-gradient(135deg, #160818 0%, #620830 50%, #A01858 100%)'
      },
      dusk: {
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
        heroGradient: 'linear-gradient(135deg, #1C1208 0%, #7A3415 50%, #C2541E 100%)'
      },
      void: {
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
        heroGradient: 'linear-gradient(135deg, #0C0E0A 0%, #1E3300 50%, #3A6600 100%)'
      },
      midnightRose: {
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
        heroGradient: 'linear-gradient(135deg, #160818 0%, #620830 50%, #A01858 100%)'
      },
      sakura: {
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
        heroGradient: 'linear-gradient(135deg, #7A1840 0%, #B04070 50%, #C2678D 100%)'
      },
      serenity: {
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
        heroGradient: 'linear-gradient(135deg, #4D8AB0 0%, #6BAED4 50%, #7BAFD4 100%)'
      },
      bordo:     { isDark: false, accent: '#cc0033', accentRgb: '204, 0, 51',    background: '#fdf5f7', surface: 'rgba(253,245,247,0.90)', textPrimary: '#2d0012', textSecondary: '#8b1a3a', blob1: '#a8002b', blob2: '#cc0033', blob3: '#e87a9a', metaThemeColor: '#fdf5f7', gradient: 'linear-gradient(135deg,#fdf5f7,#f9eaf0)',  heroGradient: 'linear-gradient(135deg,#800020,#a8002b,#cc0033)' },
      kizil:     { isDark: true,  accent: '#cc0033', accentRgb: '204, 0, 51',    background: '#0a0306', surface: 'rgba(20,5,10,0.80)',     textPrimary: '#ffe8ed', textSecondary: '#e87a9a', blob1: '#7a0018', blob2: '#cc0033', blob3: '#ff4060', metaThemeColor: '#0a0306', gradient: 'linear-gradient(135deg,#0a0306,#150508)',  heroGradient: 'linear-gradient(135deg,#150508,#5a0015,#a80028)' },
      altin:     { isDark: false, accent: '#d4af37', accentRgb: '212, 175, 55',  background: '#fdf8ec', surface: 'rgba(253,248,236,0.90)', textPrimary: '#2a1f00', textSecondary: '#8a6f20', blob1: '#a88028', blob2: '#d4af37', blob3: '#f0d080', metaThemeColor: '#fdf8ec', gradient: 'linear-gradient(135deg,#fdf8ec,#f8f0d0)',  heroGradient: 'linear-gradient(135deg,#705010,#a88028,#d4af37)' },
      amber:     { isDark: true,  accent: '#d4af37', accentRgb: '212, 175, 55',  background: '#090704', surface: 'rgba(20,16,5,0.82)',    textPrimary: '#fff8e8', textSecondary: '#c49a2a', blob1: '#5a4010', blob2: '#d4af37', blob3: '#f0c040', metaThemeColor: '#090704', gradient: 'linear-gradient(135deg,#090704,#130f05)',  heroGradient: 'linear-gradient(135deg,#130f05,#5a4010,#a88028)' },
      orman:     { isDark: false, accent: '#4a7c59', accentRgb: '74, 124, 89',   background: '#f2f7f4', surface: 'rgba(242,247,244,0.90)', textPrimary: '#0d2418', textSecondary: '#3a6248', blob1: '#2d5e3c', blob2: '#4a7c59', blob3: '#92c4a4', metaThemeColor: '#f2f7f4', gradient: 'linear-gradient(135deg,#f2f7f4,#e8f2ec)',  heroGradient: 'linear-gradient(135deg,#1a4028,#2d5e3c,#4a7c59)' },
      cam:       { isDark: true,  accent: '#5d9970', accentRgb: '93, 153, 112',  background: '#040a06', surface: 'rgba(8,18,10,0.82)',    textPrimary: '#e8f5ed', textSecondary: '#6ab088', blob1: '#1e4428', blob2: '#4a7c59', blob3: '#5d9970', metaThemeColor: '#040a06', gradient: 'linear-gradient(135deg,#040a06,#08120a)',  heroGradient: 'linear-gradient(135deg,#08120a,#1e4428,#2d5e3c)' },
      lavanta:   { isDark: false, accent: '#9b7fd4', accentRgb: '155, 127, 212', background: '#f5f0fb', surface: 'rgba(245,240,251,0.90)', textPrimary: '#1e0838', textSecondary: '#6b4a9e', blob1: '#c4a8e8', blob2: '#d8c8f0', blob3: '#e8d8f8', metaThemeColor: '#f5f0fb', gradient: 'linear-gradient(135deg,#f5f0fb,#ede4f8)',  heroGradient: 'linear-gradient(135deg,#4a2080,#6b4a9e,#9b7fd4)' },
      mor:       { isDark: true,  accent: '#a855f7', accentRgb: '168, 85, 247',  background: '#07040e', surface: 'rgba(14,8,22,0.80)',    textPrimary: '#f0e8ff', textSecondary: '#c084fc', blob1: '#4a1080', blob2: '#a855f7', blob3: '#c084fc', metaThemeColor: '#07040e', gradient: 'linear-gradient(135deg,#07040e,#0e0818)',  heroGradient: 'linear-gradient(135deg,#0e0818,#4a1080,#7c28c8)' },
      lacivert:  { isDark: true,  accent: '#4a7fcb', accentRgb: '74, 127, 203',  background: '#040814', surface: 'rgba(8,14,28,0.82)',    textPrimary: '#e8f0ff', textSecondary: '#7ba8e0', blob1: '#1a3870', blob2: '#4a7fcb', blob3: '#7ba8e0', metaThemeColor: '#040814', gradient: 'linear-gradient(135deg,#040814,#080e20)',  heroGradient: 'linear-gradient(135deg,#080e20,#1a3870,#2e5caa)' },
      safran:    { isDark: false, accent: '#d4700a', accentRgb: '212, 112, 10',  background: '#fdf6ec', surface: 'rgba(253,246,236,0.90)', textPrimary: '#2a1200', textSecondary: '#8a5010', blob1: '#c06010', blob2: '#d4700a', blob3: '#f0a060', metaThemeColor: '#fdf6ec', gradient: 'linear-gradient(135deg,#fdf6ec,#f8ecd8)',  heroGradient: 'linear-gradient(135deg,#703800,#a85010,#d4700a)' },
      // Backwards-compat aliases
      glacier:   { isDark: false, accent: '#7BAFD4', accentRgb: '123, 175, 212', background: '#F0F4F7', surface: 'rgba(240,246,250,0.88)', textPrimary: '#2A3C50', textSecondary: '#6B90AB', blob1: '#A5CCDF', blob2: '#A8D5B2', blob3: '#F5E0A0', metaThemeColor: '#F0F4F7', gradient: 'linear-gradient(135deg,#F0F4F7,#E8EFF5)', heroGradient: 'linear-gradient(135deg,#4D8AB0,#6BAED4,#7BAFD4)' },
      light:     { isDark: false, accent: '#7BAFD4', accentRgb: '123, 175, 212', background: '#F0F4F7', surface: 'rgba(240,246,250,0.88)', textPrimary: '#2A3C50', textSecondary: '#6B90AB', blob1: '#A5CCDF', blob2: '#A8D5B2', blob3: '#F5E0A0', metaThemeColor: '#F0F4F7', gradient: 'linear-gradient(135deg,#F0F4F7,#E8EFF5)', heroGradient: 'linear-gradient(135deg,#4D8AB0,#6BAED4,#7BAFD4)' },
      dark:      { isDark: true,  accent: '#D4628A', accentRgb: '212, 98, 138',  background: '#0A0510', surface: 'rgba(20,10,28,0.78)',    textPrimary: '#FFE8F0', textSecondary: '#D490B0', blob1: '#801848', blob2: '#D4628A', blob3: '#9B3060', metaThemeColor: '#0A0510', gradient: 'linear-gradient(135deg,#0A0510,#160818)',  heroGradient: 'linear-gradient(135deg,#160818,#620830,#A01858)' },
      blue:      { isDark: false, accent: '#7BAFD4', accentRgb: '123, 175, 212', background: '#F0F4F7', surface: 'rgba(240,246,250,0.88)', textPrimary: '#2A3C50', textSecondary: '#6B90AB', blob1: '#A5CCDF', blob2: '#A8D5B2', blob3: '#F5E0A0', metaThemeColor: '#F0F4F7', gradient: 'linear-gradient(135deg,#F0F4F7,#E8EFF5)', heroGradient: 'linear-gradient(135deg,#4D8AB0,#6BAED4,#7BAFD4)' },
      red:       { isDark: false, accent: '#cc0033', accentRgb: '204, 0, 51',    background: '#fdf5f7', surface: 'rgba(253,245,247,0.90)', textPrimary: '#2d0012', textSecondary: '#8b1a3a', blob1: '#a8002b', blob2: '#cc0033', blob3: '#e87a9a', metaThemeColor: '#fdf5f7', gradient: 'linear-gradient(135deg,#fdf5f7,#f9eaf0)',  heroGradient: 'linear-gradient(135deg,#800020,#a8002b,#cc0033)' },
      yellow:    { isDark: false, accent: '#d4af37', accentRgb: '212, 175, 55',  background: '#fdf8ec', surface: 'rgba(253,248,236,0.90)', textPrimary: '#2a1f00', textSecondary: '#8a6f20', blob1: '#a88028', blob2: '#d4af37', blob3: '#f0d080', metaThemeColor: '#fdf8ec', gradient: 'linear-gradient(135deg,#fdf8ec,#f8f0d0)',  heroGradient: 'linear-gradient(135deg,#705010,#a88028,#d4af37)' },
      orange:    { isDark: false, accent: '#d4700a', accentRgb: '212, 112, 10',  background: '#fdf6ec', surface: 'rgba(253,246,236,0.90)', textPrimary: '#2a1200', textSecondary: '#8a5010', blob1: '#c06010', blob2: '#d4700a', blob3: '#f0a060', metaThemeColor: '#fdf6ec', gradient: 'linear-gradient(135deg,#fdf6ec,#f8ecd8)',  heroGradient: 'linear-gradient(135deg,#703800,#a85010,#d4700a)' },
      green:     { isDark: false, accent: '#4a7c59', accentRgb: '74, 124, 89',   background: '#f2f7f4', surface: 'rgba(242,247,244,0.90)', textPrimary: '#0d2418', textSecondary: '#3a6248', blob1: '#2d5e3c', blob2: '#4a7c59', blob3: '#92c4a4', metaThemeColor: '#f2f7f4', gradient: 'linear-gradient(135deg,#f2f7f4,#e8f2ec)',  heroGradient: 'linear-gradient(135deg,#1a4028,#2d5e3c,#4a7c59)' },
      turquoise: { isDark: false, accent: '#7BAFD4', accentRgb: '123, 175, 212', background: '#F0F4F7', surface: 'rgba(240,246,250,0.88)', textPrimary: '#2A3C50', textSecondary: '#6B90AB', blob1: '#A5CCDF', blob2: '#A8D5B2', blob3: '#F5E0A0', metaThemeColor: '#F0F4F7', gradient: 'linear-gradient(135deg,#F0F4F7,#E8EFF5)', heroGradient: 'linear-gradient(135deg,#4D8AB0,#6BAED4,#7BAFD4)' },
      navy:      { isDark: true,  accent: '#4a7fcb', accentRgb: '74, 127, 203',  background: '#040814', surface: 'rgba(8,14,28,0.82)',    textPrimary: '#e8f0ff', textSecondary: '#7ba8e0', blob1: '#1a3870', blob2: '#4a7fcb', blob3: '#7ba8e0', metaThemeColor: '#040814', gradient: 'linear-gradient(135deg,#040814,#080e20)',  heroGradient: 'linear-gradient(135deg,#080e20,#1a3870,#2e5caa)' },
      nebula:    { isDark: true,  accent: '#D4628A', accentRgb: '212, 98, 138',  background: '#0A0510', surface: 'rgba(20,10,28,0.78)',    textPrimary: '#FFE8F0', textSecondary: '#D490B0', blob1: '#801848', blob2: '#D4628A', blob3: '#9B3060', metaThemeColor: '#0A0510', gradient: 'linear-gradient(135deg,#0A0510,#160818)',  heroGradient: 'linear-gradient(135deg,#160818,#620830,#A01858)' }
    };

    var saved = localStorage.getItem('theme');
    var systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    var theme = (saved && THEMES[saved]) ? saved : (systemDark ? 'ink' : 'paper');
    var themeDef = THEMES[theme] || THEMES[systemDark ? 'ink' : 'paper'];

    var root = document.documentElement;
    var isDark = !!themeDef.isDark;

    if (isDark) {
      root.classList.add('dark');
      root.setAttribute('data-theme', 'dark');
    } else {
      root.classList.remove('dark');
      root.setAttribute('data-theme', 'light');
    }
    root.setAttribute('data-accent', theme);
    root.style.setProperty('--theme-accent', themeDef.accent);
    root.style.setProperty('--theme-accent-rgb', themeDef.accentRgb);
    root.style.setProperty('--theme-bg', themeDef.background);
    root.style.setProperty('--theme-surface', themeDef.surface);
    root.style.setProperty('--theme-text-primary', themeDef.textPrimary);
    root.style.setProperty('--theme-text-secondary', themeDef.textSecondary);
    root.style.setProperty('--theme-blob-1', themeDef.blob1);
    root.style.setProperty('--theme-blob-2', themeDef.blob2);
    root.style.setProperty('--theme-blob-3', themeDef.blob3);
    root.style.setProperty('--theme-gradient', themeDef.gradient);
    root.style.setProperty('--theme-hero-gradient', themeDef.heroGradient);
    root.style.colorScheme = isDark ? 'dark' : 'light';

    var meta = document.getElementById('theme-color-meta');
    var scheme = document.getElementById('color-scheme-meta');
    if (meta) meta.setAttribute('content', themeDef.metaThemeColor || '#F5F9FC');
    if (scheme) scheme.setAttribute('content', isDark ? 'dark' : 'light');
  } catch (e) {}
})();
