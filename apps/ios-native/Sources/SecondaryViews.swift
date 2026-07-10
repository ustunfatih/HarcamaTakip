import SwiftUI

struct ReportView: View {
    @Environment(AppStore.self) private var store

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                PageHeader(kicker: "Rapor", title: "Detaylı harcama görünümü", subtitle: store.report?.periodLabel ?? "Dönem seçin")
                GlassSurface {
                    VStack(alignment: .leading, spacing: 12) {
                        Text("Karşılaştırma").font(.headline.weight(.bold))
                        Text(store.report?.comparison?.deltaLabel ?? "Dönem verisi hazırlanıyor")
                            .font(.subheadline)
                            .foregroundStyle(.secondary)
                        ComparisonBars(points: store.report?.comparison?.points ?? [])
                    }
                }
                FilterPlaceholder()
                if let report = store.report {
                    ForEach(report.categories) { category in
                        CategorySummaryLine(category: category)
                    }
                }
            }
            .padding(18)
        }
        .safeAreaPadding(.bottom, 84)
        .background(store.selectedTheme.background.ignoresSafeArea())
        .navigationTitle("Rapor")
        .toolbarTitleDisplayMode(.inline)
    }
}

struct AnalysisView: View {
    @Environment(AppStore.self) private var store

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                PageHeader(kicker: "Analiz", title: "Finansal sinyaller", subtitle: "Dönem içindeki ritim ve riskler")
                InsightCard(title: "Harcama ritmi", message: "Haftalık dağılımı ve kategori yoğunluğunu izleyerek ay sonu hızını daha erken görebilirsiniz.", symbol: "waveform.path.ecg")
                if let points = store.report?.weekdayRhythm?.points {
                    GlassSurface {
                        VStack(alignment: .leading, spacing: 12) {
                            Text("Haftalık dağılım").font(.headline.weight(.bold))
                            WeekdayBars(points: points)
                            Text(store.report?.weekdayRhythm?.busiestDayLabel ?? "")
                                .font(.caption.weight(.semibold))
                                .foregroundStyle(.secondary)
                        }
                    }
                }
                InsightCard(title: "Sıradaki modüller", message: "Tahmin, anomali, abonelik merkezi, net değer ve tasarruf hedefleri aynı native rapor store üzerine bağlanacak.", symbol: "sparkles")
            }
            .padding(18)
        }
        .safeAreaPadding(.bottom, 84)
        .background(store.selectedTheme.background.ignoresSafeArea())
        .navigationTitle("Analiz")
        .toolbarTitleDisplayMode(.inline)
    }
}

struct FutureView: View {
    @Environment(AppStore.self) private var store

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                PageHeader(kicker: "Plan", title: "Yaklaşan ödemeler", subtitle: "Nakit çıkışını önceden gör")
                InsightCard(title: "Gelecek görünümü", message: "Üç, altı ve on iki aylık zaman aralıkları; tekrarlayan ödemeler ve güvenli harcama hesabı bu alanda birleşecek.", symbol: "calendar.badge.clock")
                GlassSurface {
                    VStack(alignment: .leading, spacing: 10) {
                        Text("İlk görünüm hazır").font(.headline.weight(.bold))
                        Text(store.report?.lastSyncedAtLabel ?? "Veri hazırlanıyor")
                            .font(.subheadline)
                            .foregroundStyle(.secondary)
                        ProgressView(value: 0.35)
                            .tint(store.selectedTheme.accent)
                        Text("Planlanan ödemeler için canlı scheduled transaction uç noktası bağlanacak.")
                            .font(.caption)
                            .foregroundStyle(.secondary)
                    }
                }
            }
            .padding(18)
        }
        .safeAreaPadding(.bottom, 84)
        .background(store.selectedTheme.background.ignoresSafeArea())
        .navigationTitle("Plan")
        .toolbarTitleDisplayMode(.inline)
    }
}

struct IntelligenceView: View {
    @Environment(AppStore.self) private var store
    @State private var question = ""

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                PageHeader(kicker: "Zeka", title: "Raporu yorumlayan yardımcı", subtitle: "Türkçe özet ve soru-cevap")
                InsightCard(title: "Dönem özeti", message: "Bu ay harcamalarınız önceki eş aralığa göre daha düşük görünüyor. En büyük pay Market kategorisinde.", symbol: "sparkles")
                GlassSurface(tint: store.selectedTheme.accent.opacity(0.1)) {
                    VStack(alignment: .leading, spacing: 12) {
                        Text("Raporuna sor").font(.headline.weight(.bold))
                        TextField("Örneğin: En çok nerede arttı?", text: $question, axis: .vertical)
                            .textFieldStyle(.roundedBorder)
                        Button("Yanıt hazırla", systemImage: "arrow.up.circle.fill") {
                            // Connect to the server AI query endpoint after the native report contract is expanded.
                        }
                        .buttonStyle(.glassProminent)
                        .disabled(question.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
                    }
                }
                Text("AI çalışmadığında deterministik rapor özeti gösterilir.")
                    .font(.caption)
                    .foregroundStyle(.secondary)
            }
            .padding(18)
        }
        .safeAreaPadding(.bottom, 84)
        .background(store.selectedTheme.background.ignoresSafeArea())
        .navigationTitle("Zeka")
        .toolbarTitleDisplayMode(.inline)
    }
}

