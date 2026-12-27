import Foundation
import WebKit

/// Kayıtların ve not eklerinin cihazdaki yeri. iPad'in yedeğine (iCloud ya da bilgisayar) kendiliğinden girer.
enum Depo {
    static let kok = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
    static var kayit: URL { kok.appendingPathComponent("kayit.json") }
    private static var ekler: URL {
        let u = kok.appendingPathComponent("ekler", isDirectory: true)
        try? FileManager.default.createDirectory(at: u, withIntermediateDirectories: true)
        return u
    }
    static func gecerli(_ id: String) -> Bool {
        !id.isEmpty && id.count <= 64 && id.unicodeScalars.allSatisfy { ("a"..."z").contains($0) || ("A"..."Z").contains($0) || ("0"..."9").contains($0) || $0 == "-" || $0 == "_" }
    }
    static func ekYaz(_ id: String, tip: String, _ d: Data) throws {
        guard gecerli(id) else { throw CocoaError(.fileWriteInvalidFileName) }
        try d.write(to: ekler.appendingPathComponent(id), options: .atomic)
        try Data(tip.utf8).write(to: ekler.appendingPathComponent(id + ".tip"), options: .atomic)
    }
    static func ekSil(_ id: String) {
        guard gecerli(id) else { return }
        for s in ["", ".tip"] { try? FileManager.default.removeItem(at: ekler.appendingPathComponent(id + s)) }
    }
    static func ek(_ id: String) -> (Data, String)? {
        guard gecerli(id), let d = try? Data(contentsOf: ekler.appendingPathComponent(id), options: .mappedIfSafe) else { return nil }
        let t = (try? String(contentsOf: ekler.appendingPathComponent(id + ".tip"), encoding: .utf8)) ?? "application/octet-stream"
        return (d, t)
    }
}

/// takip://app/... isteklerini uygulamanın içindeki dosyalardan yanıtlar.
final class Sunucu: NSObject, WKURLSchemeHandler {
    static let sema = "takip"
    static let ana = URL(string: "takip://app/index.html")!
    private let www = Bundle.main.url(forResource: "www", withExtension: nil)
    private static let tur = ["html": "text/html; charset=utf-8", "js": "text/javascript; charset=utf-8", "json": "application/json; charset=utf-8",
                              "css": "text/css; charset=utf-8", "webp": "image/webp", "jpg": "image/jpeg", "png": "image/png", "svg": "image/svg+xml",
                              "ogg": "audio/ogg", "webmanifest": "application/manifest+json"]

    func bul(_ yol: String) -> (Data, String)? {
        if yol == "/__kayit" { return (try? Data(contentsOf: Depo.kayit)).map { ($0, "application/json; charset=utf-8") } }
        if yol.hasPrefix("/_blob/") { return Depo.ek(String(yol.dropFirst(7))) }
        if yol.hasPrefix("/__ses/") { return Sesler.oku(String(yol.dropFirst(7).prefix(6))).map { ($0, "audio/mpeg") } }
        guard let www, !yol.contains("..") else { return nil }
        let u = www.appendingPathComponent(yol == "/" ? "index.html" : String(yol.dropFirst()))
        guard let d = try? Data(contentsOf: u, options: .mappedIfSafe) else { return nil }
        return (d, Self.tur[u.pathExtension.lowercased()] ?? "application/octet-stream")
    }

    /// "bytes=a-b" isteğinin karşılığı; geçersizse nil.
    static func aralik(_ s: String, _ n: Int) -> Range<Int>? {
        guard s.hasPrefix("bytes="), n > 0 else { return nil }
        let p = s.dropFirst(6).split(separator: "-", maxSplits: 1, omittingEmptySubsequences: false).map(String.init)
        guard p.count == 2 else { return nil }
        if let a = Int(p[0]) {
            let b = min(Int(p[1]) ?? n - 1, n - 1)
            return a <= b ? a..<(b + 1) : nil
        }
        if let k = Int(p[1]), k > 0 { return max(0, n - k)..<n }
        return nil
    }

    func webView(_ webView: WKWebView, start urlSchemeTask: any WKURLSchemeTask) {
        guard let u = urlSchemeTask.request.url else { return }
        var kod = 404, h = ["Cache-Control": "no-cache", "X-Content-Type-Options": "nosniff"], govde = Data()
        if u.host == "app", let (d, t) = bul(u.path) {
            h["Content-Type"] = t; h["Accept-Ranges"] = "bytes"
            if let r = urlSchemeTask.request.value(forHTTPHeaderField: "Range") {
                if let a = Self.aralik(r, d.count) {
                    kod = 206; govde = d.subdata(in: a); h["Content-Range"] = "bytes \(a.lowerBound)-\(a.upperBound - 1)/\(d.count)"
                } else { kod = 416; h["Content-Range"] = "bytes */\(d.count)" }
            } else { kod = 200; govde = d }
        }
        h["Content-Length"] = String(govde.count)
        guard let y = HTTPURLResponse(url: u, statusCode: kod, httpVersion: "HTTP/1.1", headerFields: h) else { return }
        urlSchemeTask.didReceive(y)
        urlSchemeTask.didReceive(govde)
        urlSchemeTask.didFinish()
    }
    func webView(_ webView: WKWebView, stop urlSchemeTask: any WKURLSchemeTask) {}
}
