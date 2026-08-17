import Foundation
import LocalAuthentication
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
    var selectedTheme: AppTheme = .default
    var apiToken = ""
    /// "all" rather than "" so the request always carries an explicit flag.
    ///
    /// With an empty value the query parameter was omitted, and the server then
    /// fell back to the *session's own* flag (`resolveFlagFilter`) — so the app
    /// opened showing only the signed-in person's spending while the "Tümü"
    /// chip was highlighted. The UI claimed one filter and the data was
    /// another, and tapping your own name looked like a no-op because it was
    /// already the active filter.
    var selectedFlag = "all"
    var selectedDatePreset = "thisMonth"
    var selectedAccountId = "all"
    var selectedStart: String?
    var selectedEnd: String?

    // Background refresh + local notifications
    var isBackgroundRefreshEnabled: Bool = UserDefaults.standard.bool(forKey: "bgRefresh")

    // Face ID / Touch ID app lock
    var isAppLockEnabled: Bool = UserDefaults.standard.bool(forKey: "appLock")
    var isSoundEnabled: Bool = UserDefaults.standard.object(forKey: "soundEnabled") as? Bool ?? true
    var isLocked = false
    private var backgroundedAt: Date?
    private let lockGraceSeconds: TimeInterval = 60

    let apiClient: APIClient
    private let keychain: KeychainStore
    private let modelContext: ModelContext

    init(apiClient: APIClient, keychain: KeychainStore, modelContainer: ModelContainer) {
        self.apiClient = apiClient
        self.keychain = keychain
        modelContext = ModelContext(modelContainer)
        selectedTheme = AppTheme(rawValue: UserDefaults.standard.string(forKey: "theme") ?? "") ?? .default
        isLocked = isAppLockEnabled
        SoundEffects.shared.setEnabled(isSoundEnabled)
    }

    var hasLiveConfiguration: Bool {
        !apiClient.configuration.baseURLString.isEmpty && !(storedToken ?? "").isEmpty
    }

    var storedToken: String? {
        keychain.read(key: KeychainStore.sessionTokenKey)
    }

    func load() async {
        guard loadState != .loading else { return }

        #if DEBUG
        // DEBUG + launch arg only: seed demo data so the UI can be inspected
        // without a live token. Never runs in Release/TestFlight builds.
        if ProcessInfo.processInfo.arguments.contains("-uiPreview") {
            let args = ProcessInfo.processInfo.arguments
            if let i = args.firstIndex(of: "-theme"), i + 1 < args.count,
               let theme = AppTheme(rawValue: args[i + 1]) {
                selectedTheme = theme
            }
            report = DemoData.report
            session = DemoData.session
            isUsingCachedData = false
            loadState = .loaded
            return
        }
        #endif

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
            WidgetSnapshot.write(from: nextReport)
            await PaymentActivityController.reconcile(with: nextReport)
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
        if let datePreset {
            selectedDatePreset = datePreset
            if datePreset != "custom" { selectedStart = nil; selectedEnd = nil }
        }
        if let accountId { selectedAccountId = accountId }
        await refresh()
    }

    func applyCustomRange(start: String, end: String) async {
        selectedStart = start
        selectedEnd = end
        selectedDatePreset = "custom"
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
            WidgetSnapshot.write(from: nextReport)
            await PaymentActivityController.reconcile(with: nextReport)
            Haptics.success()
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

    // MARK: - Background refresh

    func setBackgroundRefresh(_ enabled: Bool) async {
        if enabled {
            let granted = await BackgroundRefresh.requestAuthorization()
            isBackgroundRefreshEnabled = granted
            UserDefaults.standard.set(granted, forKey: "bgRefresh")
            if granted { BackgroundRefresh.schedule() }
        } else {
            isBackgroundRefreshEnabled = false
            UserDefaults.standard.set(false, forKey: "bgRefresh")
        }
    }

    // MARK: - App lock (Face ID / Touch ID)

    func setAppLock(_ enabled: Bool) {
        isAppLockEnabled = enabled
        UserDefaults.standard.set(enabled, forKey: "appLock")
        if !enabled { isLocked = false }
    }

    func setSoundEnabled(_ enabled: Bool) {
        isSoundEnabled = enabled
        SoundEffects.shared.setEnabled(enabled)
    }

    /// Call when the app returns to the foreground: relock if it was in the
    /// background longer than the grace period.
    func handleForeground() {
        guard isAppLockEnabled else { return }
        if let backgroundedAt, Date().timeIntervalSince(backgroundedAt) > lockGraceSeconds {
            isLocked = true
        }
        backgroundedAt = nil
    }

    func handleBackground() {
        guard isAppLockEnabled else { return }
        backgroundedAt = Date()
    }

    /// Prompt for biometrics (falls back to device passcode). Unlocks on success.
    func unlock() async {
        guard isAppLockEnabled, isLocked else { return }
        let context = LAContext()
        context.localizedFallbackTitle = "Parola kullan"
        let reason = "HarcamaTakip'i açmak için kimliğinizi doğrulayın."
        var authError: NSError?
        let policy: LAPolicy = context.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: &authError)
            ? .deviceOwnerAuthenticationWithBiometrics
            : .deviceOwnerAuthentication
        do {
            if try await context.evaluatePolicy(policy, localizedReason: reason) {
                isLocked = false
            }
        } catch {
            // Stay locked; the overlay's button lets the user retry.
        }
    }

    /// Set a missing payee, then refresh so the row disappears. budgetId comes
    /// from the report payload; falls back to the session default.
    func updatePayee(transactionId: String, payeeName: String) async throws {
        guard let token = storedToken, !token.isEmpty else {
            throw APIClientError.http(status: 401, message: "Bu işlem için önce mobil oturum anahtarınızı kaydedin.")
        }
        let budgetId = report?.budgetId ?? session?.defaultBudgetId
        guard let budgetId, !budgetId.isEmpty else {
            throw APIClientError.http(status: 400, message: "Bütçe bilgisi bulunamadı.")
        }
        try await apiClient.updatePayee(token: token, budgetId: budgetId, transactionId: transactionId, payeeName: payeeName)
        await refresh()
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
        return MobileReportFilters(
            budgetId: nil,
            accountId: selectedAccountId,
            flag: selectedFlag.isEmpty ? nil : selectedFlag,
            datePreset: selectedDatePreset,
            // Keep client-resolved presets (notably Bu Yıl) explicit after the
            // first request. `applyCustomRange` stores the range before the
            // label is changed back to the selected preset, so dropping these
            // values would make the next refresh silently fall back to Bu Ay.
            start: selectedStart,
            end: selectedEnd
        )
    }

    /// Lightweight connectivity probe for Settings ("Bağlantıyı test et").
    func testConnection() async -> String {
        guard let token = storedToken, !token.isEmpty else {
            return "Önce mobil oturum anahtarını kaydedin."
        }
        do {
            let session = try await apiClient.getSession(token: token)
            return "Bağlantı başarılı · \(session.displayName)"
        } catch {
            return userFacingMessage(for: error)
        }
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

// Derived read helpers over the v2 payload, used by the tab views. Pure
// projections of `report`; no side effects.
extension AppStore {
    var reportTransactions: [MobileTransaction] { report?.transactions ?? [] }

    /// Label of the active person filter, for the Özet chip row.
    var selectedFlagLabel: String? {
        let value = selectedFlag == "all" ? "" : selectedFlag
        return flags.first { $0.value == value }?.label
    }

    var flags: [MobileFlagOption] {
        report?.flags ?? [
            MobileFlagOption(value: "", label: "Tümü"),
            MobileFlagOption(value: "orange", label: "Barış"),
            MobileFlagOption(value: "purple", label: "Şengül"),
            MobileFlagOption(value: "fatih", label: "Fatih"),
        ]
    }

    var accounts: [MobileAccount] { report?.accounts ?? [] }

    var upcomingMonths: [MobileUpcomingMonth] { report?.upcoming?.months ?? [] }

    func transactions(forCategoryId categoryId: String) -> [MobileTransaction] {
        report?.transactions(forCategoryId: categoryId) ?? []
    }

    func searchTransactions(_ query: String) -> [MobileTransaction] {
        report?.searchTransactions(query) ?? []
    }

    func searchCategories(_ query: String) -> [ReportCategoryBreakdown] {
        report?.searchCategories(query) ?? []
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
