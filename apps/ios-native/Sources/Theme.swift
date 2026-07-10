import SwiftUI

enum AppTheme: String, CaseIterable, Identifiable, Sendable {
    case paper, ink, forest, roseNight, safran, glacier

    init?(rawValue: String) {
        switch rawValue {
        case "dusk", "void": self = .ink
        case "midnightRose", "sakura": self = .roseNight
        case "serenity": self = .glacier
        default:
            guard let theme = Self.allCases.first(where: { $0.rawValue == rawValue }) else { return nil }
            self = theme
        }
    }

    var id: String { rawValue }

    var title: String {
        switch self {
        case .paper: return "Kağıt"
        case .ink: return "Gece"
        case .forest: return "Orman"
        case .roseNight: return "Rose Night"
        case .safran: return "Safran"
        case .glacier: return "Glacier"
        }
    }

    var accent: Color {
        switch self {
        case .paper: return Color(red: 0.13, green: 0.27, blue: 0.87)
        case .ink: return Color(red: 1.0, green: 0.30, blue: 0.24)
        case .forest: return Color(red: 0.18, green: 0.43, blue: 0.31)
        case .roseNight: return Color(red: 0.83, green: 0.38, blue: 0.54)
        case .safran: return Color(red: 0.83, green: 0.44, blue: 0.04)
        case .glacier: return Color(red: 0.29, green: 0.62, blue: 0.73)
        }
    }

    var background: Color {
        switch self {
        case .paper: return Color(red: 0.957, green: 0.945, blue: 0.918)
        case .ink: return Color(red: 0.043, green: 0.043, blue: 0.047)
        case .forest: return Color(red: 0.949, green: 0.965, blue: 0.937)
        case .roseNight: return Color(red: 0.04, green: 0.02, blue: 0.06)
        case .safran: return Color(red: 0.992, green: 0.965, blue: 0.925)
        case .glacier: return Color(red: 0.94, green: 0.965, blue: 0.98)
        }
    }

    var isDark: Bool { self == .ink || self == .roseNight }
    var textPrimary: Color { isDark ? .white : Color.black.opacity(0.88) }
    var textSecondary: Color { isDark ? .white.opacity(0.62) : Color.black.opacity(0.56) }
    var sheetBackground: Color { isDark ? Color.white.opacity(0.94) : Color.white.opacity(0.78) }
    var sheetTextPrimary: Color { isDark ? .black.opacity(0.9) : textPrimary }
    var sheetTextSecondary: Color { isDark ? .black.opacity(0.56) : textSecondary }
    var hairline: Color { isDark ? .white.opacity(0.14) : .black.opacity(0.12) }
}

struct AppThemeKey: EnvironmentKey {
    static let defaultValue = AppTheme.paper
}

extension EnvironmentValues {
    var appTheme: AppTheme {
        get { self[AppThemeKey.self] }
        set { self[AppThemeKey.self] = newValue }
    }
}
