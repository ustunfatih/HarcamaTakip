import SwiftUI

enum AppTab: String, CaseIterable, Identifiable {
    case summary, report, analysis, future, intelligence

    var id: String { rawValue }

    var title: String {
        switch self {
        case .summary: return "Özet"
        case .report: return "Rapor"
        case .analysis: return "Analiz"
        case .future: return "Plan"
        case .intelligence: return "Zeka"
        }
    }

    var symbol: String {
        switch self {
        case .summary: return "sparkles"
        case .report: return "chart.bar.xaxis"
        case .analysis: return "waveform.path.ecg"
        case .future: return "calendar.badge.clock"
        case .intelligence: return "lightbulb.max"
        }
    }

    // DEBUG-only: `-tab rapor|analiz|plan|zeka|ozet` picks the first tab shown,
    // so each screen can be screenshotted directly during development.
    static func initialFromLaunchArgs() -> AppTab {
        #if DEBUG
        let args = ProcessInfo.processInfo.arguments
        if let index = args.firstIndex(of: "-tab"), index + 1 < args.count {
            switch args[index + 1] {
            case "rapor": return .report
            case "analiz": return .analysis
            case "plan": return .future
            case "zeka": return .intelligence
            default: return .summary
            }
        }
        #endif
        return .summary
    }
}

struct RootView: View {
    @Environment(AppStore.self) private var store
    @Environment(\.themeContext) private var theme
    @Environment(\.scenePhase) private var scenePhase
    @State private var selectedTab: AppTab = AppTab.initialFromLaunchArgs()
    @State private var isSettingsPresented = false

