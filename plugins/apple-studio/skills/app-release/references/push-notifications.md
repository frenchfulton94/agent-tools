> verified: 2026-08 against https://developer.apple.com/documentation/usernotifications/sending-notification-requests-to-apns.md, https://developer.apple.com/documentation/usernotifications/establishing-a-token-based-connection-to-apns.md, https://developer.apple.com/documentation/usernotifications/establishing-a-certificate-based-connection-to-apns.md, https://developer.apple.com/documentation/bundleresources/entitlements/aps-environment.md, https://developer.apple.com/documentation/bundleresources/entitlements/com.apple.developer.aps-environment.md, https://developer.apple.com/documentation/usernotifications/pushing-background-updates-to-your-app.md, https://developer.apple.com/documentation/usernotifications/registering-your-app-with-apns.md, https://developer.apple.com/documentation/usernotifications/modifying-content-in-newly-delivered-notifications.md, https://developer.apple.com/documentation/usernotifications/unnotificationserviceextension.md, https://developer.apple.com/documentation/usernotifications/testing-notifications-using-the-push-notification-console.md, https://developer.apple.com/documentation/usernotifications/sending-push-notifications-using-command-line-tools.md, https://developer.apple.com/documentation/usernotifications/scheduling-a-notification-locally-from-your-app.md, `xcrun simctl help push` (local toolchain, empirical), https://developer.apple.com/library/archive/documentation/NetworkingInternet/Conceptual/RemoteNotificationsPG/RevisionHistory.html
> sources: Push Notifications by Tutorials v4.0.0 (judgment only), live Apple docs

# Push Notifications: APNs Operations

Scope: getting a production-grade APNs delivery pipeline configured, entitled, and debugged on the
app side — auth material, environments, capabilities, token lifecycle, silent-push constraints,
extension signing, and delivery debugging tools. This is not about `UNUserNotificationCenter` API
usage (authorization requests, delegate wiring, foreground/tap handling) — see
apple-frameworks's `usernotifications.md` primer for that. It is also not about what a provider
server implements (HTTP/2 request construction, JWT signing code, provider architecture) — that's
a backend concern outside this skill's surface; a provider is assumed to exist wherever "your
server" is mentioned below.

## Provider auth: keys vs. certificates

Two credential types authenticate a provider to APNs; they are not interchangeable and one has
clearly won:

