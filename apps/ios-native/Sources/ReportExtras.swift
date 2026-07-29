import SwiftUI

// MARK: - Search results

struct SearchResultsView: View {
    @Environment(AppStore.self) private var store
    @Environment(\.themeContext) private var theme
    let query: String
    let onCategoryTap: (String) -> Void

    private var categories: [ReportCategoryBreakdown] { store.searchCategories(query) }
    private var transactions: [MobileTransaction] { store.searchTransactions(query) }

    var body: some View {
        GlassSurface {
            VStack(alignment: .leading, spacing: 12) {
                if categories.isEmpty && transactions.isEmpty {
                    Text("Sonuç bulunamadı")
                        .font(.subheadline)
                        .foregroundStyle(.secondary)
                }

                if !categories.isEmpty {
                    Text("KATEGORİLER").font(.caption2.weight(.bold)).foregroundStyle(.secondary)
                    ForEach(categories) { category in
                        Button {
                            onCategoryTap(category.id)
                        } label: {
                            HStack {
                                Image(systemName: "folder").font(.caption)
                                Text(category.name).font(.subheadline.weight(.semibold))
                                Spacer()
                                Text(category.amount).font(.caption.weight(.bold)).monospacedDigit()
                            }
                        }
                        .buttonStyle(.plain)
                    }
                }

                if !transactions.isEmpty {
                    Text("İŞLEMLER").font(.caption2.weight(.bold)).foregroundStyle(.secondary)
                    ForEach(transactions.prefix(20)) { txn in
                        HStack {
                            VStack(alignment: .leading, spacing: 1) {
                                Text(txn.payee).font(.subheadline).lineLimit(1)
                                Text("\(txn.categoryName) · \(txn.date)").font(.caption2).foregroundStyle(.secondary)
                            }
                            Spacer()
                            Text(Money.format(txn.amountValue)).font(.caption.weight(.semibold)).monospacedDigit()
                        }
                    }
                    if transactions.count > 20 {
                        Text("+\(transactions.count - 20) işlem daha").font(.caption2).foregroundStyle(.secondary)
                    }
                }
            }
        }
    }
}

// MARK: - Weekly recap

struct WeeklyRecap: Equatable {
    let totalValue: Double
    let previousValue: Double
    let count: Int
    let biggestDayLabel: String?
    let biggestDayValue: Double

    private static let parser: DateFormatter = {
        let f = DateFormatter()
        f.dateFormat = "yyyy-MM-dd"
        f.locale = Locale(identifier: "en_US_POSIX")
        f.timeZone = TimeZone(identifier: "Europe/Istanbul")
        return f
    }()

    private static let weekdayLabel: DateFormatter = {
        let f = DateFormatter()
        f.locale = Locale(identifier: "tr_TR")
        f.dateFormat = "EEEE"
        return f
    }()

    /// Last 7 days vs the preceding 7, anchored to the latest transaction date.
    static func build(from transactions: [MobileTransaction]) -> WeeklyRecap? {
        guard let maxDateStr = transactions.map(\.date).max(),
              let maxDate = parser.date(from: maxDateStr) else { return nil }

        let cal = Calendar(identifier: .gregorian)
        guard let last7Start = cal.date(byAdding: .day, value: -6, to: maxDate),
              let prev7Start = cal.date(byAdding: .day, value: -13, to: maxDate),
              let prev7End = cal.date(byAdding: .day, value: -7, to: maxDate) else { return nil }

        var total = 0.0, previous = 0.0, count = 0
        var perDay: [String: Double] = [:]
        for txn in transactions {
            guard let date = parser.date(from: txn.date) else { continue }
            if date >= last7Start && date <= maxDate {
                total += txn.amountValue
                count += 1
                perDay[txn.date, default: 0] += txn.amountValue
            } else if date >= prev7Start && date <= prev7End {
                previous += txn.amountValue
            }
        }
        guard count > 0 else { return nil }

        let biggest = perDay.max { $0.value < $1.value }
        let label = biggest.flatMap { parser.date(from: $0.key) }.map { weekdayLabel.string(from: $0) }
        return WeeklyRecap(
            totalValue: total,
            previousValue: previous,
            count: count,
            biggestDayLabel: label,
            biggestDayValue: biggest?.value ?? 0
        )
    }
}

struct WeeklyRecapCard: View {
    @Environment(AppStore.self) private var store
    @Environment(\.themeContext) private var theme
    let recap: WeeklyRecap