    var body: some View {
        Group {
            if store.report == nil {
                switch store.loadState {
                case .loading, .idle:
                    LaunchView()
                case .failed(let message):
                    ConnectionRequiredView(message: message, isSettingsPresented: $isSettingsPresented)
                case .loaded:
                    LaunchView()
                }
            } else {
                AppShellView(selectedTab: $selectedTab, isSettingsPresented: $isSettingsPresented)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(theme.bg.ignoresSafeArea())
        // No .preferredColorScheme: light/dark follows the system, so the app
        // picks up scheduled/automatic dark mode for free (decision 2).
        .overlay {
            if store.isLocked {
                LockView()
            }
        }
        .task { await store.load() }
        .task(id: store.isLocked) {
            if store.isLocked { await store.unlock() }
        }
        .onChange(of: scenePhase) { _, phase in
            switch phase {
            case .background: store.handleBackground()
            case .active: store.handleForeground()
            default: break
            }
        }
        .sheet(isPresented: $isSettingsPresented) {
            SettingsView()
        }
    }
}

/// Blur + biometric gate shown when the app is locked. Financial data deserves
/// it — a native advantage the PWA can't offer.
struct LockView: View {
    @Environment(AppStore.self) private var store
    @Environment(\.themeContext) private var theme

    var body: some View {
        ZStack {
            Rectangle().fill(.ultraThinMaterial).ignoresSafeArea()
            VStack(spacing: 18) {
                Image(systemName: "faceid")
                    .font(.system(size: 44, weight: .bold))
                    .foregroundStyle(theme.accent)
                Text("HarcamaTakip kilitli")
                    .font(.title2.weight(.black))
                Text("Devam etmek için kimliğinizi doğrulayın.")
                    .font(.subheadline)
                    .foregroundStyle(.secondary)
                Button("Kilidi aç", systemImage: "lock.open.fill") {
                    Task { await store.unlock() }
                }
                .buttonStyle(.borderedProminent)
            }
            .padding(28)
        }
        .transition(.opacity)
    }
}

struct LaunchView: View {
    @Environment(AppStore.self) private var store
    @Environment(\.themeContext) private var theme

    var body: some View {
        ZStack {
            theme.bg.ignoresSafeArea()
            VStack(spacing: 18) {
                Image(systemName: "wallet.pass.fill")
                    .font(.system(size: 38, weight: .bold))
                    .foregroundStyle(.white)
                    .frame(width: 76, height: 76)
                    .background(theme.accent, in: RoundedRectangle(cornerRadius: 24, style: .continuous))
                Text("HarcamaTakip")
                    .font(.largeTitle.weight(.black))
                ProgressView("Bütçeniz yükleniyor…")
                    .tint(theme.accent)
                    .font(.caption.weight(.semibold))
            }
            .padding(36)
            .glassEffectIfAvailable(tint: theme.accent.opacity(0.16))
        }
    }
}

struct ConnectionRequiredView: View {
    @Environment(AppStore.self) private var store
    @Environment(\.themeContext) private var theme
    let message: String
    @Binding var isSettingsPresented: Bool

    var body: some View {
        ZStack {
            theme.bg.ignoresSafeArea()
            VStack(alignment: .leading, spacing: 20) {
                Image(systemName: "arrow.triangle.2.circlepath.circle")
                    .font(.system(size: 30, weight: .bold))
                    .foregroundStyle(theme.accent)
                Text("Canlı rapor bağlantısı gerekli")
                    .font(.title2.weight(.black))
                Text(message)
                    .font(.subheadline)
                    .foregroundStyle(.secondary)
                Button("Ayarları aç", systemImage: "gearshape.fill") {
                    isSettingsPresented = true
                }
                .buttonStyle(.glassProminent)
                Button("Tekrar dene", systemImage: "arrow.clockwise") {
                    Task { await store.retry() }
                }
                .buttonStyle(.glass)
            }
            .padding(28)
            .frame(maxWidth: 420, alignment: .leading)
            .glassEffectIfAvailable(tint: theme.accent.opacity(0.14))
            .padding(24)
        }
    }
}

struct AppShellView: View {
    @Environment(AppStore.self) private var store
    @Environment(\.themeContext) private var theme
    @Binding var selectedTab: AppTab
    @Binding var isSettingsPresented: Bool
    @State private var containerWidth: CGFloat = 0

    var body: some View {
        TabView(selection: $selectedTab) {
            ForEach(AppTab.allCases) { tab in
                NavigationStack {
                    tabContent(tab)
                        .toolbar {
                            ToolbarItem(placement: .topBarTrailing) {
                                Button("Ayarlar", systemImage: "person.crop.circle") {
                                    isSettingsPresented = true
                                }
                                .accessibilityLabel("Ayarları aç")
                            }
                        }
                }
                .tabItem { Label(tab.title, systemImage: tab.symbol) }
                .tag(tab)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(theme.bg.ignoresSafeArea())
        .tint(theme.accent)
        .onChange(of: selectedTab) { _, _ in Haptics.selection() }
        .toolbarBackground(theme.bg, for: .tabBar)
        .onGeometryChange(for: CGFloat.self) { $0.size.width } action: { containerWidth = $0 }
        .simultaneousGesture(
            DragGesture(minimumDistance: 36)
                .onEnded { value in
                    // The haptic comes from .onChange(of: selectedTab) below.
                    guard let next = tabAfterSwipe(value) else { return }
                    withAnimation(.snappy) { selectedTab = next }
                }
        )
        .overlay(alignment: .top) {
            if store.isUsingCachedData {
                Text("Çevrimdışı · son kayıt gösteriliyor")
                    .font(.caption2.weight(.bold))
                    .padding(.horizontal, 12)
                    .padding(.vertical, 7)
                    .background(.thinMaterial, in: Capsule())
                    .padding(.top, 4)
                    .accessibilityLabel("Çevrimdışı. Son kayıt gösteriliyor.")
            }
        }
    }

    /// Resolves a horizontal swipe to the tab it should land on, or nil when the
    /// gesture is not a tab swipe.
    ///
    /// The edge gutters are *excluded*, not required: the outer ~32pt belong to
    /// the system (interactive pop on the left, Control Center on the right), so
    /// a gesture starting there is never ours. Acceptance mirrors the web
    /// (`MobileLedgerLayout.handleTouchEnd`) — a flick past 450pt/s or a drag
    /// past 80pt, rejected when the movement is more vertical than horizontal.
    private func tabAfterSwipe(_ value: DragGesture.Value) -> AppTab? {
        let edgeGutter: CGFloat = 32
        let startX = value.startLocation.x
        guard startX > edgeGutter else { return nil }
        if containerWidth > 0, startX > containerWidth - edgeGutter { return nil }

        let dx = value.translation.width
        let dy = value.translation.height
        guard abs(dy) <= abs(dx) * 0.75 else { return nil }
        guard abs(value.velocity.width) > 450 || abs(dx) > 80 else { return nil }

        let tabs = AppTab.allCases
        guard let index = tabs.firstIndex(of: selectedTab) else { return nil }
        if dx < 0, index < tabs.count - 1 { return tabs[index + 1] }
        if dx > 0, index > 0 { return tabs[index - 1] }
        return nil
    }

    @ViewBuilder
    private func tabContent(_ tab: AppTab) -> some View {
        switch tab {
        case .summary: SummaryView()
        case .report: ReportView()
        case .analysis: AnalysisView()
        case .future: PlanView()
        case .intelligence: IntelligenceView()
        }
    }
}

private extension View {
    @ViewBuilder
    func glassEffectIfAvailable(tint: Color) -> some View {
        if #available(iOS 26, *) {
            self.glassEffect(.regular.tint(tint), in: .rect(cornerRadius: 28))
        } else {
            self.background(.ultraThinMaterial, in: RoundedRectangle(cornerRadius: 28, style: .continuous))
        }
    }
}
