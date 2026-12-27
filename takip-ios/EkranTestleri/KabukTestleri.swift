import XCTest

final class KabukTestleri: XCTestCase {
    @MainActor func testKabuk() {
        let u = XCUIApplication(); u.launch()
        let m = u.webViews.staticTexts.matching(NSPredicate(format: "label BEGINSWITH 'KABUK'")).firstMatch
        XCTAssertTrue(m.waitForExistence(timeout: 60))
        print("KABUKSONUC \(m.label)")
        XCTAssertFalse(m.label.contains("HATA"), m.label)
        let r = XCTAttachment(screenshot: XCUIScreen.main.screenshot()); r.lifetime = .keepAlways; add(r)
    }
}
