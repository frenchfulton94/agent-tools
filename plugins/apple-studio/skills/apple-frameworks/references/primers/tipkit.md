> verified: 2026-08 against https://developer.apple.com/documentation/tipkit.md, https://developer.apple.com/tutorials/data/documentation/tipkit.json, https://developer.apple.com/tutorials/data/documentation/tipkit/highlightingappfeatureswithtipkit.json, https://developer.apple.com/tutorials/data/documentation/tipkit/tips/configurationoption/datastorelocation(_:).json, https://developer.apple.com/tutorials/data/documentation/tipkit/tips/rule.json, https://developer.apple.com/tutorials/data/documentation/tipkit/tips/configurationoption/cloudkitcontainer(_:).json
> sources: live docs

# TipKit

## What it is / when to reach for it

TipKit is Apple's framework for surfacing short, contextual callouts that "teach people about a new feature in your app, or show them ways to
accomplish a task faster." It is explicitly scoped: the docs frame tips as pointing out nonobvious features a user hasn't discovered on their own —
not as an onboarding walkthrough mechanism and not as a promotional/advertising surface. That scoping is the first adoption decision: if what you
actually need is a multi-step guided tour (sequential coach-marks that walk a first-run user through the whole UI) or in-app marketing banners,
TipKit's own design intent argues against forcing it into that role, even though `TipGroup` can sequence a small set of related tips.

Compare against the realistic alternative — a custom overlay/coach-mark view you build and own. A custom system wins when you need: strict
sequencing through many steps, custom animation/anchoring beyond popover/inline, or tip logic that must run identically on OS versions below the
17.0/14.0/1.0/10.0 floors below. TipKit wins when the underlying feature-discovery problem is small (a handful of independent, rules-gated call-outs)
and you want the eligibility/frequency/persistence bookkeeping — donation counting, max-display-count, "don't show again after dismissal" — handled
by a system framework instead of hand-rolled `UserDefaults` flags. In practice, most apps end up wanting exactly the kind of thing TipKit is built
for: sparse, rule-gated, dismissible hints tied to app state or user actions, not a full onboarding flow.

## Architecture integration

A tip is a plain value type conforming to `Tip` (SwiftUI-first, with UIKit and AppKit counterparts: `TipUIView`/`TipUIPopoverViewController` and
`TipNSView`/`TipNSPopover`). Content (`title`, `message`, `image`, `actions`) is separated from eligibility (`rules`) and frequency (`options`) — that
separation is what makes tips something you can define near the feature they describe (a view file, a feature module) rather than centralizing all tip
text in one giant registry. `Tips.configure()` must be called exactly once per app session — the docs' worked example calls it from the app's `init()`
— before any `TipView`/`popoverTip` renders; this is app-launch-boundary wiring, similar in spirit to other once-per-process framework setup calls,
not something safe to defer into a lazily-constructed view.

