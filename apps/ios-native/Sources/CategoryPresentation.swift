import SwiftUI

/// Category name → SF Symbol, mirroring the web's `getCategoryIcon` mapping of
/// Turkish category names onto Lucide icons.
///
/// Matching is done on a case- and diacritic-folded key so "Ulaşım", "ULAŞIM"
/// and a stray "Ulasim" all land on the same icon — the same folding the search
/// uses, and for the same reason.
enum CategoryIcon {
    private static let rules: [(needles: [String], symbol: String)] = [
        (["market", "gida", "bakkal", "manav"], "cart"),
        (["ulasim", "benzin", "yakit", "otobus", "taksi", "metro"], "car"),
        (["ev", "kira", "aidat", "mobilya"], "house"),
        (["fatura", "elektrik", "su", "dogalgaz", "internet"], "bolt"),
        (["yemek", "restoran", "kafe", "kahve"], "fork.knife"),
        (["saglik", "eczane", "doktor", "hastane"], "cross.case"),
        (["giyim", "kiyafet", "ayakkabi"], "tshirt"),
        (["eglence", "sinema", "oyun", "abonelik"], "gamecontroller"),
        (["egitim", "okul", "kurs", "kitap"], "book"),
        (["seyahat", "tatil", "ucak", "otel"], "airplane"),
        (["cocuk", "bebek", "oyuncak"], "figure.and.child.holdinghands"),
        (["evcil", "pet", "kedi", "kopek"], "pawprint"),
        (["hediye", "bagis"], "gift"),
        (["spor", "fitness", "gym"], "figure.run"),
        (["teknoloji", "elektronik", "telefon"], "laptopcomputer"),
        (["kozmetik", "bakim", "kuafor"], "sparkles"),
        (["sigorta"], "shield"),
        (["vergi", "kredi", "borc", "banka"], "banknote"),
    ]

    static func symbol(for categoryName: String) -> String {
        let key = MobileReportBootstrap.searchKey(categoryName)
        for rule in rules where rule.needles.contains(where: key.contains) {
            return rule.symbol
        }
        return "circle.grid.2x2"
    }
}

/// Everything the Rapor rows and the detail screen need to derive from a
/// category, kept off the views so it can be tested directly.
extension ReportCategoryBreakdown {
    /// Percentage of the (prorated) budget target used, or nil when no target
    /// is set. Can exceed 100 — the caller decides whether to cap the bar.
    var budgetUsedPct: Double? {
        guard let target = budgetTargetValue, target > 0, let amount = amountValue else { return nil }
        return (amount / target) * 100
    }

    var isOverBudget: Bool { (budgetUsedPct ?? 0) > 100 }

    /// Change against the previous period. The web hides anything under 5% as
    /// noise, so the badge only appears when the move is meaningful.
    var trendPct: Double? {
        guard let previous = previousAmountValue, previous > 0, let amount = amountValue else { return nil }
        let pct = ((amount - previous) / previous) * 100
        return abs(pct) >= 5 ? pct : nil
    }
}

/// "En çok harcanan yerler" — the biggest merchants across every category.
/// Mirrors `MobileTopPayeesCard.tsx`.
struct TopPayeesCard: View {
    @Environment(\.themeContext) private var theme
    @Environment(\.motion) private var motion
    let categories: [ReportCategoryBreakdown]
    var limit: Int = 6

    @State private var grown = false

    /// Payees are already aggregated per category, so this rolls them up across
    /// categories and keeps the category each one first appeared under.
    private var payees: [(name: String, amount: Double, category: String)] {
        var totals: [String: (amount: Double, category: String)] = [:]
        for category in categories {
            for payee in category.payees {
                guard let value = payee.amountValue, value > 0 else { continue }
                if let existing = totals[payee.name] {
                    totals[payee.name] = (existing.amount + value, existing.category)
                } else {
                    totals[payee.name] = (value, category.name)
                }
            }
        }
        return totals
            .map { (name: $0.key, amount: $0.value.amount, category: $0.value.category) }
            .sorted { $0.amount > $1.amount }
            .prefix(limit)
            .map { $0 }
    }

