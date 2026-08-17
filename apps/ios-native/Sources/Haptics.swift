import UIKit

/// Thin wrapper over UIKit feedback generators. Native advantage over the PWA.
@MainActor
enum Haptics {
    static func light() {
        UIImpactFeedbackGenerator(style: .light).impactOccurred()
    }

    static func selection() {
        UISelectionFeedbackGenerator().selectionChanged()
        SoundEffects.shared.play(.select)
    }

    static func success() {
        UINotificationFeedbackGenerator().notificationOccurred(.success)
        SoundEffects.shared.play(.success)
    }

    static func warning() {
        UINotificationFeedbackGenerator().notificationOccurred(.warning)
        SoundEffects.shared.play(.error)
    }
}
