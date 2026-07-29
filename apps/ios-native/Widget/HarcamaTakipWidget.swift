import WidgetKit
import SwiftUI

struct SnapshotEntry: TimelineEntry {
    let date: Date
    let snapshot: WidgetSnapshot
}

struct Provider: TimelineProvider {
    func placeholder(in context: Context) -> SnapshotEntry {
        SnapshotEntry(date: Date(), snapshot: .placeholder)
    }

    func getSnapshot(in context: Context, completion: @escaping (SnapshotEntry) -> Void) {
        completion(SnapshotEntry(date: Date(), snapshot: WidgetSnapshot.read() ?? .placeholder))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<SnapshotEntry>) -> Void) {
        let entry = SnapshotEntry(date: Date(), snapshot: WidgetSnapshot.read() ?? .placeholder)
        // Refresh a few times a day; the app also reloads timelines on each sync.
        let next = Calendar.current.date(byAdding: .hour, value: 6, to: Date()) ?? Date().addingTimeInterval(21_600)
        completion(Timeline(entries: [entry], policy: .after(next)))
    }
}

private let accent = Color(red: 0.13, green: 0.27, blue: 0.87)

struct HarcamaTakipWidgetEntryView: View {
    @Environment(\.widgetFamily) private var family
    let entry: SnapshotEntry

    var body: some View {
        switch family {
        case .systemSmall: SmallView(snapshot: entry.snapshot)
        case .systemMedium: MediumView(snapshot: entry.snapshot)
        case .accessoryRectangular: RectangularView(snapshot: entry.snapshot)
        case .accessoryCircular: CircularView(snapshot: entry.snapshot)
        default: SmallView(snapshot: entry.snapshot)
        }
    }
}

private struct SmallView: View {
    let snapshot: WidgetSnapshot
    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(snapshot.periodLabel).font(.caption2).foregroundStyle(.secondary).lineLimit(1)
            Text(snapshot.totalLabel).font(.title2.weight(.black)).minimumScaleFactor(0.6).lineLimit(1)
            Text(snapshot.deltaLabel)
                .font(.caption2.weight(.semibold))
                .foregroundStyle(snapshot.deltaIsPositive ? .red : .green)
                .lineLimit(2)
            Spacer(minLength: 0)
            if let risk = snapshot.budgetRiskLabel {
                Label(risk, systemImage: "exclamationmark.triangle.fill")
                    .font(.system(size: 9, weight: .bold))
                    .foregroundStyle(.orange).lineLimit(1)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        .containerBackground(.fill.tertiary, for: .widget)
    }
}

private struct MediumView: View {
    let snapshot: WidgetSnapshot
    var body: some View {
        HStack(alignment: .top, spacing: 16) {
            VStack(alignment: .leading, spacing: 4) {
                Text(snapshot.periodLabel).font(.caption2).foregroundStyle(.secondary).lineLimit(1)
                Text(snapshot.totalLabel).font(.title.weight(.black)).minimumScaleFactor(0.6).lineLimit(1)
                Text(snapshot.deltaLabel)
                    .font(.caption.weight(.semibold))
                    .foregroundStyle(snapshot.deltaIsPositive ? .red : .green)
                    .lineLimit(2)
                Spacer(minLength: 0)
                if let upcoming = snapshot.upcomingLabel {
                    Label(upcoming, systemImage: "calendar").font(.system(size: 10)).foregroundStyle(.secondary).lineLimit(1)
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)

            VStack(alignment: .leading, spacing: 6) {
                ForEach(snapshot.topCategories.prefix(3)) { category in
                    HStack {
                        Text(category.name).font(.caption2).lineLimit(1)
                        Spacer(minLength: 4)
                        Text(category.amountLabel).font(.caption2.weight(.bold)).monospacedDigit()
                    }
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        .containerBackground(.fill.tertiary, for: .widget)
    }
}

private struct RectangularView: View {
    let snapshot: WidgetSnapshot
    var body: some View {
        VStack(alignment: .leading, spacing: 1) {
            Text(snapshot.periodLabel).font(.caption2).foregroundStyle(.secondary).lineLimit(1)
            Text(snapshot.totalLabel).font(.headline.weight(.bold)).lineLimit(1)
            Text(snapshot.deltaLabel).font(.caption2).lineLimit(1)
        }
        .containerBackground(.clear, for: .widget)
    }
}

private struct CircularView: View {
    let snapshot: WidgetSnapshot
    var body: some View {
        VStack(spacing: 0) {
            Image(systemName: "turkishlirasign.circle").font(.caption)
            Text(snapshot.totalLabel).font(.system(size: 11, weight: .bold)).minimumScaleFactor(0.5).lineLimit(1)
        }
        .containerBackground(.clear, for: .widget)
    }
}

struct HarcamaTakipWidget: Widget {
    let kind = "HarcamaTakipWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: Provider()) { entry in
            HarcamaTakipWidgetEntryView(entry: entry)
        }
        .configurationDisplayName("HarcamaTakip")
        .description("Bu ayki harcama ve bütçe özeti.")
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryRectangular, .accessoryCircular])
    }
}

@main
struct HarcamaTakipWidgetBundle: WidgetBundle {
    var body: some Widget {
        HarcamaTakipWidget()
        PaymentLiveActivity()
    }
}
