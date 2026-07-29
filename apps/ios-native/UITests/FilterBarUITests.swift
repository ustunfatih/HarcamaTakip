import XCTest

/// Real hit-testing for the filter bar.
///
/// Unit tests cannot catch a control that renders correctly but never receives
/// the tap — and that is exactly the failure mode when a decorative effect
/// installs its own gesture handling over a button. This is also the only way
/// to drive the UI at all right now: the simulator automation tooling cannot
/// attach to this Xcode beta.
final class FilterBarUITests: XCTestCase {
    private var app: XCUIApplication!

    override func setUp() {
        continueAfterFailure = false
        app = XCUIApplication()
        app.launchArguments = ["-uiPreview", "-tab", "rapor", "-theme", "kagit"]
        app.launch()
    }

    /// The person chips must be tappable and must change the selection.
    func testPersonChipsAreTappableAndChangeSelection() {
        let baris = app.buttons["Barış"]
        XCTAssertTrue(baris.waitForExistence(timeout: 10), "Barış chip never appeared")
        XCTAssertTrue(baris.isHittable, "Barış chip is rendered but not hittable — something is swallowing the tap")

        let tumu = app.buttons["Tümü"]
        XCTAssertTrue(tumu.exists)
        XCTAssertTrue(tumu.isSelected, "Tümü should start selected")

        baris.tap()

        // The selection must move. If the tap never reached the button this
        // stays on Tümü.
        XCTAssertTrue(
            app.buttons["Barış"].waitForSelected(timeout: 5),
            "tapping Barış did not change the selection — the tap did not reach the button"
        )
        XCTAssertFalse(app.buttons["Tümü"].isSelected, "Tümü should no longer be selected")
    }

    func testEveryPersonChipIsHittable() {
        for label in ["Tümü", "Barış", "Şengül", "Fatih"] {
            let chip = app.buttons[label]
            XCTAssertTrue(chip.waitForExistence(timeout: 10), "\(label) chip missing")
            XCTAssertTrue(chip.isHittable, "\(label) chip is not hittable")
        }
    }
}

private extension XCUIElement {
    /// Polls for the selected trait, which flips asynchronously once the store
    /// updates and the view re-renders.
    func waitForSelected(timeout: TimeInterval) -> Bool {
        let deadline = Date().addingTimeInterval(timeout)
        while Date() < deadline {
            if isSelected { return true }
            _ = XCTWaiter.wait(for: [XCTestExpectation()], timeout: 0.2)
        }
        return isSelected
    }
}
