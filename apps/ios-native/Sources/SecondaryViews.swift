import SwiftUI

struct SettingsView: View {
    @Environment(AppStore.self) private var store
    @Environment(\.themeContext) private var theme
    @Environment(\.dismiss) private var dismiss
    @State private var token = ""
    @State private var connectionResult: String?
    @State private var isTesting = false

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
                    Button(action: testConnection) {
                        HStack {
                            Text("Bağlantıyı test et")
                            if isTesting { Spacer(); ProgressView() }
                        }
                    }
                    .disabled(isTesting)
                    if let connectionResult {
                        Text(connectionResult).font(.caption).foregroundStyle(.secondary)
                    }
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
                Section("Yapay zeka") {
                    // Which tier answers questions is worth being explicit
                    // about: on-device means the report never leaves the phone.
                    switch OnDeviceAI.status {
                    case .available:
                        Label("Cihazda yanıtlanıyor", systemImage: "iphone")
                            .foregroundStyle(theme.pos)
                        Text("Sorular bu cihazda yanıtlanır; harcama verisi telefondan çıkmaz.")
                            .font(.caption).foregroundStyle(.secondary)
                    case .unavailable(let reason):
                        Label("Sunucuda yanıtlanıyor", systemImage: "cloud")
                        Text(reason.explanation)
                            .font(.caption).foregroundStyle(.secondary)
                    }
                }

                Section("Güvenlik") {
                    Toggle("Face ID / Touch ID ile kilitle", isOn: Binding(
                        get: { store.isAppLockEnabled },
                        set: { store.setAppLock($0) }
                    ))
                    Text("Açıkken uygulama arka planda 1 dakikadan fazla kaldığında biyometrik doğrulama ister.")
                        .font(.caption).foregroundStyle(.secondary)
                }
                Section("Bildirimler") {
                    Toggle("Arka planda yenile ve uyar", isOn: Binding(
                        get: { store.isBackgroundRefreshEnabled },
                        set: { on in Task { await store.setBackgroundRefresh(on) } }
                    ))
                    Text("Bütçe aşımı ve 3 gün içindeki planlı ödemeler için yerel bildirim gönderir.")
                        .font(.caption).foregroundStyle(.secondary)
                }
                Section("Ses") {
                    Toggle("Arayüz ses efektleri", isOn: Binding(
                        get: { store.isSoundEnabled },
                        set: { store.setSoundEnabled($0); if $0 { SoundEffects.shared.play(.toggleOn) } }
                    ))
                    Text("Kısa, düşük seviyeli tıklama ve durum sesleri. Cihaz sessizdeyse çalmaz.")
                        .font(.caption).foregroundStyle(.secondary)
                }
                Section("Yerel veri") {
                    LabeledContent("Şema sürümü", value: store.report?.schemaVersion.map(String.init) ?? "—")
                    LabeledContent("Durum", value: store.isUsingCachedData ? "Son kayıt" : "Canlı")
                    LabeledContent("Son eşitleme", value: store.report?.lastSyncedAtLabel ?? "—")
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

    private func testConnection() {
        isTesting = true
        connectionResult = nil
        Task {
            let result = await store.testConnection()
            connectionResult = result
            isTesting = false
        }
    }
}
