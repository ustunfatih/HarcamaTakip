import SwiftUI

/// Ledger theme system — eight palettes, each with a light and a dark face plus
/// its own font pairing. Mirrors `utils/themes.ts`; the hex values there are the
/// contract, so port them verbatim rather than re-deriving.
///
/// A theme family is chosen by the user; **which face applies is decided by the
/// system**, not by an in-app toggle (decision 2, `REDESIGN-PLAN.md` §8). That
/// is why `AppTheme` no longer carries an `isDark` flag: the same family renders
/// light or dark depending on the environment's `colorScheme`.

// MARK: - Palette

/// The twelve semantic tokens every surface draws from. Nothing outside this
/// type should hard-code a color.
struct ThemePalette: Sendable, Equatable {
    /// Canvas behind everything.
    let bg: Color
    /// Raised card.
    let surface: Color
    /// Recessed well — progress tracks, stat tiles, chart bars.
    let sunken: Color
    /// Hairline dividers.
    let hairline: Color
    /// Primary / secondary / tertiary ink.
    let ink1: Color
    let ink2: Color
    let ink3: Color
    let accent: Color
    /// Spending down / under budget.
    let pos: Color
    /// Spending up / over budget.
    let neg: Color
    let warn: Color
    /// Muted ink for narrative connective text.
    let narrative: Color

    init(
        bg: UInt32, surface: UInt32, sunken: UInt32, hairline: Color,
        ink1: UInt32, ink2: UInt32, ink3: UInt32, accent: UInt32,
        pos: UInt32, neg: UInt32, warn: UInt32, narrative: UInt32
    ) {
        self.bg = Color(hex: bg)
        self.surface = Color(hex: surface)
        self.sunken = Color(hex: sunken)
        self.hairline = hairline
        self.ink1 = Color(hex: ink1)
        self.ink2 = Color(hex: ink2)
        self.ink3 = Color(hex: ink3)
        self.accent = Color(hex: accent)
        self.pos = Color(hex: pos)
        self.neg = Color(hex: neg)
        self.warn = Color(hex: warn)
        self.narrative = Color(hex: narrative)
    }
}

extension Color {
    init(hex: UInt32) {
        self.init(
            .sRGB,
            red: Double((hex >> 16) & 0xFF) / 255,
            green: Double((hex >> 8) & 0xFF) / 255,
            blue: Double(hex & 0xFF) / 255,
            opacity: 1
        )
    }

    /// Hairlines are specified as rgba() on the web; keep the alpha.
    static func hairline(_ hex: UInt32, _ opacity: Double) -> Color {
        Color(hex: hex).opacity(opacity)
    }
}

// MARK: - Font pairing

/// The three faces a theme dresses the UI in. Values are the *family* names of
/// the bundled TTFs; `apps/ios-native/Tools/build-fonts.py` emits one file per
/// weight with PostScript names of the form `Family-Style`.
struct ThemeFonts: Sendable, Equatable {
    let title: String
    let body: String
    let mono: String
}

// MARK: - Theme

enum AppTheme: String, CaseIterable, Identifiable, Sendable {
    case kagit, murekkep, lacivert, bahce, kehribar, gul, elektrik, deniz

    /// Resolves a stored value — a current id, a pre-redesign id, or junk — to a
    /// usable theme, so an existing install never lands on nothing. Mirrors
    /// `LEGACY_THEME_MAP` in `utils/themes.ts`. The mode those legacy ids implied
    /// is deliberately dropped: light/dark now follows the system.
    init?(rawValue: String) {
        if let exact = Self.allCases.first(where: { $0.rawValue == rawValue }) {
            self = exact
            return
        }
        switch rawValue {
        case "paper", "ink": self = .kagit
        case "glacier", "light", "turquoise", "serenity": self = .deniz
        case "blue", "navy", "cam": self = .lacivert
        case "forest", "green", "orman": self = .bahce
        case "safran", "orange", "altin", "yellow", "amber", "dusk": self = .kehribar
        case "kizil", "bordo", "red": self = .murekkep
        case "roseNight", "midnightRose", "nebula", "dark", "sakura", "lavanta", "mor": self = .gul
        case "void": self = .elektrik
        default: return nil
        }
    }

