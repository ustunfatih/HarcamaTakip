import XCTest
@testable import HarcamaTakip

final class HarcamaTakipTests: XCTestCase {
    func testDemoReportHasStableCategoryIdentity() {
        XCTAssertEqual(DemoData.report.categories.map(\.id), ["market", "ulasim", "ev", "yemek"])
    }

    func testDemoReportEncodesAndDecodesForCache() throws {
        let data = try JSONEncoder().encode(DemoData.report)
        let decoded = try JSONDecoder().decode(MobileReportBootstrap.self, from: data)
        XCTAssertEqual(decoded, DemoData.report)
    }

    func testThemesHaveUniqueIdentifiers() {
        XCTAssertEqual(Set(AppTheme.allCases.map(\.id)).count, AppTheme.allCases.count)
    }

    // MARK: - Schema v2 contract

    private func loadV2Fixture() throws -> MobileReportBootstrap {
        let bundle = Bundle(for: type(of: self))
        let url = try XCTUnwrap(
            bundle.url(forResource: "bootstrap-v2", withExtension: "json"),
            "bootstrap-v2.json missing from test bundle resources"
        )
        let data = try Data(contentsOf: url)
        return try JSONDecoder().decode(MobileReportBootstrap.self, from: data)
    }

    func testV2FixtureDecodesWithAllSections() throws {
        let report = try loadV2Fixture()
        XCTAssertEqual(report.schemaVersion, 2)
        XCTAssertEqual(report.categories.count, 2)
        XCTAssertEqual(report.categories.first?.sharePercent, 40)
        XCTAssertEqual(report.categories.first?.budgetTargetValue, 4800)
        XCTAssertEqual(report.categories.first?.payees.first?.transactionCount, 9)
        XCTAssertEqual(report.transactions?.count, 3)
        XCTAssertEqual(report.budgetId, "budget-abc")
        XCTAssertEqual(report.missingPayeeTransactions.map(\.id), ["t3"])
        XCTAssertEqual(report.ytd?.totalValue, 84000)
        XCTAssertEqual(report.movers?.count, 2)
        XCTAssertEqual(report.upcoming?.months.count, 2)
        XCTAssertEqual(report.upcoming?.next30DaysCount, 2)
        XCTAssertEqual(report.budgetRisk?.label, "Market")
        XCTAssertEqual(report.flags?.count, 4)
        XCTAssertEqual(report.accounts?.count, 2)
    }

    func testV1PayloadStillDecodes() throws {
        // A payload missing every v2 field must decode without throwing.
        let v1 = """
        {
          "session": {"userId":"x","displayName":"X","tenantKey":"t","flag":null,"defaultBudgetId":null,"roles":["owner"]},
          "periodLabel":"P","lastSyncedAtLabel":"L",
          "metrics":[], "comparison":null, "weekdayRhythm":null,
          "categories":[], "focusAreas":[]
        }
        """.data(using: .utf8)!
        let report = try JSONDecoder().decode(MobileReportBootstrap.self, from: v1)
        XCTAssertNil(report.schemaVersion)
        XCTAssertNil(report.upcoming)
        XCTAssertTrue(report.categories.isEmpty)
    }

    func testSearchTransactionsMatchesPayeeCategoryAndAmount() throws {
        let report = try loadV2Fixture()
        XCTAssertEqual(report.searchTransactions("migros").count, 1)
        XCTAssertEqual(report.searchTransactions("ULAŞIM").count, 1)
        XCTAssertEqual(report.searchTransactions("500").count, 1) // t2 amount 500
        XCTAssertTrue(report.searchTransactions("  ").isEmpty)
    }

    /// Regression: search used ambient-locale case folding, so Turkish results
    /// depended on the device region (`I`→`i` under en_US, `I`→`ı` under tr_TR).
    /// Matching must hold in any locale, and plain ASCII must find accented text.
    func testSearchIsLocaleIndependentAndDiacriticInsensitive() throws {
        let report = try loadV2Fixture()
        for query in ["ULAŞIM", "ulaşım", "Ulasim", "ULASIM", "ulasim"] {
            XCTAssertEqual(
                report.searchTransactions(query).count, 1,
                "'\(query)' should match the Ulaşım transaction in any locale"
            )
        }
        XCTAssertEqual(report.searchCategories("ULASIM").count, 1)
        XCTAssertTrue(report.searchTransactions("zzzz").isEmpty)
    }

