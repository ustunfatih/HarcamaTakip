import ActivityKit
import Foundation

/// Starts, updates and ends the imminent-payment Live Activity.
///
/// Called after every sync. The rule is idempotent by design: syncing twice for
/// the same payment updates the existing activity rather than stacking a second
/// one, and a payment that no longer qualifies ends its activity rather than
/// lingering on the Lock Screen.
@MainActor
enum PaymentActivityController {
    /// Reconciles live activities with the current report.
    static func reconcile(with report: MobileReportBootstrap) async {
        guard ActivityAuthorizationInfo().areActivitiesEnabled else {
            // The user can disable Live Activities per-app; end anything still
            // running rather than leaving it stale.
            await endAll()
            return
        }

        let items = report.upcoming?.months.flatMap(\.items) ?? []
        let candidate = PaymentActivityPolicy.candidate(
            from: items,
            todayKey: DayKey.today,
            horizonKey: DayKey.daysFromToday(PaymentActivityPolicy.horizonDays)
        )

        guard let candidate else {
            await endAll()
            return
        }

        let attributes = PaymentActivityAttributes(
            payee: candidate.payee.isEmpty ? candidate.categoryName : candidate.payee,
            categoryName: candidate.categoryName,
            dueDateKey: candidate.date
        )
        let daysUntil = DayKey.daysUntil(candidate.date) ?? 0
        let state = PaymentActivityAttributes.ContentState(
            amountLabel: Money.format(candidate.amountValue),
            daysUntil: max(0, daysUntil),
            isDue: daysUntil <= 0
        )

        let existing = Activity<PaymentActivityAttributes>.activities

        // One pass: update the activity for this payment, end any other. A
        // different payment leading must not leave two on the Lock Screen.
        //
        // Everything is awaited inside the loop rather than bound out of the
        // array first — an Activity is not Sendable, so both a detached Task
        // and a `first(where:)` binding trip strict concurrency.
        let content = ActivityContent(state: state, staleDate: staleDate(for: candidate))
        var didUpdate = false
        for activity in existing {
            let isSamePayment = activity.attributes.dueDateKey == attributes.dueDateKey
                && activity.attributes.payee == attributes.payee
            if isSamePayment {
                await activity.update(content)
                didUpdate = true
            } else {
                await activity.end(nil, dismissalPolicy: .immediate)
            }
        }
        if didUpdate { return }

        do {
            _ = try Activity.request(
                attributes: attributes,
                content: content,
                pushType: nil // Local only: no APNs, matching the rest of the app.
            )
        } catch {
            // Not fatal — the app works without it. Most likely the user has
            // Live Activities off, or the system budget is exhausted.
            print("[live-activity] could not start: \(error.localizedDescription)")
        }
    }

    static func endAll() async {
        for activity in Activity<PaymentActivityAttributes>.activities {
            await activity.end(nil, dismissalPolicy: .immediate)
        }
    }

    /// The system dims the activity past this point. A day after the payment is
    /// due, it is no longer telling the truth.
    private static func staleDate(for item: MobileUpcomingItem) -> Date? {
        guard let due = OzetNarrative.date(from: item.date) else { return nil }
        return Calendar.current.date(byAdding: .day, value: 1, to: due)
    }
}
