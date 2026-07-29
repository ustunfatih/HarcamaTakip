import Charts
import SwiftUI

/// Gelecek (`plan`) tab — what is coming. Mirrors
/// `components/report/mobile/MobileGelecekTab.tsx`: the narrative lead, the
/// 14-day hero with its fixed/variable/forecast split, the months chart, and
/// the payment calendar grouped by how soon each item lands.
struct PlanView: View {
    @Environment(AppStore.self) private var store
    @Environment(\.themeContext) private var theme
    @State private var selectedMonth: String?

    private var report: MobileReportBootstrap? { store.report }
    private var upcoming: MobileUpcoming? { report?.upcoming }
    private var months: [MobileUpcomingMonth] { upcoming?.months ?? [] }

    /// Items in the next 30 days, filtered by actual date. Taking the first N
    /// by array order would silently pull in later payments.
    private var next30: [MobileUpcomingItem] {
        let today = DayKey.today
        let horizon = DayKey.daysFromToday(30)
        return months
            .flatMap(\.items)
            .filter { $0.date >= today && $0.date <= horizon }
            .sorted { $0.date < $1.date }
    }

    private var next14: [MobileUpcomingItem] {
        let horizon = DayKey.daysFromToday(14)
        return next30.filter { $0.date <= horizon }
    }

    private var total14: Double { next14.reduce(0) { $0 + $1.amountValue } }
    /// The recurring share *within the 14-day window*. The narrative describes
    /// that window, so quoting the 30-day figure could claim a fixed portion
    /// larger than the total it is a portion of.
    private var fixed14: Double { next14.filter(\.isRecurring).reduce(0) { $0 + $1.amountValue } }
    private var fixed30: Double { next30.filter(\.isRecurring).reduce(0) { $0 + $1.amountValue } }
    private var variable30: Double { max(0, next30.reduce(0) { $0 + $1.amountValue } - fixed30) }
    private var forecast: Double {
        report?.historicalMonthlyAverage ?? next30.reduce(0) { $0 + $1.amountValue }
    }

    var body: some View {
        ScrollView {
            LazyVStack(alignment: .leading, spacing: 10) {
                if next30.isEmpty {
                    emptyState
                } else {
                    narrativeLead
                    heroCard
                    if !months.isEmpty { monthsCard }
                    calendarCard
                }
            }
            .padding(.horizontal, 16)
            .padding(.bottom, 28)
        }
        .safeAreaPadding(.bottom, 84)
        .background(theme.bg.ignoresSafeArea())
        .refreshable { await store.refresh() }
    }

    private var emptyState: some View {
        LedgerCard {
            Image(systemName: "calendar.badge.checkmark")
                .font(.title2)
                .foregroundStyle(theme.accent)
            Text("Yaklaşan ödeme yok")
                .font(theme.typography.title(16, .extraBold))
                .foregroundStyle(theme.ink1)
            Text("Önümüzdeki 30 gün içinde planlanmış veya tekrarlayan bir ödeme görünmüyor.")
                .font(theme.typography.body(14))
                .foregroundStyle(theme.ink2)
                .fixedSize(horizontal: false, vertical: true)
        }
    }

    private var narrativeLead: some View {
        (
            Text("Önümüzdeki 14 günde ").foregroundStyle(theme.narrative)
            + Text(Money.format(total14)).foregroundStyle(theme.ink1)
            + Text(" planlı ödemen var").foregroundStyle(theme.narrative)
            + (fixed14 > 0
               ? Text(" — sabit kısmı ").foregroundStyle(theme.narrative)
                 + Text(Money.format(fixed14)).foregroundStyle(theme.ink1)
               : Text(""))
            + Text(".").foregroundStyle(theme.narrative)
        )
        .ledgerType(theme.typography.displayL, tracking: theme.typography.displayLTracking)
        .fixedSize(horizontal: false, vertical: true)
        .padding(.bottom, 4)
    }

