(function () {
  try {
    var localTheme = localStorage.getItem('theme');
    var supportDarkMode = window.matchMedia('(prefers-color-scheme: dark)').matches;
    var root = document.documentElement;
    var themeColorMeta = document.getElementById('theme-color-meta');
    var colorSchemeMeta = document.getElementById('color-scheme-meta');
    var resolvedTheme = (localTheme === 'dark' || (!localTheme && supportDarkMode)) ? 'dark' : 'light';

    if (resolvedTheme === 'dark') {
      root.classList.add('dark');
      root.setAttribute('data-theme', 'dark');
    } else {
      root.classList.remove('dark');
      root.setAttribute('data-theme', 'light');
    }

    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', resolvedTheme === 'dark' ? '#1C1C1E' : '#F7FAFF');
    }
    if (colorSchemeMeta) {
      colorSchemeMeta.setAttribute('content', resolvedTheme);
    }
  } catch (e) {}
})();
