import SwiftUI

/// Full-screen category detail — the web's "Detay sayfası"
/// (`MobileCategoryDetailSheet.tsx`): spend against budget, the previous-period
/// comparison, the merchant list, and the transactions.
///
/// The web portals this over the page as a fixed overlay because the browser
/// gives it nothing better. Here it is a real navigation destination, so it
/// gets the system back gesture, the zoom transition out of the row that
/// opened it, and correct VoiceOver focus handling for free.
struct CategoryDetailView: View {
    @Environment(AppStore.self) private var store
    @Environment(\.themeContext) private var theme
    @Environment(\.motion) private var motion

    let category: ReportCategoryBreakdown
    let periodCaption: String

    @State private var barsGrown = false

    private var transactions: [MobileTransaction] {
        store.transactions(forCategoryId: category.id)
            .filter { $0.amountValue > 0 }
            .sorted { $0.date > $1.date }
    }

    private var comparisonMax: Double {
        max(category.amountValue ?? 0, category.previousAmountValue ?? 0, 1)
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 10) {
                spendCard
                if category.previousAmountValue != nil { comparisonCard }
                if !category.payees.isEmpty { merchantsCard }
                transactionsCard
            }
            .padding(.horizontal, 16)
            .padding(.bottom, 28)
        }
        .safeAreaPadding(.bottom, 84)
        .background(theme.bg.ignoresSafeArea())
        .navigationTitle(category.name)
        .navigationSubtitle("\(periodCaption) · \(category.transactionCount) işlem")
        .navigationBarTitleDisplayMode(.inline)
        .onAppear { withAnimation(motion(Motion.barIn)) { barsGrown = true } }
    }

    // MARK: spend vs budget

    private var spendCard: some View {
        LedgerCard {
            HStack(alignment: .firstTextBaseline) {
                HStack(spacing: 10) {
                    Image(systemName: CategoryIcon.symbol(for: category.name))
                        .font(.headline)
                        .foregroundStyle(theme.accent)
                        .frame(width: 38, height: 38)
                        .background(theme.accent.opacity(0.14), in: RoundedRectangle(cornerRadius: 12, style: .continuous))
                    CountingMoney(value: category.amountValue ?? 0)
                        .font(theme.typography.mono(26))
                        .foregroundStyle(theme.ink1)
                }
                Spacer(minLength: 8)
                if let used = category.budgetUsedPct {
                    Text("bütçenin %\(Int(used.rounded()))'i")
                        .font(theme.typography.mono(11))
                        .foregroundStyle(category.isOverBudget ? theme.neg : theme.ink3)
                        .fixedSize()
                }
            }

            if let used = category.budgetUsedPct, let target = category.budgetTargetValue {
                GeometryReader { geo in
                    ZStack(alignment: .leading) {
                        Capsule().fill(theme.sunken)
                        Capsule()
                            .fill(category.isOverBudget ? theme.neg : theme.accent)
                            .frame(width: geo.size.width * min(1, used / 100))
                    }
                }
                .frame(height: 6)
                Text("Bütçe: \(Money.format(target))")
                    .font(theme.typography.body(11, .semibold))
                    .foregroundStyle(theme.ink3)
            } else {
                Text("Bu kategori için bütçe tanımlı değil.")
                    .font(theme.typography.body(11, .semibold))
                    .foregroundStyle(theme.ink3)
            }
        }
    }

    // MARK: previous period

    private var comparisonCard: some View {
        LedgerCard(label: "Önceki döneme göre") {
            HStack(alignment: .bottom, spacing: 14) {
                comparisonBar(
                    label: "Önceki",
                    value: category.previousAmountValue ?? 0,
                    fill: theme.accent.opacity(0.3)
                )
                comparisonBar(
                    label: "Bu dönem",
                    value: category.amountValue ?? 0,
                    fill: theme.accent
                )
            }
            .frame(height: 92)
        }
    }

    private func comparisonBar(label: String, value: Double, fill: Color) -> some View {
        VStack(spacing: 4) {
            Spacer(minLength: 0)
            RoundedRectangle(cornerRadius: 5, style: .continuous)
                .fill(fill)
                .frame(maxWidth: 28)
                .frame(height: barsGrown ? max(6, CGFloat(value / comparisonMax) * 58) : 6)
            Text(label)
                .font(theme.typography.body(9, .bold))
                .foregroundStyle(theme.ink3)
            Text(Money.format(value))
                .font(theme.typography.mono(10))
                .foregroundStyle(theme.ink2)
        }
        .frame(maxWidth: .infinity)
        .accessibilityElement(children: .combine)
        .accessibilityLabel("\(label): \(Money.format(value))")
    }

    // MARK: merchants

    private var merchantsCard: some View {
        LedgerCard(label: "Mağazalar") {
            VStack(spacing: 0) {
                ForEach(Array(category.payees.enumerated()), id: \.element.id) { index, payee in
                    HStack {
                        VStack(alignment: .leading, spacing: 1) {
                            Text(payee.name)
                                .font(theme.typography.body(13, .semibold))
                                .foregroundStyle(theme.ink1)
                                .lineLimit(1)
                            if let count = payee.transactionCount {
                                Text("\(count) işlem")
                                    .font(theme.typography.mono(9, .regular))
                                    .foregroundStyle(theme.ink3)
                            }
                        }
                        Spacer(minLength: 8)
                        Text(payee.amount)
                            .font(theme.typography.mono(12))
                            .foregroundStyle(theme.ink1)
                    }
                    .padding(.vertical, 8)
                    .overlay(alignment: .top) {
                        if index > 0 { Rectangle().fill(theme.hairline).frame(height: 1) }
                    }
                    .accessibilityElement(children: .combine)
                }
            }
        }
    }

    // MARK: transactions

    private var transactionsCard: some View {
        LedgerCard(label: "İşlemler") {
            if transactions.isEmpty {
                Text("Bu dönemde net harcama yok.")
                    .font(theme.typography.body(13))
                    .foregroundStyle(theme.ink3)
            } else {
                VStack(spacing: 0) {
                    // The web caps at 25; the same cap keeps a very busy
                    // category from turning this into an endless list.
                    ForEach(Array(transactions.prefix(25).enumerated()), id: \.element.id) { index, transaction in
                        HStack {
                            VStack(alignment: .leading, spacing: 1) {
                                Text(transaction.payee)
                                    .font(theme.typography.body(13, .semibold))
                                    .foregroundStyle(theme.ink1)
                                    .lineLimit(1)
                                Text(Self.dateLabel(transaction.date))
                                    .font(theme.typography.mono(9, .regular))
                                    .foregroundStyle(theme.ink3)
                            }
                            Spacer(minLength: 8)
                            Text(Money.format(transaction.amountValue))
                                .font(theme.typography.mono(12))
                                .foregroundStyle(theme.ink1)
                        }
                        .padding(.vertical, 9)
                        .overlay(alignment: .top) {
                            if index > 0 { Rectangle().fill(theme.hairline).frame(height: 1) }
                        }
                        .accessibilityElement(children: .combine)
                    }
                }

                if transactions.count > 25 {
                    Text("\(transactions.count - 25) işlem daha")
                        .font(theme.typography.body(11, .semibold))
                        .foregroundStyle(theme.ink3)
                        .padding(.top, 4)
                }
            }
        }
    }

    private static let displayFormatter: DateFormatter = {
        let formatter = DateFormatter()
        formatter.locale = Locale(identifier: "tr_TR")
        formatter.dateFormat = "d MMM yyyy"
        return formatter
    }()

    static func dateLabel(_ key: String) -> String {
        guard let date = OzetNarrative.date(from: key) else { return key }
        return displayFormatter.string(from: date)
    }
}
