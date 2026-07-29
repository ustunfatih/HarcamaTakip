import ActivityKit
import Foundation

/// Live Activity for an imminent large payment.
///
/// This is the clearest example of something the PWA cannot do at all: a
/// countdown living on the Lock Screen and in the Dynamic Island, updated by
/// the system, without the app running. The `upcoming` payload already carries
/// everything it needs (REDESIGN-PLAN §7.4).
///
/// Lives in `Shared` because both the app (which starts and ends activities)
/// and the widget extension (which renders them) must see the same type.
struct PaymentActivityAttributes: ActivityAttributes {
    /// Fixed for the life of the activity.
    let payee: String
    let categoryName: String
    /// `YYYY-MM-DD`, matching every other date in the payload.
    let dueDateKey: String

    /// Updated as the date approaches.
    struct ContentState: Codable, Hashable {
        let amountLabel: String
        let daysUntil: Int
        /// True once the payment is due today or overdue.
        let isDue: Bool

        var headline: String {
            if isDue { return "Bugün ödenecek" }
            if daysUntil == 1 { return "Yarın ödenecek" }
            return "\(daysUntil) gün kaldı"
        }
    }
}
