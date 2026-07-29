import SwiftUI


/// The six date presets the web offers (`DATE_OPTIONS` in
/// `components/report/mobile/constants.ts`).
///
/// The bootstrap endpoint only resolves `thisMonth` and `prevMonth` natively;
/// the rest are sent as an explicit start/end range, which it already accepts.
/// That keeps the presets client-side without a schema change, and means the
/// label the user picked survives even though the request is a range.
enum DatePreset: String, CaseIterable, Identifiable {
    case thisMonth, prevMonth, thisYear, lastYear, ekstre, custom

    var id: String { rawValue }

    /// Everything except `custom`, which opens the range sheet instead.
    static var selectable: [DatePreset] { allCases.filter { $0 != .custom } }

    var label: String {
        switch self {
        case .thisMonth: return "Bu Ay"
        case .prevMonth: return "Geçen Ay"
        case .thisYear: return "Bu Yıl"
        case .lastYear: return "Son 1 Yıl"
        case .ekstre: return "Ekstre Dönemi"
        case .custom: return "Özel aralık"
        }
    }

    /// Server-resolved presets need no explicit range.
    var isServerResolved: Bool { self == .thisMonth || self == .prevMonth }

    /// Start/end for the presets the server does not know about.
    func range(today: Date = Date(), statementDay: Int = 1) -> (start: String, end: String)? {
        let calendar = Calendar.current
        let todayKey = DayKey.from(today)
        switch self {
        case .thisMonth, .prevMonth, .custom:
            return nil
        case .thisYear:
            let year = calendar.component(.year, from: today)
            return (String(format: "%04d-01-01", year), todayKey)
        case .lastYear:
            guard let start = calendar.date(byAdding: .year, value: -1, to: today) else { return nil }
            return (DayKey.from(start), todayKey)
        case .ekstre:
            // Current statement cycle: from this month's cut day, or last
            // month's if the cut has not come round yet.
            var components = calendar.dateComponents([.year, .month], from: today)
            components.day = statementDay
            guard var start = calendar.date(from: components) else { return nil }
            if start > today {
                guard let previous = calendar.date(byAdding: .month, value: -1, to: start) else { return nil }
                start = previous
            }
            return (DayKey.from(start), todayKey)
        }
    }
}

/// Shared filter bar: person (flag) chips, date preset menu, and account menu.
/// Fed by the payload's `flags`/`accounts`. Used by Özet and Rapor.
struct ReportFilterBar: View {
    @Environment(AppStore.self) private var store
    @Environment(\.themeContext) private var theme
    @State private var showCustomRange = false
    @Namespace private var chipGlass

    private var flags: [MobileFlagOption] { store.flags }

    private var dateLabel: String {
        DatePreset(rawValue: store.selectedDatePreset)?.label ?? "Bu ay"
    }

    private func apply(_ preset: DatePreset) async {
        if preset.isServerResolved {
            await store.applyReportFilters(datePreset: preset.rawValue)
        } else if let range = preset.range() {
            await store.applyCustomRange(start: range.start, end: range.end)
            store.selectedDatePreset = preset.rawValue
        }
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 9) {
            // A glass container lets neighbouring chips read as one piece of
            // material that separates as they move, rather than as independent
            // blurred rectangles. `interactive()` makes them deform under the
            // finger — neither is expressible on the web (REDESIGN-PLAN §7.1).
            ScrollView(.horizontal, showsIndicators: false) {
                GlassEffectContainer(spacing: 8) {
                    HStack(spacing: 8) {
                        ForEach(flags) { flag in
                            let value = flag.value.isEmpty ? "all" : flag.value
                            filterButton(label: flag.label, value: value, selected: isSelected(value))
                                .glassEffectID(value, in: chipGlass)
                        }
                    }
                }
            }
            .scrollClipDisabled()
            HStack(spacing: 8) {
                Menu {
                    ForEach(DatePreset.selectable) { preset in
                        Button(preset.label) { Task { await apply(preset) } }
                    }
                    Divider()
                    Button("Özel aralık…") { showCustomRange = true }
                } label: {
                    Label(dateLabel, systemImage: "calendar")
                }
                .buttonStyle(.bordered)
                .controlSize(.small)

                if !store.accounts.isEmpty {
                    Menu {
                        Button("Tüm hesaplar") { Task { await store.applyReportFilters(accountId: "all") } }
                        ForEach(store.accounts) { account in
                            Button(account.name) { Task { await store.applyReportFilters(accountId: account.id) } }
                        }
                    } label: {
                        Label(selectedAccountName, systemImage: "creditcard")
                    }
                    .buttonStyle(.bordered)
                    .controlSize(.small)
                }

                Spacer()
                if store.isRefreshing { ProgressView().controlSize(.small) }
            }
        }
        .sheet(isPresented: $showCustomRange) {
            CustomDateRangeSheet()
        }
    }

    private func isSelected(_ value: String) -> Bool {
        let current = store.selectedFlag.isEmpty ? "all" : store.selectedFlag
        return current == value
    }

    private var selectedAccountName: String {
        if store.selectedAccountId == "all" { return "Tüm hesaplar" }
        return store.accounts.first { $0.id == store.selectedAccountId }?.name ?? "Hesap"
    }

    private func filterButton(label: String, value: String, selected: Bool) -> some View {
        Button {
            Task { await store.applyReportFilters(flag: value) }
        } label: {
            Text(label)
                .font(theme.typography.body(13, .semibold))
                .foregroundStyle(selected ? theme.bg : theme.ink1)
                .padding(.horizontal, 13)
                .padding(.vertical, 8)
                .glassEffect(
                    .regular.tint(selected ? theme.ink1 : theme.surface).interactive(),
                    in: .capsule
                )
        }
        .buttonStyle(.plain)
        .accessibilityAddTraits(selected ? [.isButton, .isSelected] : .isButton)
    }
}

private struct CustomDateRangeSheet: View {
    @Environment(AppStore.self) private var store
    @Environment(\.themeContext) private var theme
    @Environment(\.dismiss) private var dismiss
    @State private var start = Calendar.current.date(byAdding: .day, value: -30, to: Date()) ?? Date()
    @State private var end = Date()

    private static let iso: DateFormatter = {
        let f = DateFormatter()
        f.dateFormat = "yyyy-MM-dd"
        f.locale = Locale(identifier: "en_US_POSIX")
        return f
    }()

    var body: some View {
        NavigationStack {
            Form {
                DatePicker("Başlangıç", selection: $start, in: ...end, displayedComponents: .date)
                DatePicker("Bitiş", selection: $end, in: start..., displayedComponents: .date)
            }
            .navigationTitle("Özel aralık")
            .toolbarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button("İptal") { dismiss() } }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Uygula") {
                        let s = Self.iso.string(from: start)
                        let e = Self.iso.string(from: end)
                        dismiss()
                        Task { await store.applyCustomRange(start: s, end: e) }
                    }
                }
            }
        }
        .presentationDetents([.medium])
    }
}
