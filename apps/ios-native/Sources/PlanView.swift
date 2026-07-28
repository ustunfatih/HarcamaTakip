import Charts
import SwiftUI

/// Plan tab — upcoming scheduled payments. Mirrors the web MobileGelecekTab:
/// a months bar chart (tap a month for its items), header stats, and the
/// next-30-days list with recurring badges.
struct PlanView: View {
    @Environment(AppStore.self) private var store
    @State private var selectedMonth: String?

    private var upcoming: MobileUpcoming? { store.report?.upcoming }
    private var months: [MobileUpcomingMonth] { upcoming?.months ?? [] }

    private var totalValue: Double { months.reduce(0) { $0 + $1.totalValue } }
    private var averageValue: Double { months.isEmpty ? 0 : totalValue / Double(months.count) }
    private var selected: MobileUpcomingMonth? {
        guard let selectedMonth else { return nil }
        return months.first { $0.month == selectedMonth }
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                header

                if months.isEmpty {
                    emptyState
                } else {
                    statsRow
                    monthsChart
                    if let selected {
                        monthDetail(selected)
                    }
                    next30Section
                }
            }
            .padding(18)
        }
        .safeAreaPadding(.bottom, 84)
        .background(store.selectedTheme.background.ignoresSafeArea())
        .navigationTitle("Plan")
        .toolbarTitleDisplayMode(.inline)
        .refreshable { await store.refresh() }
    }

    private var header: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text("PLAN")
                .font(.caption.weight(.bold))
                .foregroundStyle(store.selectedTheme.accent)
            Text("Yaklaşan ödemeler")
                .font(.largeTitle.weight(.black))
            Text("Nakit çıkışını önceden gör")
                .font(.subheadline).foregroundStyle(.secondary)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(.top, 4)
    }

    private var emptyState: some View {
        GlassSurface {
            VStack(alignment: .leading, spacing: 8) {
                Image(systemName: "calendar.badge.checkmark")
                    .font(.title2).foregroundStyle(store.selectedTheme.accent)
                Text("Planlı ödeme yok").font(.headline.weight(.bold))
                Text("Önümüzdeki aylarda tekrarlayan veya zamanlanmış bir ödeme bulunmuyor.")
                    .font(.subheadline).foregroundStyle(.secondary)
            }
        }
    }

    private var statsRow: some View {
        HStack(spacing: 10) {
            statCard(title: "Toplam (\(months.count) ay)", value: Money.format(totalValue))
            statCard(title: "Aylık ortalama", value: Money.format(averageValue))
        }
    }

    private func statCard(title: String, value: String) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(title.uppercased())
                .font(.caption2.weight(.bold)).foregroundStyle(store.selectedTheme.sheetTextSecondary)
            Text(value).font(.title3.weight(.black)).monospacedDigit()
                .foregroundStyle(store.selectedTheme.sheetTextPrimary)
                .minimumScaleFactor(0.7).lineLimit(1)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(14)
        .background(store.selectedTheme.sheetBackground, in: RoundedRectangle(cornerRadius: 16, style: .continuous))
    }

    private var monthsChart: some View {
        GlassSurface {
            VStack(alignment: .leading, spacing: 12) {
                ReportSectionHeader(title: "Gelecek \(months.count) ay", subtitle: "Bir ayı seçmek için dokunun")
                Chart(months) { month in
                    BarMark(
                        x: .value("Ay", month.label),
                        y: .value("Tutar", month.totalValue)
                    )
                    .foregroundStyle(selectedMonth == month.month ? store.selectedTheme.accent : store.selectedTheme.accent.opacity(0.5))
                    .cornerRadius(5)
                }
                .chartXAxis {
                    AxisMarks { value in
                        AxisValueLabel {
                            if let label = value.as(String.self) {
                                Text(label.prefix(3)).font(.caption2)
                            }
                        }
                    }
                }
                .frame(height: 170)
                .chartOverlay { proxy in
                    GeometryReader { geo in
                        Rectangle().fill(.clear).contentShape(Rectangle())
                            .onTapGesture { location in
                                if let label: String = proxy.value(atX: location.x - geo[proxy.plotAreaFrame].origin.x) {
                                    if let month = months.first(where: { $0.label == label }) {
                                        withAnimation(.snappy) {
                                            selectedMonth = (selectedMonth == month.month) ? nil : month.month
                                        }
                                    }
                                }
                            }
                    }
                }
                .accessibilityLabel("Aylık planlı ödeme grafiği")
            }
        }
    }

    private func monthDetail(_ month: MobileUpcomingMonth) -> some View {
        GlassSurface(tint: store.selectedTheme.accent.opacity(0.08)) {
            VStack(alignment: .leading, spacing: 10) {
                HStack {
                    Text(month.label).font(.headline.weight(.bold))
                    Spacer()
                    Text(Money.format(month.totalValue)).font(.subheadline.weight(.heavy)).monospacedDigit()
                }
                ForEach(month.items) { item in
                    UpcomingItemRow(item: item, onSheet: false)
                }
            }
        }
    }

    private var next30Section: some View {
        VStack(alignment: .leading, spacing: 10) {
            ReportSectionHeader(
                title: "Önümüzdeki 30 gün",
                subtitle: upcoming.map { "\($0.next30DaysCount) ödeme · \(Money.format($0.next30DaysTotalValue))" }
            )
            let items = next30Items
            if items.isEmpty {
                Text("Önümüzdeki 30 günde planlı ödeme yok.")
                    .font(.subheadline).foregroundStyle(.secondary)
            } else {
                ForEach(items) { item in
                    UpcomingItemRow(item: item, onSheet: true)
                        .padding(12)
                        .background(store.selectedTheme.sheetBackground, in: RoundedRectangle(cornerRadius: 14, style: .continuous))
                }
            }
        }
    }

    // Items falling in the next 30 days, filtered by their actual date. Taking
    // the first `next30DaysCount` items by array order instead would silently
    // pull in later payments whenever a month's items are not date-ordered, or
    // whenever the window starts mid-month.
    private var next30Items: [MobileUpcomingItem] {
        let today = DayKey.today
        let horizon = DayKey.daysFromToday(30)
        return months
            .flatMap(\.items)
            .filter { $0.date >= today && $0.date <= horizon }
            .sorted { $0.date < $1.date }
    }
}

