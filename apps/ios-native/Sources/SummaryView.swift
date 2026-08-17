import SwiftUI

/// Özet (`ana`) tab — the editorial summary. Mirrors
/// `components/report/mobile/MobileSummaryInsightsTab.tsx`: the month glyph,
/// the tone-segmented narrative, icon chips, the budget-pace card, the
/// comparison chart with year-over-year bars, the movers section with its
/// hand-off to Nabız, and the upcoming/budget-risk tile pair.
struct SummaryView: View {
    @Environment(AppStore.self) private var store
    @Environment(\.themeContext) private var theme
    let onNavigate: (AppTab) -> Void

    private var report: MobileReportBootstrap? { store.report }
    private var narrative: OzetNarrative? { report.map { OzetNarrative.build(from: $0) } }

    var body: some View {
        ScrollView {
            LazyVStack(alignment: .leading, spacing: 12) {
                header
                narrativeBlock
                    .padding(.bottom, 2)

                if let pace = report?.budgetPace {
                    BudgetPaceCard(pace: pace).ledgerRise(index: 0)
                }

                if let comparison = report?.comparison {
                    ComparisonCard(
                        comparison: comparison,
                        total: comparison.currentTotalValue ?? report?.metrics.first?.numericValue ?? 0,
                        ytd: report?.ytd
                    )
                    .ledgerRise(index: 1)
                }

                moversSection.ledgerRise(index: 2)

                SummaryTilePair(upcoming: report?.upcoming, risk: report?.budgetRisk)
                    .ledgerRise(index: 3)
            }
            .padding(.horizontal, 16)
            .padding(.bottom, 28)
        }
        .safeAreaPadding(.bottom, 84)
        .refreshable { await store.refresh() }
        .background(theme.bg.ignoresSafeArea())
    }

    /// The month glyph with an accent full stop, and the date stacked opposite.
    private var header: some View {
        HStack(alignment: .top) {
            HStack(alignment: .firstTextBaseline, spacing: 0) {
                Text(narrative?.monthShort ?? "")
                    .foregroundStyle(theme.ink1)
                Text(".")
                    .foregroundStyle(theme.accent)
            }
            .ledgerType(theme.typography.displayXL, tracking: theme.typography.displayXLTracking)

            Spacer(minLength: 12)

            VStack(alignment: .trailing, spacing: 1) {
                Text(narrative?.dateTop ?? "")
                Text(narrative?.dateBottom ?? "")
            }
            .font(theme.typography.body(11, .semibold))
            .foregroundStyle(theme.ink3)
            .multilineTextAlignment(.trailing)
        }
        .padding(.top, 2)
    }

    /// The narrative sentence with per-segment tone colouring, then the chips.
    private var narrativeBlock: some View {
        VStack(alignment: .leading, spacing: 12) {
            if let narrative {
                // Concatenated Text keeps this one wrapping paragraph rather
                // than a row of separately-wrapping views.
                narrative.segments
                    .map { segment in
                        Text(segment.text).foregroundStyle(color(for: segment.tone))
                    }
                    .reduce(Text(""), +)
                    .ledgerType(theme.typography.displayL, tracking: theme.typography.displayLTracking)
                    .fixedSize(horizontal: false, vertical: true)
                    .accessibilityLabel(narrative.plainText)

                HStack(spacing: 14) {
                    ForEach(narrative.chips) { chip in
                        Label {
                            Text(chip.text)
                        } icon: {
                            Image(systemName: chip.symbol)
                        }
                        .font(theme.typography.body(11, .semibold))
                        .foregroundStyle(theme.ink3)
                    }
                    if let person = store.selectedFlagLabel {
                        Text("· \(person)")
                            .font(theme.typography.body(11, .semibold))
                            .foregroundStyle(theme.ink3)
                    }
                }
                .lineLimit(1)
                .minimumScaleFactor(0.8)
            }
        }
    }

    private func color(for tone: OzetNarrative.Tone) -> Color {
        switch tone {
        case .muted: return theme.narrative
        case .strong: return theme.ink1
        case .positive: return theme.pos
        case .negative: return theme.neg
        }
    }

    @ViewBuilder
    private var moversSection: some View {
        LedgerCard(label: "Bu ay öne çıkanlar") {
            let movers = report?.movers ?? []
            if movers.isEmpty {
                Text("Geçen aya göre belirgin bir değişim yok.")
                    .font(theme.typography.body(13, .semibold))
                    .foregroundStyle(theme.ink3)
            } else {
                VStack(spacing: 0) {
                    ForEach(movers) { mover in
                        HStack(spacing: 12) {
                            Text(mover.name)
                                .font(theme.typography.body(13, .semibold))
                                .foregroundStyle(theme.ink1)
                                .lineLimit(1)
                            Spacer(minLength: 8)
                            Text(moverAmount(mover))
                                .font(theme.typography.mono(12))
                                .foregroundStyle(theme.direction(up: mover.direction == "up"))
                                .fixedSize()
                        }
                        .padding(.vertical, 7)
                        .overlay(alignment: .bottom) {
                            Rectangle().fill(theme.hairline).frame(height: 1)
                        }
                    }
                }
            }

            Button {
                onNavigate(.analysis)
            } label: {
                HStack(spacing: 6) {
                    Text("Tümünü Nabız'da gör")
                    Image(systemName: "arrow.right")
                }
                .font(theme.typography.body(12, .bold))
                .foregroundStyle(theme.ink2)
                .frame(maxWidth: .infinity, minHeight: 44)
                .background(theme.sunken, in: RoundedRectangle(cornerRadius: 12, style: .continuous))
            }
            .buttonStyle(.plain)
            .padding(.top, 2)
        }
    }

    private func moverAmount(_ mover: MobileMover) -> String {
        let amount = Money.format(abs(mover.changeAmountValue))
        guard let pct = mover.changePercent else { return amount }
        return "%\(abs(pct)) · \(amount)"
    }
}