    static let `default`: AppTheme = .kagit

    var id: String { rawValue }

    var title: String {
        switch self {
        case .kagit: return "Kağıt"
        case .murekkep: return "Mürekkep"
        case .lacivert: return "Lacivert"
        case .bahce: return "Bahçe"
        case .kehribar: return "Kehribar"
        case .gul: return "Gül"
        case .elektrik: return "Elektrik"
        case .deniz: return "Deniz"
        }
    }

    /// Shown on the picker card, under the theme name.
    var fontNote: String {
        switch self {
        case .kagit: return "Geist + Geist Mono"
        case .murekkep: return "Newsreader + Plex Mono"
        case .lacivert: return "Space Grotesk + JetBrains"
        case .bahce: return "Bricolage + Red Hat Mono"
        case .kehribar: return "Sora + Spline Mono"
        case .gul: return "Gantari + Space Mono"
        case .elektrik: return "Archivo + Fragment Mono"
        case .deniz: return "Hanken Grotesk + DM Mono"
        }
    }

    var fonts: ThemeFonts {
        switch self {
        case .kagit: return ThemeFonts(title: "Geist", body: "Geist", mono: "GeistMono")
        case .murekkep: return ThemeFonts(title: "Newsreader", body: "AlbertSans", mono: "IBMPlexMono")
        case .lacivert: return ThemeFonts(title: "SpaceGrotesk", body: "SpaceGrotesk", mono: "JetBrainsMono")
        case .bahce: return ThemeFonts(title: "BricolageGrotesque", body: "HankenGrotesk", mono: "RedHatMono")
        case .kehribar: return ThemeFonts(title: "Sora", body: "Sora", mono: "SplineSansMono")
        case .gul: return ThemeFonts(title: "Gantari", body: "Gantari", mono: "SpaceMono")
        case .elektrik: return ThemeFonts(title: "Archivo", body: "Archivo", mono: "FragmentMono")
        case .deniz: return ThemeFonts(title: "HankenGrotesk", body: "HankenGrotesk", mono: "DMMono")
        }
    }

    var light: ThemePalette {
        switch self {
        case .kagit:
            return ThemePalette(bg: 0xF4F1EA, surface: 0xFFFFFF, sunken: 0xECE8DD, hairline: .hairline(0x141414, 0.10),
                                ink1: 0x141414, ink2: 0x5F5B50, ink3: 0x98937F, accent: 0x176B5B,
                                pos: 0x167458, neg: 0xC23E2E, warn: 0xA56A08, narrative: 0x8A8578)
        case .murekkep:
            return ThemePalette(bg: 0xF7F3E8, surface: 0xFFFDF6, sunken: 0xEDE6D2, hairline: .hairline(0x2E1C12, 0.12),
                                ink1: 0x221408, ink2: 0x5C4A38, ink3: 0x9C8A72, accent: 0x8E2F22,
                                pos: 0x3D6B35, neg: 0xB0301F, warn: 0x9A6B10, narrative: 0x8E7E66)
        case .lacivert:
            return ThemePalette(bg: 0xF2F4F8, surface: 0xFFFFFF, sunken: 0xE5E9F1, hairline: .hairline(0x141E3C, 0.10),
                                ink1: 0x101A30, ink2: 0x48546E, ink3: 0x8B94A9, accent: 0x3B66D4,
                                pos: 0x1E7E5A, neg: 0xC33E4B, warn: 0xA06B0A, narrative: 0x828BA0)
        case .bahce:
            return ThemePalette(bg: 0xF1F6EF, surface: 0xFFFFFF, sunken: 0xE2ECDE, hairline: .hairline(0x0F2814, 0.10),
                                ink1: 0x122417, ink2: 0x3F5C48, ink3: 0x84997F, accent: 0x3E7C4F,
                                pos: 0x2E7C46, neg: 0xBC4430, warn: 0x997710, narrative: 0x7F9280)
        case .kehribar:
            return ThemePalette(bg: 0xFAF5EC, surface: 0xFFFDF8, sunken: 0xF0E7D4, hairline: .hairline(0x3C2805, 0.11),
                                ink1: 0x241A05, ink2: 0x635230, ink3: 0xA08F68, accent: 0xB87F1E,
                                pos: 0x4C7C34, neg: 0xBE4128, warn: 0xA06A08, narrative: 0x93835F)
        case .gul:
            return ThemePalette(bg: 0xFAF2F4, surface: 0xFFFDFD, sunken: 0xF1E2E7, hairline: .hairline(0x3C0F1E, 0.10),
                                ink1: 0x2A0E18, ink2: 0x6C4553, ink3: 0xA98793, accent: 0xC25B7C,
                                pos: 0x2F7C57, neg: 0xBE3A3A, warn: 0x9C6C10, narrative: 0x9C8189)
        case .elektrik:
            return ThemePalette(bg: 0xF3F4F1, surface: 0xFFFFFF, sunken: 0xE5E7E0, hairline: .hairline(0x191E0F, 0.11),
                                ink1: 0x171A12, ink2: 0x4E543F, ink3: 0x8B9278, accent: 0x5F8F12,
                                pos: 0x3E7C2E, neg: 0xC2452B, warn: 0x98700C, narrative: 0x868D74)
        case .deniz:
            return ThemePalette(bg: 0xEFF6F6, surface: 0xFFFFFF, sunken: 0xDEEBEB, hairline: .hairline(0x0A2D2D, 0.10),
                                ink1: 0x0C2626, ink2: 0x3E5F5F, ink3: 0x7C9A9A, accent: 0x1E8E9E,
                                pos: 0x1E8060, neg: 0xC0453C, warn: 0x9A6E0C, narrative: 0x7A9494)
        }
    }

