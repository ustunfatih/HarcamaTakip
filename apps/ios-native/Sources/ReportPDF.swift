import SwiftUI
import UIKit

/// Renders a one-page A4 PDF summary of the report via ImageRenderer, then
/// shares it through the native share sheet. Native advantage over the PWA.
enum ReportPDF {
    @MainActor
    static func render(_ report: MobileReportBootstrap, theme: ThemeContext) -> URL? {
        let page = ReportPDFPage(report: report, theme: theme)
            .frame(width: 595, height: 842) // A4 at 72dpi
        let renderer = ImageRenderer(content: page)
        renderer.proposedSize = ProposedViewSize(width: 595, height: 842)

        let url = FileManager.default.temporaryDirectory.appendingPathComponent("HarcamaTakip-Rapor.pdf")
        var success = false
        renderer.render { _, context in
            var box = CGRect(x: 0, y: 0, width: 595, height: 842)
            guard let pdf = CGContext(url as CFURL, mediaBox: &box, nil) else { return }
            pdf.beginPDFPage(nil)
            context(pdf)
            pdf.endPDFPage()
            pdf.closePDF()
            success = true
        }
        return success ? url : nil
    }
}

private struct ReportPDFPage: View {
    let report: MobileReportBootstrap
    let theme: ThemeContext

    var body: some View {
        VStack(alignment: .leading, spacing: 18) {
            VStack(alignment: .leading, spacing: 4) {
                Text("HARCAMATAKİP").font(.caption.weight(.black)).foregroundStyle(theme.accent)
                Text("Harcama Raporu").font(.system(size: 30, weight: .black))
                Text(report.periodLabel).font(.subheadline).foregroundStyle(.secondary)
            }

            HStack(spacing: 12) {
                ForEach(report.metrics) { metric in
                    VStack(alignment: .leading, spacing: 3) {
                        Text(metric.label.uppercased()).font(.caption2.weight(.bold)).foregroundStyle(.secondary)
                        Text(metric.value).font(.title3.weight(.black))
                        Text(metric.detail).font(.caption2).foregroundStyle(.secondary).lineLimit(2)
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(12)
                    .background(Color.gray.opacity(0.08), in: RoundedRectangle(cornerRadius: 12))
                }
            }

            if let ytd = report.ytd {
                Text("Yılbaşından bu yana: \(ytd.totalLabel) · \(ytd.deltaLabel)")
                    .font(.subheadline.weight(.semibold))
            }

            Text("Kategoriler").font(.headline.weight(.bold))
            VStack(spacing: 8) {
                ForEach(report.categories.prefix(12)) { category in
                    HStack {
                        Text(category.name).font(.subheadline)
                        Spacer()
                        Text(category.shareLabel).font(.caption).foregroundStyle(.secondary)
                        Text(category.amount).font(.subheadline.weight(.bold)).monospacedDigit()
                            .frame(width: 110, alignment: .trailing)
                    }
                    Divider()
                }
            }

            if let risk = report.budgetRisk {
                Text("Bütçe riski: \(risk.label) · %\(risk.percent)")
                    .font(.caption.weight(.semibold))
                    .foregroundStyle(theme.neg)
            }

            Spacer()
            Text(report.lastSyncedAtLabel).font(.caption2).foregroundStyle(.secondary)
        }
        .padding(36)
        .frame(width: 595, height: 842, alignment: .topLeading)
        .background(Color.white)
        .environment(\.colorScheme, .light)
    }
}

/// UIActivityViewController bridge for sharing the generated PDF.
struct ActivityView: UIViewControllerRepresentable {
    let items: [Any]
    func makeUIViewController(context: Context) -> UIActivityViewController {
        UIActivityViewController(activityItems: items, applicationActivities: nil)
    }
    func updateUIViewController(_ controller: UIActivityViewController, context: Context) {}
}
