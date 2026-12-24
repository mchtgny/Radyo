import ActivityKit
import AlarmKit
import AppIntents
import SwiftUI
import WidgetKit

@main
struct TakipParcalari: WidgetBundle {
    var body: some Widget { ErtelemeSayaci(); HatirlatmaKarti() }
}

private let zemin = Color(red: 0.10, green: 0.10, blue: 0.24)

/// Renkli kare içinde beyaz simge.
struct Simge: View {
    var tur: Tur
    var boy: CGFloat = 46
    var body: some View {
        Image(systemName: tur.simge).font(.system(size: boy * 0.48, weight: .semibold)).foregroundStyle(.white)
            .frame(width: boy, height: boy).background(tur.renk.gradient, in: .rect(cornerRadius: boy * 0.28))
    }
}

/// Kilit ekranındaki tek kart düzeni: alarm da hatırlatmalar da bunu kullanır.
struct Kart<Sag: View>: View {
    var tur: Tur
    var ad: String
    var alt: String
    @ViewBuilder var sag: Sag
    var body: some View {
        HStack(spacing: 13) {
            Simge(tur: tur)
            VStack(alignment: .leading, spacing: 2) {
                Text(ad).font(.headline).foregroundStyle(.white).lineLimit(1)
                Text(alt).font(.subheadline).foregroundStyle(.white.opacity(0.74)).lineLimit(1)
            }
            Spacer(minLength: 8)
            sag
        }
        .padding(.horizontal, 16).frame(height: 78)
    }
}

/// Alarm ertelenince kilit ekranında ve Dynamic Island'da kalan süre.
struct ErtelemeSayaci: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: AlarmAttributes<AlarmBilgisi>.self) { c in
            Kart(tur: .alarm, ad: c.attributes.metadata?.ad ?? "Alarm", alt: "Ertelendi") {
                kalan(c.state).font(.title2.bold()).monospacedDigit().foregroundStyle(.white)
                    .multilineTextAlignment(.trailing).frame(width: 92, alignment: .trailing)
            }
            .activityBackgroundTint(zemin).activitySystemActionForegroundColor(.white)
        } dynamicIsland: { c in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) { Simge(tur: .alarm, boy: 38) }
                DynamicIslandExpandedRegion(.center) { Text(c.attributes.metadata?.ad ?? "Alarm").font(.headline).lineLimit(1) }
                DynamicIslandExpandedRegion(.trailing) { kalan(c.state).monospacedDigit().frame(maxWidth: 60) }
            } compactLeading: { Image(systemName: Tur.alarm.simge).foregroundStyle(Tur.alarm.renk)
            } compactTrailing: { kalan(c.state).monospacedDigit().frame(maxWidth: 52)
            } minimal: { Image(systemName: Tur.alarm.simge).foregroundStyle(Tur.alarm.renk) }
        }
    }

    @ViewBuilder private func kalan(_ d: AlarmPresentationState) -> some View {
        if case .countdown(let g) = d.mode, g.fireDate > .now {
            Text(timerInterval: Date.now...g.fireDate, countsDown: true)
        } else { Text("") }
    }
}

struct HatirlatmaKarti: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: HatirlatmaBilgisi.self) { c in
            let t = Tur.bul(c.attributes.kimlik)
            Kart(tur: t, ad: c.attributes.ad, alt: c.attributes.alt.isEmpty ? t.ad : c.attributes.alt) {
                Button(intent: KartiKapat(kimlik: c.attributes.kimlik)) {
                    Text("Tamam").font(.subheadline.bold()).foregroundStyle(.white)
                        .padding(.horizontal, 15).frame(height: 38).background(.white.opacity(0.16), in: .capsule)
                }.buttonStyle(.plain)
            }
            .activityBackgroundTint(zemin).activitySystemActionForegroundColor(.white)
        } dynamicIsland: { c in
            let t = Tur.bul(c.attributes.kimlik)
            return DynamicIsland {
                DynamicIslandExpandedRegion(.leading) { Simge(tur: t, boy: 38) }
                DynamicIslandExpandedRegion(.center) {
                    VStack(spacing: 1) {
                        Text(c.attributes.ad).font(.headline).lineLimit(1)
                        Text(c.attributes.alt).font(.caption).foregroundStyle(.secondary).lineLimit(1)
                    }
                }
                DynamicIslandExpandedRegion(.trailing) { Text(c.attributes.zaman, style: .time).font(.subheadline).monospacedDigit() }
            } compactLeading: { Image(systemName: t.simge).foregroundStyle(t.renk)
            } compactTrailing: { Text(c.attributes.zaman, style: .time).font(.caption).monospacedDigit()
            } minimal: { Image(systemName: t.simge).foregroundStyle(t.renk) }
        }
    }
}
