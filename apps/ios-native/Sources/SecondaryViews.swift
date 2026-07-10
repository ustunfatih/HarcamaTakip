import Charts
import SwiftUI

struct ReportView: View {
    @Environment(AppStore.self) private var store

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                PageHeader(kicker: "Rapor", title: "Detaylı harcama görünümü", subtitle: store.report?.periodLabel ?? "Dönem seçin")
                ReportFilterBar()
                GlassSurface {
                    VStack(alignment: .leading, spacing: 12) {
                        Text("Karşılaştırma").font(.headline.weight(.bold))
                        Text(store.report?.comparison?.deltaLabel ?? "Dönem verisi hazırlanıyor")
                            .font(.subheadline)
                            .foregroundStyle(.secondary)
                        ComparisonBars(points: store.report?.comparison?.points ?? [])
                    }
                }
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
    @State private var answer = ""
    @State private var isAsking = false
    @FocusState private var questionFocused: Bool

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
                            .focused($questionFocused)
                            .submitLabel(.send)
                            .onSubmit { submitQuestion() }
                        Button("Yanıt hazırla", systemImage: "arrow.up.circle.fill") {
                            submitQuestion()
                        }
                        .buttonStyle(.glassProminent)
                        .disabled(isAsking || question.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
                        if isAsking { ProgressView("Yanıt hazırlanıyor…").font(.caption) }
                        if !answer.isEmpty {
                            Text(answer)
                                .font(.body)
                                .foregroundStyle(store.selectedTheme.textPrimary)
                                .textSelection(.enabled)
                        }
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
        .toolbar {
            ToolbarItem(placement: .topBarTrailing) {
                Button("Klavye", systemImage: "keyboard.chevron.compact.down") {
                    questionFocused = false
                }
                .accessibilityLabel("Klavyeyi kapat")
            }
        }
    }

    private func submitQuestion() {
        let trimmed = question.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty, !isAsking else { return }
        questionFocused = false
        isAsking = true
        answer = ""
        Task {
            defer { isAsking = false }
            do {
                answer = try await store.askAI(trimmed)
                question = ""
            } catch {
                answer = error.localizedDescription
            }
        }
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

struct ReportFilterBar: View {
    @Environment(AppStore.self) private var store

    var body: some View {
        VStack(alignment: .leading, spacing: 9) {
            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 8) {
                    filterButton(label: "Tümü", value: "all", selected: store.selectedFlag == "all")
                    if let session = store.session {
                        filterButton(label: session.displayName, value: session.flag ?? session.userId, selected: store.selectedFlag != "all")
                    }
                }
            }
            HStack {
                Menu {
                    Button("Bu ay") { Task { await store.applyReportFilters(datePreset: "thisMonth") } }
                    Button("Geçen ay") { Task { await store.applyReportFilters(datePreset: "prevMonth") } }
                } label: {
                    Label(store.selectedDatePreset == "prevMonth" ? "Geçen ay" : "Bu ay", systemImage: "calendar")
                }
                .buttonStyle(.bordered)
                .controlSize(.small)
                Spacer()
                if store.isRefreshing { ProgressView().controlSize(.small) }
            }
        }
    }

    private func filterButton(label: String, value: String, selected: Bool) -> some View {
        Button {
            Task { await store.applyReportFilters(flag: value) }
        } label: {
            Text(label)
                .font(.system(size: 13, weight: .semibold))
                .foregroundStyle(selected ? store.selectedTheme.background : store.selectedTheme.textPrimary)
                .padding(.horizontal, 13)
                .padding(.vertical, 8)
                .background(selected ? store.selectedTheme.textPrimary : store.selectedTheme.sheetBackground, in: Capsule())
        }
        .buttonStyle(.plain)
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
        Chart {
            ForEach(points) { point in
                if let current = point.current {
                    LineMark(x: .value("Gün", point.label), y: .value("Bu ay", current))
                        .foregroundStyle(store.selectedTheme.accent)
                        .interpolationMethod(.catmullRom)
                }
                LineMark(x: .value("Gün", point.label), y: .value("Geçen ay", point.previous))
                    .foregroundStyle(store.selectedTheme.textSecondary)
                    .lineStyle(StrokeStyle(lineWidth: 1.5, dash: [4, 3]))
            }
        }
        .chartYAxis(.hidden)
        .frame(height: 170)
        .accessibilityLabel("Günlük kümülatif harcama karşılaştırması")
    }
}

private struct WeekdayBars: View {
    @Environment(AppStore.self) private var store
    let points: [ReportWeekdayPoint]

    var body: some View {
        let maximum = max(points.map(\.amountValue).max() ?? 1, 1)
        HStack(alignment: .bottom, spacing: 8) {
            ForEach(points) { point in
                VStack(spacing: 6) {
                    RoundedRectangle(cornerRadius: 5)
                        .fill(store.selectedTheme.accent.gradient)
                        .frame(height: max(12, CGFloat(point.amountValue / maximum) * 120))
                    Text(point.shortLabel).font(.caption2)
                }
                .frame(maxWidth: .infinity)
            }
        }
        .frame(height: 150, alignment: .bottom)
        .accessibilityLabel("Haftanın günlerine göre harcama dağılımı")
    }
}
