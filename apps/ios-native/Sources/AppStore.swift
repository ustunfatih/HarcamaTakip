import Foundation
import Observation
import SwiftData

enum AppLoadState: Equatable, Sendable {
    case idle
    case loading
    case loaded
    case failed(String)
}

@MainActor
@Observable
final class AppStore {
    var report: MobileReportBootstrap?
    var session: MobileSession?
    var loadState: AppLoadState = .idle
    var isRefreshing = false
    var isUsingCachedData = false
    var errorMessage: String?
    var selectedTheme: AppTheme = .paper
    var apiToken = ""
    var selectedFlag = ""
    var selectedDatePreset = "thisMonth"
    var selectedAccountId = "all"

    let apiClient: APIClient
    private let keychain: KeychainStore
    private let modelContext: ModelContext

    init(apiClient: APIClient, keychain: KeychainStore, modelContainer: ModelContainer) {
        self.apiClient = apiClient
        self.keychain = keychain
        modelContext = ModelContext(modelContainer)
        selectedTheme = AppTheme(rawValue: UserDefaults.standard.string(forKey: "theme") ?? "paper") ?? .paper
    }

    var hasLiveConfiguration: Bool {
        !apiClient.configuration.baseURLString.isEmpty && !(storedToken ?? "").isEmpty
    }

    var storedToken: String? {
        keychain.read(key: KeychainStore.sessionTokenKey)
    }

    func load() async {
        guard loadState != .loading else { return }
        loadState = .loading
        errorMessage = nil

        if let cached = loadCachedReport() {
            report = cached
            isUsingCachedData = true
            loadState = .loaded
        }

        guard hasLiveConfiguration, let token = storedToken else {
            loadState = .failed("Canlı veriyi görmek için Ayarlar ekranına mobil oturum anahtarınızı girin.")
            return
        }

        do {
            async let sessionResponse = apiClient.getSession(token: token)
            async let reportResponse = apiClient.getReportBootstrap(token: token, filters: reportFilters)
            session = try await sessionResponse
            let nextReport = try await reportResponse
            report = nextReport
            isUsingCachedData = false
            saveCachedReport(nextReport)
            loadState = .loaded
        } catch {
            errorMessage = userFacingMessage(for: error)
            if report == nil {
                loadState = .failed(errorMessage ?? "Canlı rapor alınamadı.")
            } else {
                isUsingCachedData = true
                loadState = .loaded
            }
        }
    }

    func retry() async {
        await load()
    }

    func applyReportFilters(flag: String? = nil, datePreset: String? = nil, accountId: String? = nil) async {
        if let flag { selectedFlag = flag }
        if let datePreset { selectedDatePreset = datePreset }
        if let accountId { selectedAccountId = accountId }
        await refresh()
    }

    func refresh() async {
        guard hasLiveConfiguration, let token = storedToken else {
            errorMessage = "Canlı bağlantı için Ayarlar ekranında sunucu adresi ve oturum anahtarı tanımlayın."
            return
        }

        isRefreshing = true
        errorMessage = nil
        defer { isRefreshing = false }

        do {
            async let sessionResponse = apiClient.getSession(token: token)
            async let reportResponse = apiClient.getReportBootstrap(token: token, filters: reportFilters)
            session = try await sessionResponse
            let nextReport = try await reportResponse
            report = nextReport
            isUsingCachedData = false
            saveCachedReport(nextReport)
        } catch {
            isUsingCachedData = true
            errorMessage = userFacingMessage(for: error)
        }
    }

    func saveDevelopmentToken(_ token: String) {
        var normalized = token.trimmingCharacters(in: .whitespacesAndNewlines)
        if normalized.count >= 2 {
            let first = normalized.first
            let last = normalized.last
            if (first == "\"" && last == "\"") || (first == "'" && last == "'") {
                normalized = String(normalized.dropFirst().dropLast()).trimmingCharacters(in: .whitespacesAndNewlines)
            }
        }
        if normalized.isEmpty {
            keychain.delete(key: KeychainStore.sessionTokenKey)
        } else {
            keychain.save(normalized, key: KeychainStore.sessionTokenKey)
        }
    }

    func askAI(_ question: String) async throws -> String {
        guard let token = storedToken, !token.isEmpty else {
            throw APIClientError.http(status: 401, message: "AI soruları için önce mobil oturum anahtarınızı kaydedin.")
        }
        let reportContext = report.map { current in
            "Dönem: \(current.periodLabel)\nÖzet: \(current.metrics.map { "\($0.label): \($0.value)" }.joined(separator: ", "))\nKategoriler: \(current.categories.map { "\($0.name): \($0.amount) (\($0.transactionCount) işlem)" }.joined(separator: ", "))"
        } ?? "Rapor verisi yok"
        let prompt = """
        Sen HarcamaTakip uygulamasında Türkçe konuşan kişisel finans yardımcısısın.
        Kullanıcı rapor bağlamı:
        \(reportContext)
        Kullanıcı sorusu: \(question)
        En fazla 3-4 cümleyle, net ve Türkçe yanıt ver.
        """
        return try await apiClient.generateAI(token: token, prompt: prompt)
    }

    func clearLocalData() {
        try? modelContext.delete(model: CachedReportRecord.self)
        try? modelContext.save()
        report = nil
        session = nil
        isUsingCachedData = false
        errorMessage = nil
    }

    func setTheme(_ theme: AppTheme) {
        selectedTheme = theme
        UserDefaults.standard.set(theme.rawValue, forKey: "theme")
    }

    private func loadCachedReport() -> MobileReportBootstrap? {
        let descriptor = FetchDescriptor<CachedReportRecord>(sortBy: [SortDescriptor(\CachedReportRecord.savedAt, order: .reverse)])
        guard let record = try? modelContext.fetch(descriptor).first else { return nil }
        return try? JSONDecoder().decode(MobileReportBootstrap.self, from: record.payload)
    }

    private var reportFilters: MobileReportFilters {
        MobileReportFilters(
            budgetId: nil,
            accountId: selectedAccountId,
            flag: selectedFlag.isEmpty ? nil : selectedFlag,
            datePreset: selectedDatePreset,
            start: nil,
            end: nil
        )
    }

    private func saveCachedReport(_ report: MobileReportBootstrap) {
        guard let payload = try? JSONEncoder().encode(report) else { return }
        try? modelContext.delete(model: CachedReportRecord.self)
        modelContext.insert(CachedReportRecord(payload: payload))
        try? modelContext.save()
    }

    private func userFacingMessage(for error: Error) -> String {
        if let apiError = error as? APIClientError { return apiError.localizedDescription }
        return "Canlı rapor alınamadı. Son kayıt gösteriliyor; bağlantıyı kontrol edip tekrar deneyin."
    }
}

@Model
final class CachedReportRecord {
    @Attribute(.unique) var id: String
    var savedAt: Date
    var payload: Data

    init(payload: Data) {
        id = "latest"
        savedAt = .now
        self.payload = payload
    }
}
