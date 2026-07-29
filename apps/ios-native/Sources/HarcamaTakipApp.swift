import SwiftData
import SwiftUI

@main
struct HarcamaTakipApp: App {
    private let modelContainer: ModelContainer
    @State private var store: AppStore

    init() {
        do {
            modelContainer = try ModelContainer(for: CachedReportRecord.self)
        } catch {
            fatalError("Unable to create the HarcamaTakip model container: \(error)")
        }

        let apiClient = APIClient(configuration: .fromBundle())
        let keychain = KeychainStore(service: "com.ustunfatih.harcamatakip")
        let store = AppStore(
            apiClient: apiClient,
            keychain: keychain,
            modelContainer: modelContainer
        )
        _store = State(initialValue: store)

        // Register the background refresh task before the app finishes launching.
        BackgroundRefresh.register()
        BackgroundRefresh.store = store
    }

    var body: some Scene {
        WindowGroup {
            RootView()
                .environment(store)
                // Published above RootView so RootView itself reads the resolved
                // palette; an environment modifier only reaches descendants.
                .themeContext(store.selectedTheme)
                .motionGate()
                .task {
                    if store.isBackgroundRefreshEnabled { BackgroundRefresh.schedule() }
                }
        }
        .modelContainer(modelContainer)
    }
}
