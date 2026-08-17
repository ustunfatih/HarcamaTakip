import Charts
import SwiftUI

/// "Bütçe durumu" — spend against budget with a **pace marker** at the elapsed
/// share of the period, so the bar reads as ahead/behind rather than just a
/// percentage. Mirrors `MobileBudgetStatusCard.tsx`.
struct BudgetPaceCard: View {
    @Environment(\.themeContext) private var theme
    @Environment(\.motion) private var motion
    let pace: MobileBudgetPace

    @State private var fillWidth: Double = 0

    var body: some View {
        LedgerCard(label: "Bütçe durumu") {
            HStack(alignment: .firstTextBaseline) {
                CountingMoney(value: pace.spentValue)
                    .font(theme.typography.mono(24))
                    .foregroundStyle(theme.ink1)
                Spacer(minLength: 12)
                Text("/ \(pace.budgetTotalLabel)")
                    .font(theme.typography.mono(12, .regular))
                    .foregroundStyle(theme.ink3)
            }

            GeometryReader { geo in
                ZStack(alignment: .leading) {
                    Capsule().fill(theme.sunken)
                    Capsule()
                        .fill(pace.isAhead ? theme.warn : theme.accent)
                        .frame(width: geo.size.width * min(1, fillWidth / 100))
                    // Where spending "should" be for the elapsed period.
                    Rectangle()
                        .fill(theme.ink1.opacity(0.55))
                        .frame(width: 2, height: 14)
                        .offset(x: geo.size.width * min(1, pace.pacePct / 100) - 1)
                }
            }
            .frame(height: 8)
            .clipShape(Capsule())
            .accessibilityLabel(
                "Bütçenin yüzde \(Int(pace.usedPct.rounded()))'i kullanıldı, beklenen seviye yüzde \(Int(pace.pacePct.rounded()))"
            )
            .onAppear {
                withAnimation(motion(Motion.widthIn)) { fillWidth = pace.usedPct }
            }

            HStack(alignment: .top) {
                Text(pace.stateText)
                    .font(theme.typography.body(11, .bold))
                    .foregroundStyle(pace.isAhead ? theme.warn : theme.pos)
                Spacer(minLength: 12)
                Text(pace.daysLeft > 0
                     ? "gün başına \(pace.dailyAllowanceLabel) kaldı"
                     : "kalan \(pace.remainingLabel)")
                    .font(theme.typography.body(11, .semibold))
                    .foregroundStyle(theme.ink3)
                    .multilineTextAlignment(.trailing)
            }
        }
    }
}

/// "Karşılaştırma" — the running period against the previous one as an area
/// chart, with year-to-date and the twelve month-pairs stacked underneath.
/// Mirrors `MobileComparisonCard.tsx`.
struct ComparisonCard: View {
    @Environment(\.themeContext) private var theme
    let comparison: ReportComparisonChart
    let total: Double
    let ytd: MobileYTD?

    private var delta: Double { comparison.deltaAmount ?? 0 }
    private var isLower: Bool { delta <= 0 }

    var body: some View {
        LedgerCard(label: "Karşılaştırma") {
            HStack(alignment: .firstTextBaseline) {
                VStack(alignment: .leading, spacing: 2) {
                        Text("\(comparison.currentLabel) vs \(comparison.previousLabel)".uppercased())
                        .font(theme.typography.body(10, .bold))
                        .tracking(0.6)
                        .foregroundStyle(theme.ink3)
                    CountingMoney(value: total)
                        .font(theme.typography.mono(22))
                        .foregroundStyle(theme.ink1)
                }
                Spacer(minLength: 8)
                DeltaBadge(text: "\(isLower ? "▼" : "▲") \(Money.format(abs(delta)))", isPositive: isLower)
            }

            comparisonChart

            if let ytd {
                Divider().overlay(theme.hairline)
                HStack(alignment: .firstTextBaseline) {
                    VStack(alignment: .leading, spacing: 2) {
                        Text("YILBAŞINDAN BU YANA")
                            .font(theme.typography.body(10, .bold))
                            .tracking(0.6)
                            .foregroundStyle(theme.ink3)
                        Text(ytd.totalLabel)
                            .font(theme.typography.mono(22))
                            .foregroundStyle(theme.ink1)
                    }
                    Spacer(minLength: 8)
                    DeltaBadge(text: ytd.deltaLabel, isPositive: ytd.deltaValue <= 0)
                }

                if let series = ytd.monthlySeries {
                    YearOverYearBars(series: series)
                }
            }
        }
    }

