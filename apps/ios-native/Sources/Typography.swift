import SwiftUI

/// Per-theme type scale. Mirrors the `--display-xl` / `--display-l` /
/// `--label-caps` custom properties in `index.css` and the theme font trios in
/// `utils/themes.ts`.
///
/// Every face is registered as `Family-Style` by `Tools/build-fonts.py`, so a
/// weight is addressed by exact PostScript name rather than by asking the system
/// to synthesize one. Sizes go through `relativeTo:` so Dynamic Type still
/// scales them.
struct Typography: Sendable, Equatable {
    let fonts: ThemeFonts

    enum Weight: Sendable {
        case regular, semibold, bold, extraBold

        var suffix: String {
            switch self {
            case .regular: return "Regular"
            case .semibold: return "SemiBold"
            case .bold: return "Bold"
            case .extraBold: return "ExtraBold"
            }
        }

        /// Used when a family does not ship this weight.
        var fallbacks: [String] {
            switch self {
            case .regular: return ["Regular", "Medium"]
            case .semibold: return ["SemiBold", "Medium", "Bold", "Regular"]
            case .bold: return ["Bold", "SemiBold", "Medium", "Regular"]
            case .extraBold: return ["ExtraBold", "Bold", "SemiBold", "Medium", "Regular"]
            }
        }

        var systemEquivalent: Font.Weight {
            switch self {
            case .regular: return .regular
            case .semibold: return .semibold
            case .bold: return .bold
            case .extraBold: return .heavy
            }
        }
    }

    /// Families that ship fewer weights than the four canonical ones. Rather
    /// than let iOS synthesize (which smears the outlines), fall back to the
    /// nearest real face the family actually has.
    private static let availableStyles: [String: Set<String>] = [
        "DMMono": ["Regular", "Medium"],
        "FragmentMono": ["Regular"],
        "IBMPlexMono": ["Regular", "SemiBold", "Bold"],
        "RedHatMono": ["Regular", "SemiBold", "Bold"],
        "SpaceGrotesk": ["Regular", "SemiBold", "Bold"],
        "SpaceMono": ["Regular", "Bold"],
        "SplineSansMono": ["Regular", "SemiBold", "Bold"],
    ]

    /// Internal rather than private so the test suite can assert every name
    /// this produces actually resolves against the bundled fonts — a typo here
    /// fails silently, falling back to the system face.
    func postScriptName(_ family: String, _ weight: Weight) -> String {
        guard let available = Self.availableStyles[family] else {
            return "\(family)-\(weight.suffix)"
        }
        let style = weight.fallbacks.first(where: available.contains) ?? "Regular"
        return "\(family)-\(style)"
    }

    private func font(_ family: String, _ weight: Weight, _ size: CGFloat, relativeTo style: Font.TextStyle) -> Font {
        .custom(postScriptName(family, weight), size: size, relativeTo: style)
    }

    // MARK: Scale

    /// `--display-xl`: 800 34/1.05, tracking −0.03em. The month glyph on Özet.
    var displayXL: Font { font(fonts.title, .extraBold, 34, relativeTo: .largeTitle) }
    /// Tracking for `displayXL`, in points at the base size (−0.03em × 34).
    var displayXLTracking: CGFloat { -1.02 }

    /// `--display-l`: the narrative paragraph face.
    var displayL: Font { font(fonts.title, .bold, 22, relativeTo: .title2) }
    var displayLTracking: CGFloat { -0.44 }

    /// `--label-caps`: 700 12/1.25, tracking 0.08em. Every section label.
    var labelCaps: Font { font(fonts.body, .bold, 12, relativeTo: .caption) }
    var labelCapsTracking: CGFloat { 0.96 }

    // MARK: Titles

    func title(_ size: CGFloat, _ weight: Weight = .bold) -> Font {
        font(fonts.title, weight, size, relativeTo: .headline)
    }

    // MARK: Body

    func body(_ size: CGFloat, _ weight: Weight = .regular) -> Font {
        font(fonts.body, weight, size, relativeTo: .body)
    }

    // MARK: Financial figures — always mono, always tabular

    func mono(_ size: CGFloat, _ weight: Weight = .bold) -> Font {
        font(fonts.mono, weight, size, relativeTo: .body).monospacedDigit()
    }
}

// MARK: - Convenience

extension View {
    /// Applies a scale entry together with its tracking, which the web bakes
    /// into the same custom property.
    func ledgerType(_ font: Font, tracking: CGFloat) -> some View {
        self.font(font).tracking(tracking)
    }
}
