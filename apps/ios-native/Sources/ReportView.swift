import SwiftUI

/// Identifiable wrapper so a generated PDF URL can drive `.sheet(item:)`.
struct ShareURL: Identifiable {
    let id = UUID()
    let url: URL
}

/// Cheap identity for derived report work. The full payload stays out of
/// SwiftUI's task-id comparison; refresh transitions cover same-range payloads
/// whose transaction counts and sync label happen not to change.
private struct ReportInputRevision: Equatable {
    let lastSyncedAtLabel: String?
    let periodLabel: String?
    let rangeStart: String?
    let rangeEnd: String?
    let transactionCount: Int
    let categoryCount: Int
    let selectedFlag: String
    let selectedDatePreset: String
    let selectedAccountId: String
    let loadState: AppLoadState
    let isUsingCachedData: Bool
    let isRefreshing: Bool
}

/// Rapor tab — the dense report screen. Mirrors the web MobileOzetTab:
/// search, cumulative comparison, category donut, full expandable category
/// list with budget usage + payees, weekly recap, and the missing-payee fix.
struct ReportView: View {
    @Environment(AppStore.self) private var store
    @Environment(\.themeContext) private var theme
    @State private var query = ""
    @State private var showAllCategories = false
    @State private var expanded: Set<String> = []
    @State private var isMissingPayeeOpen = false
    @State private var pdfShareURL: ShareURL?
    @State private var detailCategory: ReportCategoryBreakdown?
    @State private var isBriefPresented = false
    @State private var searchIndex = ReportSearchIndex(report: nil)
    @State private var weeklyRecap: WeeklyRecap?
    /// Ties each category row to the detail screen it opens, so the push is a
    /// zoom out of that row rather than a slide over it. This is the native
    /// answer to the web's fixed overlay — the row physically becomes the
    /// screen (REDESIGN-PLAN §7.1).
    @Namespace private var categoryZoom

    // DEBUG-only screenshot affordances. The simulator automation tool cannot
    // drive this Xcode beta, so scrolling and drill-down are reachable by
    // launch argument instead of by tap.
    private static var debugScrollTarget: String? {
        #if DEBUG
        let args = ProcessInfo.processInfo.arguments
        guard let i = args.firstIndex(of: "-scrollTo"), i + 1 < args.count else { return nil }
        return args[i + 1]
        #else
        return nil
        #endif
    }

    private static var debugDetailCategoryId: String? {
        #if DEBUG
        let args = ProcessInfo.processInfo.arguments
        guard let i = args.firstIndex(of: "-categoryDetail"), i + 1 < args.count else { return nil }
        return args[i + 1]
        #else
        return nil
        #endif
    }

    private let previewCount = 8

    private var categories: [ReportCategoryBreakdown] { store.report?.categories ?? [] }
    private var totalSpent: Double { categories.reduce(0) { $0 + ($1.amountValue ?? 0) } }
    private var reportInputRevision: ReportInputRevision {
        let report = store.report
        return ReportInputRevision(
            lastSyncedAtLabel: report?.lastSyncedAtLabel,
            periodLabel: report?.periodLabel,
            rangeStart: report?.rangeStart,
            rangeEnd: report?.rangeEnd,
            transactionCount: report?.transactions?.count ?? 0,
            categoryCount: report?.categories.count ?? 0,
            selectedFlag: store.selectedFlag,
            selectedDatePreset: store.selectedDatePreset,
            selectedAccountId: store.selectedAccountId,
            loadState: store.loadState,
            isUsingCachedData: store.isUsingCachedData,
            isRefreshing: store.isRefreshing
        )
    }
    private var visibleCategories: [ReportCategoryBreakdown] {
        showAllCategories ? categories : Array(categories.prefix(previewCount))
    }

