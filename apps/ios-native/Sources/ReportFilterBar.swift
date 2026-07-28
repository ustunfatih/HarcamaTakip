import SwiftUI

/// Shared filter bar: person (flag) chips, date preset menu, and account menu.
/// Fed by the payload's `flags`/`accounts`. Used by Özet and Rapor.
struct ReportFilterBar: View {
    @Environment(AppStore.self) private var store
    @Environment(\.themeContext) private var theme
    @State private var showCustomRange = false

    private var flags: [MobileFlagOption] { store.flags }

    private var dateLabel: String {
        switch store.selectedDatePreset {
        case "prevMonth": return "Geçen ay"
        case "custom": return "Özel aralık"
        default: return "Bu ay"
        }
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 9) {
            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 8) {
                    ForEach(flags) { flag in
                        let value = flag.value.isEmpty ? "all" : flag.value
                        filterButton(label: flag.label, value: value, selected: isSelected(value))
                    }
                }
            }
            HStack(spacing: 8) {
                Menu {
                    Button("Bu ay") { Task { await store.applyReportFilters(datePreset: "thisMonth") } }
                    Button("Geçen ay") { Task { await store.applyReportFilters(datePreset: "prevMonth") } }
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
                .font(.system(size: 13, weight: .semibold))
                .foregroundStyle(selected ? theme.bg : theme.ink1)
                .padding(.horizontal, 13)
                .padding(.vertical, 8)
                .background(selected ? theme.ink1 : theme.surface, in: Capsule())
        }
        .buttonStyle(.plain)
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
