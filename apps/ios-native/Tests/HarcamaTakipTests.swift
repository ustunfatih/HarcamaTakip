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
}