private struct UpcomingItemRow: View {
    @Environment(AppStore.self) private var store
    let item: MobileUpcomingItem
    var onSheet: Bool = false

    // On a white sheet card, text must use the theme's sheet colors; on a
    // translucent GlassSurface, adaptive system colors are correct.
    private var primary: Color { onSheet ? store.selectedTheme.sheetTextPrimary : store.selectedTheme.textPrimary }
    private var secondary: Color { onSheet ? store.selectedTheme.sheetTextSecondary : store.selectedTheme.textSecondary }

    var body: some View {
        HStack(spacing: 10) {
            VStack(alignment: .leading, spacing: 2) {
                HStack(spacing: 6) {
                    Text(item.payee).font(.subheadline.weight(.semibold)).lineLimit(1).foregroundStyle(primary)
                    if item.isRecurring {
                        Text("tekrar")
                            .font(.system(size: 9, weight: .bold))
                            .padding(.horizontal, 6).padding(.vertical, 2)
                            .background(store.selectedTheme.accent.opacity(0.16), in: Capsule())
                            .foregroundStyle(store.selectedTheme.accent)
                    }
                }
                Text("\(item.categoryName) · \(item.date)").font(.caption2).foregroundStyle(secondary)
            }
            Spacer()
            Text(Money.format(item.amountValue)).font(.subheadline.weight(.bold)).monospacedDigit().foregroundStyle(primary)
        }
        .accessibilityElement(children: .combine)
    }
}