    private var heroCard: some View {
        LedgerCard(label: "Önümüzdeki 14 gün") {
            HStack(alignment: .firstTextBaseline, spacing: 8) {
                CountingMoney(value: total14)
                    .font(theme.typography.mono(32))
                    .foregroundStyle(theme.ink1)
                Text("/ \(next14.count) ödeme")
                    .font(theme.typography.mono(12, .regular))
                    .foregroundStyle(theme.ink3)
            }

            // The tiles summarise the whole 30-day window, not the 14-day hero
            // above them, so they say so rather than reading as its breakdown.
            Text("Önümüzdeki 30 gün")
                .font(theme.typography.body(10, .semibold))
                .foregroundStyle(theme.ink3)
                .padding(.top, 2)
            HStack(spacing: 8) {
                tile("Sabit", fixed30)
                tile("Değişken", variable30)
                tile("Tahmin", forecast)
            }
        }
    }

    private func tile(_ label: String, _ value: Double) -> some View {
        VStack(alignment: .leading, spacing: 3) {
            Text(label)
                .ledgerType(theme.typography.labelCaps, tracking: theme.typography.labelCapsTracking)
                .foregroundStyle(theme.ink3)
            Text(Money.format(value))
                .font(theme.typography.mono(14))
                .foregroundStyle(theme.ink1)
                .lineLimit(1)
                .minimumScaleFactor(0.7)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(.horizontal, 12)
        .padding(.vertical, 10)
        .background(theme.sunken, in: RoundedRectangle(cornerRadius: 12, style: .continuous))
        .accessibilityElement(children: .combine)
    }

    private var monthsCard: some View {
        LedgerCard {
            HStack {
                Text("Gelecek \(months.count) ay")
                    .ledgerType(theme.typography.labelCaps, tracking: theme.typography.labelCapsTracking)
                    .foregroundStyle(theme.ink3)
                Spacer()
                Text("ort. \(Money.format(months.reduce(0) { $0 + $1.totalValue } / Double(max(1, months.count))))")
                    .font(theme.typography.mono(10, .regular))
                    .foregroundStyle(theme.ink3)
            }

            Chart(months) { month in
                BarMark(
                    x: .value("Ay", month.label),
                    y: .value("Tutar", month.totalValue)
                )
                .foregroundStyle(selectedMonth == month.month ? theme.accent : theme.accent.opacity(0.38))
                .cornerRadius(5)
                // Value labels above each bar, as on the web.
                .annotation(position: .top, spacing: 3) {
                    Text(Money.abbreviated(month.totalValue))
                        .font(theme.typography.mono(9))
                        .foregroundStyle(selectedMonth == month.month ? theme.accent : theme.ink3)
                }
            }
            .chartXAxis {
                AxisMarks { value in
                    AxisValueLabel {
                        if let label = value.as(String.self) {
                            // "Ağustos 2026" -> "Ağu" over "26"
                            let parts = label.split(separator: " ")
                            VStack(spacing: 1) {
                                Text(parts.first.map { $0.prefix(3).uppercased() } ?? "")
                                    .font(theme.typography.body(9, .bold))
                                    .foregroundStyle(theme.ink3)
                                Text(parts.count > 1 ? String(parts[1].suffix(2)) : "")
                                    .font(theme.typography.body(8))
                                    .foregroundStyle(theme.ink3.opacity(0.7))
                            }
                        }
                    }
                }
            }
            .chartYAxis(.hidden)
            .chartXSelection(value: Binding(
                get: { months.first { $0.month == selectedMonth }?.label },
                set: { label in
                    withAnimation(.snappy) {
                        selectedMonth = label.flatMap { l in months.first { $0.label == l }?.month }
                    }
                }
            ))
            .frame(height: 150)
            .accessibilityLabel("Aylık planlı ödeme grafiği")

            if let month = months.first(where: { $0.month == selectedMonth }) {
                HStack {
                    VStack(alignment: .leading, spacing: 2) {
                        Text(month.label)
                            .ledgerType(theme.typography.labelCaps, tracking: theme.typography.labelCapsTracking)
                            .foregroundStyle(theme.ink3)
                        Text("\(month.items.count) ödeme")
                            .font(theme.typography.body(11))
                            .foregroundStyle(theme.ink2)
                    }
                    Spacer()
                    Text(Money.format(month.totalValue))
                        .font(theme.typography.mono(16))
                        .foregroundStyle(theme.ink1)
                }
                .padding(12)
                .background(theme.sunken, in: RoundedRectangle(cornerRadius: 12, style: .continuous))
            }
        }
    }

    // MARK: calendar

    /// How soon an item lands. The web groups the calendar by these three
    /// buckets rather than showing one flat list.
    private enum Bucket: String, CaseIterable {
        case thisWeek = "Bu hafta"
        case restOfMonth = "Bu ayın devamı"
        case later = "Daha sonra"

        static func of(daysUntil: Int) -> Bucket {
            if daysUntil <= 7 { return .thisWeek }
            if daysUntil <= 14 { return .restOfMonth }
            return .later
        }
    }

    private var calendarCard: some View {
        LedgerCard(label: "Ödeme takvimi") {
            ForEach(Bucket.allCases, id: \.rawValue) { bucket in
                let items = next30.filter { item in
                    Bucket.of(daysUntil: DayKey.daysUntil(item.date) ?? 99) == bucket
                }
                if !items.isEmpty {
                    Text(bucket.rawValue)
                        .font(theme.typography.body(13, .bold))
                        .foregroundStyle(theme.ink2)
                        .padding(.top, 8)

                    ForEach(items) { item in
                        paymentRow(item)
                            .overlay(alignment: .top) {
                                Rectangle().fill(theme.hairline).frame(height: 1)
                            }
                    }
                }
            }
        }
    }

    private func paymentRow(_ item: MobileUpcomingItem) -> some View {
        let daysUntil = DayKey.daysUntil(item.date) ?? 0
        return HStack(spacing: 12) {
            VStack(spacing: 0) {
                Text("\(daysUntil)")
                    .font(theme.typography.mono(16))
                    .foregroundStyle(theme.ink1)
                Text("gün")
                    .font(theme.typography.body(9, .semibold))
                    .foregroundStyle(theme.ink3)
            }
            .frame(width: 42, height: 42)
            .background(theme.sunken, in: RoundedRectangle(cornerRadius: 12, style: .continuous))

            VStack(alignment: .leading, spacing: 3) {
                Text(item.payee.isEmpty ? item.categoryName : item.payee)
                    .font(theme.typography.body(14, .bold))
                    .foregroundStyle(theme.ink1)
                    .lineLimit(1)

                HStack(spacing: 6) {
                    if item.isRecurring {
                        Text("Tekrarlayan")
                            .font(theme.typography.body(9, .bold))
                            .foregroundStyle(theme.accent)
                            .padding(.horizontal, 6).padding(.vertical, 1)
                            .background(theme.accent.opacity(0.16), in: Capsule())
                    }
                    // A recurring payment is expected; a one-off inside a week
                    // is the one worth checking the balance for.
                    Text(statusText(item, daysUntil: daysUntil))
                        .font(theme.typography.body(11, .semibold))
                        .foregroundStyle(statusColor(item, daysUntil: daysUntil))
                }
            }

            Spacer(minLength: 8)
            Text(Money.format(item.amountValue))
                .font(theme.typography.mono(14))
                .foregroundStyle(theme.ink1)
        }
        .padding(.vertical, 10)
        .accessibilityElement(children: .combine)
    }

    private func statusText(_ item: MobileUpcomingItem, daysUntil: Int) -> String {
        if item.isRecurring { return "Hazır" }
        return daysUntil <= 7 ? "Bakiyeyi kontrol et" : "Planlanmadı"
    }

    private func statusColor(_ item: MobileUpcomingItem, daysUntil: Int) -> Color {
        if item.isRecurring { return theme.pos }
        return daysUntil <= 7 ? theme.warn : theme.ink3
    }
}