    private var comparisonChart: some View {
        Chart {
            ForEach(comparison.points) { point in
                AreaMark(
                    x: .value("Gün", point.index),
                    y: .value("Bu dönem", point.current ?? 0)
                )
                .foregroundStyle(
                    .linearGradient(
                        colors: [theme.accent.opacity(0.18), theme.accent.opacity(0)],
                        startPoint: .top, endPoint: .bottom
                    )
                )
                .opacity(point.current == nil ? 0 : 1)

                LineMark(
                    x: .value("Gün", point.index),
                    y: .value("Önceki dönem", point.previous),
                    series: .value("Seri", "previous")
                )
                .foregroundStyle(theme.ink3)
                .lineStyle(StrokeStyle(lineWidth: 1.3, dash: [3, 3]))

                if let current = point.current {
                    LineMark(
                        x: .value("Gün", point.index),
                        y: .value("Bu dönem", current),
                        series: .value("Seri", "current")
                    )
                    .foregroundStyle(theme.accent)
                    .lineStyle(StrokeStyle(lineWidth: 2.25, lineCap: .round))
                }
            }
        }
        .chartXAxis(.hidden)
        .chartYAxis {
            AxisMarks(position: .leading) { _ in
                AxisGridLine().foregroundStyle(theme.hairline)
            }
        }
        .frame(height: 120)
        .accessibilityLabel("Dönem karşılaştırma grafiği")
    }
}

/// Twelve month-pairs: this year's bar in the accent next to last year's in the
/// sunken tone. The current year stops at the elapsed month rather than drawing
/// zero-height bars for months that have not happened.
struct YearOverYearBars: View {
    @Environment(\.themeContext) private var theme
    @Environment(\.motion) private var motion
    let series: MobileYtdMonthlySeries

    private static let monthLabels = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"]
    private let trackHeight: CGFloat = 62

    @State private var grown = false

    private var maxValue: Double {
        max((series.current + series.previous).max() ?? 1, 1)
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack(alignment: .bottom, spacing: 5) {
                ForEach(Array(Self.monthLabels.enumerated()), id: \.offset) { index, label in
                    VStack(spacing: 4) {
                        HStack(alignment: .bottom, spacing: 2) {
                            bar(height: height(series.previousValue(month: index)), fill: theme.sunken, bordered: true, index: index)
                            if let current = series.currentValue(month: index) {
                                bar(height: height(current), fill: theme.accent, bordered: false, index: index)
                            } else {
                                // Months that have not happened draw nothing —
                                // not a zero-height bar, which would read as
                                // "no spend".
                                Color.clear.frame(width: 9, height: 1)
                            }
                        }
                        .frame(height: trackHeight, alignment: .bottom)

                        Text(label)
                            .font(theme.typography.body(8, .bold))
                            .foregroundStyle(theme.ink3)
                    }
                    .frame(maxWidth: .infinity)
                }
            }
            .onAppear { withAnimation(motion(Motion.barIn)) { grown = true } }

            HStack(spacing: 14) {
                legend(color: theme.accent, bordered: false, text: String(series.currentYear))
                legend(color: theme.sunken, bordered: true, text: String(series.previousYear))
            }
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Yıl karşılaştırma grafiği: \(series.currentYear) ve \(series.previousYear)")
    }

