import AVFoundation
import SwiftUI
import UserNotifications

@main
struct TakipApp: App {
    @UIApplicationDelegateAdaptor(Temsilci.self) var temsilci
    var body: some Scene {
        WindowGroup { WebEkrani().ignoresSafeArea() }
    }
}

/// Uygulama açıkken hatırlatmayı sayfanın kendi penceresi gösterir; bildirim yalnızca listeye düşer.
final class Temsilci: NSObject, UIApplicationDelegate, UNUserNotificationCenterDelegate {
    func application(_ application: UIApplication,
                     didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
        UNUserNotificationCenter.current().delegate = self
        // Radyo ekran kapalıyken de sürsün.
        try? AVAudioSession.sharedInstance().setCategory(.playback)
        return true
    }
    func userNotificationCenter(_ center: UNUserNotificationCenter,
                                willPresent notification: UNNotification) async -> UNNotificationPresentationOptions {
        [.list]
    }
}
