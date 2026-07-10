import SwiftUI

enum AppTheme: String, CaseIterable, Identifiable, Sendable {
    case dusk, void, midnightRose, sakura, glacier, serenity

    var id: String { rawValue }

    var title: String {
        switch self {
        case .dusk: return "Dusk"
        case .void: return "Void"
        case .midnightRose: return "Midnight Rose"
        case .sakura: return "Sakura"
        case .glacier: return "Glacier"
        case .serenity: return "Serenity"
        }
    }

    var accent: Color {
        switch self {
        case .dusk: return Color(red: 0.91, green: 0.52, blue: 0.35)
        case .void: return Color(red: 0.73, green: 1.0, blue: 0.16)
        case .midnightRose: return Color(red: 0.83, green: 0.38, blue: 0.54)
        case .sakura: return Color(red: 0.76, green: 0.40, blue: 0.55)
        case .glacier: return Color(red: 0.29, green: 0.62, blue: 0.73)
        case .serenity: return Color(red: 0.48, green: 0.69, blue: 0.83)
        }
    }

    var background: Color {
        switch self {
        case .dusk: return Color(red: 0.055, green: 0.04, blue: 0.025)
        case .void: return .black
        case .midnightRose: return Color(red: 0.04, green: 0.02, blue: 0.06)
        case .sakura: return Color(red: 0.99, green: 0.96, blue: 0.97)
        case .glacier: return Color(red: 0.96, green: 0.98, blue: 0.99)
        case .serenity: return Color(red: 0.94, green: 0.96, blue: 0.97)
        }
    }

    var isDark: Bool { [.dusk, .void, .midnightRose].contains(self) }
}

struct AppThemeKey: EnvironmentKey {
    static let defaultValue = AppTheme.glacier
}

extension EnvironmentValues {
    var appTheme: AppTheme {
        get { self[AppThemeKey.self] }
        set { self[AppThemeKey.self] = newValue }
    }
}
