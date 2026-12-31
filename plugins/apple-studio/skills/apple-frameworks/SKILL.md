---
name: apple-frameworks
description: Map of Apple's first-party frameworks - what exists, what each is for, and planning-grade guidance (privacy costs, entitlements, availability, pitfalls) for the frameworks most apps use. Use when designing a feature ("does Apple already ship this?"), choosing between a first-party framework and building custom, or assessing what adopting a framework will cost.
---

# Apple frameworks

The catalog answers "what exists", primers answer "should I", and live docs
answer "how".

1. **Find the candidates.** Every feature design starts with "does Apple already
   ship this?" Search `references/framework-catalog.md` for the feature's terms.
   It is one line per framework, generated from Apple's live Technologies index,
   so it includes frameworks newer than model training data. Done when you can
   name each candidate framework, or say that the catalog has none.
2. **Weigh the cost.** Before recommending adoption, read the primer for every
   candidate listed below. Primers carry the privacy, entitlement, availability,
   and review costs, the cheaper alternatives, and the pitfalls. A feature that
   spans two frameworks needs both primers.

   - On-device AI: [Foundation Models](references/primers/foundation-models.md)
   - Siri, Spotlight, Shortcuts, Action button: [App Intents](references/primers/app-intents.md)
   - Home and Lock Screen widgets, complications, controls: [WidgetKit](references/primers/widgetkit.md)
   - Live Activities, Dynamic Island, a live countdown on the Lock Screen: [ActivityKit](references/primers/activitykit.md), with WidgetKit for the views
   - Alerts and push: [UserNotifications](references/primers/usernotifications.md)
   - Feature hints: [TipKit](references/primers/tipkit.md)
   - Work while suspended: [BackgroundTasks](references/primers/backgroundtasks.md)
   - Persistence: [SwiftData](references/primers/swiftdata.md)
   - iCloud sync: [CloudKit](references/primers/cloudkit.md)
   - HTTP: [URLSession](references/primers/networking-urlsession.md)
   - The user's position: [Core Location](references/primers/core-location.md)
   - Maps, places, directions: [MapKit](references/primers/mapkit.md)
   - Photo library and picker: [PhotoKit](references/primers/photokit.md)
   - Charts: [Swift Charts](references/primers/swift-charts.md)
   - Purchases and subscriptions: [StoreKit 2](references/primers/storekit2.md)
   - Logging: [OSLog](references/primers/oslog.md)

   For a candidate with no primer, such as HealthKit or WeatherKit, get the same
   facts from its live docs. Done when you can state each candidate's
   permissions and Info.plist keys, entitlements, minimum OS, and review
   exposure.
3. **Implement from live docs.** These APIs change every year, so treat memory
   of them as stale and fetch the framework's current developer.apple.com pages.
   Keep the `.md` ending that the catalog's links use: it returns the page as
   Markdown, where the bare URL returns a JavaScript shell with no content.

Three areas have their own implementation skill; this one keeps the adoption
judgment:
- Metal → the `apple-metal` skill.
- Foundation Models and App Intents → the `apple-intelligence` skill.
- In a game, the game frameworks (Game Controller, GameKit, PHASE, Core Haptics,
  Background Assets) → the `apple-games` skill.
