import SwiftUI
import UIKit
import WebKit

/// Uygulamanın sayfası (www/index.html) bu görünümün içinde, takip://app/ adresinden çalışır.
/// Sayfa, kurulu alarmları ve hatırlatmaları `window.webkit.messageHandlers.takip.postMessage(...)` ile buraya yollar.
struct WebEkrani: UIViewRepresentable {
    func makeCoordinator() -> Kopru { Kopru() }

    func makeUIView(context: Context) -> WKWebView {
        let ayar = WKWebViewConfiguration()
        ayar.allowsInlineMediaPlayback = true
        ayar.mediaTypesRequiringUserActionForPlayback = []
        ayar.setURLSchemeHandler(context.coordinator.sunucu, forURLScheme: Sunucu.sema)
        ayar.userContentController.addScriptMessageHandler(context.coordinator, contentWorld: .page, name: "takip")
        let web = WKWebView(frame: .zero, configuration: ayar)
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.scrollView.bounces = false
        web.uiDelegate = context.coordinator
        web.navigationDelegate = context.coordinator
        context.coordinator.web = web
        web.load(URLRequest(url: Sunucu.ana))
        return web
    }
    func updateUIView(_ uiView: WKWebView, context: Context) {}
}

final class Kopru: NSObject, WKScriptMessageHandlerWithReply {
    let sunucu = Sunucu()
    weak var web: WKWebView?

    func userContentController(_ controller: WKUserContentController,
                               didReceive message: WKScriptMessage) async -> (Any?, String?) {
        // Yalnızca uygulamanın kendi sayfası buraya ulaşabilir.
        guard message.frameInfo.isMainFrame, message.frameInfo.request.url?.scheme == Sunucu.sema else {
            return (nil, "izin yok")
        }
        do {
            if let m = message.body as? [String: Any], let tur = m["tur"] as? String { return (try await is_(tur, m), nil) }
            let veri = try JSONSerialization.data(withJSONObject: message.body)
            let istek = try JSONDecoder().decode(Istek.self, from: veri)
            let sonuc = await Kurucu.shared.uygula(istek)
            return (["alarm": sonuc.alarm, "bildirim": sonuc.bildirim, "hata": sonuc.hata], nil)
        } catch {
            return (nil, error.localizedDescription)
        }
    }

    @MainActor private func is_(_ tur: String, _ m: [String: Any]) async throws -> Any? {
        let id = m["id"] as? String ?? ""
        switch tur {
        case "kayit":
            try Data((m["json"] as? String ?? "{}").utf8).write(to: Depo.kayit, options: .atomic)
        case "ek":
            guard let d = Data(base64Encoded: m["veri"] as? String ?? "") else { throw CocoaError(.fileReadCorruptFile) }
            try Depo.ekYaz(id, tip: m["tip"] as? String ?? "application/octet-stream", d)
        case "eksil":
            Depo.ekSil(id)
        case "renk":
            web?.window?.overrideUserInterfaceStyle = (m["koyu"] as? Bool ?? false) ? .dark : .light
        case "ses":
            if let l = m["liste"] as? [String] { Sesler.shared.indir(l) }
            return Sesler.shared.durum()
        case "paylas":
            return await paylas(m)
        default:
            throw CocoaError(.featureUnsupported)
        }
        return true
    }

    /// iPad'in paylaşma penceresi. Kapanınca paylaşıldı mı diye döner.
    @MainActor private func paylas(_ m: [String: Any]) async -> Bool {
        var L: [Any] = []
        let klasor = FileManager.default.temporaryDirectory.appendingPathComponent("paylas", isDirectory: true)
        try? FileManager.default.removeItem(at: klasor)
        try? FileManager.default.createDirectory(at: klasor, withIntermediateDirectories: true)
        for d in m["dosyalar"] as? [[String: String]] ?? [] {
            let ad = (d["ad"] ?? "dosya").replacingOccurrences(of: "/", with: "-")
            let u = klasor.appendingPathComponent(ad)
            if let v = Data(base64Encoded: d["veri"] ?? ""), (try? v.write(to: u)) != nil { L.append(u) }
        }
        if let t = m["metin"] as? String, !t.isEmpty { L.append(t) }
        guard !L.isEmpty, let web, var ust = web.window?.rootViewController else { return false }
        while let y = ust.presentedViewController { ust = y }
        return await withCheckedContinuation { c in
            let p = UIActivityViewController(activityItems: L, applicationActivities: nil)
            var bitti = false
            p.completionWithItemsHandler = { _, tamam, _, _ in if !bitti { bitti = true; c.resume(returning: tamam) } }
            p.popoverPresentationController?.sourceView = web
            p.popoverPresentationController?.sourceRect = CGRect(x: web.bounds.midX, y: web.bounds.midY, width: 1, height: 1)
            p.popoverPresentationController?.permittedArrowDirections = []
            ust.present(p, animated: true)
        }
    }
}

extension Kopru: WKNavigationDelegate, WKUIDelegate {
    @MainActor private func disari(_ u: URL?) {
        guard let u, ["http", "https", "mailto", "tel", "whatsapp", "sms"].contains(u.scheme?.lowercased() ?? "") else { return }
        UIApplication.shared.open(u)
    }
    /// Uygulamanın dışına giden her bağlantı kendi uygulamasında ya da Safari'de açılır.
    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction) async -> WKNavigationActionPolicy {
        let u = navigationAction.request.url
        if u?.scheme == Sunucu.sema || u?.scheme == "about" || u?.scheme == "blob" { return .allow }
        if navigationAction.targetFrame?.isMainFrame ?? true { disari(u); return .cancel }
        return .allow
    }
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                 for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        disari(navigationAction.request.url)
        return nil
    }
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { webView.load(URLRequest(url: Sunucu.ana)) }
    func webView(_ webView: WKWebView, requestMediaCapturePermissionFor origin: WKSecurityOrigin,
                 initiatedByFrame frame: WKFrameInfo, type: WKMediaCaptureType) async -> WKPermissionDecision {
        origin.protocol == Sunucu.sema ? .grant : .deny
    }
    func webView(_ webView: WKWebView, requestDeviceOrientationAndMotionPermissionFor origin: WKSecurityOrigin,
                 initiatedByFrame frame: WKFrameInfo) async -> WKPermissionDecision {
        origin.protocol == Sunucu.sema ? .grant : .deny
    }
}
