import ActivityKit
import AlarmKit
import SwiftUI
import UserNotifications

/// İstenenleri iOS'a kurar. Alarmlar AlarmKit ile kurulur: ekran kapalıyken, sessizde ve Odak açıkken de çalar.
/// Diğer hatırlatmalar yerel bildirimdir: kilit ekranına ve Bildirim Merkezi'ne düşer.
actor Kurucu {
    static let shared = Kurucu()
    struct Sonuc { var alarm = 0; var bildirim = 0; var hata: [String] = [] }

    func uygula(_ istek: Istek) async -> Sonuc {
        var s = Sonuc()
        await alarmlariKur(istek.alarmlar, &s)
        await bildirimleriKur(istek.bildirimler, &s)
        return s
    }

    // MARK: alarm

    private func alarmlariKur(_ liste: [Alarm_], _ s: inout Sonuc) async {
        let y = AlarmManager.shared
        // Çalmakta ya da ertelenmiş olana dokunma, gerisini baştan kur.
        var kalan = Set<UUID>()
        for a in (try? y.alarms) ?? [] {
            if a.state == .scheduled { try? y.cancel(id: a.id) } else { kalan.insert(a.id) }
        }
        guard !liste.isEmpty else { return }
        do {
            if y.authorizationState == .notDetermined { _ = try await y.requestAuthorization() }
        } catch { s.hata.append("alarm izni: \(error.localizedDescription)") }
        guard y.authorizationState == .authorized else { s.hata.append("Alarm izni verilmedi"); return }

        for a in liste {
            let id = Plan.uuid(a.id)
            if kalan.contains(id) { s.alarm += 1; continue }
            guard let zaman = zamanlama(a) else { s.hata.append("saat geçersiz: \(a.saat)"); continue }
            do {
                _ = try await y.schedule(id: id, configuration: ayar(a, zaman))
                s.alarm += 1
            } catch { s.hata.append("\(a.saat): \(error)") }
        }
    }

    private func zamanlama(_ a: Alarm_) -> Alarm.Schedule? {
        let gunler = a.gunler.compactMap(Plan.gun)
        if a.zaman == nil, !gunler.isEmpty, let (h, m) = Plan.saat(a.saat) {
            return .relative(.init(time: .init(hour: h, minute: m), repeats: .weekly(gunler)))
        }
        return Plan.birKez(a, simdi: .now).map { .fixed($0) }
    }

    private func ayar(_ a: Alarm_, _ zaman: Alarm.Schedule) -> AlarmManager.AlarmConfiguration<AlarmBilgisi> {
        let ad = a.ad.isEmpty ? "Alarm" : a.ad
        let ertele = AlarmButton(text: "\(a.ertele) dk ertele", textColor: .white, systemImageName: "zzz")
        let kapat = AlarmButton(text: "Kapat", textColor: .white, systemImageName: "xmark")
        let calan = AlarmPresentation.Alert(title: "\(ad)", stopButton: kapat, secondaryButton: ertele, secondaryButtonBehavior: .countdown)
        let bekleyen = AlarmPresentation.Countdown(title: "\(ad)")
        let nitelik = AlarmAttributes(presentation: AlarmPresentation(alert: calan, countdown: bekleyen),
                                      metadata: AlarmBilgisi(ad: ad),
                                      tintColor: Color(red: 0.33, green: 0.30, blue: 0.71))
        return .init(countdownDuration: .init(preAlert: nil, postAlert: TimeInterval(a.ertele * 60)),
                     schedule: zaman, attributes: nitelik, sound: .default)
    }

    // MARK: bildirim

    private func bildirimleriKur(_ liste: [Bildirim], _ s: inout Sonuc) async {
        let m = UNUserNotificationCenter.current()
        m.removeAllPendingNotificationRequests()
        await Kartlar.kaldir()
        let L = Plan.siradakiler(liste, simdi: .now)
        guard !L.isEmpty else { return }
        guard (try? await m.requestAuthorization(options: [.alert, .sound, .badge])) == true else {
            s.hata.append("Bildirim izni verilmedi"); return
        }
        let kart = await Kartlar.kur(L)
        // iOS kabul ettiği kartı bazen hiç göstermiyor (benzetimde görüldü). Bu yüzden kartı olanın da bildirimi kurulur:
        // kartta "Tamam"a basılmazsa kısa süre sonra gelir, basılırsa iptal olur.
        for b in L {
            let i = UNMutableNotificationContent()
            i.title = b.baslik; i.body = b.metin.isEmpty ? Tur.bul(b.id).ad : b.metin; i.sound = .default
            i.threadIdentifier = "takip"
            let t = Calendar.current.dateComponents([.year, .month, .day, .hour, .minute, .second], from: Plan.bildirimZamani(b, kartVar: kart.contains(b.id)))
            do {
                try await m.add(UNNotificationRequest(identifier: b.id, content: i, trigger: UNCalendarNotificationTrigger(dateMatching: t, repeats: false)))
                s.bildirim += 1
            } catch { s.hata.append("\(b.baslik): \(error.localizedDescription)") }
        }
    }
}

/// En yakın hatırlatmalar kilit ekranına alarmla aynı kart olarak kurulur (iOS zamanı gelince kendisi açar).
/// Kart hiç görünmese de hatırlatma kaybolmaz: arkasından aynı simgeyle bildirim gelir.
enum Kartlar {
    static let enCok = 6

    static func kaldir() async {
        for a in Activity<HatirlatmaBilgisi>.activities { await a.end(nil, dismissalPolicy: .immediate) }
    }
    static func kur(_ L: [Bildirim]) async -> Set<String> {
        guard ActivityAuthorizationInfo().areActivitiesEnabled else { print("KART kapali"); return [] }
        var r = Set<String>()
        for (sira, b) in L.prefix(enCok).enumerated() {
            let t = Date(timeIntervalSince1970: b.zaman / 1000)
            let bilgi = HatirlatmaBilgisi(kimlik: b.id, ad: b.baslik, alt: b.metin, zaman: t)
            do {
                _ = try Activity.request(attributes: bilgi,
                                         content: .init(state: .init(), staleDate: nil, relevanceScore: Double(1000 + sira)),
                                         pushType: nil, style: .standard,
                                         alertConfiguration: AlertConfiguration(title: "\(b.baslik)", body: "\(b.metin)", sound: .default),
                                         start: t)
                r.insert(b.id)
            } catch { print("KART olmadi \(b.id): \(error)"); break }
        }
        return r
    }
}
