import SwiftUI
import WebKit

/// Uygulamanın sayfası (www/index.html) bu görünümün içinde çalışır.
/// Sayfa, kurulu alarmları ve hatırlatmaları `window.webkit.messageHandlers.takip.postMessage(...)` ile buraya yollar.
struct WebEkrani: UIViewRepresentable {
    func makeCoordinator() -> Kopru { Kopru() }

    func makeUIView(context: Context) -> WKWebView {
        let ayar = WKWebViewConfiguration()
        ayar.allowsInlineMediaPlayback = true
        ayar.mediaTypesRequiringUserActionForPlayback = []
        ayar.userContentController.addScriptMessageHandler(context.coordinator, contentWorld: .page, name: "takip")
        let web = WKWebView(frame: .zero, configuration: ayar)
        web.scrollView.contentInsetAdjustmentBehavior = .never
        if let klasor = Bundle.main.url(forResource: "www", withExtension: nil) {
            web.loadFileURL(klasor.appendingPathComponent("index.html"), allowingReadAccessTo: klasor)
        }
        return web
    }
    func updateUIView(_ uiView: WKWebView, context: Context) {}
}

final class Kopru: NSObject, WKScriptMessageHandlerWithReply {
    func userContentController(_ controller: WKUserContentController,
                               didReceive message: WKScriptMessage) async -> (Any?, String?) {
        // Yalnızca uygulamanın kendi sayfası alarm kurabilir.
        guard message.frameInfo.isMainFrame, message.frameInfo.request.url?.isFileURL == true else {
            return (nil, "izin yok")
        }
        do {
            let veri = try JSONSerialization.data(withJSONObject: message.body)
            let istek = try JSONDecoder().decode(Istek.self, from: veri)
            let sonuc = await Kurucu.shared.uygula(istek)
            return (["alarm": sonuc.alarm, "bildirim": sonuc.bildirim, "hata": sonuc.hata], nil)
        } catch {
            return (nil, error.localizedDescription)
        }
    }
}
