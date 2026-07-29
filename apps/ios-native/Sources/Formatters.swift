import Foundation

/// Payload day keys. Every date the bootstrap emits is a plain `YYYY-MM-DD`
/// string (`toDateString` in `server/mobileReportBootstrap.js`), so keys sort
/// lexicographically in calendar order and can be compared without parsing.
enum DayKey {
    static func from(_ date: Date) -> String {
        let parts = Calendar.current.dateComponents([.year, .month, .day], from: date)
        let year = parts.year ?? 0
        let month = parts.month ?? 1
        let day = parts.day ?? 1
        return String(format: "%04d-%02d-%02d", year, month, day)
    }

    static var today: String { from(Date()) }

    /// Day key `days` after today, for horizon windows like "next 30 days".
    static func daysFromToday(_ days: Int) -> String {
        let calendar = Calendar.current
        let start = calendar.startOfDay(for: Date())
        guard let shifted = calendar.date(byAdding: .day, value: days, to: start) else {
            return from(start)
        }
        return from(shifted)
    }

    /// Whole days from today to `key`; nil when the key is not a valid day key.
    static func daysUntil(_ key: String) -> Int? {
        let parts = key.split(separator: "-").compactMap { Int($0) }
        guard parts.count == 3 else { return nil }
        var components = DateComponents()
        components.year = parts[0]
        components.month = parts[1]
        components.day = parts[2]
        let calendar = Calendar.current
        guard let target = calendar.date(from: components) else { return nil }
        let start = calendar.startOfDay(for: Date())
        return calendar.dateComponents([.day], from: start, to: calendar.startOfDay(for: target)).day
    }
}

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
