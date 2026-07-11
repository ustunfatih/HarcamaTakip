import BackgroundTasks
import Foundation
import UserNotifications

/// Daily background refresh that updates the widget snapshot and fires LOCAL
/// notifications for budget overruns and imminent scheduled payments. No APNs
/// server — right-sized for a 3-user family app.
enum BackgroundRefresh {
    static let identifier = "com.ustunfatih.harcamatakip.refresh"

    @MainActor static weak var store: AppStore?

    static func register() {
        BGTaskScheduler.shared.register(forTaskWithIdentifier: identifier, using: nil) { task in
            guard let refreshTask = task as? BGAppRefreshTask else {
                task.setTaskCompleted(success: false)
                return
            }
            handle(refreshTask)
        }
    }

    static func schedule() {
        let request = BGAppRefreshTaskRequest(identifier: identifier)
        request.earliestBeginDate = Date().addingTimeInterval(12 * 3600)
        try? BGTaskScheduler.shared.submit(request)
    }

    // setTaskCompleted is safe to call from any thread; the box just satisfies
    // Swift 6's region isolation checker when crossing into the MainActor task.
    private struct TaskBox: @unchecked Sendable { let task: BGAppRefreshTask }

    private static func handle(_ task: BGAppRefreshTask) {
        schedule() // always reschedule the next run
        let box = TaskBox(task: task)
        let work = Task { @MainActor in
            await store?.refresh()
            if let report = store?.report {
                evaluateNotifications(for: report)
            }
            box.task.setTaskCompleted(success: true)
        }
        task.expirationHandler = { work.cancel() }
    }

    // MARK: notifications

    static func requestAuthorization() async -> Bool {
        (try? await UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound, .badge])) ?? false
    }

    /// Fire a notification when a category crosses its budget or a scheduled
    /// payment lands within 3 days. Deduplicated by identifier per condition.
    static func evaluateNotifications(for report: MobileReportBootstrap) {
        let center = UNUserNotificationCenter.current()

        if let risk = report.budgetRisk {
            post(center, id: "budget-\(risk.label)",
                 title: "Bütçe uyarısı",
                 body: "\(risk.label) kategorisi bütçenin %\(risk.percent)'ine ulaştı.")
        }

        let soon = imminentPayments(report)
        if !soon.isEmpty {
            let names = soon.prefix(2).map(\.payee).joined(separator: ", ")
            post(center, id: "upcoming-soon",
                 title: "Yaklaşan ödeme",
                 body: "3 gün içinde: \(names)")
        }
    }

    private static func imminentPayments(_ report: MobileReportBootstrap) -> [MobileUpcomingItem] {
        let formatter = DateFormatter()
        formatter.dateFormat = "yyyy-MM-dd"
        formatter.locale = Locale(identifier: "en_US_POSIX")
        let now = Date()
        let limit = now.addingTimeInterval(3 * 86_400)
        return (report.upcoming?.months.flatMap(\.items) ?? []).filter { item in
            guard let date = formatter.date(from: item.date) else { return false }
            return date >= now && date <= limit
        }
    }

    private static func post(_ center: UNUserNotificationCenter, id: String, title: String, body: String) {
        let content = UNMutableNotificationContent()
        content.title = title
        content.body = body
        content.sound = .default
        let request = UNNotificationRequest(identifier: id, content: content, trigger: nil)
        center.add(request)
    }
}