    private func height(_ value: Double) -> CGFloat {
        max(4, CGFloat(value / maxValue) * trackHeight)
    }

    private func bar(height: CGFloat, fill: Color, bordered: Bool, index: Int) -> some View {
        UnevenRoundedRectangle(topLeadingRadius: 3, topTrailingRadius: 3)
            .fill(fill)
            .frame(width: 9, height: grown ? height : 2)
            .overlay {
                if bordered {
                    UnevenRoundedRectangle(topLeadingRadius: 3, topTrailingRadius: 3)
                        .strokeBorder(theme.hairline, lineWidth: 1)
                }
            }
            .animation(motion(Motion.barIn.delay(motion.delay(Motion.stagger(index)))), value: grown)
    }

    private func legend(color: Color, bordered: Bool, text: String) -> some View {
        HStack(spacing: 5) {
            RoundedRectangle(cornerRadius: 2)
                .fill(color)
                .frame(width: 8, height: 8)
                .overlay {
                    if bordered {
                        RoundedRectangle(cornerRadius: 2).strokeBorder(theme.hairline, lineWidth: 1)
                    }
                }
            Text(text)
                .font(theme.typography.body(10, .semibold))
                .foregroundStyle(theme.ink3)
        }
    }
}

// MARK: - Shared primitives

/// A surface card with the ledger's `label-caps` heading. The web repeats this
/// shape on every section.
struct LedgerCard<Content: View>: View {
    @Environment(\.themeContext) private var theme
    var label: String?
    @ViewBuilder let content: () -> Content

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            if let label {
                Text(label)
                    .ledgerType(theme.typography.labelCaps, tracking: theme.typography.labelCapsTracking)
                    .foregroundStyle(theme.ink3)
            }
            content()
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(18)
        .background(theme.surface, in: RoundedRectangle(cornerRadius: 20, style: .continuous))
    }
}

struct DeltaBadge: View {
    @Environment(\.themeContext) private var theme
    let text: String
    let isPositive: Bool

    var body: some View {
        Text(text)
            .font(theme.typography.mono(11))
            .foregroundStyle(isPositive ? theme.pos : theme.neg)
            .padding(.horizontal, 10)
            .padding(.vertical, 4)
            .background((isPositive ? theme.pos : theme.neg).opacity(0.15), in: Capsule())
            .fixedSize()
    }
}

/// The Yaklaşan / Bütçe riski pair under the movers section.
struct SummaryTilePair: View {
    @Environment(\.themeContext) private var theme
    let upcoming: MobileUpcoming?
    let risk: MobileBudgetRisk?

    var body: some View {
        HStack(spacing: 8) {
            tile(label: "Yaklaşan", value: upcomingText, color: theme.ink1)
            tile(label: "Bütçe riski", value: riskText, color: riskColor)
        }
    }

    private var upcomingText: String {
        guard let upcoming, upcoming.next30DaysCount > 0 else { return "Planlı ödeme yok" }
        return "\(upcoming.next30DaysCount) ödeme · \(Money.format(upcoming.next30DaysTotalValue))"
    }

    private var riskText: String {
        guard let risk else { return "Risk görünmüyor" }
        return "\(risk.label) → %\(risk.percent)"
    }

    private var riskColor: Color {
        guard let risk else { return theme.pos }
        if risk.percent >= 100 { return theme.neg }
        if risk.percent >= 85 { return theme.warn }
        return theme.pos
    }

    private func tile(label: String, value: String, color: Color) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(label)
                .ledgerType(theme.typography.labelCaps, tracking: theme.typography.labelCapsTracking)
                .foregroundStyle(theme.ink3)
            Text(value)
                .font(theme.typography.body(13, .bold))
                .foregroundStyle(color)
                .lineLimit(2)
                .minimumScaleFactor(0.75)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(18)
        .background(theme.surface, in: RoundedRectangle(cornerRadius: 20, style: .continuous))
    }
}
