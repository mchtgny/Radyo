import SwiftUI

@main
struct TakipApp: App {
    @UIApplicationDelegateAdaptor(Temsilci.self) var temsilci
    var body: some Scene {
        WindowGroup { WebEkrani().ignoresSafeArea() }
    }
}

/// Uygulama açıkken gelen bildirim de yukarıdan görünsün.
final class Temsilci: NSObject, UIApplicationDelegate, UNUserNotificationCenterDelegate {
    func application(_ application: UIApplication,
                     didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
        UNUserNotificationCenter.current().delegate = self
        return true
    }
    func userNotificationCenter(_ center: UNUserNotificationCenter,
                                willPresent notification: UNNotification) async -> UNNotificationPresentationOptions {
        [.banner, .list, .sound]
    }
}
