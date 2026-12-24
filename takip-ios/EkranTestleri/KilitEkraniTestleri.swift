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
    /// Kilit ekranında o an ne olduğunu günlüğe düşürür: yazılar ve küçük bir ekran görüntüsü.
    private func yaz(_ ad: String) {
        for (i, satir) in telefon.debugDescription.split(separator: "\n").filter({ $0.contains("label:") }).prefix(60).enumerated() { print("EKRANDA \(ad) \(i): \(satir.prefix(220))") }
        let g = XCUIScreen.main.screenshot().image, b = CGSize(width: 330, height: 330 * g.size.height / g.size.width)
        let f = UIGraphicsImageRendererFormat(); f.scale = 1
        guard let d = UIGraphicsImageRenderer(size: b, format: f).image(actions: { _ in g.draw(in: CGRect(origin: .zero, size: b)) }).jpegData(compressionQuality: 0.55) else { return }
        let m = Array(d.base64EncodedString())
        for (n, k) in stride(from: 0, to: m.count, by: 800).enumerated() { print("RESIM \(ad) \(n) \(String(m[k..<min(k + 800, m.count)]))") }
    }
    func testAlarmUygulamaKapaliykenCalar() {
        kur("20 saniye sonra alarm", "Alarm: 1")
        let y = telefon.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS 'Çayı kapat'")).firstMatch
        let geldi = y.waitForExistence(timeout: 45); resim("alarm-caliyor"); yaz("alarm"); XCTAssertTrue(geldi, "alarm ekrana gelmedi")
        let ertele = telefon.buttons.matching(NSPredicate(format: "label CONTAINS '10 dk ertele'")).firstMatch
        XCTAssertTrue(ertele.exists, "ertele dugmesi yok")
        var basis = 0
        while basis < 4, ertele.exists { sleep(2); if ertele.isHittable { ertele.tap(); basis += 1 }; sleep(4) }
        print("EKRANDA geldi ertele icin basis: \(basis)")
        let bekliyor = telefon.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS 'Ertelendi'")).firstMatch
        let oldu = bekliyor.waitForExistence(timeout: 90); resim("ertelendi"); yaz("ertelendi"); XCTAssertTrue(oldu, "erteleme sayaci gorunmedi")
    }
    func testHatirlatmalarAyniKartlaGelir() {
        kur("20 saniye sonra hatırlatmalar", "bildirim: 4")
        func kart(_ ad: String) -> XCUIElement { telefon.staticTexts.matching(NSPredicate(format: "label == %@", ad)).firstMatch }
        let hepsi = ["Kilonu gir", "Öğle vakti", "Annemi ara", "Tansiyon ilacı"]
        sleep(50); yaz("deste")
        let ust = (hepsi + ["Çayı kapat"]).first { kart($0).exists }
        print("EKRANDA geldi en ustte: \(ust ?? "yok")"); XCTAssertNotNil(ust, "kart gelmedi")
        if let ust, !hepsi.allSatisfy({ kart($0).exists }) { kart(ust).tap(); sleep(4) }
        resim("hatirlatmalar"); yaz("hepsi")
        for ad in hepsi { let v = kart(ad).exists; print("EKRANDA geldi \(ad): \(v)"); XCTAssertTrue(v, "\(ad) gorunmuyor") }
        // "Tamam" kartı kaldırır.
        let n = telefon.buttons.matching(NSPredicate(format: "label == 'Tamam'")).count
        telefon.buttons.matching(NSPredicate(format: "label == 'Tamam'")).firstMatch.tap(); sleep(6); yaz("tamam")
        XCTAssertLessThan(telefon.buttons.matching(NSPredicate(format: "label == 'Tamam'")).count, n, "Tamam karti kaldirmadi")
    }
}
