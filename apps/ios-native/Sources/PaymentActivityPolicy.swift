import Foundation

/// Rules for which payment, if any, deserves a Live Activity.
///
/// Deliberately conservative: a Live Activity occupies the Lock Screen, so it
/// is reserved for a payment that is both **soon** and **large enough to
/// matter**. Showing one for every small recurring charge would train the user
/// to ignore it.
enum PaymentActivityPolicy {
    /// Only payments within this many days qualify.
    static let horizonDays = 5
    /// A payment must be at least this share of the 30-day total to qualify,
    /// so "large" is relative to the household rather than a fixed lira figure.
    static let significantShare = 0.2
    /// …and at least this much in absolute terms, so a quiet month does not
    /// promote a trivial payment.
    static let minimumAmount: Double = 500

    /// The payment worth surfacing, or nil when none qualifies.
    /// `items` should already be the upcoming list; `today` is injectable for
    /// tests.
    static func candidate(
        from items: [MobileUpcomingItem],
        todayKey: String,
        horizonKey: String
    ) -> MobileUpcomingItem? {
        let window = items
            .filter { $0.date >= todayKey && $0.date <= horizonKey }
            .sorted { $0.date < $1.date }
        guard !window.isEmpty else { return nil }

        // Share is measured against the whole upcoming list, not just the
        // window, so "significant" means significant for the month.
        let monthTotal = items.reduce(0) { $0 + $1.amountValue }
        guard monthTotal > 0 else { return nil }

        return window
            .filter { $0.amountValue >= minimumAmount && ($0.amountValue / monthTotal) >= significantShare }
            .max { $0.amountValue < $1.amountValue }
    }
}
