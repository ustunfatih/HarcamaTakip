import Foundation

/// Compact report snapshot shared between the app and the widget/Lock Screen
/// extension via an App Group. The app writes it after every successful
/// refresh; the widget timeline reads it (no network in the widget).
struct WidgetSnapshot: Codable, Equatable {
    struct Category: Codable, Equatable, Identifiable {
        var id: String { name }
        let name: String
        let amountLabel: String
        let sharePercent: Int
    }

    let periodLabel: String
    let totalLabel: String
    let deltaLabel: String
    let deltaIsPositive: Bool          // true = spent more than previous period
    let topCategories: [Category]
    let budgetRiskLabel: String?
    let upcomingLabel: String?
    let updatedAtLabel: String

    static let appGroup = "group.com.ustunfatih.harcamatakip"
    static let storageKey = "widgetSnapshot.v1"

    static func read() -> WidgetSnapshot? {
        guard let defaults = UserDefaults(suiteName: appGroup),
              let data = defaults.data(forKey: storageKey) else { return nil }
        return try? JSONDecoder().decode(WidgetSnapshot.self, from: data)
    }

    func save() {
        guard let defaults = UserDefaults(suiteName: WidgetSnapshot.appGroup),
              let data = try? JSONEncoder().encode(self) else { return }
        defaults.set(data, forKey: WidgetSnapshot.storageKey)
    }

    /// Placeholder shown before the app has ever written a snapshot.
    static let placeholder = WidgetSnapshot(
        periodLabel: "Bu ay",
        totalLabel: "₺—",
        deltaLabel: "Veri bekleniyor",
        deltaIsPositive: false,
        topCategories: [],
        budgetRiskLabel: nil,
        upcomingLabel: nil,
        updatedAtLabel: ""
    )
}
