(function () {
  try {
    var DARK_THEMES = { dark: 1, blue: 1, red: 1, green: 1, navy: 1 };
    var THEME_META = {
      light:     '#F7FAFF',
      dark:      '#1C1C1E',
      blue:      '#0C1929',
      red:       '#1A0A0A',
      yellow:    '#FFFBEB',
      orange:    '#FFF7ED',
      green:     '#052E16',
      turquoise: '#ECFEFF',
      navy:      '#0F0F23'
    };

    var saved = localStorage.getItem('theme');
    var systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    var theme = (saved && THEME_META[saved]) ? saved : (systemDark ? 'dark' : 'light');

    var root = document.documentElement;
    var isDark = !!DARK_THEMES[theme];

    if (isDark) {
      root.classList.add('dark');
      root.setAttribute('data-theme', 'dark');
    } else {
      root.classList.remove('dark');
      root.setAttribute('data-theme', 'light');
    }
    root.setAttribute('data-accent', theme);

    var meta = document.getElementById('theme-color-meta');
    var scheme = document.getElementById('color-scheme-meta');
    if (meta) meta.setAttribute('content', THEME_META[theme] || '#F7FAFF');
    if (scheme) scheme.setAttribute('content', isDark ? 'dark' : 'light');
  } catch (e) {}
})();
