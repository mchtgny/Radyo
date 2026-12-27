import XCTest
@testable import Takip

final class PlanTestleri: XCTestCase {
    private var istanbul: Calendar { var c = Calendar(identifier: .gregorian); c.timeZone = TimeZone(identifier: "Europe/Istanbul")!; return c }
    private func gun(_ g: Int, _ s: Int, _ d: Int) -> Date { istanbul.date(from: DateComponents(year: 2026, month: 12, day: g, hour: s, minute: d))! }

    func testSayfaninYolladigiOkunur() throws {
        let j = #"{"alarmlar":[{"id":"a1","saat":"07:00","gunler":[1,2,3,4,5],"ad":"İşe kalk"},{"id":"a2-ertele","saat":"08:10","ad":"","zaman":1798088400000}],"bildirimler":[{"id":"n1","zaman":1798088400000,"baslik":"İlaç","metin":"1 tane"}]}"#
        let i = try JSONDecoder().decode(Istek.self, from: Data(j.utf8))
        XCTAssertEqual(i.alarmlar[0].gunler, [1, 2, 3, 4, 5]); XCTAssertEqual(i.alarmlar[0].ertele, 10)
        XCTAssertEqual(i.alarmlar[1].zaman, 1798088400000); XCTAssertEqual(i.bildirimler[0].baslik, "İlaç")
    }
    func testKimlikHepAyni() {
        XCTAssertEqual(Plan.uuid("a1"), Plan.uuid("a1")); XCTAssertNotEqual(Plan.uuid("a1"), Plan.uuid("a2"))
    }
    func testGecmisSaatYarinaKurulur() {
        let a = Alarm_(id: "x", saat: "07:00")
        XCTAssertEqual(Plan.birKez(a, simdi: gun(24, 1, 0), takvim: istanbul), gun(24, 7, 0))
        XCTAssertEqual(Plan.birKez(a, simdi: gun(24, 7, 0), takvim: istanbul), gun(25, 7, 0))
    }
    func testGecmisTamZamanKurulmaz() {
        XCTAssertNil(Plan.birKez(Alarm_(id: "x", saat: "07:00", zaman: 1000), simdi: .now))
    }
    func testBozukSaatVeGun() {
        XCTAssertNil(Plan.saat("25:00")); XCTAssertNil(Plan.saat("7")); XCTAssertEqual(Plan.gun(0), .sunday); XCTAssertEqual(Plan.gun(6), .saturday); XCTAssertNil(Plan.gun(7))
    }
    func testEnYakinAltmisBildirim() {
        let s = Date(timeIntervalSince1970: 1_000_000)
        let L = (0..<100).map { Bildirim(id: "\($0)", zaman: (1_000_000 + Double(100 - $0) * 60) * 1000, baslik: "b", metin: "") } + [Bildirim(id: "eski", zaman: 5, baslik: "", metin: "")]
        let r = Plan.siradakiler(L, simdi: s)
        XCTAssertEqual(r.count, 60); XCTAssertEqual(r.first?.id, "99"); XCTAssertFalse(r.contains { $0.id == "eski" })
    }
    func testHerTurunSimgesi() {
        XCTAssertEqual(Tur.bul("il:a:2026-12-24:09:00"), .ilac); XCTAssertEqual(Tur.bul("ie:a:09:00"), .ilac); XCTAssertEqual(Tur.bul("nz:2026-12-24:1"), .namaz)
        XCTAssertEqual(Tur.bul("not:kilo-hatirlat:2026-12-24:08:00"), .kilo); XCTAssertEqual(Tur.bul("er:n1"), .not); XCTAssertEqual(Tur.bul("sy:1"), .sayac); XCTAssertEqual(Tur.bul("is:1"), .isler); XCTAssertEqual(Tur.bul("tm"), .sure)
        for t in Tur.allCases { XCTAssertNotNil(UIImage(systemName: t.simge), t.simge) }
    }
    func testYedekBildirim() {
        let b = Bildirim(id: "il:1", zaman: 1_000_000, baslik: "b", metin: "")
        XCTAssertEqual(Plan.bildirimZamani(b, kartVar: false).timeIntervalSince1970, 1000)
        XCTAssertEqual(Plan.bildirimZamani(b, kartVar: true).timeIntervalSince1970, 1120)
    }
    func testAralik() {
        XCTAssertEqual(Sunucu.aralik("bytes=0-3", 7), 0..<4); XCTAssertEqual(Sunucu.aralik("bytes=5-", 7), 5..<7)
        XCTAssertEqual(Sunucu.aralik("bytes=-2", 7), 5..<7); XCTAssertNil(Sunucu.aralik("bytes=9-", 7)); XCTAssertNil(Sunucu.aralik("x", 7))
        XCTAssertFalse(Depo.gecerli("../a")); XCTAssertTrue(Depo.gecerli("dmy_1-a"))
    }
}