    var dark: ThemePalette {
        switch self {
        case .kagit:
            return ThemePalette(bg: 0x0B0B0C, surface: 0x151517, sunken: 0x060607, hairline: .hairline(0xFFFFFF, 0.10),
                                ink1: 0xFFFFFF, ink2: 0xC9C7C1, ink3: 0x9A9AA0, accent: 0x3FA88E,
                                pos: 0x30D158, neg: 0xFF6B5E, warn: 0xE8A13C, narrative: 0x9A9AA0)
        case .murekkep:
            return ThemePalette(bg: 0x14100C, surface: 0x1E1913, sunken: 0x0C0906, hairline: .hairline(0xFFF0DC, 0.11),
                                ink1: 0xF5EBDC, ink2: 0xC9B9A4, ink3: 0x8F8170, accent: 0xD96C52,
                                pos: 0x7FC77A, neg: 0xF08070, warn: 0xE0B060, narrative: 0x8F8170)
        case .lacivert:
            return ThemePalette(bg: 0x080B12, surface: 0x11151F, sunken: 0x04060A, hairline: .hairline(0xC8D7FF, 0.10),
                                ink1: 0xEFF3FF, ink2: 0xB4BDD2, ink3: 0x7A8299, accent: 0x7FA4FF,
                                pos: 0x4ADE93, neg: 0xFF7080, warn: 0xE8B44C, narrative: 0x7A8299)
        case .bahce:
            return ThemePalette(bg: 0x0A0F0A, surface: 0x131A13, sunken: 0x050805, hairline: .hairline(0xD2F0D7, 0.10),
                                ink1: 0xEBF5EC, ink2: 0xB5C9B8, ink3: 0x748A77, accent: 0x6DBB7F,
                                pos: 0x5FD489, neg: 0xF07A62, warn: 0xDDB050, narrative: 0x748A77)
        case .kehribar:
            return ThemePalette(bg: 0x100C05, surface: 0x1A150B, sunken: 0x080604, hairline: .hairline(0xFFEBBE, 0.10),
                                ink1: 0xFCF2DC, ink2: 0xCBBA94, ink3: 0x8F8163, accent: 0xE8B45A,
                                pos: 0x8ACB6E, neg: 0xF27F62, warn: 0xE5B252, narrative: 0x8F8163)
        case .gul:
            return ThemePalette(bg: 0x120A0E, surface: 0x1C1216, sunken: 0x090507, hairline: .hairline(0xFFD7E6, 0.10),
                                ink1: 0xFBEDF2, ink2: 0xD2B4BF, ink3: 0x8F757E, accent: 0xE4849F,
                                pos: 0x5FD494, neg: 0xFF7A70, warn: 0xE2AF54, narrative: 0x8F757E)
        case .elektrik:
            return ThemePalette(bg: 0x0A0C08, surface: 0x13160F, sunken: 0x050604, hairline: .hairline(0xE6FFBE, 0.10),
                                ink1: 0xF1F7E4, ink2: 0xC0C9AB, ink3: 0x7D8569, accent: 0x9BE334,
                                pos: 0x7ADE5A, neg: 0xF07456, warn: 0xE0C24E, narrative: 0x7D8569)
        case .deniz:
            return ThemePalette(bg: 0x06100F, surface: 0x0F1A19, sunken: 0x030808, hairline: .hairline(0xC8F5F0, 0.10),
                                ink1: 0xE8F7F5, ink2: 0xAECCC8, ink3: 0x6E8B88, accent: 0x4FC6D4,
                                pos: 0x4ADEA0, neg: 0xF5766A, warn: 0xE0B455, narrative: 0x6E8B88)
        }
    }

