import Charts
import SwiftUI

struct SummaryView: View {
    @Environment(AppStore.self) private var store
    @State private var expandedCategoryID: String?

    private var report: MobileReportBootstrap? { store.report }

    var body: some View {
        ScrollView {
            LazyVStack(alignment: .leading, spacing: 18) {
                header
                ReportFilterBar()
                narrative
                editorialSheet
                comparison
                categorySection
                focusSection
            }
            .padding(.horizontal, 18)
            .padding(.bottom, 28)
        }
        .safeAreaPadding(.bottom, 84)
        .refreshable { await store.refresh() }
        .background(store.selectedTheme.background.ignoresSafeArea())
        .navigationTitle("Özet")
        .toolbarTitleDisplayMode(.inline)
    }

    private var header: some View {
        HStack(alignment: .bottom) {
            VStack(alignment: .leading, spacing: 2) {
                Text("HARCAMATAKİP")
                    .font(.caption2.weight(.black))
                    .tracking(1.4)
                    .foregroundStyle(store.selectedTheme.accent)
                Text(report?.periodLabel ?? "Aylık görünüm")
                    .font(.system(size: 32, weight: .black, design: .default))
                    .foregroundStyle(store.selectedTheme.textPrimary)
            }
            Spacer()
            Button { Task { await store.refresh() } } label: {
                Image(systemName: store.isRefreshing ? "arrow.triangle.2.circlepath" : "arrow.clockwise")
                    .font(.body.weight(.bold))
                    .foregroundStyle(store.selectedTheme.textPrimary)
                    .frame(width: 44, height: 44)
                    .background(store.selectedTheme.sheetBackground, in: Circle())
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
            .foregroundStyle(store.selectedTheme.textSecondary)
            .padding(.horizontal, 12)
            .padding(.vertical, 8)
            .background(store.selectedTheme.sheetBackground, in: Capsule())

            Text(narrativeText)
                .font(.system(size: 25, weight: .bold, design: .default))
                .foregroundStyle(store.selectedTheme.textPrimary)
                .fixedSize(horizontal: false, vertical: true)

            Text(report?.lastSyncedAtLabel ?? "Veri hazırlanıyor")
                .font(.caption)
                .foregroundStyle(store.selectedTheme.textSecondary)
        }
    }

    private var narrativeText: String {
        let total = report?.metrics.first?.value ?? "Bu dönem"
        let category = report?.categories.first?.name ?? "en büyük kategorinde"
        return "Bu dönemde \(total) harcadın. En büyük hareket \(category) tarafında."
    }

    private var editorialSheet: some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack(spacing: 8) {
                EditorialChip(title: "Günlük tempo", value: report?.metrics.dropFirst().first?.value ?? "—", theme: store.selectedTheme)
                EditorialChip(title: "Kategori", value: report?.categories.first?.shareLabel ?? "—", theme: store.selectedTheme)
            }
            .padding(.bottom, 18)
            editorialLine(title: "Yılbaşından bu yana", value: report?.comparison?.currentTotal ?? "—")
            editorialLine(title: "Bu ay öne çıkan", value: report?.categories.first?.name ?? "Veri bekleniyor")
            editorialLine(title: "Bütçe riski", value: report?.focusAreas.first?.title ?? "Risk görünmüyor")
        }
        .padding(18)
        .background(store.selectedTheme.sheetBackground)
        .clipShape(RoundedRectangle(cornerRadius: 8, style: .continuous))
    }

    private func editorialLine(title: String, value: String) -> some View {
        HStack(alignment: .firstTextBaseline) {
            Text(title).font(.caption).foregroundStyle(store.selectedTheme.sheetTextSecondary)
            Spacer(minLength: 12)
            Text(value).font(.subheadline.weight(.bold)).foregroundStyle(store.selectedTheme.sheetTextPrimary)
        }
        .padding(.vertical, 12)
        .overlay(alignment: .bottom) { Rectangle().fill(store.selectedTheme.hairline).frame(height: 1) }
    }

    private var metrics: some View {
        LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible())], spacing: 10) {
            ForEach(report?.metrics ?? []) { metric in
                MetricCard(metric: metric, accent: accent(for: metric.tone))
            }
        }
    }

    @ViewBuilder
    private var comparison: some View {
        if let comparison = report?.comparison {
            GlassSurface(tint: store.selectedTheme.accent.opacity(0.08)) {
                VStack(alignment: .leading, spacing: 12) {
                    VStack(alignment: .leading, spacing: 3) {
                        Text(comparison.title).font(.headline.weight(.bold))
                        Text(comparison.subtitle).font(.caption).foregroundStyle(.secondary)
                    }
                    Chart(comparison.points) { point in
                        LineMark(x: .value("Gün", point.label), y: .value("Bu ay", point.current ?? 0))
                            .foregroundStyle(store.selectedTheme.accent)
                            .interpolationMethod(.catmullRom)
                        LineMark(x: .value("Gün", point.label), y: .value("Geçen ay", point.previous))
                            .foregroundStyle(.secondary.opacity(0.45))
                            .lineStyle(StrokeStyle(lineWidth: 1.5, dash: [4, 4]))
                    }
                    .frame(height: 170)
                    .chartYAxis(.hidden)
                    .accessibilityLabel("\(comparison.title). \(comparison.deltaLabel)")
                    HStack {
                        Text(comparison.currentTotal).font(.title3.weight(.black)).monospacedDigit()
                        Spacer()
                        Text(comparison.deltaLabel).font(.caption.weight(.bold)).foregroundStyle(comparison.deltaTone == "good" ? .green : .orange)
                    }
                }
            }
        }
    }

    private var categorySection: some View {
        VStack(alignment: .leading, spacing: 10) {
            SectionHeading(title: "Kategori dağılımı", subtitle: "En çok harcama yapılan alanlar")
            ForEach(report?.categories ?? []) { category in
                CategoryRow(category: category, isExpanded: expandedCategoryID == category.id) {
                    withAnimation(.snappy) {
                        expandedCategoryID = expandedCategoryID == category.id ? nil : category.id
                    }
                }
            }
        }
    }

    private var focusSection: some View {
        VStack(alignment: .leading, spacing: 10) {
            SectionHeading(title: "Odak alanları", subtitle: "Bu dönemin öne çıkan başlıkları")
            ForEach(report?.focusAreas ?? []) { area in
                GlassSurface(tint: store.selectedTheme.accent.opacity(0.06)) {
                    HStack(spacing: 12) {
                        Image(systemName: "arrow.up.right")
                            .foregroundStyle(store.selectedTheme.accent)
                        VStack(alignment: .leading, spacing: 2) {
                            Text(area.title).font(.subheadline.weight(.bold))
                            Text(area.body).font(.caption).foregroundStyle(.secondary)
                        }
                    }
                }
            }
        }
    }

    private func accent(for tone: String) -> Color {
        switch tone {
        case "green": return .green
        case "amber": return .orange
        default: return store.selectedTheme.accent
        }
    }
}

