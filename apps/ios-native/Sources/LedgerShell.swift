import SwiftUI

/// The chrome every tab shares: title + subtitle, the toolbar actions, and the
/// pinned filter bar.
///
/// The web pins its own header and shrinks it on scroll with a hand-rolled
/// hysteresis (`isHeaderCompact` in `MobileLedgerLayout.tsx`, expanding below
/// y=20 and collapsing past y=60 so it cannot flicker). iOS gets the same
/// behaviour from the native large-title collapse, which is smoother, respects
/// Dynamic Type, and cannot flicker by construction — so this uses
/// `.navigationTitle` + `.navigationSubtitle` rather than reproducing the web's
/// custom header (decision 1, `REDESIGN-PLAN.md` §8).
///
/// The filter bar rides in a `safeAreaBar`, which keeps it pinned under the
/// navigation bar and lets the Liquid Glass background flow correctly behind it.
struct LedgerScreen<Extras: View>: ViewModifier {
    @Environment(AppStore.self) private var store
    @Environment(\.themeContext) private var theme

    let tab: AppTab
    let showsFilterBar: Bool
    @Binding var isThemeSheetPresented: Bool
    @Binding var isSettingsPresented: Bool
    @ViewBuilder let toolbarExtras: () -> Extras

    func body(content: Content) -> some View {
        content
            .background(theme.bg.ignoresSafeArea())
            .navigationTitle(tab.title)
            .navigationSubtitle(tab.subtitle)
            .navigationBarTitleDisplayMode(.inline)
            .safeAreaBar(edge: .top) {
                if showsFilterBar {
                    ReportFilterBar()
                        .padding(.horizontal, 16)
                        .padding(.bottom, 6)
                        .background(theme.bg)
                }
            }
            .toolbar {
                ToolbarItemGroup(placement: .topBarTrailing) {
                    toolbarExtras()

                    Button {
                        Task { await store.refresh() }
                    } label: {
                        Label("Yenile", systemImage: "arrow.clockwise")
                    }
                    .disabled(store.isRefreshing)

                    Menu {
                        Button("Tema…", systemImage: "paintpalette") { isThemeSheetPresented = true }
                        Button("Ayarlar…", systemImage: "gearshape") { isSettingsPresented = true }
                    } label: {
                        Label("Daha fazla", systemImage: "ellipsis")
                    }
                }
            }
    }
}

extension View {
    /// Applies the shared ledger chrome to a tab's root view.
    func ledgerScreen(
        _ tab: AppTab,
        showsFilterBar: Bool = true,
        isThemeSheetPresented: Binding<Bool>,
        isSettingsPresented: Binding<Bool>
    ) -> some View {
        modifier(LedgerScreen<EmptyView>(
            tab: tab,
            showsFilterBar: showsFilterBar,
            isThemeSheetPresented: isThemeSheetPresented,
            isSettingsPresented: isSettingsPresented,
            toolbarExtras: { EmptyView() }
        ))
    }
}

// MARK: - Theme sheet

/// The eight theme cards. Each previews its own palette **and renders its name
/// in its own title face**, so the card shows both the colour and the
/// typography it will apply — the same trick the web picker uses, which is why
/// the fonts are bundled rather than substituted.
///
/// There is no light/dark toggle: the face follows the system (decision 2).
struct ThemeSheet: View {
    @Environment(AppStore.self) private var store
    @Environment(\.themeContext) private var theme
    @Environment(\.colorScheme) private var colorScheme
    @Environment(\.dismiss) private var dismiss

    private let columns = [GridItem(.flexible(), spacing: 10), GridItem(.flexible(), spacing: 10)]

    var body: some View {
        NavigationStack {
            ScrollView {
                LazyVGrid(columns: columns, spacing: 10) {
                    ForEach(AppTheme.allCases) { candidate in
                        ThemeCard(
                            candidate: candidate,
                            palette: candidate.palette(for: colorScheme),
                            isActive: candidate == store.selectedTheme
                        ) {
                            Haptics.selection()
                            withAnimation(.snappy) { store.setTheme(candidate) }
                        }
                    }
                }
                .padding(16)

                Text("Aydınlık ve karanlık görünüm cihaz ayarını izler.")
                    .font(theme.typography.body(12))
                    .foregroundStyle(theme.ink3)
                    .multilineTextAlignment(.center)
                    .padding(.horizontal, 24)
                    .padding(.bottom, 12)
            }
            .background(theme.bg.ignoresSafeArea())
            .navigationTitle("Tema")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .confirmationAction) {
                    Button("Bitti") { dismiss() }
                }
            }
        }
        .presentationDetents([.medium, .large])
        .presentationDragIndicator(.visible)
    }
}

private struct ThemeCard: View {
    let candidate: AppTheme
    let palette: ThemePalette
    let isActive: Bool
    let onPick: () -> Void

    private var typography: Typography { Typography(fonts: candidate.fonts) }

    var body: some View {
        Button(action: onPick) {
            VStack(alignment: .leading, spacing: 6) {
                HStack(spacing: 5) {
                    swatch(palette.accent)
                    swatch(palette.surface, bordered: true)
                    swatch(palette.ink1)
                    Spacer(minLength: 0)
                    if isActive {
                        Image(systemName: "checkmark")
                            .font(.caption.weight(.black))
                            .foregroundStyle(palette.accent)
                    }
                }

                Text(candidate.title)
                    .font(typography.title(13, .extraBold))
                    .foregroundStyle(palette.ink1)
                    .lineLimit(1)
                    .minimumScaleFactor(0.7)

                Text(candidate.fontNote)
                    .font(typography.body(9))
                    .foregroundStyle(palette.ink3)
                    .lineLimit(1)
                    .minimumScaleFactor(0.7)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(12)
            .background(palette.bg, in: RoundedRectangle(cornerRadius: 14, style: .continuous))
            .overlay {
                RoundedRectangle(cornerRadius: 14, style: .continuous)
                    .strokeBorder(
                        isActive ? palette.accent : palette.hairline,
                        lineWidth: isActive ? 2 : 1
                    )
            }
        }
        .buttonStyle(.plain)
        .accessibilityLabel("\(candidate.title) teması — \(candidate.fontNote)")
        .accessibilityAddTraits(isActive ? [.isButton, .isSelected] : .isButton)
    }

    private func swatch(_ color: Color, bordered: Bool = false) -> some View {
        RoundedRectangle(cornerRadius: 5, style: .continuous)
            .fill(color)
            .frame(width: 15, height: 15)
            .overlay {
                if bordered {
                    RoundedRectangle(cornerRadius: 5, style: .continuous)
                        .strokeBorder(palette.hairline, lineWidth: 1)
                }
            }
    }
}
