import Foundation

/// The Özet tab's editorial model, ported from `utils/summaryInsights.ts`.
///
/// The web builds this client-side from `ReportData` + `ReportBrief` +
/// `EffectiveBudget`. iOS builds it from the bootstrap payload, which already
/// carries the same numbers in resolved form — so this is the same sentence
/// assembled from a different-shaped input, not a second calculation.
struct OzetNarrative: Equatable {
    enum Tone: Equatable {
        /// Connective text — the quiet parts of the sentence.
        case muted
        /// The figure the sentence is about.
        case strong
        /// Spending down.
        case positive
        /// Spending up.
        case negative
    }

    struct Segment: Equatable {
        let text: String
        let tone: Tone
    }

    struct Chip: Equatable, Identifiable {
        enum Kind: String { case daily, budget, days }
        let kind: Kind
        let text: String
        var id: String { kind.rawValue }

        /// SF Symbol matching the web's Lucide icon.
        var symbol: String {
            switch kind {
            case .daily: return "flame"          // Flame
            case .budget: return "wallet.bifold" // Wallet
            case .days: return "calendar"        // CalendarDays
            }
        }
    }

    let monthShort: String
    let dateTop: String
    let dateBottom: String
    let segments: [Segment]
    let chips: [Chip]

    /// Plain text, for accessibility and the deterministic AI fallback.
    var plainText: String { segments.map(\.text).joined() }
}

extension OzetNarrative {
    /// Greeting bucket. Matches the web's `greetingFor`.
    static func greeting(for date: Date, calendar: Calendar = .current) -> String {
        switch calendar.component(.hour, from: date) {
        case ..<6: return "İyi geceler"
        case ..<12: return "Günaydın"
        case ..<18: return "İyi günler"
        default: return "İyi akşamlar"
        }
    }

    /// True when the range is the running calendar month from the 1st.
    /// The wording changes ("Bu ay" vs "Bu dönemde") and the end-of-month
    /// projection only makes sense for the current month.
    static func isCurrentMonth(start: String, end: String, now: Date, calendar: Calendar = .current) -> Bool {
        guard let startDate = Self.date(from: start), let endDate = Self.date(from: end) else { return false }
        let nowParts = calendar.dateComponents([.year, .month], from: now)
        let startParts = calendar.dateComponents([.year, .month, .day], from: startDate)
        let endParts = calendar.dateComponents([.year, .month], from: endDate)
        return startParts.day == 1
            && startParts.year == nowParts.year && startParts.month == nowParts.month
            && endParts.year == nowParts.year && endParts.month == nowParts.month
    }

    /// True when the selected range is the current calendar year through today.
    /// YTD must compare against the same span last year, not against last month.
    static func isYearToDate(start: String, end: String, now: Date, calendar: Calendar = .current) -> Bool {
        guard let startDate = Self.date(from: start), let endDate = Self.date(from: end) else { return false }
        let nowParts = calendar.dateComponents([.year, .month, .day], from: now)
        let startParts = calendar.dateComponents([.year, .month, .day], from: startDate)
        let endParts = calendar.dateComponents([.year, .month, .day], from: endDate)
        return startParts.year == nowParts.year
            && startParts.month == 1
            && startParts.day == 1
            && endParts == nowParts
    }

    static func date(from key: String) -> Date? {
        let parts = key.split(separator: "-").compactMap { Int($0) }
        guard parts.count == 3 else { return nil }
        var components = DateComponents()
        components.year = parts[0]; components.month = parts[1]; components.day = parts[2]
        return Calendar.current.date(from: components)
    }

    private static func inclusiveDays(from start: String, to end: String) -> Int {
        guard let startDate = date(from: start), let endDate = date(from: end) else { return 1 }
        let days = Calendar.current.dateComponents([.day], from: startDate, to: endDate).day ?? 0
        return max(1, days + 1)
    }

    /// Days elapsed, clamped so a range in the past reads as fully elapsed.
    private static func elapsedDays(from start: String, to end: String, now: Date) -> Int {
        guard let startDate = date(from: start), let endDate = date(from: end) else { return 1 }
        let effectiveEnd = min(now, endDate)
        let days = Calendar.current.dateComponents([.day], from: startDate, to: effectiveEnd).day ?? 0
        return max(1, days + 1)
    }

    private static func percentText(_ value: Double) -> String {
        let magnitude = abs(value)
        let rounded = (magnitude * 10).rounded() / 10
        let formatted = rounded == rounded.rounded()
            ? String(Int(rounded))
            : String(format: "%.1f", rounded).replacingOccurrences(of: ".", with: ",")
        return "%\(formatted)"
    }

