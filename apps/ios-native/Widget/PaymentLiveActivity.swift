import ActivityKit
import SwiftUI
import WidgetKit

/// Lock Screen and Dynamic Island presentation for an imminent payment.
///
/// Kept deliberately plain: this surface is glanceable, not a report. Payee,
/// amount, and how long is left — nothing that needs reading twice.
struct PaymentLiveActivity: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: PaymentActivityAttributes.self) { context in
            lockScreen(context)
                .activityBackgroundTint(Color.black.opacity(0.55))
                .activitySystemActionForegroundColor(.white)
        } dynamicIsland: { context in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    Label(context.attributes.payee, systemImage: "calendar.badge.clock")
                        .font(.caption.weight(.bold))
                        .lineLimit(1)
                }
                DynamicIslandExpandedRegion(.trailing) {
                    Text(context.state.amountLabel)
                        .font(.caption.weight(.heavy))
                        .monospacedDigit()
                }
                DynamicIslandExpandedRegion(.bottom) {
                    HStack {
                        Text(context.state.headline)
                            .font(.footnote.weight(.semibold))
                            .foregroundStyle(context.state.isDue ? .orange : .secondary)
                        Spacer()
                        Text(context.attributes.categoryName)
                            .font(.footnote)
                            .foregroundStyle(.secondary)
                    }
                }
            } compactLeading: {
                Image(systemName: "calendar.badge.clock")
            } compactTrailing: {
                // The compact region is a few points wide: the day count is the
                // one number worth showing there.
                Text(context.state.isDue ? "!" : "\(context.state.daysUntil)g")
                    .font(.caption2.weight(.bold))
                    .monospacedDigit()
            } minimal: {
                Image(systemName: "calendar.badge.clock")
            }
            .keylineTint(.orange)
        }
    }

    private func lockScreen(_ context: ActivityViewContext<PaymentActivityAttributes>) -> some View {
        HStack(spacing: 14) {
            VStack(spacing: 0) {
                Text(context.state.isDue ? "!" : "\(context.state.daysUntil)")
                    .font(.title2.weight(.black))
                    .monospacedDigit()
                Text(context.state.isDue ? "bugün" : "gün")
                    .font(.caption2.weight(.semibold))
                    .foregroundStyle(.secondary)
            }
            .frame(width: 52, height: 52)
            .background(.quaternary, in: RoundedRectangle(cornerRadius: 14, style: .continuous))

            VStack(alignment: .leading, spacing: 3) {
                Text(context.attributes.payee)
                    .font(.headline.weight(.bold))
                    .lineLimit(1)
                Text("\(context.attributes.categoryName) · \(context.state.headline)")
                    .font(.caption)
                    .foregroundStyle(.secondary)
                    .lineLimit(1)
            }

            Spacer(minLength: 8)

            Text(context.state.amountLabel)
                .font(.title3.weight(.heavy))
                .monospacedDigit()
        }
        .padding(16)
    }
}