    private var delta: Double { recap.totalValue - recap.previousValue }

    var body: some View {
        GlassSurface(tint: theme.accent.opacity(0.08)) {
            VStack(alignment: .leading, spacing: 8) {
                ReportSectionHeader(title: "Bu haftanın özeti", subtitle: "Son 7 gün")
                Text(Money.format(recap.totalValue))
                    .font(.title2.weight(.black)).monospacedDigit()
                Text("\(recap.count) işlem · geçen haftaya göre \(delta <= 0 ? "" : "+")\(Money.format(delta))")
                    .font(.caption)
                    .foregroundStyle(theme.direction(up: delta > 0))
                if let label = recap.biggestDayLabel {
                    Text("En yoğun gün: \(label) · \(Money.format(recap.biggestDayValue))")
                        .font(.caption2)
                        .foregroundStyle(.secondary)
                }
            }
        }
    }
}

// MARK: - Missing payee flow

struct MissingPayeeNudge: View {
    @Environment(AppStore.self) private var store
    @Environment(\.themeContext) private var theme
    let count: Int
    let onOpen: () -> Void

    var body: some View {
        Button(action: onOpen) {
            HStack(spacing: 12) {
                Image(systemName: "tag.slash")
                    .font(.title3.weight(.bold))
                    .foregroundStyle(theme.accent)
                VStack(alignment: .leading, spacing: 2) {
                    Text("\(count) işlemde satıcı eksik")
                        .font(.subheadline.weight(.bold))
                        .foregroundStyle(theme.ink1)
                    Text("Eklemek için dokunun")
                        .font(.caption2)
                        .foregroundStyle(theme.ink3)
                }
                Spacer()
                Image(systemName: "chevron.right").font(.caption.weight(.bold)).foregroundStyle(theme.ink3)
            }
            .padding(14)
            .background(theme.surface, in: RoundedRectangle(cornerRadius: 18, style: .continuous))
        }
        .buttonStyle(.plain)
    }
}

struct MissingPayeeSheet: View {
    @Environment(AppStore.self) private var store
    @Environment(\.themeContext) private var theme
    @Environment(\.dismiss) private var dismiss
    let transactions: [MobileTransaction]

    // Live list so rows disappear after a successful save + refresh.
    private var current: [MobileTransaction] { store.report?.missingPayeeTransactions ?? transactions }

    var body: some View {
        NavigationStack {
            Group {
                if current.isEmpty {
                    ContentUnavailableView("Tüm satıcılar tamam", systemImage: "checkmark.seal", description: Text("Eksik satıcı kalmadı."))
                } else {
                    List(current) { txn in
                        MissingPayeeRow(transaction: txn)
                    }
                }
            }
            .navigationTitle("Eksik satıcılar")
            .toolbarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .confirmationAction) {
                    Button("Kapat") { dismiss() }
                }
            }
        }
    }
}

private struct MissingPayeeRow: View {
    @Environment(AppStore.self) private var store
    @Environment(\.themeContext) private var theme
    let transaction: MobileTransaction
    @State private var name = ""
    @State private var isSaving = false
    @State private var errorText: String?

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack {
                Text("\(transaction.categoryName) · \(transaction.date)")
                    .font(.caption).foregroundStyle(.secondary)
                Spacer()
                Text(Money.format(transaction.amountValue)).font(.caption.weight(.bold)).monospacedDigit()
            }
            HStack(spacing: 8) {
                TextField("Satıcı adı", text: $name)
                    .textFieldStyle(.roundedBorder)
                    .autocorrectionDisabled()
                Button {
                    save()
                } label: {
                    if isSaving { ProgressView() } else { Text("Kaydet").font(.caption.weight(.bold)) }
                }
                .buttonStyle(.borderedProminent)
                .disabled(isSaving || name.trimmingCharacters(in: .whitespaces).isEmpty)
            }
            if let errorText {
                Text(errorText).font(.caption2).foregroundStyle(theme.neg)
            }
        }
        .padding(.vertical, 4)
    }

    private func save() {
        let trimmed = name.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty, !isSaving else { return }
        isSaving = true
        errorText = nil
        Task {
            defer { isSaving = false }
            do {
                try await store.updatePayee(transactionId: transaction.id, payeeName: trimmed)
            } catch {
                errorText = error.localizedDescription
            }
        }
    }
}
