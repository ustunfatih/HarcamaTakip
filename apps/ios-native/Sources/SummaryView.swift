import SwiftUI

/// Özet (Ana) tab — the editorial narrative summary. Mirrors the web
/// MobileSummaryInsightsTab: hero sentence, YTD, top movers, upcoming payments,
/// and the budget-risk chip. The dense category list lives in the Rapor tab.
struct SummaryView: View {
    @Environment(AppStore.self) private var store
    @Environment(\.themeContext) private var theme

    private var report: MobileReportBootstrap? { store.report }

    var body: some View {
        ScrollView {
            LazyVStack(alignment: .leading, spacing: 18) {
                header
                ReportFilterBar()
                narrative
                editorialSheet
                if let upcoming = report?.upcoming {
                    upcomingChip(upcoming)
                }
                moversSection
                if let comparison = report?.comparison {
                    CumulativeComparisonCard(comparison: comparison)
                }
            }
            .padding(.horizontal, 18)
            .padding(.bottom, 28)
        }
        .safeAreaPadding(.bottom, 84)
        .refreshable { await store.refresh() }
        .background(theme.bg.ignoresSafeArea())
        .navigationTitle("Özet")
        .toolbarTitleDisplayMode(.inline)
    }

    private var header: some View {
        HStack(alignment: .bottom) {
            VStack(alignment: .leading, spacing: 2) {
                Text("HARCAMATAKİP")
                    .ledgerType(theme.typography.labelCaps, tracking: theme.typography.labelCapsTracking)
                    .foregroundStyle(theme.accent)
                Text(report?.periodLabel ?? "Aylık görünüm")
                    .ledgerType(theme.typography.displayXL, tracking: theme.typography.displayXLTracking)
                    .foregroundStyle(theme.ink1)
            }
            Spacer()
            Button { Task { await store.refresh() } } label: {
                Image(systemName: store.isRefreshing ? "arrow.triangle.2.circlepath" : "arrow.clockwise")
                    .font(.body.weight(.bold))
                    .foregroundStyle(theme.ink1)
                    .frame(width: 44, height: 44)
                    .background(theme.surface, in: Circle())
            }
            .disabled(store.isRefreshing)
            .accessibilityLabel("Raporu yenile")
        }
        .padding(.top, 12)
    }

    private var narrative: some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack(spacing: 8) {
                Image(systemName: "person.crop.circle.fill")
                Text(report?.session.displayName ?? "Aile")
            }
            .font(.caption.weight(.bold))
            .foregroundStyle(theme.ink2)
            .padding(.horizontal, 12)
            .padding(.vertical, 8)
            .background(theme.surface, in: Capsule())

            Text(narrativeText)
                .ledgerType(theme.typography.displayL, tracking: theme.typography.displayLTracking)
                .foregroundStyle(theme.ink1)
                .fixedSize(horizontal: false, vertical: true)

