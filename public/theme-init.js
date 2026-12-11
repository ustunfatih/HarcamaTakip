(function () {
  try {
    // Mirrors utils/themes.ts so the first paint already carries the right
    // palette and fonts. Keep both in sync when either changes.
    var SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    var MONO = 'ui-monospace, SFMono-Regular, Menlo, monospace';
    var STYLES = {
      defter: { title: "'IBM Plex Sans', " + SANS, body: "'IBM Plex Sans', " + SANS, mono: "'IBM Plex Mono', " + MONO },
      pano: { title: "'Archivo', " + SANS, body: "'Archivo', " + SANS, mono: "'Archivo', " + SANS },
      yumusak: { title: "'Allo', " + SANS, body: "'Allo', " + SANS, mono: "'Allo', " + SANS },
      terminal: { title: "'Space Mono', " + MONO, body: "'Chivo', " + SANS, mono: "'Space Mono', " + MONO },
      dergi: { title: "'Bricolage Grotesque', " + SANS, body: "'Instrument Sans', " + SANS, mono: "'Bricolage Grotesque', " + SANS },
      bento: { title: "'Unbounded', " + SANS, body: "'Onest', " + SANS, mono: "'Unbounded', " + SANS },
      kokpit: { title: "'Schibsted Grotesk', " + SANS, body: "'Schibsted Grotesk', " + SANS, mono: "'JetBrains Mono', " + MONO },
      cam: { title: SANS, body: SANS, mono: SANS }
    };
    var PALETTES = {
      kul: { bg: '#E9EBEE', surface: '#F8F9FA', sunken: '#DEE1E6', hairline: '#CDD1D8', ink1: '#1A1E26', ink2: '#454C59', ink3: '#5C6370', accent: '#2C4A9E', accent2: '#B97F24', onAccent: '#FFFFFF', pos: '#17704F', neg: '#B3263A', warn: '#8A5A05', dark: false },
      grafit: { bg: '#E5E4E2', surface: '#F6F5F3', sunken: '#DAD9D6', hairline: '#C8C6C2', ink1: '#1B1C1E', ink2: '#44464A', ink3: '#5C5E62', accent: '#222428', accent2: '#D2601F', onAccent: '#F6F5F3', pos: '#196A48', neg: '#A5123F', warn: '#855505', dark: false },
      petrol: { bg: '#E6EAEA', surface: '#F7F9F9', sunken: '#DAE0E0', hairline: '#C7D0D0', ink1: '#14211F', ink2: '#3E4F4E', ink3: '#556665', accent: '#0D5560', accent2: '#B38219', onAccent: '#FFFFFF', pos: '#35701F', neg: '#B02A37', warn: '#855505', dark: false },
      murdum: { bg: '#EAE8EB', surface: '#F9F8FA', sunken: '#DFDBE2', hairline: '#CEC9D2', ink1: '#1F1725', ink2: '#4B4152', ink3: '#62586A', accent: '#4B2A63', accent2: '#BE6F82', onAccent: '#FFFFFF', pos: '#166C4C', neg: '#B3261E', warn: '#855505', dark: false },
      pudra: { bg: '#EFEEF3', surface: '#FBFAFC', sunken: '#E4E2EC', hairline: '#D6D3E0', ink1: '#23222F', ink2: '#4C4A5C', ink3: '#615F72', accent: '#5A55A0', accent2: '#CC7A5E', onAccent: '#FFFFFF', pos: '#1E7156', neg: '#B02A4A', warn: '#85580F', dark: false },
      antrasit: { bg: '#17181B', surface: '#212226', sunken: '#2B2D32', hairline: '#393B41', ink1: '#ECEDEF', ink2: '#BDBFC5', ink3: '#979AA2', accent: '#9DB7EA', accent2: '#E3B566', onAccent: '#14161B', pos: '#6FCF9F', neg: '#F58A94', warn: '#FFD18A', dark: true },
      kobalt: { bg: '#F3F5FA', surface: '#FFFFFF', sunken: '#E6EBF7', hairline: '#D3DAEA', ink1: '#0D1430', ink2: '#4A5475', ink3: '#596481', accent: '#2340F5', accent2: '#AA6900', onAccent: '#FFFFFF', pos: '#087451', neg: '#D9304A', warn: '#925907', dark: false },
      erik: { bg: '#F6EFF8', surface: '#FFFFFF', sunken: '#EBDCF1', hairline: '#DCC9E4', ink1: '#290A37', ink2: '#5E4669', ink3: '#695375', accent: '#7A1FB8', accent2: '#D95034', onAccent: '#FFFFFF', pos: '#12805B', neg: '#CF2B53', warn: '#A8650A', dark: false },
      gece: { bg: '#0B1022', surface: '#121A35', sunken: '#1B2549', hairline: '#263160', ink1: '#E8ECFF', ink2: '#B3BBDD', ink3: '#8D97C0', accent: '#8EA6FF', accent2: '#FFC857', onAccent: '#0B1022', pos: '#5EE0A8', neg: '#FF7D8C', warn: '#FFDC95', dark: true },
      mercan: { bg: '#FFF0EC', surface: '#FFFFFF', sunken: '#FFDFD7', hairline: '#F2CBC2', ink1: '#3A0B12', ink2: '#6E3C44', ink3: '#8C5860', accent: '#CF2942', accent2: '#136F63', onAccent: '#FFFFFF', pos: '#136F63', neg: '#7D1150', warn: '#A8650A', dark: false },
      orman: { bg: '#0E1C17', surface: '#152821', sunken: '#1D392E', hairline: '#28473A', ink1: '#EAF3EC', ink2: '#BCD1C3', ink3: '#93AE9F', accent: '#FF9E7A', accent2: '#D8E36B', onAccent: '#2A0E04', pos: '#72D6A3', neg: '#FF6FB0', warn: '#FFD38A', dark: true }
    };

    var styleId = localStorage.getItem('ht3-style');
    var paletteId = localStorage.getItem('ht3-palette');
    if (!STYLES.hasOwnProperty(styleId)) styleId = 'defter';
    if (!PALETTES.hasOwnProperty(paletteId)) paletteId = 'kul';
    var f = STYLES[styleId];
    var p = PALETTES[paletteId];
    var isDark = p.dark;
    var root = document.documentElement;

    if (isDark) { root.classList.add('dark'); } else { root.classList.remove('dark'); }
    root.setAttribute('data-theme', isDark ? 'dark' : 'light');
    root.setAttribute('data-style', styleId);
    root.setAttribute('data-palette', paletteId);
    root.style.colorScheme = isDark ? 'dark' : 'light';

    function rgb(hex) {
      var m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
      return m ? parseInt(m[1], 16) + ', ' + parseInt(m[2], 16) + ', ' + parseInt(m[3], 16) : '35, 64, 245';
    }
    function set(n, v) { root.style.setProperty(n, v); }
    set('--ledger-bg', p.bg);
    set('--ledger-surface', p.surface);
    set('--ledger-sunken', p.sunken);
    set('--ledger-hairline', p.hairline);
    set('--ledger-ink-1', p.ink1);
    set('--ledger-ink-2', p.ink2);
    set('--ledger-ink-3', p.ink3);
    set('--ledger-ink-inverse', p.bg);
    set('--ledger-pos', p.pos);
    set('--ledger-neg', p.neg);
    set('--ledger-warn', p.warn);
    set('--ink-narrative', p.ink3);
    set('--ledger-ink', p.ink1);
    set('--ledger-ink2', p.ink2);
    set('--ledger-ink3', p.ink3);
    set('--ledger-ink4', p.ink3);
    set('--ledger-bar', p.accent);
    set('--theme-accent', p.accent);
    set('--theme-accent-2', p.accent2);
    set('--theme-on-accent', p.onAccent);
    set('--theme-accent-strong', p.accent);
    set('--chart-current', p.accent);
    set('--theme-accent-rgb', rgb(p.accent));
    set('--theme-bg', p.bg);
    set('--theme-surface', p.surface);
    set('--theme-text-primary', p.ink1);
    set('--theme-text-secondary', p.ink2);
    set('--theme-gradient', 'linear-gradient(135deg, ' + p.bg + ', ' + p.sunken + ')');
    set('--theme-hero-gradient', 'linear-gradient(135deg, ' + p.ink1 + ' 0%, ' + p.accent + ' 58%, ' + p.surface + ' 100%)');
    set('--theme-blob-1', p.sunken);
    set('--theme-blob-2', p.accent);
    set('--theme-blob-3', p.surface);
    set('--font-title', f.title);
    set('--font-body', f.body);
    set('--font-financial', f.mono);
    set('--ledger-font-mono', f.mono);

    var meta = document.getElementById('theme-color-meta');
    var scheme = document.getElementById('color-scheme-meta');
    if (meta) meta.setAttribute('content', p.bg);
    if (scheme) scheme.setAttribute('content', isDark ? 'dark' : 'light');
  } catch (e) {}
})();
