import Foundation
import UIKit

/// Kur'an sesleri: ayet ayet bir kez iner, iPad'de kalır, sonra internetsiz çalar.
/// İnternetten yeniden inebildiği için iPad'in yedeğine girmez.
@MainActor final class Sesler {
    static let shared = Sesler()
    nonisolated static let kaynak = "https://everyayah.com/data/Ghamadi_40kbps/"
    nonisolated static let klasor: URL = {
        var u = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("ses", isDirectory: true)
        try? FileManager.default.createDirectory(at: u, withIntermediateDirectories: true)
        var d = URLResourceValues(); d.isExcludedFromBackup = true
        try? u.setResourceValues(d)
        return u
    }()
    /// "002255" gibi altı rakam: sûre ve ayet.
    nonisolated static func gecerli(_ s: String) -> Bool { s.utf8.count == 6 && s.utf8.allSatisfy { (48...57).contains($0) } }
    nonisolated static func dosya(_ s: String) -> URL { klasor.appendingPathComponent(s + ".mp3") }
    nonisolated static func oku(_ s: String) -> Data? { gecerli(s) ? try? Data(contentsOf: dosya(s), options: .mappedIfSafe) : nil }
    nonisolated static func mp3(_ d: Data) -> Bool {
        guard d.count > 1000 else { return false }
        let b = [UInt8](d.prefix(3))
        return b == [0x49, 0x44, 0x33] || (b[0] == 0xFF && b[1] & 0xE0 == 0xE0)
    }

    private var toplam = 0, inen = 0, hata = ""
    private var is_: Task<Void, Never>?

    func durum() -> [String: Any] { ["inen": inen, "toplam": toplam, "suruyor": is_ != nil, "hata": hata] }

    func indir(_ liste: [String]) {
        guard is_ == nil else { return }
        let L = liste.filter(Self.gecerli)
        let var_ = Set((try? FileManager.default.contentsOfDirectory(atPath: Self.klasor.path)) ?? [])
        let eksik = L.filter { !var_.contains($0 + ".mp3") }
        toplam = L.count; inen = L.count - eksik.count; hata = ""
        guard !eksik.isEmpty else { return }
        let a = URLSessionConfiguration.default
        a.allowsExpensiveNetworkAccess = false
        a.httpMaximumConnectionsPerHost = 6; a.timeoutIntervalForRequest = 30; a.urlCache = nil
        let oturum = URLSession(configuration: a)
        UIApplication.shared.isIdleTimerDisabled = true
        is_ = Task {
            var ustUste = 0, i = 0
            await withTaskGroup(of: Bool.self) { g in
                for _ in 0..<min(6, eksik.count) { let s = eksik[i]; i += 1; g.addTask { await Self.birini(s, oturum) } }
                while let oldu = await g.next() {
                    if oldu { inen += 1; ustUste = 0 } else { ustUste += 1 }
                    if ustUste >= 12 { hata = "baglanti"; g.cancelAll(); break }
                    if i < eksik.count { let s = eksik[i]; i += 1; g.addTask { await Self.birini(s, oturum) } }
                }
            }
            if inen < toplam, hata.isEmpty { hata = "eksik" }
            oturum.finishTasksAndInvalidate()
            UIApplication.shared.isIdleTimerDisabled = false
            is_ = nil
        }
    }

    nonisolated private static func birini(_ s: String, _ o: URLSession) async -> Bool {
        for d in 0..<3 {
            if Task.isCancelled { return false }
            if d > 0 { try? await Task.sleep(for: .seconds(d * 2)) }
            guard let u = URL(string: kaynak + s + ".mp3"), let (v, y) = try? await o.data(from: u),
                  (y as? HTTPURLResponse)?.statusCode == 200, mp3(v) else { continue }
            if (try? v.write(to: dosya(s), options: .atomic)) != nil { return true }
        }
        return false
    }
}