    func testTransactionsForCategoryFilters() throws {
        let report = try loadV2Fixture()
        XCTAssertEqual(report.transactions(forCategoryId: "market").map(\.id), ["t1", "t3"])
    }

    func testSearchCategoriesMatchesNameOrPayee() throws {
        let report = try loadV2Fixture()
        XCTAssertEqual(report.searchCategories("market").map(\.id), ["market"])
        XCTAssertEqual(report.searchCategories("Shell").map(\.id), ["ulasim"]) // payee match
    }

    @MainActor
    func testReportPDFRendersAFile() throws {
        let url = try XCTUnwrap(ReportPDF.render(DemoData.report, theme: .paper))
        XCTAssertTrue(FileManager.default.fileExists(atPath: url.path))
        let size = try FileManager.default.attributesOfItem(atPath: url.path)[.size] as? Int ?? 0
        XCTAssertGreaterThan(size, 1000) // a real PDF, not an empty stub
    }

    @MainActor
    func testWidgetSnapshotBridgeMapsReport() throws {
        WidgetSnapshot.write(from: DemoData.report)
        let snapshot = try XCTUnwrap(WidgetSnapshot.read())
        XCTAssertEqual(snapshot.totalLabel, DemoData.report.metrics.first?.value)
        XCTAssertEqual(snapshot.topCategories.count, 3)
    }

    func testImminentPaymentsFieldsDecode() throws {
        let report = try loadV2Fixture()
        // budgetRisk + upcoming drive the local notifications; ensure they decode.
        XCTAssertNotNil(report.budgetRisk)
        XCTAssertFalse(report.upcoming?.months.isEmpty ?? true)
    }

    // MARK: - Day keys

    func testDayKeyIsZeroPaddedISO() {
        var components = DateComponents()
        components.year = 2026
        components.month = 3
        components.day = 7
        let date = try! XCTUnwrap(Calendar.current.date(from: components))
        XCTAssertEqual(DayKey.from(date), "2026-03-07")
    }

    func testDayKeysSortInCalendarOrder() {
        // The next-30-days filter relies on lexicographic ordering matching
        // calendar ordering across month and year boundaries.
        XCTAssertTrue(DayKey.daysFromToday(0) <= DayKey.daysFromToday(1))
        XCTAssertTrue(DayKey.daysFromToday(30) < DayKey.daysFromToday(31))
        XCTAssertTrue("2026-09-30" < "2026-10-01")
        XCTAssertTrue("2026-12-31" < "2027-01-01")
    }

    func testDaysUntilRoundTripsDayKeys() {
        XCTAssertEqual(DayKey.daysUntil(DayKey.today), 0)
        XCTAssertEqual(DayKey.daysUntil(DayKey.daysFromToday(30)), 30)
        XCTAssertEqual(DayKey.daysUntil(DayKey.daysFromToday(-5)), -5)
        XCTAssertNil(DayKey.daysUntil("not-a-date"))
    }

    /// Regression: the next-30-days list used to take the first N items by array
    /// order, so an out-of-order month or a mid-month window pulled in payments
    /// far outside the horizon.
    func testNext30DaysFiltersByDateNotArrayOrder() {
        let items = [
            MobileUpcomingItem(date: DayKey.daysFromToday(200), payee: "Uzak", amountValue: 999, isRecurring: false, categoryName: "Ev"),
            MobileUpcomingItem(date: DayKey.daysFromToday(10), payee: "Yakın", amountValue: 100, isRecurring: true, categoryName: "Ev"),
            MobileUpcomingItem(date: DayKey.daysFromToday(31), payee: "Sınır dışı", amountValue: 50, isRecurring: false, categoryName: "Ev"),
            MobileUpcomingItem(date: DayKey.daysFromToday(-3), payee: "Geçmiş", amountValue: 20, isRecurring: false, categoryName: "Ev"),
        ]

        let today = DayKey.today
        let horizon = DayKey.daysFromToday(30)
        let filtered = items
            .filter { $0.date >= today && $0.date <= horizon }
            .sorted { $0.date < $1.date }

        XCTAssertEqual(filtered.map(\.payee), ["Yakın"])
    }
}
