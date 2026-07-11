import SwiftUI

/// Identifiable wrapper so a generated PDF URL can drive `.sheet(item:)`.
struct ShareURL: Identifiable {
    let id = UUID()
    let url: URL
}

/// Rapor tab — the dense report screen. Mirrors the web MobileOzetTab:
/// search, cumulative comparison, category donut, full expandable category
/// list with budget usage + payees, weekly recap, and the missing-payee fix.
struct ReportView: View {
    @Environment(AppStore.self) private var store
    @State private var query = ""
    @State private var showAllCategories = false
    @State private var expanded: Set<String> = []
    @State private var isMissingPayeeOpen = false
    @State private var pdfShareURL: ShareURL?

    private let previewCount = 8

    private var categories: [ReportCategoryBreakdown] { store.report?.categories ?? [] }
    private var totalSpent: Double { categories.reduce(0) { $0 + ($1.amountValue ?? 0) } }
    private var visibleCategories: [ReportCategoryBreakdown] {
        showAllCategories ? categories : Array(categories.prefix(previewCount))
    }

    var body: some View {
        ScrollViewReader { proxy in
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    header
                    ReportFilterBar()
                    searchField
                    if !query.trimmingCharacters(in: .whitespaces).isEmpty {
                        SearchResultsView(query: query) { categoryId in
                            focusCategory(categoryId, proxy: proxy)
                        }
                    }

                    if store.report?.missingPayeeTransactions.isEmpty == false {
                        MissingPayeeNudge(count: store.report?.missingPayeeTransactions.count ?? 0) {
                            isMissingPayeeOpen = true
                        }
                    }

                    if let comparison = store.report?.comparison {
                        CumulativeComparisonCard(comparison: comparison)
                    }

                    if !categories.isEmpty {
                        CategoryDonutCard(categories: categories, totalValue: totalSpent)
                    }

                    categoryList

                    if let recap = weeklyRecap {
                        WeeklyRecapCard(recap: recap)
                    }
                }
                .padding(18)
                .id("top")
            }
        }
        .safeAreaPadding(.bottom, 84)
        .background(store.selectedTheme.background.ignoresSafeArea())
        .navigationTitle("Rapor")
        .toolbarTitleDisplayMode(.inline)
        .refreshable { await store.refresh() }
        .toolbar {
            ToolbarItem(placement: .topBarLeading) {
                Button("PDF paylaş", systemImage: "square.and.arrow.up") {
                    if let report = store.report,
                       let url = ReportPDF.render(report, theme: store.selectedTheme) {
                        pdfShareURL = ShareURL(url: url)
                    }
                }
                .accessibilityLabel("Raporu PDF olarak paylaş")
            }
        }
        .sheet(isPresented: $isMissingPayeeOpen) {
            MissingPayeeSheet(transactions: store.report?.missingPayeeTransactions ?? [])
        }
        .sheet(item: $pdfShareURL) { shared in
            ActivityView(items: [shared.url])
        }
    }

    private var header: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text("RAPOR")
                .font(.caption.weight(.bold))
                .foregroundStyle(store.selectedTheme.accent)
            Text("Detaylı harcama görünümü")
                .font(.largeTitle.weight(.black))
            Text(store.report?.periodLabel ?? "Dönem seçin")
                .font(.subheadline)
                .foregroundStyle(.secondary)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    private var searchField: some View {
        HStack(spacing: 8) {
            Image(systemName: "magnifyingglass").foregroundStyle(store.selectedTheme.sheetTextSecondary)
            TextField("İşlem, satıcı veya kategori ara", text: $query)
                .textInputAutocapitalization(.never)
                .autocorrectionDisabled()
                .submitLabel(.search)
                .foregroundStyle(store.selectedTheme.sheetTextPrimary)
                .tint(store.selectedTheme.accent)
            if !query.isEmpty {
                Button {
                    query = ""
                } label: {
                    Image(systemName: "xmark.circle.fill").foregroundStyle(store.selectedTheme.sheetTextSecondary)
                }
                .accessibilityLabel("Aramayı temizle")
            }
        }
        .padding(.horizontal, 14)
        .padding(.vertical, 11)
        .background(store.selectedTheme.sheetBackground, in: Capsule())
    }

    private var categoryList: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack {
                ReportSectionHeader(title: "Kategoriler")
                Spacer()
                Text("\(categories.count) kategori")
                    .font(.caption2.weight(.semibold))
                    .foregroundStyle(.secondary)
            }

            ForEach(visibleCategories) { category in
                CategoryRow(
                    category: category,
                    total: totalSpent,
                    isExpanded: expanded.contains(category.id),
                    transactions: store.transactions(forCategoryId: category.id),
                    onToggle: { toggle(category.id) }
                )
                .id("cat-\(category.id)")
            }

            if categories.count > previewCount {
                Button {
                    withAnimation(.snappy) { showAllCategories.toggle() }
                } label: {
                    Label(
                        showAllCategories ? "Daha az kategori göster" : "Tüm kategorileri gör (\(categories.count))",
                        systemImage: showAllCategories ? "chevron.up" : "chevron.down"
                    )
                    .font(.caption.weight(.bold))
                    .foregroundStyle(store.selectedTheme.sheetTextPrimary)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(.vertical, 12)
                    .padding(.horizontal, 14)
                    .background(store.selectedTheme.sheetBackground, in: RoundedRectangle(cornerRadius: 16, style: .continuous))
                }
                .buttonStyle(.plain)
            }
        }
    }

    private func toggle(_ id: String) {
        if expanded.contains(id) { expanded.remove(id) } else { expanded.insert(id) }
    }

    private func focusCategory(_ categoryId: String, proxy: ScrollViewProxy) {
        showAllCategories = true
        expanded.insert(categoryId)
        query = ""
        withAnimation { proxy.scrollTo("cat-\(categoryId)", anchor: .top) }
    }

    // Last 7 days vs the preceding 7, derived from the transaction list.
    private var weeklyRecap: WeeklyRecap? {
        WeeklyRecap.build(from: store.reportTransactions)
    }
}

