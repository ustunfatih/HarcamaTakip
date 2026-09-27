import SwiftUI

/// "Bu ayın nabzı" — the period's headline movements as tagged cards, built
/// from `monthlyIntelligence`. Mirrors `MobilePulseCards.tsx`.
///
/// The selection rules live on `MobileMonthlyIntelligence` rather than here, so
/// they are unit-tested: biggest riser and spending decline by magnitude, the
/// anomaly ranked by severity rather than array order, and a merchant only
/// counts as a "small leak" at four or more transactions.
struct PulseCards: View {
    @Environment(\.themeContext) private var theme
    let intelligence: MobileMonthlyIntelligence

    private struct Card: Identifiable {
        let id: String
        let tag: String
        let color: Color
        let title: String
        let body: String
        let stats: [(label: String, value: String)]
    }

    private var cards: [Card] {
        var result: [Card] = []

        if let riser = intelligence.topRiser {
            result.append(Card(
                id: "spike-\(riser.id)",
                tag: "SIÇRAMA",
                color: theme.neg,
                title: riser.deltaPct.map { "\(riser.label) geçen döneme göre %\(Int(abs($0).rounded())) arttı" }
                    ?? "\(riser.label) bu dönem öne çıktı",
                body: riser.explanation,
                stats: [
                    ("BU DÖNEM", Money.format(riser.currentAmount)),
                    ("İŞLEM", "\(riser.transactionCount) işlem"),
                ]
            ))
        }

        if let anomaly = intelligence.headlineAnomaly {
            result.append(Card(
                id: "anomaly-\(anomaly.id)",
                tag: "ANOMALİ",
                color: theme.warn,
                title: anomaly.title,
                body: anomaly.description,
                stats: anomaly.amount.map { [("TUTAR", Money.format(abs($0)))] } ?? []
            ))
        }

        if let leak = intelligence.topSmallLeak {
            result.append(Card(
                id: "leak-\(leak.id)",
                tag: "SIK İŞLEM",
                color: theme.accent,
                title: "\(leak.merchantName): \(leak.transactionCount) işlemde \(Money.format(leak.totalAmount))",
                body: leak.explanation,
                stats: [("İŞLEM BAŞINA", Money.format(leak.averageAmount))]
            ))
        }

        if let decline = intelligence.largestSpendingDecline {
            result.append(Card(
                id: "decline-\(decline.id)",
                tag: "DÜŞÜŞ",
                color: theme.ink2,
                title: decline.deltaPct.map { "\(decline.label) harcaması geçen döneme göre %\(Int(abs($0).rounded())) azaldı" }
                    ?? "\(decline.label) harcaması önceki karşılaştırma dönemine göre azaldı",
                body: decline.explanation,
                stats: [("FARK", Money.format(abs(decline.deltaAmount)))]
            ))
        }

        return result
    }

