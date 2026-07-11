import Foundation
import WidgetKit

// App-side bridge: map the full report payload into the compact widget
// snapshot and refresh the widget timelines. Kept out of the widget target so
// MobileReportBootstrap stays app-only.
extension WidgetSnapshot {
    static func write(from report: MobileReportBootstrap) {
        let total = report.metrics.first
        let snapshot = WidgetSnapshot(
            periodLabel: report.periodLabel,
            totalLabel: total?.value ?? "₺—",
            deltaLabel: report.comparison?.deltaLabel ?? (total?.detail ?? ""),
            deltaIsPositive: (report.comparison?.deltaAmount ?? 0) > 0,
            topCategories: report.categories.prefix(3).map { category in
                WidgetSnapshot.Category(
                    name: category.name,
                    amountLabel: category.amount,
                    sharePercent: category.sharePercent ?? 0
                )
            },
            budgetRiskLabel: report.budgetRisk.map { "\($0.label) · %\($0.percent)" },
            upcomingLabel: report.upcoming.map { "\($0.next30DaysCount) planlı · \(Money.format($0.next30DaysTotalValue))" },
            updatedAtLabel: report.lastSyncedAtLabel
        )
        snapshot.save()
        WidgetCenter.shared.reloadAllTimelines()
    }
}