    var body: some View {
        ScrollViewReader { proxy in
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    searchField
                    if !query.trimmingCharacters(in: .whitespaces).isEmpty {
                        SearchResultsView(query: query, searchIndex: searchIndex) { categoryId in
                            focusCategory(categoryId, proxy: proxy)
                        }
                    }

                    ReportBriefCard(brief: store.report?.reportBrief) {
                        isBriefPresented = true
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

                    Text(concentrationSentence)
                        .font(theme.typography.body(14))
                        .foregroundStyle(theme.ink2)
                        .fixedSize(horizontal: false, vertical: true)

                    categoryList

                    TopPayeesCard(categories: categories).id("payees")

                    if let recap = weeklyRecap {
                        WeeklyRecapCard(recap: recap)
                    }
                }
                .padding(18)
                .id("top")
            }
            .task {
                guard let target = Self.debugScrollTarget else { return }
                showAllCategories = true
                try? await Task.sleep(for: .milliseconds(350))
                withAnimation { proxy.scrollTo(target, anchor: .top) }
            }
            .task {
                guard let id = Self.debugDetailCategoryId,
                      let category = categories.first(where: { $0.id == id }) else { return }
                try? await Task.sleep(for: .milliseconds(250))
                detailCategory = category
            }
        }
        .safeAreaPadding(.bottom, 84)
        .background(theme.bg.ignoresSafeArea())
        .refreshable { await store.refresh() }
        .task(id: reportInputRevision) {
            // Keep the last index visible during a refresh. The completed
            // refresh changes this task id and rebuilds projections once for
            // the new immutable payload.
            guard !store.isRefreshing else { return }
            let report = store.report
            searchIndex = ReportSearchIndex(report: report)
            weeklyRecap = WeeklyRecap.build(from: report?.transactions ?? [])
        }
        .toolbar {
            ToolbarItem(placement: .topBarLeading) {
                Button("PDF paylaş", systemImage: "square.and.arrow.up") {
                    if let report = store.report,
                       let url = ReportPDF.render(report, theme: theme) {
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
        .sheet(isPresented: $isBriefPresented) {
            ReportBriefSheetView(brief: store.report?.reportBrief)
        }
        .navigationDestination(item: $detailCategory) { category in
            CategoryDetailView(category: category, periodCaption: periodCaption)
                .navigationTransition(.zoom(sourceID: category.id, in: categoryZoom))
        }
    }


    private var searchField: some View {
        HStack(spacing: 8) {
            Image(systemName: "magnifyingglass").foregroundStyle(theme.ink3)
            TextField("İşlem, satıcı veya kategori ara", text: $query)
                .textInputAutocapitalization(.never)
                .autocorrectionDisabled()
                .submitLabel(.search)
                .foregroundStyle(theme.ink1)
                .tint(theme.accent)
            if !query.isEmpty {
                Button {
                    query = ""
                } label: {
                    Image(systemName: "xmark.circle.fill").foregroundStyle(theme.ink3)
                }
                .accessibilityLabel("Aramayı temizle")
            }
        }
        .padding(.horizontal, 14)
        .padding(.vertical, 11)
        .background(theme.surface, in: Capsule())
    }

    private var categoryList: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack {
                ReportSectionHeader(title: "Kategoriler")
                    .id("categories")
                Spacer()
                Text("\(categories.count) kategori")
                    .font(.caption2.weight(.semibold))
                    .foregroundStyle(.secondary)
            }

            ForEach(visibleCategories) { category in
                CategoryRow(
                    category: category,
                    colorIndex: categories.firstIndex(of: category) ?? 0,
                    total: totalSpent,
                    isExpanded: expanded.contains(category.id),
                    onToggle: { toggle(category.id) },
                    onOpenDetail: { detailCategory = category }
                )
                .matchedTransitionSource(id: category.id, in: categoryZoom)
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
                    .foregroundStyle(theme.ink1)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(.vertical, 12)
                    .padding(.horizontal, 14)
                    .background(theme.surface, in: RoundedRectangle(cornerRadius: 16, style: .continuous))
                }
                .buttonStyle(.plain)
            }
        }
    }

    private var concentrationSentence: String {
        let names = categories.prefix(3).map(\.name).filter { !$0.isEmpty }
        guard !names.isEmpty else {
            return "Bu tarih aralığında kategorilere ayrılmış harcama bulunmuyor."
        }
        return "Harcamaların en çok \(names.joined(separator: ", ")) kategorilerinde yoğunlaştı."
    }

    private var periodCaption: String { store.report?.periodLabel ?? "" }

    private func toggle(_ id: String) {
        if expanded.contains(id) { expanded.remove(id) } else { expanded.insert(id) }
    }

    private func focusCategory(_ categoryId: String, proxy: ScrollViewProxy) {
        showAllCategories = true
        expanded.insert(categoryId)
        query = ""
        withAnimation { proxy.scrollTo("cat-\(categoryId)", anchor: .top) }
    }

}