    var body: some View {
        ForEach(Array(cards.enumerated()), id: \.element.id) { index, card in
            VStack(alignment: .leading, spacing: 6) {
                HStack(spacing: 8) {
                    Text(card.tag)
                        .font(theme.typography.body(9, .extraBold))
                        .tracking(0.6)
                        .foregroundStyle(card.color)
                    Text(String(format: "%02d", index + 1))
                        .font(theme.typography.mono(9, .regular))
                        .foregroundStyle(theme.ink3)
                }

                Text(card.title)
                    .font(theme.typography.body(14, .bold))
                    .foregroundStyle(theme.ink1)
                    .fixedSize(horizontal: false, vertical: true)

                Text(card.body)
                    .font(theme.typography.body(12))
                    .foregroundStyle(theme.ink2)
                    .fixedSize(horizontal: false, vertical: true)

                if !card.stats.isEmpty {
                    HStack(spacing: 8) {
                        ForEach(card.stats, id: \.label) { stat in
                            VStack(alignment: .leading, spacing: 2) {
                                Text(stat.label)
                                    .font(theme.typography.body(9, .bold))
                                    .tracking(0.5)
                                    .foregroundStyle(theme.ink3)
                                Text(stat.value)
                                    .font(theme.typography.mono(13))
                                    .foregroundStyle(theme.ink1)
                            }
                            .frame(maxWidth: .infinity, alignment: .leading)
                            .padding(.horizontal, 10)
                            .padding(.vertical, 8)
                            .background(theme.sunken, in: RoundedRectangle(cornerRadius: 10, style: .continuous))
                        }
                    }
                    .padding(.top, 4)
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(16)
            .background(theme.surface, in: RoundedRectangle(cornerRadius: 18, style: .continuous))
            .ledgerRise(index: index)
            .accessibilityElement(children: .combine)
        }
    }
}

/// The full intelligence breakdown below the curated pulse cards. The web shows
/// this as one long panel; here the deeper sections are collapsed by default so
/// the tab stays scannable, and expand for anyone who wants the detail.
struct MonthlyIntelligencePanel: View {
    @Environment(\.themeContext) private var theme
    let intelligence: MobileMonthlyIntelligence

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            if let narrative = intelligence.narrative {
                LedgerCard(label: "Aylık rapor") {
                    Text(narrative.keyTakeaway)
                        .font(theme.typography.body(14, .bold))
                        .foregroundStyle(theme.ink1)
                        .fixedSize(horizontal: false, vertical: true)
                    Text(narrative.executiveSummary)
                        .font(theme.typography.body(13))
                        .foregroundStyle(theme.ink2)
                        .fixedSize(horizontal: false, vertical: true)
                    if !narrative.bulletHighlights.isEmpty {
                        VStack(alignment: .leading, spacing: 4) {
                            ForEach(narrative.bulletHighlights, id: \.self) { bullet in
                                HStack(alignment: .top, spacing: 6) {
                                    Text("•").foregroundStyle(theme.accent)
                                    Text(bullet).foregroundStyle(theme.ink2)
                                }
                                .font(theme.typography.body(12))
                            }
                        }
                        .padding(.top, 2)
                    }
                    if !narrative.actionFocus.isEmpty {
                        Text(narrative.actionFocus)
                            .font(theme.typography.body(12, .semibold))
                            .foregroundStyle(theme.accent)
                            .fixedSize(horizontal: false, vertical: true)
                    }
                }
            }

            if let tempo = intelligence.spendingTempo {
                LedgerCard(label: "Tempo") {
                    HStack(alignment: .firstTextBaseline) {
                        Text(Money.format(tempo.dailyAverage))
                            .font(theme.typography.mono(20))
                            .foregroundStyle(theme.ink1)
                        Text("/gün")
                            .font(theme.typography.body(11, .semibold))
                            .foregroundStyle(theme.ink3)
                        Spacer(minLength: 8)
                        if let pct = tempo.tempoPct {
                            DeltaBadge(text: "%\(Int(abs(pct).rounded()))", isPositive: pct <= 0)
                        }
                    }
                    Text(tempo.explanation)
                        .font(theme.typography.body(12))
                        .foregroundStyle(theme.ink2)
                        .fixedSize(horizontal: false, vertical: true)
                    HStack(spacing: 8) {
                        miniStat("DÖNEM SONU", Money.format(tempo.projectedTotal))
                        miniStat("HAFTA SONU", "%\(Int(tempo.weekendSharePct.rounded()))")
                        miniStat("GÜN", "\(tempo.elapsedDays)/\(tempo.totalDays)")
                    }
                }
            }

            if let drift = intelligence.fixedCostDrift, !drift.isEmpty {
                collapsible("Sabit gider kayması", count: drift.count) {
                    ForEach(drift.prefix(4)) { item in
                        row(
                            title: item.merchantName,
                            caption: "\(item.categoryName) · \(item.cadence)",
                            value: "\(item.deltaAmount > 0 ? "+" : "")\(Money.format(item.deltaAmount))",
                            valueColor: theme.direction(up: item.deltaAmount > 0)
                        )
                    }
                }
            }

            if let explanations = intelligence.categoryExplanations, !explanations.isEmpty {
                collapsible("Kategori açıklamaları", count: explanations.count) {
                    ForEach(explanations.prefix(4)) { item in
                        VStack(alignment: .leading, spacing: 3) {
                            row(
                                title: item.categoryName,
                                caption: "\(item.transactionCount) işlem · ort. \(Money.format(item.averageTransaction))",
                                value: "\(item.deltaAmount > 0 ? "+" : "")\(Money.format(item.deltaAmount))",
                                valueColor: theme.direction(up: item.deltaAmount > 0)
                            )
                            Text(item.explanation)
                                .font(theme.typography.body(11))
                                .foregroundStyle(theme.ink3)
                                .fixedSize(horizontal: false, vertical: true)
                        }
                        .padding(.bottom, 4)
                    }
                }
            }

            if let command = intelligence.scheduledCommand {
                LedgerCard(label: "Zamanlanmış giderler") {
                    HStack(spacing: 8) {
                        miniStat("30 GÜN", Money.format(command.next30DaysTotal))
                        miniStat("ÖDEME", "\(command.upcomingCount)")
                        miniStat("TEKRAR", "\(command.recurringCount)")
                    }
                    Text(command.pressureText)
                        .font(theme.typography.body(12))
                        .foregroundStyle(theme.ink2)
                        .fixedSize(horizontal: false, vertical: true)
                }
            }

            if let health = intelligence.accountHealth {
                LedgerCard(label: "Hesap sağlığı") {
                    HStack(spacing: 8) {
                        miniStat("BAKİYE", Money.format(health.totalBalance))
                        miniStat("BORÇ", Money.format(health.debtBalance))
                        miniStat("BEKLEYEN", Money.format(health.unclearedTotal))
                    }
                    Text(health.summary)
                        .font(theme.typography.body(12))
                        .foregroundStyle(theme.ink2)
                        .fixedSize(horizontal: false, vertical: true)
                }
            }
        }
    }

