import ActivityKit
import AlarmKit
import SwiftUI
import WidgetKit

@main
struct TakipParcalari: WidgetBundle {
    var body: some Widget { ErtelemeSayaci() }
}

/// Alarm ertelenince kilit ekranında ve Dynamic Island'da kalan süre.
struct ErtelemeSayaci: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: AlarmAttributes<AlarmBilgisi>.self) { c in
            HStack(spacing: 14) {
                Image(systemName: "alarm.fill").font(.title2).foregroundStyle(.orange)
                VStack(alignment: .leading, spacing: 2) {
                    Text(c.attributes.metadata?.ad ?? "Alarm").font(.headline)
                    Text("Ertelendi").font(.subheadline).foregroundStyle(.secondary)
                }
                Spacer()
                kalan(c.state).font(.title.bold()).monospacedDigit()
            }.padding()
        } dynamicIsland: { c in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) { Image(systemName: "alarm.fill").foregroundStyle(.orange) }
                DynamicIslandExpandedRegion(.center) { Text(c.attributes.metadata?.ad ?? "Alarm") }
                DynamicIslandExpandedRegion(.trailing) { kalan(c.state).monospacedDigit() }
            } compactLeading: { Image(systemName: "alarm.fill").foregroundStyle(.orange)
            } compactTrailing: { kalan(c.state).monospacedDigit().frame(maxWidth: 52)
            } minimal: { Image(systemName: "alarm.fill").foregroundStyle(.orange) }
        }
    }

    @ViewBuilder private func kalan(_ d: AlarmPresentationState) -> some View {
        if case .countdown(let g) = d.mode, g.fireDate > .now {
            Text(timerInterval: Date.now...g.fireDate, countsDown: true)
        } else { Text("") }
    }
}
