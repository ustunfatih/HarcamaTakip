import SwiftUI

/// Nabız (`analiz`) tab — what changed. Mirrors
/// `components/report/mobile/MobileAnalizTab.tsx`: the pulse lead sentence, the
/// four pulse cards, the busiest-day line, the weekend-accented week rhythm,
/// the stacked person split, and the full intelligence panel underneath.
struct AnalysisView: View {
    @Environment(AppStore.self) private var store
    @Environment(\.themeContext) private var theme

    private var report: MobileReportBootstrap? { store.report }
    private var intelligence: MobileMonthlyIntelligence? { report?.monthlyIntelligence }

    var body: some View {
        ScrollView {
            LazyVStack(alignment: .leading, spacing: 10) {
                pulseLead

                if let intelligence {
                    PulseCards(intelligence: intelligence)
                }

                if let busiest = busiestDayLine {
                    Text(busiest)
                        .font(theme.typography.body(13, .semibold))
                        .foregroundStyle(theme.ink2)
                        .padding(.horizontal, 4)
                        .fixedSize(horizontal: false, vertical: true)
                }

                if let rhythm = report?.weekdayRhythm {
                    WeekRhythmCard(rhythm: rhythm)
                }

                personSplitCard

                if let intelligence {
                    MonthlyIntelligencePanel(intelligence: intelligence)
                } else {
                    // The panel is the whole point of this tab; if the server
                    // could not supply it, say so rather than showing a gap.
                    LedgerCard(label: "Aylık zeka") {
                        Text("Bu sürümde aylık zeka verisi bulunmuyor.")
                            .font(theme.typography.body(13))
                            .foregroundStyle(theme.ink3)
                    }
                }
            }
            .padding(.horizontal, 16)
            .padding(.bottom, 28)
        }
        .safeAreaPadding(.bottom, 84)
        .background(theme.bg.ignoresSafeArea())
        .refreshable { await store.refresh() }
    }

    /// Highlights measured changes without treating a spending decline as savings.
    @ViewBuilder
    private var pulseLead: some View {
        let riser = intelligence?.topRiser
        let decline = intelligence?.largestSpendingDecline

        if riser != nil || decline != nil {
            (
                Text("Bu dönemin nabzı: ").foregroundStyle(theme.narrative)
                + (riser.map { Text("\($0.label) harcaman yükseldi").foregroundStyle(theme.ink1) } ?? Text(""))
                + (riser != nil && decline != nil ? Text(", ").foregroundStyle(theme.narrative) : Text(""))
                + (decline.map {
                    Text("\($0.label) harcaması ").foregroundStyle(theme.narrative)
                    + Text("azaldı").foregroundStyle(theme.ink2)
                } ?? Text(""))
                + Text(".").foregroundStyle(theme.narrative)
            )
            .ledgerType(theme.typography.displayL, tracking: theme.typography.displayLTracking)
            .fixedSize(horizontal: false, vertical: true)
            .padding(.bottom, 4)
        } else if let comparison = report?.comparison, let delta = comparison.deltaAmount {
            let direction = delta > 0 ? "daha fazla" : delta < 0 ? "daha az" : "aynı seviyede"
            (
                Text("Önceki döneme göre ").foregroundStyle(theme.narrative)
                + Text(delta == 0 ? direction : "\(Money.format(abs(delta))) \(direction)")
                    .foregroundStyle(delta == 0 ? theme.ink2 : theme.direction(up: delta > 0))
                + Text(" harcadın.").foregroundStyle(theme.narrative)
            )
            .ledgerType(theme.typography.displayL, tracking: theme.typography.displayLTracking)
            .fixedSize(horizontal: false, vertical: true)
            .padding(.bottom, 4)
        }
    }

    private var busiestDayLine: String? {
        guard let points = report?.weekdayRhythm?.points, !points.isEmpty else { return nil }
        let total = points.reduce(0) { $0 + $1.amountValue }
        guard total > 0, let peak = points.max(by: { $0.amountValue < $1.amountValue }) else { return nil }
        let share = Int((peak.amountValue / total * 100).rounded())
        return "En yoğun günün \(peak.fullLabel) — haftalık harcamanın %\(share)'i."
    }