Eligibility is driven by two building blocks, both declared as static members on the tip type: `@Parameter` (tracks app/domain state — e.g. "is the
user logged in" — via a property wrapper) and `Event` (tracks repeatable user actions via `sendDonation()` calls you place at the interaction site).
Both are referenced from `rules` through the `#Rule` macro, and multiple rules on one tip **AND together** — a tip needs every rule to pass, not just
one. Model an OR inside a single parameter's or event's rule closure. If a tip declares no rules at all, it is eligible to display until dismissed or
until it exceeds its display-frequency threshold — a useful default for trivial always-relevant tips, but easy to trip over accidentally (a tip you
meant to gate ships ungated because the `rules` array was left empty during a refactor).

For testability: `Tips.showAllTipsForTesting()`, `showTipsForTesting(_:)`, `hideAllTipsForTesting()`, `hideTipsForTesting(_:)`, and
`resetDatastore()` are documented, purpose-built for UI tests and local iteration — use them rather than manufacturing fake app state to satisfy
rules in a test target. Because `@Parameter`/`Event` types must be `Codable` and `Sendable`, the underlying app-state model driving a tip's rules is
naturally decoupled from view code, which keeps rule logic unit-testable independent of SwiftUI.

Datastore configuration matters architecturally the moment more than one target needs to see the same tip state: `Tips.configure([...])` accepts a
`datastoreLocation` option, and `.groupContainer(identifier:)` is the documented way to put the datastore in an App Group container — called out by
the docs specifically as "useful for shared extensions." A `cloudKitContainer` option exists separately to sync the datastore across a user's
devices via CloudKit; the docs recommend using a **separate** CloudKit container for tips (not reusing your app's main container) to avoid record
collisions.

## Privacy, entitlements, review

- The TipKit docs name no tip-specific Info.plist keys and no TipKit-specific App Review policy.
- **CloudKit sync of the tip datastore** (opt-in via `.cloudKitContainer(_:)`) requires two entitlements/capabilities per the docs: the **iCloud**
  capability (to specify a CloudKit container) and the **Background Modes** capability (so the app can receive remote notifications describing
  server-side changes). If you don't call `.cloudKitContainer(_:)`, the docs state the datastore does not sync with CloudKit by default — no
  entitlement is needed for local-only tip state.
- **App Group** usage (`.groupContainer(identifier:)`) needs the App Groups entitlement on every participating target. The TipKit docs do not spell
  that out, so verify the setup against the live App Groups docs.

## Availability

Per the framework overview page: iOS 17.0+, iPadOS 17.0+, Mac Catalyst 17.0+, macOS 14.0+, tvOS 16.0+, visionOS 1.0+, watchOS 10.0+. Note tvOS's
floor (16.0+) predates the rest of the family (17.0/14.0) — and tvOS also has a materially different default datastore mechanism (see below), so
don't assume tvOS behavior mirrors iOS/macOS just because the framework is nominally available there. Verify individual API availability (e.g. newer
`ConfigurationOption` cases) against the live per-symbol doc page before relying on it, rather than assuming everything in the framework shares the
framework-level floor.

## Classic pitfalls

- **Assuming a dismissed tip can reappear.** Per the docs: "A tip dismissed by the user won't appear again until its datastore is reset." Treating
  dismissal as "hidden until conditions change again" (rather than "gone until `resetDatastore()`") leads to bug reports like "the tip never comes
  back even though the user re-entered the flow" — that's correct, documented behavior, not a bug.
- **Multi-target/extension apps not sharing the datastore.** By default TipKit's datastore is per-target local storage; a widget, share extension, or
  watch companion that needs to see the same tip eligibility/dismissal state as the main app must be explicitly pointed at a shared App Group
  container via `.datastoreLocation(.groupContainer(identifier:))` — and every target involved needs the datastore configured with the *same*
  identifier and needs the App Groups entitlement.
- **tvOS datastore assumptions.** tvOS is documented as using `URL.cachesDirectory` plus `UserDefaults` by default (unlike the Application Support
  directory used elsewhere) — code or expectations ported from iOS about persistence durability/location can be wrong on tvOS specifically.

## Current docs

- https://developer.apple.com/documentation/tipkit.md
- https://developer.apple.com/documentation/tipkit/highlightingappfeatureswithtipkit.md
- https://developer.apple.com/documentation/tipkit/tip.md
- https://developer.apple.com/documentation/tipkit/tipgroup.md
- https://developer.apple.com/documentation/tipkit/tips/configure(_:).md
- https://developer.apple.com/documentation/tipkit/tips/configurationoption/datastorelocation(_:).md
- https://developer.apple.com/documentation/tipkit/tips/configurationoption/cloudkitcontainer(_:).md
- https://developer.apple.com/documentation/tipkit/tips/configurationoption/displayfrequency(_:).md
- https://developer.apple.com/documentation/tipkit/tipview.md
- https://developer.apple.com/documentation/swiftui/view/popovertip(_:arrowedge:action:).md
- https://developer.apple.com/documentation/tipkit/tips/rule.md
- https://developer.apple.com/documentation/tipkit/tips/parameter.md
- https://developer.apple.com/documentation/tipkit/tips/event.md
- https://developer.apple.com/documentation/tipkit/tipviewstyle.md
- https://developer.apple.com/documentation/tipkit/minitipviewstyle.md
- https://developer.apple.com/documentation/tipkit/tips/showalltipsfortesting().md
- https://developer.apple.com/documentation/tipkit/tips/resetdatastore().md
