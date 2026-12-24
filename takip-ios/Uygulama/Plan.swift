import Foundation
import CryptoKit

/// Sayfadan gelen istek: her zaman kurulu olanların TAMAMI. Listede olmayan silinir.
struct Istek: Decodable, Equatable {
    var alarmlar: [Alarm_] = []
    var bildirimler: [Bildirim] = []
}

struct Alarm_: Decodable, Equatable {
    var id: String
    /// "07:00"
    var saat: String
    /// 0 = pazar ... 6 = cumartesi (JavaScript getDay). Boşsa bir kez çalar.
    var gunler: [Int] = []
    var ad: String = ""
    /// Bir kez çalacaksa ya da ertelendiyse tam zaman (1970'ten beri milisaniye).
    var zaman: Double?
    var ertele: Int = 10

    enum CodingKeys: String, CodingKey { case id, saat, gunler, ad, zaman, ertele }
    init(id: String, saat: String, gunler: [Int] = [], ad: String = "", zaman: Double? = nil, ertele: Int = 10) {
        self.id = id; self.saat = saat; self.gunler = gunler; self.ad = ad; self.zaman = zaman; self.ertele = ertele
    }
    init(from d: Decoder) throws {
        let k = try d.container(keyedBy: CodingKeys.self)
        id = try k.decode(String.self, forKey: .id)
        saat = try k.decode(String.self, forKey: .saat)
        gunler = try k.decodeIfPresent([Int].self, forKey: .gunler) ?? []
        ad = try k.decodeIfPresent(String.self, forKey: .ad) ?? ""
        zaman = try k.decodeIfPresent(Double.self, forKey: .zaman)
        ertele = try k.decodeIfPresent(Int.self, forKey: .ertele) ?? 10
    }
}

struct Bildirim: Decodable, Equatable {
    var id: String
    var zaman: Double
    var baslik: String
    var metin: String
}

enum Plan {
    /// iOS bir uygulamanın en çok 64 bekleyen bildirimini tutar; en yakın 60'ı kurulur, kalanlar sonraki açılışta.
    static let enCok = 60

    /// Aynı kimlik her zaman aynı UUID'yi verir; böylece aynı alarm iki kez kurulmaz.
    static func uuid(_ kimlik: String) -> UUID {
        let b = Array(SHA256.hash(data: Data(("takip:" + kimlik).utf8)).prefix(16))
        return UUID(uuid: (b[0], b[1], b[2], b[3], b[4], b[5], b[6], b[7], b[8], b[9], b[10], b[11], b[12], b[13], b[14], b[15]))
    }

    static func saat(_ s: String) -> (Int, Int)? {
        let p = s.split(separator: ":").compactMap { Int($0) }
        guard p.count == 2, (0..<24).contains(p[0]), (0..<60).contains(p[1]) else { return nil }
        return (p[0], p[1])
    }

    static func gun(_ g: Int) -> Locale.Weekday? {
        [0: .sunday, 1: .monday, 2: .tuesday, 3: .wednesday, 4: .thursday, 5: .friday, 6: .saturday][g]
    }

    static func siradakiler(_ L: [Bildirim], simdi: Date) -> [Bildirim] {
        Array(L.filter { $0.zaman / 1000 > simdi.timeIntervalSince1970 + 1 }.sorted { $0.zaman < $1.zaman }.prefix(enCok))
    }

    /// Kartı olan hatırlatmanın yedek bildirimi bu kadar sonra gelir.
    static let yedek: TimeInterval = 120
    static func bildirimZamani(_ b: Bildirim, kartVar: Bool) -> Date {
        Date(timeIntervalSince1970: b.zaman / 1000 + (kartVar ? yedek : 0))
    }

    /// Bir kez çalacak alarmın zamanı: verilmişse o, yoksa saatin bir sonraki gelişi.
    static func birKez(_ a: Alarm_, simdi: Date, takvim: Calendar = .current) -> Date? {
        if let z = a.zaman { let d = Date(timeIntervalSince1970: z / 1000); return d > simdi ? d : nil }
        guard let (s, d) = saat(a.saat) else { return nil }
        return takvim.nextDate(after: simdi, matching: DateComponents(hour: s, minute: d, second: 0), matchingPolicy: .nextTime)
    }
}
