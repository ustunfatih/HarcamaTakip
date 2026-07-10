import SwiftUI

struct GlassSurface<Content: View>: View {
    let tint: Color?
    @ViewBuilder let content: () -> Content

    init(tint: Color? = nil, @ViewBuilder content: @escaping () -> Content) {
        self.tint = tint
        self.content = content
    }

    var body: some View {
        content()
            .padding(18)
            .background {
                if #available(iOS 26, *) {
                    Color.clear
                } else {
                    RoundedRectangle(cornerRadius: 22, style: .continuous)
                        .fill(.ultraThinMaterial)
                }
            }
            .modifier(GlassModifier(tint: tint))
    }
}

private struct GlassModifier: ViewModifier {
    let tint: Color?

    func body(content: Content) -> some View {
        if #available(iOS 26, *) {
            content.glassEffect(.regular.tint(tint ?? .clear), in: .rect(cornerRadius: 22))
        } else {
            content
        }
    }
}

struct MetricCard: View {
    let metric: ReportMetric
    let accent: Color

    var body: some View {
        GlassSurface(tint: accent.opacity(0.16)) {
            VStack(alignment: .leading, spacing: 8) {
                Text(metric.label)
                    .font(.caption.weight(.bold))
                    .foregroundStyle(accent)
                    .textCase(.uppercase)
                Text(metric.value)
                    .font(.title3.weight(.black))
                    .monospacedDigit()
                    .lineLimit(1)
                    .minimumScaleFactor(0.75)
                Text(metric.detail)
                    .font(.caption2.weight(.medium))
                    .foregroundStyle(.secondary)
                    .lineLimit(2)
            }
            .accessibilityElement(children: .combine)
        }
    }
}