struct SettingsView: View {
    @Environment(AppStore.self) private var store
    @Environment(\.dismiss) private var dismiss
    @State private var token = ""

    var body: some View {
        @Bindable var store = store
        NavigationStack {
            Form {
                Section("Oturum") {
                    TextField("Mobil oturum anahtarı", text: $token)
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                    Text("Bu alan YNAB API anahtarını değil, backend üzerinde tanımlı mobil oturum anahtarını kabul eder.")
                        .font(.caption)
                        .foregroundStyle(.secondary)
                    LabeledContent("Sunucu", value: store.apiClient.configuration.baseURLString)
                    Button("Bağlantıyı kaydet ve dene", action: saveToken)
                    if let session = store.session {
                        LabeledContent("Kullanıcı", value: session.displayName)
                        LabeledContent("Rol", value: session.roles.joined(separator: ", "))
                    }
                }
                Section("Tema") {
                    Picker("Tema", selection: $store.selectedTheme) {
                        ForEach(AppTheme.allCases) { theme in
                            Text(theme.title).tag(theme)
                        }
                    }
                }
                Section("Yerel veri") {
                    LabeledContent("Durum", value: store.isUsingCachedData ? "Son kayıt" : "Canlı")
                    Button("Önbelleği temizle", role: .destructive, action: store.clearLocalData)
                }
            }
            .navigationTitle("Ayarlar")
            .onChange(of: store.selectedTheme) { _, value in
                store.setTheme(value)
            }
            .toolbar {
                ToolbarItem(placement: .confirmationAction) {
                    Button("Kapat") { dismiss() }
                }
            }
            .task { token = store.storedToken ?? "" }
        }
    }

    private func saveToken() {
        store.saveDevelopmentToken(token)
        Task {
            await store.load()
            if store.report != nil { dismiss() }
        }
    }
}

private struct PageHeader: View {
    @Environment(AppStore.self) private var store
    let kicker: String
    let title: String
    let subtitle: String

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text(kicker).font(.caption.weight(.bold)).foregroundStyle(store.selectedTheme.accent).textCase(.uppercase)
            Text(title).font(.largeTitle.weight(.black))
            Text(subtitle).font(.subheadline).foregroundStyle(.secondary)
        }
        .padding(.top, 8)
    }
}

private struct InsightCard: View {
    @Environment(AppStore.self) private var store
    let title: String
    let message: String
    let symbol: String

    var body: some View {
        GlassSurface(tint: store.selectedTheme.accent.opacity(0.1)) {
            HStack(alignment: .top, spacing: 14) {
                Image(systemName: symbol)
                    .font(.title3.weight(.bold))
                    .foregroundStyle(store.selectedTheme.accent)
                    .frame(width: 34, height: 34)
                VStack(alignment: .leading, spacing: 5) {
                    Text(title).font(.headline.weight(.bold))
                    Text(message).font(.subheadline).foregroundStyle(.secondary)
                }
            }
        }
    }
}

private struct FilterPlaceholder: View {
    var body: some View {
        HStack {
            Label("Bu ay", systemImage: "calendar")
            Spacer()
            Label("Tümü", systemImage: "line.3.horizontal.decrease.circle")
        }
        .font(.subheadline.weight(.semibold))
        .padding(14)
        .background(.thinMaterial, in: Capsule())
    }
}

private struct CategorySummaryLine: View {
    @Environment(AppStore.self) private var store
    let category: ReportCategoryBreakdown

    var body: some View {
        HStack {
            Image(systemName: "circle.fill")
                .font(.caption)
                .foregroundStyle(store.selectedTheme.accent)
            Text(category.name).font(.subheadline.weight(.semibold))
            Spacer()
            Text(category.amount).font(.subheadline.weight(.bold)).monospacedDigit()
        }
        .padding(14)
        .background(.thinMaterial, in: RoundedRectangle(cornerRadius: 16, style: .continuous))
    }
}

private struct ComparisonBars: View {
    @Environment(AppStore.self) private var store
    let points: [ReportComparisonPoint]

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            ForEach(points.prefix(8)) { point in
                HStack(spacing: 8) {
                    Text(point.label).font(.caption2).frame(width: 20, alignment: .leading)
                    GeometryReader { proxy in
                        RoundedRectangle(cornerRadius: 4)
                            .fill(store.selectedTheme.accent.gradient)
                            .frame(width: max(8, proxy.size.width * min((point.current ?? 0) / 45_000, 1)))
                    }
                    .frame(height: 10)
                }
            }
        }
        .frame(height: CGFloat(min(points.count, 8) * 18))
        .accessibilityLabel("Günlük kümülatif harcama karşılaştırması")
    }
}

private struct WeekdayBars: View {
    @Environment(AppStore.self) private var store
    let points: [ReportWeekdayPoint]

    var body: some View {
        HStack(alignment: .bottom, spacing: 8) {
            ForEach(points) { point in
                VStack(spacing: 6) {
                    RoundedRectangle(cornerRadius: 5)
                        .fill(store.selectedTheme.accent.gradient)
                        .frame(height: CGFloat(max(12, point.share)))
                    Text(point.shortLabel).font(.caption2)
                }
                .frame(maxWidth: .infinity)
            }
        }
        .frame(height: 150, alignment: .bottom)
        .accessibilityLabel("Haftanın günlerine göre harcama dağılımı")
    }
}
