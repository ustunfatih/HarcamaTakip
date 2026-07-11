import Charts
import SwiftUI

/// Small uppercase section header used across report tabs.
struct ReportSectionHeader: View {
    @Environment(AppStore.self) private var store
    let title: String
    var subtitle: String? = nil

    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(title)
                .font(.subheadline.weight(.heavy))
                .foregroundStyle(store.selectedTheme.textPrimary)
            if let subtitle {
                Text(subtitle)
                    .font(.caption)
                    .foregroundStyle(.secondary)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

private func toneColor(_ tone: String, theme: AppTheme) -> Color {
    switch tone {
    case "good": return Color(red: 0.13, green: 0.63, blue: 0.36)
    case "bad": return Color(red: 0.86, green: 0.24, blue: 0.24)
    default: return theme.textSecondary
    }
}

/// Daily cumulative comparison: current vs previous period, with delta headline.
/// Shared by Rapor and Analiz. Mirrors the web MobileKumulatifCard.
struct CumulativeComparisonCard: View {
    @Environment(AppStore.self) private var store
    let comparison: ReportComparisonChart

    var body: some View {
        GlassSurface {
            VStack(alignment: .leading, spacing: 12) {
                ReportSectionHeader(title: comparison.title, subtitle: comparison.subtitle)

                Text(comparison.deltaLabel)
                    .font(.title3.weight(.bold))
                    .foregroundStyle(toneColor(comparison.deltaTone, theme: store.selectedTheme))
                    .fixedSize(horizontal: false, vertical: true)

                Chart {
                    ForEach(comparison.points) { point in
                        LineMark(
                            x: .value("Gün", point.index),
                            y: .value("Geçen ay", point.previous),
                            series: .value("Seri", comparison.previousLabel)
                        )
                        .foregroundStyle(store.selectedTheme.textSecondary)
                        .lineStyle(StrokeStyle(lineWidth: 1.5, dash: [4, 3]))
                    }
                    ForEach(comparison.points) { point in
                        if let current = point.current {
                            LineMark(
                                x: .value("Gün", point.index),
                                y: .value("Bu ay", current),
                                series: .value("Seri", comparison.currentLabel)
                            )
                            .foregroundStyle(store.selectedTheme.accent)
                            .interpolationMethod(.catmullRom)
                        }
                    }
                }
                .chartYAxis(.hidden)
                .frame(height: 150)
                .accessibilityLabel("Günlük kümülatif harcama karşılaştırması. \(comparison.deltaLabel)")

                HStack {
                    totalColumn(label: comparison.currentLabel, value: comparison.currentTotal, color: store.selectedTheme.accent)
                    Spacer()
                    totalColumn(label: comparison.previousLabel, value: comparison.previousTotal, color: store.selectedTheme.textSecondary)
                }
            }
        }
    }

    private func totalColumn(label: String, value: String, color: Color) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(label.uppercased())
                .font(.caption2.weight(.bold))
                .foregroundStyle(.secondary)
            Text(value)
                .font(.subheadline.weight(.heavy))
                .monospacedDigit()
                .foregroundStyle(color)
        }
    }
}

/// Category share donut (top 6 + "Diğer") with the total in the center.
/// Mirrors the web MobileDonutChartCard.
struct CategoryDonutCard: View {
    @Environment(AppStore.self) private var store
    let categories: [ReportCategoryBreakdown]
    let totalValue: Double

    private struct Slice: Identifiable {
        let id: String
        let name: String
        let value: Double
        let color: Color
    }

    private var slices: [Slice] {
        let palette: [Color] = [
            store.selectedTheme.accent,
            Color(red: 0.0, green: 0.78, blue: 0.33),
            Color(red: 1.0, green: 0.58, blue: 0.0),
            Color(red: 0.69, green: 0.32, blue: 0.87),
            Color(red: 0.35, green: 0.34, blue: 0.84),
            Color(red: 1.0, green: 0.18, blue: 0.33),
        ]
        let top = categories.prefix(6)
        var result: [Slice] = top.enumerated().map { index, category in
            Slice(id: category.id, name: category.name, value: category.amountValue ?? 0, color: palette[index % palette.count])
        }
        let rest = categories.dropFirst(6).reduce(0.0) { $0 + ($1.amountValue ?? 0) }
        if rest > 0 {
            result.append(Slice(id: "diger", name: "Diğer", value: rest, color: store.selectedTheme.textSecondary.opacity(0.5)))
        }
        return result
    }

    var body: some View {
        GlassSurface {
            VStack(alignment: .leading, spacing: 14) {
                ReportSectionHeader(title: "Kategori dağılımı", subtitle: "En çok harcama yapılan alanlar")
                HStack(alignment: .center, spacing: 18) {
                    Chart(slices) { slice in
                        SectorMark(
                            angle: .value("Tutar", slice.value),
                            innerRadius: .ratio(0.62),
                            angularInset: 1.5
                        )
                        .foregroundStyle(slice.color)
                    }
                    .frame(width: 130, height: 130)
                    .overlay {
                        VStack(spacing: 1) {
                            Text("Toplam").font(.caption2).foregroundStyle(.secondary)
                            Text(Money.format(totalValue))
                                .font(.subheadline.weight(.heavy))
                                .monospacedDigit()
                                .minimumScaleFactor(0.6)
                                .lineLimit(1)
                        }
                        .padding(.horizontal, 8)
                    }
                    .accessibilityLabel("Kategori dağılımı grafiği. Toplam \(Money.format(totalValue)).")

                    VStack(alignment: .leading, spacing: 6) {
                        ForEach(slices) { slice in
                            HStack(spacing: 6) {
                                Circle().fill(slice.color).frame(width: 8, height: 8)
                                Text(slice.name).font(.caption).lineLimit(1)
                                Spacer(minLength: 4)
                                Text(Money.abbreviated(slice.value))
                                    .font(.caption2.weight(.semibold))
                                    .monospacedDigit()
                                    .foregroundStyle(.secondary)
                            }
                        }
                    }
                }
            }
        }
    }
}