private struct CategoryRow: View {
    @Environment(AppStore.self) private var store
    let category: ReportCategoryBreakdown
    let total: Double
    let isExpanded: Bool
    let transactions: [MobileTransaction]
    let onToggle: () -> Void

    private var share: Double {
        guard total > 0, let value = category.amountValue else { return 0 }
        return value / total
    }

    private var budgetProgress: Double? {
        guard let target = category.budgetTargetValue, target > 0, let value = category.amountValue else { return nil }
        return value / target
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            Button(action: onToggle) {
                HStack(spacing: 12) {
                    Circle().fill(store.selectedTheme.accent).frame(width: 9, height: 9)
                    VStack(alignment: .leading, spacing: 2) {
                        Text(category.name).font(.subheadline.weight(.bold)).foregroundStyle(store.selectedTheme.sheetTextPrimary)
                        Text("\(category.transactionCount) işlem · \(category.shareLabel)")
                            .font(.caption2)
                            .foregroundStyle(store.selectedTheme.sheetTextSecondary)
                    }
                    Spacer()
                    Text(category.amount).font(.subheadline.weight(.heavy)).monospacedDigit()
                        .foregroundStyle(store.selectedTheme.sheetTextPrimary)
                    Image(systemName: isExpanded ? "chevron.up" : "chevron.down")
                        .font(.caption2.weight(.bold))
                        .foregroundStyle(store.selectedTheme.sheetTextSecondary)
                }
            }
            .buttonStyle(.plain)

            // spend-share bar
            GeometryReader { geo in
                ZStack(alignment: .leading) {
                    Capsule().fill(store.selectedTheme.hairline).frame(height: 4)
                    Capsule().fill(store.selectedTheme.accent.opacity(0.85))
                        .frame(width: max(4, geo.size.width * share), height: 4)
                }
            }
            .frame(height: 4)

            if let progress = budgetProgress {
                let over = progress > 1
                HStack(spacing: 6) {
                    Image(systemName: over ? "exclamationmark.triangle.fill" : "target")
                        .font(.caption2)
                        .foregroundStyle(over ? Color.red : store.selectedTheme.textSecondary)
                    ProgressView(value: min(progress, 1))
                        .tint(over ? .red : store.selectedTheme.accent)
                    Text("%\(Int((progress * 100).rounded()))")
                        .font(.caption2.weight(.bold).monospacedDigit())
                        .foregroundStyle(over ? Color.red : .secondary)
                }
            }

            if isExpanded {
                VStack(spacing: 6) {
                    ForEach(category.payees) { payee in
                        HStack {
                            Text(payee.name).font(.caption).lineLimit(1).foregroundStyle(store.selectedTheme.sheetTextPrimary)
                            if let count = payee.transactionCount {
                                Text("· \(count)").font(.caption2).foregroundStyle(store.selectedTheme.sheetTextSecondary)
                            }
                            Spacer()
                            Text(payee.amount).font(.caption.weight(.semibold)).monospacedDigit()
                                .foregroundStyle(store.selectedTheme.sheetTextPrimary)
                        }
                    }
                }
                .padding(.top, 2)
            }
        }
        .padding(14)
        .background(store.selectedTheme.sheetBackground, in: RoundedRectangle(cornerRadius: 18, style: .continuous))
        .accessibilityElement(children: .combine)
        .accessibilityHint(isExpanded ? "Satıcıları gizlemek için dokunun" : "Satıcıları görmek için dokunun")
    }
}