    var body: some View {
        let rows = payees
        if !rows.isEmpty {
            let maxAmount = rows.first?.amount ?? 1
            LedgerCard(label: "En çok harcanan yerler") {
                VStack(spacing: 0) {
                    ForEach(Array(rows.enumerated()), id: \.element.name) { index, payee in
                        HStack(spacing: 10) {
                            Text(String(format: "%02d", index + 1))
                                .font(theme.typography.mono(10))
                                .foregroundStyle(theme.ink3)
                                .frame(width: 18, alignment: .leading)

                            VStack(alignment: .leading, spacing: 1) {
                                Text(payee.name)
                                    .font(theme.typography.body(13, .semibold))
                                    .foregroundStyle(theme.ink1)
                                    .lineLimit(1)
                                Text(payee.category)
                                    .font(theme.typography.body(10))
                                    .foregroundStyle(theme.ink3)
                                    .lineLimit(1)
                            }
                            Spacer(minLength: 8)

                            GeometryReader { geo in
                                ZStack(alignment: .leading) {
                                    Capsule().fill(theme.sunken)
                                    Capsule()
                                        .fill(theme.accent.opacity(0.8))
                                        .frame(width: grown ? geo.size.width * (payee.amount / maxAmount) : 0)
                                }
                            }
                            .frame(width: 56, height: 4)

                            Text(Money.format(payee.amount))
                                .font(theme.typography.mono(12))
                                .foregroundStyle(theme.ink1)
                                .fixedSize()
                        }
                        .padding(.vertical, 7)
                        .overlay(alignment: .top) {
                            if index > 0 {
                                Rectangle().fill(theme.hairline).frame(height: 1)
                            }
                        }
                        .accessibilityElement(children: .combine)
                    }
                }
                .onAppear { withAnimation(motion(Motion.widthIn)) { grown = true } }
            }
        }
    }
}

/// The Rapor brief entry card. Mirrors `ReportBriefEntryCard.tsx`.
struct ReportBriefCard: View {
    @Environment(\.themeContext) private var theme
    let brief: MobileReportBrief?
    let onOpen: () -> Void

    var body: some View {
        Button(action: onOpen) {
            LedgerCard {
                HStack(spacing: 6) {
                    Image(systemName: "doc.text.magnifyingglass")
                    Text("RAPOR ÖZETİ")
                        .ledgerType(theme.typography.labelCaps, tracking: theme.typography.labelCapsTracking)
                }
                .foregroundStyle(theme.accent)

                Text("Harcama hikayesini tek akışta gör")
                    .font(theme.typography.title(17, .extraBold))
                    .foregroundStyle(theme.ink1)
                    .fixedSize(horizontal: false, vertical: true)

                Text("Yönetici özeti, haftalık ve aylık karşılaştırmalar, küçük kaçaklar ve bütçe riski aynı yerde.")
                    .font(theme.typography.body(13))
                    .foregroundStyle(theme.ink2)
                    .fixedSize(horizontal: false, vertical: true)

                if let summary = brief?.selectedRangeSummary {
                    HStack(spacing: 6) {
                        pill(summary.periodLabel)
                        pill("\(Money.format(summary.totalSpent)) toplam")
                        if let drivers = brief?.growthDrivers, !drivers.isEmpty {
                            pill("\(drivers.count) artış sürücüsü")
                        }
                    }
                    .lineLimit(1)
                    .minimumScaleFactor(0.75)
                } else {
                    Text("Rapor özeti hazırlanıyor…")
                        .font(theme.typography.body(11, .semibold))
                        .foregroundStyle(theme.ink3)
                }
            }
        }
        .buttonStyle(.plain)
    }

    private func pill(_ text: String) -> some View {
        Text(text)
            .font(theme.typography.body(11, .semibold))
            .foregroundStyle(theme.ink2)
            .padding(.horizontal, 10)
            .padding(.vertical, 5)
            .background(theme.sunken, in: Capsule())
    }
}