    private func miniStat(_ label: String, _ value: String) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(label)
                .font(theme.typography.body(9, .bold))
                .tracking(0.5)
                .foregroundStyle(theme.ink3)
            Text(value)
                .font(theme.typography.mono(13))
                .foregroundStyle(theme.ink1)
                .lineLimit(1)
                .minimumScaleFactor(0.7)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(.horizontal, 10)
        .padding(.vertical, 8)
        .background(theme.sunken, in: RoundedRectangle(cornerRadius: 10, style: .continuous))
    }

    private func row(title: String, caption: String, value: String, valueColor: Color) -> some View {
        HStack {
            VStack(alignment: .leading, spacing: 1) {
                Text(title)
                    .font(theme.typography.body(13, .semibold))
                    .foregroundStyle(theme.ink1)
                    .lineLimit(1)
                Text(caption)
                    .font(theme.typography.body(10))
                    .foregroundStyle(theme.ink3)
            }
            Spacer(minLength: 8)
            Text(value)
                .font(theme.typography.mono(12))
                .foregroundStyle(valueColor)
        }
        .padding(.vertical, 5)
        .accessibilityElement(children: .combine)
    }

    @ViewBuilder
    private func collapsible<Content: View>(
        _ label: String,
        count: Int,
        @ViewBuilder content: @escaping () -> Content
    ) -> some View {
        LedgerCard {
            DisclosureGroup {
                VStack(alignment: .leading, spacing: 0) { content() }
                    .padding(.top, 6)
            } label: {
                HStack {
                    Text(label)
                        .ledgerType(theme.typography.labelCaps, tracking: theme.typography.labelCapsTracking)
                        .foregroundStyle(theme.ink3)
                    Spacer()
                    Text("\(count)")
                        .font(theme.typography.mono(11, .regular))
                        .foregroundStyle(theme.ink3)
                }
            }
            .tint(theme.accent)
        }
    }
}