- **`.p12` certificates** (PKCS#12): still per-app — sending to multiple apps means one certificate
  and one managed connection per app — and still expire annually, forcing yearly renewal tracked
  per app (Establishing a certificate-based connection to APNs,
  https://developer.apple.com/documentation/usernotifications/establishing-a-certificate-based-connection-to-apns.md).
  Certificates are no longer split per environment. The certificate type Apple issues today is
  "Apple Push Notification service SSL (**Sandbox & Production**)" — a single certificate
  authenticates both environments.
- **`.p8` authentication tokens** (JWT, RFC 7519): Apple issues two kinds: **team-scoped keys** work
  across every topic (app) on the team but are restricted to one environment each (sandbox or
  production), with a hard cap of two keys per environment; **topic-specific keys** are scoped to
  specific topics within a single environment (up to 400 topics per key), with a cap of 200 keys per
  environment (Establishing a token-based connection to APNs,
  https://developer.apple.com/documentation/usernotifications/establishing-a-token-based-connection-to-apns.md).
  So a `.p8` key still saves you from certificate-style per-app issuance — one team-scoped key can
  authenticate an entire app portfolio — but it is environment-scoped like a certificate, not a
  universal all-apps-all-environments credential. Tokens must also be refreshed (re-signed) every
  20–60 minutes; APNs rejects anything older than an hour with `ExpiredProviderToken`.

Token-based (JWT bearer) auth supports every `apns-push-type`, while certificate-based auth supports
only a subset — Live Activities' broadcast push and a few other newer push types are JWT-only
(Sending notification requests to APNs,
https://developer.apple.com/documentation/usernotifications/sending-notification-requests-to-apns.md).
Combined with the per-app certificate-management overhead, this is why `.p8` keys are the current
default recommendation — reach for a certificate only when integrating with legacy provider tooling
that hasn't moved off it.

Which artifact your team's provider holds changes nothing about what the app does at registration
time.

## Dev vs. production environments and `aps-environment`

APNs runs two independent server environments with separate hostnames: sandbox at
`api.sandbox.push.apple.com:443` and production at `api.push.apple.com:443` (alternate port `2197`
available for restrictive firewalls). A device token minted while the app is registered against one
environment is not valid against the other — same physical device, two disjoint token spaces. A
provider silently pointed at the wrong host for a given token is one of the most common "push never
arrives" root causes and won't surface as an app-side bug at all.

Which environment an installed app registers into is controlled by the `aps-environment`
entitlement (`com.apple.developer.aps-environment` on macOS), a string valued `development` or
`production` (APS Environment Entitlement,
https://developer.apple.com/documentation/bundleresources/entitlements/aps-environment.md; macOS
variant, https://developer.apple.com/documentation/bundleresources/entitlements/com.apple.developer.aps-environment.md).
Xcode sets this automatically from whichever provisioning profile signed the build — a development
profile yields `development`, and any distribution profile (Ad Hoc, App Store, TestFlight) yields
`production` — so a build's push environment is a direct, mechanical consequence of how it's
signed, not a separate switch to flip. Enabling the Push Notifications capability in Xcode is what
adds the entitlement to the app at all; without it there's no `aps-environment` key and remote
registration fails outright. For why the profile determines this, see `signing-and-provisioning.md`.

## Capabilities: Push Notifications and Background Modes

Two capability toggles matter for APNs ops, at a judgment level rather than a click-path:

- **Push Notifications** — adds the `aps-environment` entitlement and the associated App ID/
  provisioning requirement; without it, `registerForRemoteNotifications` fails to produce a usable
  token.
- **Background Modes → Remote notifications** — required in addition to (not instead of) the
  `content-available` payload key for silent push to actually wake the app in the background: "To
  receive background notifications, you must add the remote notifications background mode to your
  app. In the Signing and Capability tab, add the Background Modes capability, then select the
  Remote notification checkbox" (watchOS: add it to the WatchKit Extension instead) (Pushing
  background updates to your app,
  https://developer.apple.com/documentation/usernotifications/pushing-background-updates-to-your-app.md).
  A payload with `content-available: 1` but no Background Modes capability is a classic "silent
  push does nothing" bug that looks like a payload problem but is a capability gap.

## Device-token lifecycle

Treat the device token as an opaque, size-unstable address scoped to one app-device pairing:

- **Never hardcode a token length or format.** Token size has grown before, simulator-issued tokens
  run considerably longer than a real device's, and Apple tells providers not to assume a specific
  size. Any storage schema (DB column width, fixed-size buffer) that bakes in today's observed
  length will break silently on a future OS.
- **Tokens rotate, and are per-app.** A new token is issued when the user restores a device from
  backup, installs the app on a new device, or reinstalls the OS — and a token is never shared
  across two different apps on the same device, even from the same developer (Registering your app
  with APNs,
  https://developer.apple.com/documentation/usernotifications/registering-your-app-with-apns.md).
  Every `didRegisterForRemoteNotificationsWithDeviceToken` call should be treated as "here is the
  current token for this app on this device" and upserted server-side, never assumed stable across
  app launches, and never cached to local storage as if it were permanent.
- **A user can hold multiple tokens; don't collapse them to one.** Associating a token with a
  user's account is the documented pattern, but because a person can own multiple devices — and a
  device can generate a new token at any time — a provider must track a *set* of live tokens per
  account and prune ones that go stale (bounce with an `Unregistered` / `BadDeviceToken` error), not
  overwrite "the" token for a user as if only one could exist.

## Silent push: budget, pairing, and "hint, not guarantee"

Silent (background) push is data-refresh plumbing, not a notification the user sees, and it comes
with hard pairing rules and no delivery guarantee (Pushing background updates to your app,
https://developer.apple.com/documentation/usernotifications/pushing-background-updates-to-your-app.md,
unless noted otherwise below):

- The payload's `aps` dictionary must contain only `content-available: 1` — no `alert`, `sound`, or
  `badge` key, since any of those would trigger user interaction and disqualify it as "background."
- The `apns-priority` header must be `5`; pairing `content-available` with priority `10` is a
  documented APNs error: "Always use priority 5. Using priority 10 is an error."
- `apns-push-type` must be set to `background` — required outright on watchOS 6+, and recommended
  (treat as required) on every other platform.
- Requires the Background Modes → Remote notifications capability (above) — without it, background
  pushes are simply never delivered to the app's background handler.
- Once the OS wakes the app, the code has **30 seconds** to perform its work and call the provided
  completion handler.
- **The system treats background notifications as low priority and does not guarantee delivery,
  and it throttles aggressively: don't try to send more than two or three per hour.** A feature that
  needs more frequent server-initiated wake-ups than that needs a different mechanism (e.g.
  BackgroundTasks' periodic refresh), not more background pushes.
- Only the newest background notification is held for a device at a time — when a new one arrives,
  the system discards the older undelivered one, and if the app is force-quit or killed the held
  notification is discarded entirely (delivered only if the user relaunches the app first). Design
  background-refresh payloads to be idempotent "there's new data, go fetch it" hints rather than
  each carrying unique data the app must not miss — a miss is expected behavior, not a bug.
- **Silent push is a hint, not a delivery guarantee.** Keep a foreground-refresh fallback for
  anything a background push optimizes.
- The "only the newest survives" behavior above generalizes beyond just silent push: APNs stores
  only one notification per bundle ID per device at all, so several notifications sent before a
  device comes online typically collapse to just the latest (though the docs note this isn't
  strictly guaranteed under high volume). `apns-collapse-id` (capped at 64 bytes) is the explicit,
  deliberate version of that same idea: set it to a stable ID (e.g. a game-session key) to
  intentionally supersede one specific in-flight notification with a newer one, rather than relying
  on APNs' implicit, less-predictable last-write-wins behavior.

## Notification extensions: what each is for, and their separate signing

apple-frameworks's `usernotifications.md` primer covers the API of both extension types:
`didReceive`/content handler, the `mutable-content` trigger conditions, which notifications don't
invoke the service extension, and its time budget. The ops layer adds:

- **Notification Service Extension** — runs as middleware between APNs and the displayed
  notification. Use it for decrypting data sent in an encrypted format, or downloading images or
  other media attachments whose size would exceed the payload's 4 KB limit (Modifying content in
  newly delivered notifications,
  https://developer.apple.com/documentation/usernotifications/modifying-content-in-newly-delivered-notifications.md).
  It runs only for a payload with `mutable-content: 1` that is not silent, sound-only, or
  badge-only.
- **Notification Content Extension** — a UI concern, not a payload-mutation one.
- **Signing**: each extension is its own target with its own bundle ID and needs its own App ID and
  provisioning profile, exactly like any other app extension — see `signing-and-provisioning.md`
  for the general extension-target signing mechanics (per-target entitlements, profile binding,
  automatic vs. manual signing tradeoffs). The extension doesn't register for remote notifications
  itself.

## Debugging delivery

Real production APNs delivery cannot be simulated locally — treat that as a hard boundary when
choosing a debugging tool:

- **`xcrun simctl push <device> [<bundle-id>] (<payload.json> | -)`** — Simulator-only payload
  testing: it injects a JSON payload (max 4096 bytes, must contain a top-level `aps` key, optionally
  a `Simulator Target Bundle` key instead of passing the bundle ID as an argument) directly into a
  running Simulator instance to exercise your app's handling code (foreground presentation, service
  extension logic, delegate routing), with no real device token, provider, or network round-trip
  involved. Only application remote push is supported — VoIP, Complication, and File Provider push
  types are not. Useful for iterating on payload shape and in-app handling, useless for validating
  that real APNs delivery actually works.
- **Push Notification Console** (web dashboard at Apple's developer portal) — the ops-grade way to
  test real delivery without writing any provider code: send raw JSON payloads to a real device
  token or a broadcast channel against sandbox or production, generate the equivalent `curl`
  command, and validate a JWT (signature, team ID, expiration) or a device token against a bundle
  ID entirely client-side (the signing key is used only in-browser, never uploaded). Sending to the
  *production* environment requires an admin role on the team; sending to development does not, and
  all team members can view the 30-day sent-notification history regardless of role. One sharp
  edge: the **Delivery Log — the tool that shows a notification's actual delivery-state
  outcome, keyed by the `apns-unique-id` APNs returns per request — is available only for the
  development environment**, for up to 7 days after sending; there is no equivalent delivery-log
  visibility for production sends through the console (Testing notifications using the Push
  Notification Console,
  https://developer.apple.com/documentation/usernotifications/testing-notifications-using-the-push-notification-console.md).
- **Command-line testing against real sandbox APNs** — Apple documents `curl`-based recipes (via a
  certificate, or via a JWT built with `openssl`) for posting a single test payload straight to
  `api.sandbox.push.apple.com` (Sending push notifications using command-line tools,
  https://developer.apple.com/documentation/usernotifications/sending-push-notifications-using-command-line-tools.md).
  Useful only as an ops sanity check — "does this auth key/cert plus this device token actually
  reach this device" — before or instead of standing up provider code.
- **Console.app / log streaming on-device** — for a real device, streaming the system log (filtered
  to the relevant push-related subsystem) while a push is expected is the only way to see ground
  truth for production APNs delivery: registration success/failure, whether the device received and
  attempted to display a push, and extension launch/timeout behavior. This is the fallback of last
  resort precisely because production delivery can't be simulated any other way.

## When none of this applies: local notifications

Local notifications (interval, calendar, or location triggers) sidestep the entire APNs ops path.
Content and delivery conditions are built entirely from local Swift objects handed to
`UNUserNotificationCenter.add(_:)`, with nothing transmitted over the network (Scheduling a
notification locally from your app,
https://developer.apple.com/documentation/usernotifications/scheduling-a-notification-locally-from-your-app.md).
If a feature's "notification" always originates from data the device already has — a timer, a
scheduled reminder — everything above (keys, environments, capabilities, token lifecycle) doesn't
apply; use the apple-frameworks primer instead.
