import XCTest

/// Uygulama arka plandayken alarmın ve bildirimin gerçekten geldiğini benzetimde dener.
final class KilitEkraniTestleri: XCTestCase {
    private let telefon = XCUIApplication(bundleIdentifier: "com.apple.springboard")

    private func izinVer() {
        for _ in 0..<2 {
            for ad in ["Allow", "İzin Ver"] {
                let b = telefon.alerts.buttons[ad].firstMatch
                if b.waitForExistence(timeout: 4) { b.tap(); return }
            }
        }
    }
    private func resim(_ ad: String) {
        let e = XCTAttachment(screenshot: XCUIScreen.main.screenshot()); e.name = ad; e.lifetime = .keepAlways; add(e)
    }
    private func kur(_ dugme: String, _ beklenen: String) {
        let app = XCUIApplication(); app.launch()
        let b = app.webViews.buttons[dugme].firstMatch
        XCTAssertTrue(b.waitForExistence(timeout: 30)); b.tap(); izinVer()
        let t = app.webViews.staticTexts.containing(NSPredicate(format: "label CONTAINS %@", beklenen)).firstMatch
        let oldu = t.waitForExistence(timeout: 15); resim("kuruldu"); XCTAssertTrue(oldu, "kurulum mesaji gelmedi: \(app.webViews.staticTexts.allElementsBoundByIndex.map(\.label))")
        XCUIDevice.shared.press(.home)
        // Ekranı kapat: kilit düğmesine bas.
        XCUIDevice.shared.perform(NSSelectorFromString("pressLockButton"))
    }
    /// Kilit ekranında o an ne yazdığını günlüğe düşürür.
    private func yaz(_ ad: String) {
        let L = telefon.descendants(matching: .any).allElementsBoundByIndex.prefix(400).filter { $0.exists }.map(\.label).filter { !$0.isEmpty }
        print("EKRANDA \(ad): \(Array(NSOrderedSet(array: L)).prefix(40))")
    }
    func testAlarmUygulamaKapaliykenCalar() {
        kur("20 saniye sonra alarm", "Alarm: 1")
        let y = telefon.descendants(matching: .any).containing(NSPredicate(format: "label CONTAINS 'Çayı kapat'")).firstMatch
        let geldi = y.waitForExistence(timeout: 45); resim("alarm-caliyor"); yaz("alarm"); XCTAssertTrue(geldi, "alarm ekrana gelmedi")
        let ertele = telefon.descendants(matching: .any).containing(NSPredicate(format: "label CONTAINS '10 dk ertele'")).firstMatch
        XCTAssertTrue(ertele.exists, "ertele dugmesi yok"); ertele.tap()
        let bekliyor = telefon.descendants(matching: .any).containing(NSPredicate(format: "label CONTAINS 'Ertelendi'")).firstMatch
        let oldu = bekliyor.waitForExistence(timeout: 15); resim("ertelendi"); yaz("ertelendi"); XCTAssertTrue(oldu, "erteleme sayaci gorunmedi")
    }
    func testBildirimUygulamaKapaliykenGelir() {
        kur("20 saniye sonra bildirim", "bildirim: 1")
        let y = telefon.descendants(matching: .any).containing(NSPredicate(format: "label CONTAINS[c] 'Tansiyon ilacı'")).firstMatch
        let geldi = y.waitForExistence(timeout: 45); resim("bildirim-geldi"); yaz("bildirim"); XCTAssertTrue(geldi, "bildirim ekrana gelmedi")
    }
}