/// A category row: icon in its muted palette colour, budget bar, `B` and
/// `AŞTI` badges, trend arrow, expandable merchants, and the hand-off to the
/// full detail screen. Mirrors `MobileCategoryRow.tsx`.
private struct CategoryRow: View {
    @Environment(\.themeContext) private var theme
    @Environment(\.motion) private var motion
    let category: ReportCategoryBreakdown
    let colorIndex: Int
    let total: Double
    let isExpanded: Bool
    let onToggle: () -> Void
    let onOpenDetail: () -> Void

    private var color: Color { CategoryPalette.color(at: colorIndex) }
    private var share: Double {
        guard total > 0, let value = category.amountValue else { return 0 }
        return value / total
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            Button(action: onToggle) {
                HStack(spacing: 12) {
                    Image(systemName: CategoryIcon.symbol(for: category.name))
                        .font(.system(size: 17, weight: .semibold))
                        .foregroundStyle(color)
                        .frame(width: 40, height: 40)
                        .background(color.opacity(0.16), in: RoundedRectangle(cornerRadius: 12, style: .continuous))

                    VStack(alignment: .leading, spacing: 3) {
                        HStack(spacing: 5) {
                            Text(category.name)
                                .font(theme.typography.title(15, .bold))
                                .foregroundStyle(theme.ink1)
                                .lineLimit(1)
                            badges
                        }
                        HStack(spacing: 6) {
                            Text("\(category.transactionCount) işlem")
                                .font(theme.typography.mono(10, .regular))
                                .foregroundStyle(theme.ink3)
                                .fixedSize()
                            if let used = category.budgetUsedPct {
                                Text("•").font(.caption2).foregroundStyle(theme.ink3)
                                budgetBar(used)
                                Text("%\(Int(used.rounded()))")
                                    .font(theme.typography.mono(10, .semibold))
                                    .foregroundStyle(category.isOverBudget ? theme.neg : theme.ink3)
                                    .fixedSize()
                            }
                        }
                    }

                    Spacer(minLength: 6)

                    VStack(alignment: .trailing, spacing: 3) {
                        Text(category.amount)
                            .font(theme.typography.mono(15))
                            .foregroundStyle(theme.ink1)
                        if let trend = category.trendPct {
                            Text("\(trend > 0 ? "▲" : "▼") \(String(format: "%.1f", abs(trend)))%")
                                .font(theme.typography.mono(10))
                                .foregroundStyle(theme.direction(up: trend > 0))
                        }
                    }

                    Image(systemName: "chevron.down")
                        .font(.caption2.weight(.bold))
                        .foregroundStyle(theme.ink3)
                        .rotationEffect(.degrees(isExpanded ? 180 : 0))
                }
            }
            .buttonStyle(.plain)

            // Share-of-total track, always shown so rows stay comparable.
            GeometryReader { geo in
                ZStack(alignment: .leading) {
                    Capsule().fill(theme.sunken)
                    Capsule().fill(color).frame(width: max(4, geo.size.width * share))
                }
            }
            .frame(height: 3)

            if isExpanded {
                VStack(spacing: 0) {
                    if category.payees.isEmpty {
                        Text("Bu dönemde net harcama yok")
                            .font(theme.typography.body(13))
                            .foregroundStyle(theme.ink3)
                            .italic()
                            .frame(maxWidth: .infinity, alignment: .leading)
                            .padding(.vertical, 8)
                    } else {
                        ForEach(Array(category.payees.enumerated()), id: \.element.id) { index, payee in
                            HStack {
                                VStack(alignment: .leading, spacing: 1) {
                                    Text(payee.name)
                                        .font(theme.typography.body(13, .semibold))
                                        .foregroundStyle(theme.ink2)
                                        .lineLimit(1)
                                    if let count = payee.transactionCount {
                                        Text("\(count) işlem")
                                            .font(theme.typography.mono(10, .regular))
                                            .foregroundStyle(theme.ink3)
                                    }
                                }
                                Spacer(minLength: 8)
                                Text(payee.amount)
                                    .font(theme.typography.mono(13))
                                    .foregroundStyle(theme.ink2)
                            }
                            .padding(.vertical, 7)
                            .overlay(alignment: .top) {
                                if index > 0 { Rectangle().fill(theme.hairline).frame(height: 1) }
                            }
                            .accessibilityElement(children: .combine)
                        }
                    }

                    Button(action: onOpenDetail) {
                        HStack(spacing: 4) {
                            Text("Detay sayfasını aç")
                            Image(systemName: "arrow.right")
                        }
                        .font(theme.typography.body(12, .bold))
                        .foregroundStyle(theme.accent)
                        .frame(maxWidth: .infinity, minHeight: 44)
                        .background(theme.sunken, in: RoundedRectangle(cornerRadius: 10, style: .continuous))
                    }
                    .buttonStyle(.plain)
                    .padding(.top, 6)
                }
                .padding(.leading, 52)
                .transition(.opacity.combined(with: .move(edge: .top)))
            }
        }
        .padding(14)
        .background(theme.surface, in: RoundedRectangle(cornerRadius: 16, style: .continuous))
        .accessibilityHint(isExpanded ? "Satıcıları gizlemek için dokunun" : "Satıcıları görmek için dokunun")
    }

    @ViewBuilder
    private var badges: some View {
        // "B" marks a user-set budget; "AŞTI" replaces it once exceeded, so the
        // two never appear together.
        if category.isOverBudget {
            Text("AŞTI")
                .font(theme.typography.mono(9))
                .foregroundStyle(theme.neg)
                .padding(.horizontal, 6).padding(.vertical, 1)
                .background(theme.neg.opacity(0.16), in: Capsule())
        } else if category.budgetTargetValue ?? 0 > 0 {
            Text("B")
                .font(theme.typography.mono(9))
                .foregroundStyle(theme.accent)
                .padding(.horizontal, 5).padding(.vertical, 1)
                .background(theme.accent.opacity(0.18), in: RoundedRectangle(cornerRadius: 4))
        }
    }

    private func budgetBar(_ used: Double) -> some View {
        GeometryReader { geo in
            ZStack(alignment: .leading) {
                Capsule().fill(theme.sunken)
                Capsule()
                    .fill(category.isOverBudget ? theme.neg : color)
                    .frame(width: geo.size.width * min(1, used / 100))
            }
        }
        .frame(width: 56, height: 3)
    }
}

