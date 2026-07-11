import SwiftUI

/// Analiz tab — behavioural signals. Mirrors the web MobileAnalizTab: period
/// comparison hero, top change drivers, weekday rhythm (tap to inspect a day),
/// the cumulative comparison, and the per-person split.
struct AnalysisView: View {
    @Environment(AppStore.self) private var store

    private var report: MobileReportBootstrap? { store.report }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                header

                if let comparison = report?.comparison {
                    comparisonHero(comparison)
                }

                driversSection

                if let rhythm = report?.weekdayRhythm {
                    WeekdayRhythmCard(rhythm: rhythm)
                }

                if let comparison = report?.comparison {
                    CumulativeComparisonCard(comparison: comparison)
                }

                personSplitSection
            }
            .padding(18)
        }
        .safeAreaPadding(.bottom, 84)
        .background(store.selectedTheme.background.ignoresSafeArea())
        .navigationTitle("Analiz")
        .toolbarTitleDisplayMode(.inline)
        .refreshable { await store.refresh() }
    }

    private var header: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text("ANALİZ")
                .font(.caption.weight(.bold))
                .foregroundStyle(store.selectedTheme.accent)
            Text("Finansal sinyaller")
                .font(.largeTitle.weight(.black))
            Text("Dönem içindeki ritim ve riskler")
                .font(.subheadline).foregroundStyle(.secondary)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(.top, 4)
    }

    private func comparisonHero(_ comparison: ReportComparisonChart) -> some View {
        GlassSurface(tint: store.selectedTheme.accent.opacity(0.1)) {
            VStack(alignment: .leading, spacing: 6) {
                Text("DÖNEM KARŞILAŞTIRMASI")
                    .font(.caption2.weight(.bold)).foregroundStyle(.secondary)
                Text(comparison.deltaLabel.contains("daha")
                     ? "Önceki döneme göre \(comparison.deltaLabel) harcadın."
                     : comparison.deltaLabel)
                    .font(.title3.weight(.bold))
                    .fixedSize(horizontal: false, vertical: true)
            }
        }
    }

    @ViewBuilder
    private var driversSection: some View {
        let movers = report?.movers ?? []
        if !movers.isEmpty {
            GlassSurface {
                VStack(alignment: .leading, spacing: 10) {
                    ReportSectionHeader(title: "Değişimi etkileyenler", subtitle: "Önceki döneme göre en çok değişen kategoriler")
                    ForEach(movers) { mover in
                        let up = mover.direction == "up"
                        HStack {
                            Text(mover.name).font(.subheadline.weight(.semibold))
                            Spacer()
                            Text("\(up ? "+" : "")\(Money.format(mover.changeAmountValue))")
                                .font(.subheadline.weight(.bold)).monospacedDigit()
                                .foregroundStyle(up ? Color(red: 0.86, green: 0.24, blue: 0.24) : Color(red: 0.13, green: 0.63, blue: 0.36))
                            if let pct = mover.changePercent {
                                Text("(%\(pct))").font(.caption2).foregroundStyle(.secondary)
                            }
                        }
                        .padding(.vertical, 4)
                    }
                }
            }
        }
    }

    @ViewBuilder
    private var personSplitSection: some View {
        let split = report?.personSplit ?? []
        if !split.isEmpty {
            GlassSurface {
                VStack(alignment: .leading, spacing: 12) {
                    ReportSectionHeader(title: "Kim ne kadar harcadı", subtitle: "Kişi bazlı dağılım")
                    ForEach(split) { person in
                        VStack(alignment: .leading, spacing: 4) {
                            HStack {
                                Text(person.label).font(.subheadline.weight(.semibold))
                                Spacer()
                                Text(Money.format(person.amountValue)).font(.subheadline.weight(.bold)).monospacedDigit()
                                Text("%\(person.percent)").font(.caption2).foregroundStyle(.secondary)
                            }
                            GeometryReader { geo in
                                ZStack(alignment: .leading) {
                                    Capsule().fill(store.selectedTheme.hairline).frame(height: 6)
                                    Capsule().fill(personColor(person.value))
                                        .frame(width: max(6, geo.size.width * Double(person.percent) / 100), height: 6)
                                }
                            }
                            .frame(height: 6)
                        }
                    }
                }
            }
        }
    }

    private func personColor(_ value: String) -> Color {
        switch value {
        case "orange": return Color(red: 1.0, green: 0.58, blue: 0.0)
        case "purple": return Color(red: 0.69, green: 0.32, blue: 0.87)
        default: return store.selectedTheme.accent
        }
    }
}

/// Weekday rhythm bars with tap-to-inspect. Mirrors the web day-of-week chart.
struct WeekdayRhythmCard: View {
    @Environment(AppStore.self) private var store
    let rhythm: ReportWeekdayRhythm
    @State private var selectedIndex: Int?

    private var maxValue: Double { max(rhythm.points.map(\.amountValue).max() ?? 1, 1) }
    private var selected: ReportWeekdayPoint? {
        guard let selectedIndex else { return nil }
        return rhythm.points.first { $0.index == selectedIndex }
    }

    var body: some View {
        GlassSurface {
            VStack(alignment: .leading, spacing: 12) {
                ReportSectionHeader(title: rhythm.title, subtitle: rhythm.subtitle)

                if let selected {
                    Text("\(selected.fullLabel): \(selected.amount) · \(selected.transactionCount) işlem")
                        .font(.caption.weight(.semibold))
                        .foregroundStyle(store.selectedTheme.accent)
                } else {
                    Text(rhythm.busiestDayLabel)
                        .font(.caption.weight(.semibold))
                        .foregroundStyle(.secondary)
                }

                HStack(alignment: .bottom, spacing: 8) {
                    ForEach(rhythm.points) { point in
                        Button {
                            withAnimation(.snappy) {
                                selectedIndex = (selectedIndex == point.index) ? nil : point.index
                            }
                        } label: {
                            VStack(spacing: 6) {
                                RoundedRectangle(cornerRadius: 5)
                                    .fill(selectedIndex == point.index ? AnyShapeStyle(store.selectedTheme.accent) : AnyShapeStyle(store.selectedTheme.accent.opacity(0.55)))
                                    .frame(height: max(10, CGFloat(point.amountValue / maxValue) * 110))
                                Text(point.shortLabel).font(.caption2).foregroundStyle(.secondary)
                            }
                            .frame(maxWidth: .infinity)
                        }
                        .buttonStyle(.plain)
                        .accessibilityLabel("\(point.fullLabel): \(point.amount), \(point.transactionCount) işlem")
                    }
                }
                .frame(height: 140, alignment: .bottom)
            }
        }
    }
}