    /// "Kim harcadı" — a stacked share bar over rows with initial avatars.
    @ViewBuilder
    private var personSplitCard: some View {
        let split = report?.personSplit ?? []
        if !split.isEmpty {
            LedgerCard(label: "Kim harcadı") {
                GeometryReader { geo in
                    HStack(spacing: 0) {
                        ForEach(Array(split.enumerated()), id: \.element.id) { index, person in
                            Rectangle()
                                .fill(personColor(index))
                                .frame(width: geo.size.width * Double(person.percent) / 100)
                        }
                    }
                }
                .frame(height: 8)
                .clipShape(Capsule())
                .accessibilityHidden(true)

                VStack(spacing: 0) {
                    ForEach(Array(split.enumerated()), id: \.element.id) { index, person in
                        HStack(spacing: 10) {
                            Text(String(person.label.prefix(1)))
                                .font(theme.typography.body(11, .bold))
                                .foregroundStyle(personColor(index))
                                .frame(width: 28, height: 28)
                                .background(personColor(index).opacity(0.18), in: Circle())

                            Text(person.label)
                                .font(theme.typography.body(14, .semibold))
                                .foregroundStyle(theme.ink1)
                            Spacer(minLength: 8)
                            Text("%\(person.percent)")
                                .font(theme.typography.mono(11, .regular))
                                .foregroundStyle(theme.ink3)
                            Text(Money.format(person.amountValue))
                                .font(theme.typography.mono(13))
                                .foregroundStyle(theme.ink1)
                        }
                        .padding(.vertical, 7)
                        .overlay(alignment: .top) {
                            if index > 0 { Rectangle().fill(theme.hairline).frame(height: 1) }
                        }
                        .accessibilityElement(children: .combine)
                    }
                }
            }
        }
    }

    /// The web cycles accent → ink2 → ink3 rather than colouring by person, so
    /// the split reads as one bar divided in the active theme.
    private func personColor(_ index: Int) -> Color {
        switch index % 3 {
        case 0: return theme.accent
        case 1: return theme.ink2
        default: return theme.ink3
        }
    }
}

/// "Hafta ritmi" — seven bars with the weekend accented and the average called
/// out, tappable to inspect a day.
struct WeekRhythmCard: View {
    @Environment(\.themeContext) private var theme
    @Environment(\.motion) private var motion
    let rhythm: ReportWeekdayRhythm
    @State private var selectedIndex: Int?
    @State private var grown = false

    /// Payload order is Sunday-first; the web shows Monday-first with the
    /// weekend at the end, which is how a Turkish week reads.
    private var orderedPoints: [ReportWeekdayPoint] {
        let byIndex = Dictionary(uniqueKeysWithValues: rhythm.points.map { ($0.index, $0) })
        return [1, 2, 3, 4, 5, 6, 0].compactMap { byIndex[$0] }
    }

    private var maxValue: Double { max(rhythm.points.map(\.amountValue).max() ?? 1, 1) }
    private var average: Double {
        rhythm.points.reduce(0) { $0 + $1.amountValue } / Double(max(1, rhythm.points.count))
    }
    private var selected: ReportWeekdayPoint? {
        selectedIndex.flatMap { index in rhythm.points.first { $0.index == index } }
    }

    var body: some View {
        LedgerCard {
            HStack {
                Text("Hafta ritmi")
                    .ledgerType(theme.typography.labelCaps, tracking: theme.typography.labelCapsTracking)
                    .foregroundStyle(theme.ink3)
                Spacer()
                Text("ort. \(Money.format(average))")
                    .font(theme.typography.mono(10, .regular))
                    .foregroundStyle(theme.ink3)
            }

            if let selected {
                Text("\(selected.fullLabel): \(selected.amount) · \(selected.transactionCount) işlem")
                    .font(theme.typography.body(12, .semibold))
                    .foregroundStyle(theme.accent)
            }

            HStack(alignment: .bottom, spacing: 8) {
                ForEach(orderedPoints) { point in
                    // Saturday (6) and Sunday (0) carry the accent, matching the
                    // web's weekend highlight.
                    let isWeekend = point.index == 0 || point.index == 6
                    let isSelected = selectedIndex == point.index

                    Button {
                        withAnimation(.snappy) {
                            selectedIndex = isSelected ? nil : point.index
                        }
                    } label: {
                        VStack(spacing: 6) {
                            RoundedRectangle(cornerRadius: 5, style: .continuous)
                                .fill(isWeekend || isSelected ? theme.accent : theme.sunken)
                                .frame(height: grown ? max(8, CGFloat(point.amountValue / maxValue) * 80) : 8)
                                .overlay {
                                    if isSelected {
                                        RoundedRectangle(cornerRadius: 5, style: .continuous)
                                            .strokeBorder(theme.ink1.opacity(0.4), lineWidth: 1.5)
                                    }
                                }
                            Text(point.shortLabel)
                                .font(theme.typography.body(10, isWeekend ? .bold : .regular))
                                .foregroundStyle(isWeekend ? theme.ink1 : theme.ink3)
                        }
                        .frame(maxWidth: .infinity)
                    }
                    .buttonStyle(.plain)
                    .accessibilityLabel("\(point.fullLabel): \(point.amount), \(point.transactionCount) işlem")
                }
            }
            .frame(height: 106, alignment: .bottom)
            .onAppear { withAnimation(motion(Motion.barIn)) { grown = true } }
        }
    }
}