/// A compact read of the report brief. The web opens a full sheet; this shows
/// the summary lines the payload carries.
struct ReportBriefSheetView: View {
    @Environment(\.themeContext) private var theme
    @Environment(\.dismiss) private var dismiss
    let brief: MobileReportBrief?

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 10) {
                    if let summary = brief?.selectedRangeSummary {
                        LedgerCard(label: summary.periodLabel) {
                            Text(Money.format(summary.totalSpent))
                                .font(theme.typography.mono(26))
                                .foregroundStyle(theme.ink1)
                            if let text = summary.summaryText {
                                Text(text)
                                    .font(theme.typography.body(14))
                                    .foregroundStyle(theme.ink2)
                                    .fixedSize(horizontal: false, vertical: true)
                            }
                        }
                    }
                    if let weekly = brief?.fixedWeeklyComparison?.summaryText {
                        LedgerCard(label: "Haftalık karşılaştırma") {
                            Text(weekly)
                                .font(theme.typography.body(14))
                                .foregroundStyle(theme.ink2)
                                .fixedSize(horizontal: false, vertical: true)
                        }
                    }
                    if let drivers = brief?.growthDrivers, !drivers.isEmpty {
                        LedgerCard(label: "Artış sürücüleri") {
                            ForEach(Array(drivers.enumerated()), id: \.offset) { _, driver in
                                HStack {
                                    Text(driver.label)
                                        .font(theme.typography.body(13, .semibold))
                                        .foregroundStyle(theme.ink1)
                                    Spacer(minLength: 8)
                                    Text(Money.format(abs(driver.amountDelta)))
                                        .font(theme.typography.mono(12))
                                        .foregroundStyle(theme.direction(up: driver.amountDelta > 0))
                                }
                                .padding(.vertical, 4)
                            }
                        }
                    }
                    if brief == nil {
                        Text("Rapor özeti bu sürümde bulunmuyor.")
                            .font(theme.typography.body(14))
                            .foregroundStyle(theme.ink3)
                    }
                }
                .padding(16)
            }
            .background(theme.bg.ignoresSafeArea())
            .navigationTitle("Rapor Özeti")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .confirmationAction) { Button("Bitti") { dismiss() } }
            }
        }
        .presentationDetents([.medium, .large])
    }
}
