import ActivityKit
import AlarmKit
import AppIntents
import SwiftUI
import UserNotifications

/// Alarmın kilit ekranındaki geri sayımına (erteleme) taşınan bilgi.
nonisolated struct AlarmBilgisi: AlarmMetadata {
    var ad: String
}

/// Not, namaz, ilaç, kilo, sayaç, iş: zamanı gelince kilit ekranına düşen kart.
nonisolated struct HatirlatmaBilgisi: ActivityAttributes {
    struct ContentState: Codable, Hashable {}
    var kimlik: String
    var ad: String
    var alt: String
    var zaman: Date
}

/// Her türün simgesi ve rengi tek yerde. Kimliğin başındaki kısaltma sayfadan gelir ("il:", "nz:", ...).
nonisolated enum Tur: String, CaseIterable {
    case alarm, ilac, namaz, not, kilo, sayac, isler, sure

    static func bul(_ kimlik: String) -> Tur {
        if kimlik.contains("kilo-hatirlat") { return .kilo }
        switch kimlik.split(separator: ":").first.map(String.init) ?? "" {
        case "il", "ie": return .ilac
        case "nz": return .namaz
        case "sy": return .sayac
        case "is": return .isler
        case "tm": return .sure
        default: return .not
        }
    }
    var ad: String {
        switch self {
        case .alarm: "Alarm"
        case .ilac: "İlaç zamanı"
        case .namaz: "Namaz vakti"
        case .not: "Not"
        case .kilo: "Kilo"
        case .sayac: "Sayaç"
        case .isler: "Yapılacak"
        case .sure: "Süre doldu"
        }
    }
    var simge: String {
        switch self {
        case .alarm: "alarm.fill"
        case .ilac: "pills.fill"
        case .namaz: "moon.stars.fill"
        case .not: "note.text"
        case .kilo: "scalemass.fill"
        case .sayac: "hand.tap.fill"
        case .isler: "checkmark"
        case .sure: "timer"
        }
    }
    var renk: Color {
        switch self {
        case .alarm: Color(red: 0.94, green: 0.56, blue: 0.34)
        case .ilac: Color(red: 0.88, green: 0.36, blue: 0.42)
        case .namaz: Color(red: 0.16, green: 0.58, blue: 0.52)
        case .not: Color(red: 0.45, green: 0.40, blue: 0.86)
        case .kilo: Color(red: 0.62, green: 0.46, blue: 0.80)
        case .sayac: Color(red: 0.24, green: 0.50, blue: 0.82)
        case .isler: Color(red: 0.24, green: 0.60, blue: 0.40)
        case .sure: Color(red: 0.80, green: 0.56, blue: 0.20)
        }
    }
}

/// Karttaki "Tamam": kartı kaldırır, yedek bildirimi iptal eder.
struct KartiKapat: LiveActivityIntent {
    static let title: LocalizedStringResource = "Tamam"
    static let isDiscoverable = false
    @Parameter(title: "Kimlik") var kimlik: String
    init() {}
    init(kimlik: String) { self.kimlik = kimlik }
    func perform() async throws -> some IntentResult {
        let m = UNUserNotificationCenter.current()
        m.removePendingNotificationRequests(withIdentifiers: [kimlik])
        m.removeDeliveredNotifications(withIdentifiers: [kimlik])
        for a in Activity<HatirlatmaBilgisi>.activities where a.attributes.kimlik == kimlik { await a.end(nil, dismissalPolicy: .immediate) }
        return .result()
    }
}
