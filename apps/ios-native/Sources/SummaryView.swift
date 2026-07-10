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
                hero
                metrics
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
        HStack(spacing: 12) {
            Image(systemName: "wallet.pass.fill")
                .font(.title2.weight(.bold))
                .foregroundStyle(store.selectedTheme.accent)
                .frame(width: 48, height: 48)
                .background(store.selectedTheme.accent.opacity(0.14), in: RoundedRectangle(cornerRadius: 16, style: .continuous))
            VStack(alignment: .leading, spacing: 2) {
                Text("Aylık rapor")
                    .font(.caption.weight(.bold))
                    .foregroundStyle(.secondary)
                    .textCase(.uppercase)
                Text("HarcamaTakip")
                    .font(.title2.weight(.black))
                if let session = report?.session {
                    Text("\(session.displayName) · \(session.roles.contains("owner") ? "Yönetici" : "Görüntüleyici")")
                        .font(.caption)
                        .foregroundStyle(.secondary)
                }
            }
            Spacer()
        }
        .padding(.top, 8)
    }

    private var hero: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Text(report?.periodLabel ?? "Rapor hazırlanıyor")
                    .font(.caption.weight(.bold))
                    .foregroundStyle(store.selectedTheme.accent)
                Spacer()
                Button("Yenile", systemImage: "arrow.clockwise") {
                    Task { await store.refresh() }
                }
                .labelStyle(.iconOnly)
                .disabled(store.isRefreshing)
                .accessibilityLabel("Raporu yenile")
            }
            Text("Finansını daha sakin ve net gör.")
                .font(.title.weight(.black))
                .foregroundStyle(.primary)
            Text(report?.lastSyncedAtLabel ?? "Rapor verisi hazırlanıyor")
                .font(.subheadline)
                .foregroundStyle(.secondary)
        }
        .padding(22)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(store.selectedTheme.accent.opacity(0.12), in: RoundedRectangle(cornerRadius: 28, style: .continuous))
        .overlay(alignment: .topTrailing) {
            Image(systemName: "chart.xyaxis.line")
                .font(.system(size: 44, weight: .black))
                .foregroundStyle(store.selectedTheme.accent.opacity(0.22))
                .padding(20)
        }
    }

    private var metrics: some View {
        GlassEffectContainer(spacing: 10) {
            LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible())], spacing: 10) {
                ForEach(report?.metrics ?? []) { metric in
                    MetricCard(metric: metric, accent: accent(for: metric.tone))
                }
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