private struct SectionHeading: View {
    let title: String
    let subtitle: String

    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(title).font(.headline.weight(.bold))
            Text(subtitle).font(.caption).foregroundStyle(.secondary)
        }
    }
}

private struct EditorialChip: View {
    let title: String
    let value: String
    let theme: AppTheme

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(title.uppercased())
                .font(.caption2.weight(.bold))
                .tracking(0.6)
                .foregroundStyle(theme.sheetTextSecondary)
            Text(value)
                .font(.subheadline.weight(.black))
                .foregroundStyle(theme.sheetTextPrimary)
                .lineLimit(1)
                .minimumScaleFactor(0.75)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(12)
        .background(theme.sheetBackground)
        .clipShape(RoundedRectangle(cornerRadius: 8, style: .continuous))
    }
}

private struct CategoryRow: View {
    @Environment(AppStore.self) private var store
    let category: ReportCategoryBreakdown
    let isExpanded: Bool
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            VStack(alignment: .leading, spacing: 12) {
                HStack(spacing: 12) {
                    Image(systemName: "cart.fill")
                        .foregroundStyle(store.selectedTheme.accent)
                        .frame(width: 28)
                    VStack(alignment: .leading, spacing: 2) {
                        Text(category.name).font(.subheadline.weight(.bold))
                        Text("\(category.transactionCount) işlem · \(category.payees.count) satıcı")
                            .font(.caption)
                            .foregroundStyle(.secondary)
                    }
                    Spacer()
                    VStack(alignment: .trailing, spacing: 2) {
                        Text(category.amount).font(.subheadline.weight(.bold)).monospacedDigit()
                        Text(category.shareLabel).font(.caption2).foregroundStyle(.secondary)
                    }
                    Image(systemName: isExpanded ? "chevron.up" : "chevron.down")
                        .font(.caption.weight(.bold))
                        .foregroundStyle(.secondary)
                }
                if isExpanded {
                    VStack(spacing: 8) {
                        ForEach(category.payees) { payee in
                            HStack {
                                Text(payee.name).font(.caption)
                                Spacer()
                                Text(payee.amount).font(.caption.weight(.semibold)).monospacedDigit()
                            }
                            .padding(.leading, 40)
                        }
                    }
                }
            }
            .padding(16)
            .frame(maxWidth: .infinity, alignment: .leading)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .glassEffectIfAvailable(tint: store.selectedTheme.accent.opacity(0.05))
        .accessibilityValue(isExpanded ? "Açık" : "Kapalı")
    }
}

private extension View {
    @ViewBuilder
    func glassEffectIfAvailable(tint: Color) -> some View {
        if #available(iOS 26, *) {
            self.glassEffect(.regular.tint(tint), in: .rect(cornerRadius: 20))
        } else {
            self.background(.thinMaterial, in: RoundedRectangle(cornerRadius: 20, style: .continuous))
        }
    }
}