    /// Assembles the model. `now` is injectable so the greeting and projection
    /// are testable.
    static func build(from report: MobileReportBootstrap, now: Date = Date()) -> OzetNarrative {
        let calendar = Calendar.current
        let start = report.rangeStart
        let end = report.rangeEnd

        let periodDays = (start.flatMap { s in end.map { inclusiveDays(from: s, to: $0) } }) ?? 1
        let elapsed = (start.flatMap { s in end.map { elapsedDays(from: s, to: $0, now: now) } }) ?? 1
        let daysLeft = max(0, periodDays - elapsed)
        let currentMonth = (start.flatMap { s in end.map { isCurrentMonth(start: s, end: $0, now: now) } }) ?? false
        let yearToDate = (start.flatMap { s in end.map { isYearToDate(start: s, end: $0, now: now) } }) ?? false

        let metricTotal = report.metrics.first?.numericValue ?? 0
        let total = yearToDate ? (report.ytd?.totalValue ?? metricTotal) : metricTotal
        let dailyAverage = yearToDate
            ? total / Double(max(1, elapsed))
            : (report.metrics.dropFirst().first?.numericValue ?? (total / Double(max(1, elapsed))))
        let projectedTotal = dailyAverage * Double(periodDays)

        // MARK: sentence
        var segments: [Segment] = [
            Segment(text: "\(greeting(for: now, calendar: calendar)). ", tone: .muted),
            Segment(text: currentMonth ? "Bu ay " : "Bu dönemde ", tone: .muted),
            Segment(text: Money.format(total), tone: .strong),
            Segment(text: " harcadın", tone: .muted),
        ]

        // YTD compares against the same span last year. Other ranges retain
        // the monthly comparison wording and values.
        let comparisonValues: (previous: Double, delta: Double)? = {
            if yearToDate, let ytd = report.ytd {
                let previous = ytd.totalValue - ytd.deltaValue
                return previous > 0 ? (previous, ytd.deltaValue) : nil
            }
            guard let comparison = report.comparison,
                  let previous = comparison.previousTotalValue, previous > 0,
                  let delta = comparison.deltaAmount else { return nil }
            return (previous, delta)
        }()

        if let comparisonValues {
            let previous = comparisonValues.previous
            let delta = comparisonValues.delta
            let pct = (delta / previous) * 100
            let comparisonLabel = yearToDate ? "geçen yılın aynı dönemine göre" : "geçen ayın bugününe göre"
            segments.append(Segment(text: " — \(comparisonLabel) ", tone: .muted))
            if delta == 0 {
                segments.append(Segment(text: "aynı seviyede", tone: .muted))
            } else {
                let lower = delta < 0
                segments.append(Segment(
                    text: "\(percentText(pct)) daha \(lower ? "az" : "fazla")",
                    tone: lower ? .positive : .negative
                ))
            }
        }
        segments.append(Segment(text: ".", tone: .muted))

        if currentMonth && daysLeft > 0 {
            segments.append(Segment(text: " Bu tempoyla ay sonu ", tone: .muted))
            segments.append(Segment(text: "≈ \(Money.format(projectedTotal))", tone: .strong))
            segments.append(Segment(text: ".", tone: .muted))
        }

        // MARK: chips
        var chips: [Chip] = [Chip(kind: .daily, text: "\(Money.format(dailyAverage))/gün")]
        if let pace = report.budgetPace, pace.budgetTotalValue > 0 {
            chips.append(Chip(kind: .budget, text: "bütçenin %\(Int(pace.usedPct.rounded()))'i"))
        }
        chips.append(Chip(
            kind: .days,
            text: daysLeft > 0 ? "\(daysLeft) gün kaldı" : "\(elapsed)/\(periodDays) gün"
        ))

        // MARK: header
        let monthFormatter = DateFormatter()
        monthFormatter.locale = Locale(identifier: "tr_TR")
        monthFormatter.dateFormat = "MMM"
        let glyphDate = (currentMonth ? now : start.flatMap(date(from:))) ?? now

        let dayFormatter = DateFormatter()
        dayFormatter.locale = Locale(identifier: "tr_TR")
        dayFormatter.dateFormat = "d MMMM, EEEE"

        return OzetNarrative(
            monthShort: monthFormatter.string(from: glyphDate),
            dateTop: dayFormatter.string(from: now),
            dateBottom: String(calendar.component(.year, from: now)),
            segments: segments,
            chips: chips
        )
    }
}