            Text(report?.lastSyncedAtLabel ?? "Veri hazırlanıyor")
                .font(.caption)
                .foregroundStyle(theme.ink2)
        }
    }

    private var narrativeText: String {
        let total = report?.metrics.first?.value ?? "Bu dönem"
        if let delta = report?.comparison?.deltaLabel, !delta.isEmpty {
            return "Bu dönemde \(total) harcadın. Önceki döneme göre \(delta.lowercased())."
        }
        let category = report?.categories.first?.name ?? "en büyük kategorinde"
        return "Bu dönemde \(total) harcadın. En büyük hareket \(category) tarafında."
    }

    private var editorialSheet: some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack(spacing: 8) {
                EditorialChip(title: "Günlük tempo", value: report?.metrics.dropFirst().first?.value ?? "—", theme: theme)
                EditorialChip(title: "Kategori payı", value: report?.categories.first?.shareLabel ?? "—", theme: theme)
            }
            .padding(.bottom, 18)
            editorialLine(title: "Yılbaşından bu yana", value: report?.ytd?.totalLabel ?? "—", detail: report?.ytd?.deltaLabel)
            editorialLine(title: "Bütçe riski", value: budgetRiskValue, detail: nil)
            editorialLine(title: "En büyük kategori", value: report?.categories.first?.name ?? "Veri bekleniyor", detail: nil, isLast: true)
        }
        .padding(18)
        .background(theme.surface)
        .clipShape(RoundedRectangle(cornerRadius: 8, style: .continuous))
    }

    private var budgetRiskValue: String {
        guard let risk = report?.budgetRisk else { return "Risk görünmüyor" }
        return "\(risk.label) · %\(risk.percent)"
    }

    private func editorialLine(title: String, value: String, detail: String?, isLast: Bool = false) -> some View {
        VStack(spacing: 0) {
            HStack(alignment: .firstTextBaseline) {
                Text(title).font(theme.typography.body(13)).foregroundStyle(theme.ink3)
                Spacer(minLength: 12)
                VStack(alignment: .trailing, spacing: 1) {
                    Text(value).font(theme.typography.mono(15)).foregroundStyle(theme.ink1)
                    if let detail {
                        Text(detail).font(theme.typography.body(11)).foregroundStyle(theme.ink3)
                    }
                }
            }
            .padding(.vertical, 12)
            if !isLast {
                Rectangle().fill(theme.hairline).frame(height: 1)
            }
        }
    }

    private func upcomingChip(_ upcoming: MobileUpcoming) -> some View {
        GlassSurface(tint: theme.accent.opacity(0.08)) {
            HStack(spacing: 12) {
                Image(systemName: "calendar.badge.clock")
                    .font(.title3.weight(.bold))
                    .foregroundStyle(theme.accent)
                VStack(alignment: .leading, spacing: 2) {
                    Text("Önümüzdeki 30 gün")
                        .font(.caption.weight(.bold))
                        .foregroundStyle(.secondary)
                    Text("\(upcoming.next30DaysCount) planlı ödeme · \(Money.format(upcoming.next30DaysTotalValue))")
                        .font(.subheadline.weight(.bold))
                }
                Spacer()
            }
        }
    }

    @ViewBuilder
    private var moversSection: some View {
        let movers = report?.movers ?? []
        if !movers.isEmpty {
            VStack(alignment: .leading, spacing: 10) {
                ReportSectionHeader(title: "Öne çıkan değişimler", subtitle: "Önceki döneme göre")
                ForEach(movers) { mover in
                    MoverRow(mover: mover)
                }
            }
        }
    }
}

private struct MoverRow: View {
    @Environment(AppStore.self) private var store
    @Environment(\.themeContext) private var theme
    let mover: MobileMover

    private var up: Bool { mover.direction == "up" }
    private var color: Color { theme.direction(up: up) }

    var body: some View {
        HStack(spacing: 12) {
            Image(systemName: up ? "arrow.up.right" : "arrow.down.right")
                .font(.subheadline.weight(.bold))
                .foregroundStyle(color)
                .frame(width: 28, height: 28)
                .background(color.opacity(0.14), in: RoundedRectangle(cornerRadius: 9, style: .continuous))
            Text(mover.name).font(.subheadline.weight(.semibold)).foregroundStyle(theme.ink1)
            Spacer()
            VStack(alignment: .trailing, spacing: 1) {
                Text("\(up ? "+" : "")\(Money.format(mover.changeAmountValue))")
                    .font(.subheadline.weight(.bold)).monospacedDigit()
                    .foregroundStyle(color)
                if let pct = mover.changePercent {
                    Text("%\(pct)").font(.caption2).foregroundStyle(theme.ink3)
                }
            }
        }
        .padding(14)
        .background(theme.surface, in: RoundedRectangle(cornerRadius: 16, style: .continuous))
        .accessibilityElement(children: .combine)
    }
}

private struct EditorialChip: View {
    let title: String
    let value: String
    let theme: ThemeContext

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(title.uppercased())
                .ledgerType(theme.typography.labelCaps, tracking: theme.typography.labelCapsTracking)
                .foregroundStyle(theme.ink3)
            Text(value)
                .font(theme.typography.mono(17))
                .foregroundStyle(theme.ink1)
                .lineLimit(1)
                .minimumScaleFactor(0.75)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(12)
        .background(theme.surface)
        .clipShape(RoundedRectangle(cornerRadius: 8, style: .continuous))
    }
}
