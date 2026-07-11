import Foundation

/// Shared currency formatting. Payload amounts are already in TRY units
/// (milliunits ÷ 1000). Whole-lira, Turkish grouping, matches the web app.
enum Money {
    private static let formatter: NumberFormatter = {
        let f = NumberFormatter()
        f.numberStyle = .currency
        f.currencyCode = "TRY"
        f.currencySymbol = "₺"
        f.maximumFractionDigits = 0
        f.locale = Locale(identifier: "tr_TR")
        return f
    }()

    static func format(_ value: Double) -> String {
        formatter.string(from: NSNumber(value: value)) ?? "₺\(Int(value.rounded()))"
    }

    /// Compact form for chart labels: ₺1,2M / ₺12K / ₺450.
    static func abbreviated(_ value: Double) -> String {
        let abs = Swift.abs(value)
        if abs >= 1_000_000 { return "₺\((value / 1_000_000).formatted(.number.precision(.fractionLength(1))))M" }
        if abs >= 1_000 { return "₺\((value / 1_000).formatted(.number.precision(.fractionLength(1))))K" }
        return "₺\(Int(value.rounded()))"
    }
}
