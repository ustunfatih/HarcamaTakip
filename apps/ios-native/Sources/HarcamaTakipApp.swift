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
        _store = State(initialValue: AppStore(
            apiClient: apiClient,
            keychain: keychain,
            modelContainer: modelContainer
        ))
    }

    var body: some Scene {
        WindowGroup {
            RootView()
                .environment(store)
        }
        .modelContainer(modelContainer)
    }
}
