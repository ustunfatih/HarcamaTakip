(function () {
  try {
    // Keep the first paint in sync with utils/themes.ts so hero surfaces
    // have their gradients before React effects run.
    var THEMES = {
      nebula: {
        isDark: true,
        accent: '#A855F7',
        accentRgb: '168, 85, 247',
        background: '#0D0016',
        surface: 'rgba(26, 5, 51, 0.75)',
        textPrimary: '#F3E8FF',
        textSecondary: '#C084FC',
        blob1: '#7C3AED',
        blob2: '#A855F7',
        blob3: '#EC4899',
        metaThemeColor: '#0D0016',
        gradient: 'linear-gradient(135deg, #0D0016, #1A0533)',
        heroGradient: 'linear-gradient(135deg, #1A0533 0%, #4C1D95 50%, #7C3AED 100%)'
      },
      arctic: {
        isDark: true,
        accent: '#22D3EE',
        accentRgb: '34, 211, 238',
        background: '#03091A',
        surface: 'rgba(10, 22, 40, 0.75)',
        textPrimary: '#ECFEFF',
        textSecondary: '#67E8F9',
        blob1: '#0284C7',
        blob2: '#22D3EE',
        blob3: '#818CF8',
        metaThemeColor: '#03091A',
        gradient: 'linear-gradient(135deg, #03091A, #0A1628)',
        heroGradient: 'linear-gradient(135deg, #0A1628 0%, #0E4E7A 50%, #0891B2 100%)'
      },
      ember: {
        isDark: true,
        accent: '#F97316',
        accentRgb: '249, 115, 22',
        background: '#0D0500',
        surface: 'rgba(26, 10, 0, 0.75)',
        textPrimary: '#FFF7ED',
        textSecondary: '#FDBA74',
        blob1: '#C2410C',
        blob2: '#F97316',
        blob3: '#FB923C',
        metaThemeColor: '#0D0500',
        gradient: 'linear-gradient(135deg, #0D0500, #1A0A00)',
        heroGradient: 'linear-gradient(135deg, #1A0A00 0%, #7C2D12 50%, #C2410C 100%)'
      },
      jade: {
        isDark: true,
        accent: '#34D399',
        accentRgb: '52, 211, 153',
        background: '#011008',
        surface: 'rgba(3, 26, 15, 0.75)',
        textPrimary: '#ECFDF5',
        textSecondary: '#6EE7B7',
        blob1: '#059669',
        blob2: '#34D399',
        blob3: '#10B981',
        metaThemeColor: '#011008',
        gradient: 'linear-gradient(135deg, #011008, #041A0A)',
        heroGradient: 'linear-gradient(135deg, #041A0A 0%, #065F46 50%, #059669 100%)'
      },
      crimson: {
        isDark: true,
        accent: '#F43F5E',
        accentRgb: '244, 63, 94',
        background: '#0D0005',
        surface: 'rgba(26, 0, 8, 0.75)',
        textPrimary: '#FFF1F2',
        textSecondary: '#FDA4AF',
        blob1: '#9F1239',
        blob2: '#F43F5E',
        blob3: '#FB7185',
        metaThemeColor: '#0D0005',
        gradient: 'linear-gradient(135deg, #0D0005, #1A0008)',
        heroGradient: 'linear-gradient(135deg, #1A0008 0%, #881337 50%, #BE123C 100%)'
      },
      solar: {
        isDark: false,
        accent: '#D97706',
        accentRgb: '217, 119, 6',
        background: '#FFFBF5',
        surface: 'rgba(255, 251, 245, 0.85)',
        textPrimary: '#1C0A00',
        textSecondary: '#92400E',
        blob1: '#F59E0B',
        blob2: '#FBBF24',
        blob3: '#D97706',
        metaThemeColor: '#FFFBF5',
        gradient: 'linear-gradient(135deg, #FFFBF5, #FEF3C7)',
        heroGradient: 'linear-gradient(135deg, #78350F 0%, #B45309 50%, #D97706 100%)'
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
      light: {
        isDark: false,
        accent: '#D97706',
        accentRgb: '217, 119, 6',
        background: '#FFFBF5',
        surface: 'rgba(255,251,245,0.85)',
        textPrimary: '#1C0A00',
        textSecondary: '#92400E',
        blob1: '#F59E0B',
        blob2: '#FBBF24',
        blob3: '#D97706',
        metaThemeColor: '#FFFBF5',
        gradient: 'linear-gradient(135deg,#FFFBF5,#FEF3C7)',
        heroGradient: 'linear-gradient(135deg,#78350F,#B45309,#D97706)'
      },
      dark: {
        isDark: true,
        accent: '#A855F7',
        accentRgb: '168, 85, 247',
        background: '#0D0016',
        surface: 'rgba(26,5,51,0.75)',
        textPrimary: '#F3E8FF',
        textSecondary: '#C084FC',
        blob1: '#7C3AED',
        blob2: '#A855F7',
        blob3: '#EC4899',
        metaThemeColor: '#0D0016',
        gradient: 'linear-gradient(135deg,#0D0016,#1A0533)',
        heroGradient: 'linear-gradient(135deg,#1A0533,#4C1D95,#7C3AED)'
      },
      blue: {
        isDark: true,
        accent: '#22D3EE',
        accentRgb: '34, 211, 238',
        background: '#03091A',
        surface: 'rgba(10,22,40,0.75)',
        textPrimary: '#ECFEFF',
        textSecondary: '#67E8F9',
        blob1: '#0284C7',
        blob2: '#22D3EE',
        blob3: '#818CF8',
        metaThemeColor: '#03091A',
        gradient: 'linear-gradient(135deg,#03091A,#0A1628)',
        heroGradient: 'linear-gradient(135deg,#0A1628,#0E4E7A,#0891B2)'
      },
      red: {
        isDark: true,
        accent: '#F43F5E',
        accentRgb: '244, 63, 94',
        background: '#0D0005',
        surface: 'rgba(26,0,8,0.75)',
        textPrimary: '#FFF1F2',
        textSecondary: '#FDA4AF',
        blob1: '#9F1239',
        blob2: '#F43F5E',
        blob3: '#FB7185',
        metaThemeColor: '#0D0005',
        gradient: 'linear-gradient(135deg,#0D0005,#1A0008)',
        heroGradient: 'linear-gradient(135deg,#1A0008,#881337,#BE123C)'
      },
      yellow: {
        isDark: false,
        accent: '#D97706',
        accentRgb: '217, 119, 6',
        background: '#FFFBF5',
        surface: 'rgba(255,251,245,0.85)',
        textPrimary: '#1C0A00',
        textSecondary: '#92400E',
        blob1: '#F59E0B',
        blob2: '#FBBF24',
        blob3: '#D97706',
        metaThemeColor: '#FFFBF5',
        gradient: 'linear-gradient(135deg,#FFFBF5,#FEF3C7)',
        heroGradient: 'linear-gradient(135deg,#78350F,#B45309,#D97706)'
      },
      orange: {
        isDark: true,
        accent: '#F97316',
        accentRgb: '249, 115, 22',
        background: '#0D0500',
        surface: 'rgba(26,10,0,0.75)',
        textPrimary: '#FFF7ED',
        textSecondary: '#FDBA74',
        blob1: '#C2410C',
        blob2: '#F97316',
        blob3: '#FB923C',
        metaThemeColor: '#0D0500',
        gradient: 'linear-gradient(135deg,#0D0500,#1A0A00)',
        heroGradient: 'linear-gradient(135deg,#1A0A00,#7C2D12,#C2410C)'
      },
      green: {
        isDark: true,
        accent: '#34D399',
        accentRgb: '52, 211, 153',
        background: '#011008',
        surface: 'rgba(3,26,15,0.75)',
        textPrimary: '#ECFDF5',
        textSecondary: '#6EE7B7',
        blob1: '#059669',
        blob2: '#34D399',
        blob3: '#10B981',
        metaThemeColor: '#011008',
        gradient: 'linear-gradient(135deg,#011008,#041A0A)',
        heroGradient: 'linear-gradient(135deg,#041A0A,#065F46,#059669)'
      },
      turquoise: {
        isDark: true,
        accent: '#22D3EE',
        accentRgb: '34, 211, 238',
        background: '#03091A',
        surface: 'rgba(10,22,40,0.75)',
        textPrimary: '#ECFEFF',
        textSecondary: '#67E8F9',
        blob1: '#0284C7',
        blob2: '#22D3EE',
        blob3: '#818CF8',
        metaThemeColor: '#03091A',
        gradient: 'linear-gradient(135deg,#03091A,#0A1628)',
        heroGradient: 'linear-gradient(135deg,#0A1628,#0E4E7A,#0891B2)'
      },
      navy: {
        isDark: true,
        accent: '#A855F7',
        accentRgb: '168, 85, 247',
        background: '#0D0016',
        surface: 'rgba(26,5,51,0.75)',
        textPrimary: '#F3E8FF',
        textSecondary: '#C084FC',
        blob1: '#7C3AED',
        blob2: '#A855F7',
        blob3: '#EC4899',
        metaThemeColor: '#0D0016',
        gradient: 'linear-gradient(135deg,#0D0016,#1A0533)',
        heroGradient: 'linear-gradient(135deg,#1A0533,#4C1D95,#7C3AED)'
      }
    };

    var saved = localStorage.getItem('theme');
    var systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    var theme = (saved && THEMES[saved]) ? saved : (systemDark ? 'dark' : 'light');
    var themeDef = THEMES[theme] || THEMES[systemDark ? 'dark' : 'light'];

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
    if (meta) meta.setAttribute('content', themeDef.metaThemeColor || '#F7FAFF');
    if (scheme) scheme.setAttribute('content', isDark ? 'dark' : 'light');
  } catch (e) {}
})();
