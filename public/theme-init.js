(function () {
  try {
    // Mirrors utils/themes.ts so the first paint already carries the right
    // palette and fonts. Keep both in sync when either changes.
    var FONT_PAIRINGS = {
      "geist-signal": {
        "title": "'Geist', -apple-system, BlinkMacSystemFont, sans-serif",
        "body": "'Geist', -apple-system, BlinkMacSystemFont, sans-serif",
        "mono": "'Geist Mono', ui-monospace, SFMono-Regular, Menlo, monospace"
      },
      "newsreader-albert": {
        "title": "'Newsreader', Georgia, 'Times New Roman', serif",
        "body": "'Albert Sans', -apple-system, BlinkMacSystemFont, sans-serif",
        "mono": "'IBM Plex Mono', ui-monospace, Menlo, monospace"
      },
      "archivo-fragment": {
        "title": "'Archivo', -apple-system, BlinkMacSystemFont, sans-serif",
        "body": "'Archivo', -apple-system, BlinkMacSystemFont, sans-serif",
        "mono": "'Fragment Mono', ui-monospace, Menlo, monospace"
      },
      "news-space": {
        "title": "'Newsreader', Georgia, 'Times New Roman', serif",
        "body": "'Space Grotesk', -apple-system, BlinkMacSystemFont, sans-serif",
        "mono": "'DM Mono', ui-monospace, Menlo, monospace"
      },
      "space-albert": {
        "title": "'Space Grotesk', -apple-system, BlinkMacSystemFont, sans-serif",
        "body": "'Albert Sans', -apple-system, BlinkMacSystemFont, sans-serif",
        "mono": "'JetBrains Mono', ui-monospace, Menlo, monospace"
      }
    };
    var THEMES = {
      "kagit": {
            "light": {
                  "bg": "#F4F1EA",
                  "surface": "#FFFFFF",
                  "sunken": "#ECE8DD",
                  "hairline": "rgba(20,20,20,0.10)",
                  "ink1": "#141414",
                  "ink2": "#5F5B50",
                  "ink3": "#98937F",
                  "accent": "#176B5B",
                  "pos": "#167458",
                  "neg": "#C23E2E",
                  "warn": "#A56A08",
                  "narrative": "#8A8578"
            },
            "dark": {
                  "bg": "#0B0B0C",
                  "surface": "#151517",
                  "sunken": "#060607",
                  "hairline": "rgba(255,255,255,0.10)",
                  "ink1": "#FFFFFF",
                  "ink2": "#C9C7C1",
                  "ink3": "#9A9AA0",
                  "accent": "#3FA88E",
                  "pos": "#30D158",
                  "neg": "#FF6B5E",
                  "warn": "#E8A13C",
                  "narrative": "#9A9AA0"
            },
            "fonts": {
                  "title": "'Geist', -apple-system, BlinkMacSystemFont, sans-serif",
                  "body": "'Geist', -apple-system, BlinkMacSystemFont, sans-serif",
                  "mono": "'Geist Mono', ui-monospace, SFMono-Regular, Menlo, monospace"
            }
      },
      "murekkep": {
            "light": {
                  "bg": "#F7F3E8",
                  "surface": "#FFFDF6",
                  "sunken": "#EDE6D2",
                  "hairline": "rgba(46,28,18,0.12)",
                  "ink1": "#221408",
                  "ink2": "#5C4A38",
                  "ink3": "#9C8A72",
                  "accent": "#8E2F22",
                  "pos": "#3D6B35",
                  "neg": "#B0301F",
                  "warn": "#9A6B10",
                  "narrative": "#8E7E66"
            },
            "dark": {
                  "bg": "#14100C",
                  "surface": "#1E1913",
                  "sunken": "#0C0906",
                  "hairline": "rgba(255,240,220,0.11)",
                  "ink1": "#F5EBDC",
                  "ink2": "#C9B9A4",
                  "ink3": "#8F8170",
                  "accent": "#D96C52",
                  "pos": "#7FC77A",
                  "neg": "#F08070",
                  "warn": "#E0B060",
                  "narrative": "#8F8170"
            },
            "fonts": {
                  "title": "'Newsreader', Georgia, 'Times New Roman', serif",
                  "body": "'Albert Sans', -apple-system, sans-serif",
                  "mono": "'IBM Plex Mono', ui-monospace, Menlo, monospace"
            }
      },
      "lacivert": {
            "light": {
                  "bg": "#F2F4F8",
                  "surface": "#FFFFFF",
                  "sunken": "#E5E9F1",
                  "hairline": "rgba(20,30,60,0.10)",
                  "ink1": "#101A30",
                  "ink2": "#48546E",
                  "ink3": "#8B94A9",
                  "accent": "#3B66D4",
                  "pos": "#1E7E5A",
                  "neg": "#C33E4B",
                  "warn": "#A06B0A",
                  "narrative": "#828BA0"
            },
            "dark": {
                  "bg": "#080B12",
                  "surface": "#11151F",
                  "sunken": "#04060A",
                  "hairline": "rgba(200,215,255,0.10)",
                  "ink1": "#EFF3FF",
                  "ink2": "#B4BDD2",
                  "ink3": "#7A8299",
                  "accent": "#7FA4FF",
                  "pos": "#4ADE93",
                  "neg": "#FF7080",
                  "warn": "#E8B44C",
                  "narrative": "#7A8299"
            },
            "fonts": {
                  "title": "'Space Grotesk', -apple-system, sans-serif",
                  "body": "'Space Grotesk', -apple-system, sans-serif",
                  "mono": "'JetBrains Mono', ui-monospace, Menlo, monospace"
            }
      },
      "bahce": {
            "light": {
                  "bg": "#F1F6EF",
                  "surface": "#FFFFFF",
                  "sunken": "#E2ECDE",
                  "hairline": "rgba(15,40,20,0.10)",
                  "ink1": "#122417",
                  "ink2": "#3F5C48",
                  "ink3": "#84997F",
                  "accent": "#3E7C4F",
                  "pos": "#2E7C46",
                  "neg": "#BC4430",
                  "warn": "#997710",
                  "narrative": "#7F9280"
            },
            "dark": {
                  "bg": "#0A0F0A",
                  "surface": "#131A13",
                  "sunken": "#050805",
                  "hairline": "rgba(210,240,215,0.10)",
                  "ink1": "#EBF5EC",
                  "ink2": "#B5C9B8",
                  "ink3": "#748A77",
                  "accent": "#6DBB7F",
                  "pos": "#5FD489",
                  "neg": "#F07A62",
                  "warn": "#DDB050",
                  "narrative": "#748A77"
            },
            "fonts": {
                  "title": "'Bricolage Grotesque', -apple-system, sans-serif",
                  "body": "'Hanken Grotesk', -apple-system, sans-serif",
                  "mono": "'Red Hat Mono', ui-monospace, Menlo, monospace"
            }
      },
      "kehribar": {
            "light": {
                  "bg": "#FAF5EC",
                  "surface": "#FFFDF8",
                  "sunken": "#F0E7D4",
                  "hairline": "rgba(60,40,5,0.11)",
                  "ink1": "#241A05",
                  "ink2": "#635230",
                  "ink3": "#A08F68",
                  "accent": "#B87F1E",
                  "pos": "#4C7C34",
                  "neg": "#BE4128",
                  "warn": "#A06A08",
                  "narrative": "#93835F"
            },
            "dark": {
                  "bg": "#100C05",
                  "surface": "#1A150B",
                  "sunken": "#080604",
                  "hairline": "rgba(255,235,190,0.10)",
                  "ink1": "#FCF2DC",
                  "ink2": "#CBBA94",
                  "ink3": "#8F8163",
                  "accent": "#E8B45A",
                  "pos": "#8ACB6E",
                  "neg": "#F27F62",
                  "warn": "#E5B252",
                  "narrative": "#8F8163"
            },
            "fonts": {
                  "title": "'Sora', -apple-system, sans-serif",
                  "body": "'Sora', -apple-system, sans-serif",
                  "mono": "'Spline Sans Mono', ui-monospace, Menlo, monospace"
            }
      },
      "gul": {
            "light": {
                  "bg": "#FAF2F4",
                  "surface": "#FFFDFD",
                  "sunken": "#F1E2E7",
                  "hairline": "rgba(60,15,30,0.10)",
                  "ink1": "#2A0E18",
                  "ink2": "#6C4553",
                  "ink3": "#A98793",
                  "accent": "#C25B7C",
                  "pos": "#2F7C57",
                  "neg": "#BE3A3A",
                  "warn": "#9C6C10",
                  "narrative": "#9C8189"
            },
            "dark": {
                  "bg": "#120A0E",
                  "surface": "#1C1216",
                  "sunken": "#090507",
                  "hairline": "rgba(255,215,230,0.10)",
                  "ink1": "#FBEDF2",
                  "ink2": "#D2B4BF",
                  "ink3": "#8F757E",
                  "accent": "#E4849F",
                  "pos": "#5FD494",
                  "neg": "#FF7A70",
                  "warn": "#E2AF54",
                  "narrative": "#8F757E"
            },
            "fonts": {
                  "title": "'Gantari', -apple-system, sans-serif",
                  "body": "'Gantari', -apple-system, sans-serif",
                  "mono": "'Space Mono', ui-monospace, Menlo, monospace"
            }
      },
      "elektrik": {
            "light": {
                  "bg": "#F3F4F1",
                  "surface": "#FFFFFF",
                  "sunken": "#E5E7E0",
                  "hairline": "rgba(25,30,15,0.11)",
                  "ink1": "#171A12",
                  "ink2": "#4E543F",
                  "ink3": "#8B9278",
                  "accent": "#5F8F12",
                  "pos": "#3E7C2E",
                  "neg": "#C2452B",
                  "warn": "#98700C",
                  "narrative": "#868D74"
            },
            "dark": {
                  "bg": "#0A0C08",
                  "surface": "#13160F",
                  "sunken": "#050604",
                  "hairline": "rgba(230,255,190,0.10)",
                  "ink1": "#F1F7E4",
                  "ink2": "#C0C9AB",
                  "ink3": "#7D8569",
                  "accent": "#9BE334",
                  "pos": "#7ADE5A",
                  "neg": "#F07456",
                  "warn": "#E0C24E",
                  "narrative": "#7D8569"
            },
            "fonts": {
                  "title": "'Archivo', -apple-system, sans-serif",
                  "body": "'Archivo', -apple-system, sans-serif",
                  "mono": "'Fragment Mono', ui-monospace, Menlo, monospace"
            }
      },
      "deniz": {
            "light": {
                  "bg": "#EFF6F6",
                  "surface": "#FFFFFF",
                  "sunken": "#DEEBEB",
                  "hairline": "rgba(10,45,45,0.10)",
                  "ink1": "#0C2626",
                  "ink2": "#3E5F5F",
                  "ink3": "#7C9A9A",
                  "accent": "#1E8E9E",
                  "pos": "#1E8060",
                  "neg": "#C0453C",
                  "warn": "#9A6E0C",
                  "narrative": "#7A9494"
            },
            "dark": {
                  "bg": "#06100F",
                  "surface": "#0F1A19",
                  "sunken": "#030808",
                  "hairline": "rgba(200,245,240,0.10)",
                  "ink1": "#E8F7F5",
                  "ink2": "#AECCC8",
                  "ink3": "#6E8B88",
                  "accent": "#4FC6D4",
                  "pos": "#4ADEA0",
                  "neg": "#F5766A",
                  "warn": "#E0B455",
                  "narrative": "#6E8B88"
            },
            "fonts": {
                  "title": "'Hanken Grotesk', -apple-system, sans-serif",
                  "body": "'Hanken Grotesk', -apple-system, sans-serif",
                  "mono": "'DM Mono', ui-monospace, Menlo, monospace"
            }
      },
      "contra": {
            "light": {
                  "bg": "#F7F7F4",
                  "surface": "#FFFFFF",
                  "sunken": "#F0F0EC",
                  "hairline": "rgba(24,25,31,0.18)",
                  "ink1": "#18191F",
                  "ink2": "#595C66",
                  "ink3": "#8D919D",
                  "accent": "#267C70",
                  "bar": "#3D9D8C",
                  "pos": "#157762",
                  "neg": "#C74C4A",
                  "warn": "#9A7100",
                  "narrative": "#737782"
            },
            "dark": {
                  "bg": "#17181D",
                  "surface": "#23252C",
                  "sunken": "#1D1F25",
                  "hairline": "rgba(244,243,238,0.18)",
                  "ink1": "#F4F3EE",
                  "ink2": "#B0B1B6",
                  "ink3": "#7E838E",
                  "accent": "#3FA88E",
                  "bar": "#72F2CE",
                  "pos": "#72E0BD",
                  "neg": "#FF9C9A",
                  "warn": "#FFD45B",
                  "narrative": "#8E929B"
            },
            "amoled": {
                  "bg": "#000000",
                  "surface": "#0D0E10",
                  "sunken": "#090A0C",
                  "hairline": "rgba(245,246,238,0.16)",
                  "ink1": "#F5F6EE",
                  "ink2": "#A5AAA4",
                  "ink3": "#5F655F",
                  "accent": "#6B8D0D",
                  "bar": "#B8FF31",
                  "pos": "#B8FF31",
                  "neg": "#FF6B6B",
                  "warn": "#FFE45C",
                  "narrative": "#7A8078"
            },
            "fonts": {
                  "title": "'Bricolage Grotesque', -apple-system, sans-serif",
                  "body": "'Albert Sans', -apple-system, sans-serif",
                  "mono": "'IBM Plex Mono', ui-monospace, Menlo, monospace"
            }
      }
};
    var LEGACY = {"paper": ["kagit", "light"], "ink": ["kagit", "dark"], "glacier": ["deniz", "light"], "light": ["deniz", "light"], "blue": ["lacivert", "light"], "turquoise": ["deniz", "light"], "navy": ["lacivert", "dark"], "forest": ["bahce", "light"], "green": ["bahce", "light"], "orman": ["bahce", "light"], "safran": ["kehribar", "light"], "orange": ["kehribar", "light"], "altin": ["kehribar", "light"], "yellow": ["kehribar", "light"], "amber": ["kehribar", "dark"], "dusk": ["kehribar", "dark"], "kizil": ["murekkep", "dark"], "bordo": ["murekkep", "light"], "red": ["murekkep", "light"], "roseNight": ["gul", "dark"], "midnightRose": ["gul", "dark"], "nebula": ["gul", "dark"], "dark": ["gul", "dark"], "sakura": ["gul", "light"], "serenity": ["deniz", "light"], "lavanta": ["gul", "light"], "mor": ["gul", "dark"], "cam": ["lacivert", "dark"], "void": ["elektrik", "dark"]};

    var savedTheme = localStorage.getItem('theme');
    var savedMode = localStorage.getItem('themeMode');
    var savedFontPairing = localStorage.getItem('fontPairing');
    var systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

    var themeId = 'kagit';
    var mode = (savedMode === 'dark' || savedMode === 'light' || savedMode === 'amoled') ? savedMode : (systemDark ? 'dark' : 'light');

    if (savedTheme && THEMES[savedTheme]) {
      themeId = savedTheme;
    } else if (savedTheme && LEGACY[savedTheme]) {
      themeId = LEGACY[savedTheme][0];
      if (savedMode !== 'dark' && savedMode !== 'light' && savedMode !== 'amoled') mode = LEGACY[savedTheme][1];
    }

    var theme = THEMES[themeId];
    var fontPairing = FONT_PAIRINGS[savedFontPairing] || FONT_PAIRINGS['geist-signal'];
    if (mode === 'amoled' && !theme.amoled) mode = 'dark';
    var p = mode === 'amoled' && theme.amoled ? theme.amoled : mode === 'dark' ? theme.dark : theme.light;
    var isDark = mode !== 'light';
    var root = document.documentElement;

    if (isDark) { root.classList.add('dark'); } else { root.classList.remove('dark'); }
    root.setAttribute('data-theme', isDark ? 'dark' : 'light');
    root.setAttribute('data-theme-mode', mode);
    root.setAttribute('data-accent', themeId);
    root.setAttribute('data-font-pairing', savedFontPairing && FONT_PAIRINGS[savedFontPairing] ? savedFontPairing : 'geist-signal');
    root.style.colorScheme = isDark ? 'dark' : 'light';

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
    set('--ink-narrative', p.narrative);
    set('--ledger-ink', p.ink1);
    set('--ledger-ink2', p.ink2);
    set('--ledger-ink3', p.ink3);
    set('--ledger-ink4', p.ink3);
    set('--ledger-bar', p.bar || p.accent);
    set('--theme-accent', p.accent);
    set('--theme-accent-strong', p.bar || p.accent);
    set('--chart-current', p.bar || p.accent);
    set('--theme-bg', p.bg);
    set('--theme-surface', p.surface);
    set('--theme-text-primary', p.ink1);
    set('--theme-text-secondary', p.ink2);
    set('--theme-gradient', 'linear-gradient(135deg, ' + p.bg + ', ' + p.sunken + ')');
    set('--theme-hero-gradient', 'linear-gradient(135deg, ' + p.ink1 + ' 0%, ' + p.accent + ' 58%, ' + p.surface + ' 100%)');
    set('--theme-blob-1', p.sunken);
    set('--theme-blob-2', p.accent);
    set('--theme-blob-3', p.surface);
    set('--font-title', fontPairing.title);
    set('--font-body', fontPairing.body);
    set('--font-financial', fontPairing.mono);
    set('--ledger-font-mono', fontPairing.mono);

    var meta = document.getElementById('theme-color-meta');
    var scheme = document.getElementById('color-scheme-meta');
    if (meta) meta.setAttribute('content', p.bg);
    if (scheme) scheme.setAttribute('content', isDark ? 'dark' : 'light');
  } catch (e) {}
})();