    func palette(for scheme: ColorScheme) -> ThemePalette {
        scheme == .dark ? dark : light
    }
}

// MARK: - Category palette

/// The twelve muted category colors from the web (`MUTED_PALETTE` in
/// `MobileCategoryRow.tsx`). Assigned by index, so a category keeps its color as
/// long as its rank holds — the payload carries no color of its own.
enum CategoryPalette {
    static let colors: [Color] = [
        Color(hex: 0x7C8C74), Color(hex: 0xB07A6B), Color(hex: 0x8C7A9A), Color(hex: 0xC8A36F),
        Color(hex: 0x6B8C94), Color(hex: 0x9A8476), Color(hex: 0x7689A8), Color(hex: 0xA8856B),
        Color(hex: 0x748C84), Color(hex: 0x9A7A7A), Color(hex: 0x8C9474), Color(hex: 0x6B7A8C),
    ]

    static func color(at index: Int) -> Color {
        colors[((index % colors.count) + colors.count) % colors.count]
    }
}

// MARK: - Environment

/// The resolved palette + typography for the current theme *and* color scheme.
/// Views read this rather than reaching for `AppTheme` directly, so the
/// light/dark decision happens in exactly one place.
struct ThemeContext: Sendable, Equatable {
    let theme: AppTheme
    let palette: ThemePalette
    let typography: Typography

    init(theme: AppTheme, scheme: ColorScheme) {
        self.theme = theme
        self.palette = theme.palette(for: scheme)
        self.typography = Typography(fonts: theme.fonts)
    }

    static let fallback = ThemeContext(theme: .default, scheme: .light)

    // Token shorthands so call sites read `theme.ink1` rather than
    // `theme.palette.ink1`. These are the *only* colors views may use.
    var bg: Color { palette.bg }
    var surface: Color { palette.surface }
    var sunken: Color { palette.sunken }
    var hairline: Color { palette.hairline }
    var ink1: Color { palette.ink1 }
    var ink2: Color { palette.ink2 }
    var ink3: Color { palette.ink3 }
    var accent: Color { palette.accent }
    var pos: Color { palette.pos }
    var neg: Color { palette.neg }
    var warn: Color { palette.warn }
    var narrative: Color { palette.narrative }

    /// Spending direction color: up is bad in a spending report.
    func direction(up: Bool) -> Color { up ? palette.neg : palette.pos }
}

private struct ThemeContextKey: EnvironmentKey {
    static let defaultValue = ThemeContext.fallback
}

extension EnvironmentValues {
    var themeContext: ThemeContext {
        get { self[ThemeContextKey.self] }
        set { self[ThemeContextKey.self] = newValue }
    }
}

extension View {
    /// Resolves `theme` against the current color scheme and publishes it.
    func themeContext(_ theme: AppTheme) -> some View {
        modifier(ThemeContextModifier(theme: theme))
    }
}

private struct ThemeContextModifier: ViewModifier {
    @Environment(\.colorScheme) private var colorScheme
    let theme: AppTheme

    func body(content: Content) -> some View {
        content.environment(\.themeContext, ThemeContext(theme: theme, scheme: colorScheme))
    }
}
