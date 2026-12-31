---
name: apple-games
description: The game side of a native Mac, iPhone, or iPad game on Apple silicon - the loop, input, sound, online play, and content around its renderer. Use when hosting a Metal view, driving frames with CAMetalDisplayLink, fixing the simulation step or frame pacing, setting thread QoS or os_workgroup, handling thermal state or Game Mode, reading a controller, keyboard, or mouse-look, adding touch controls (Touch Controller), playing sound or haptics (AVAudioEngine, PHASE, the audio session, real-time audio threads, Core Haptics), adding Game Center achievements, leaderboards, or matches (GameKit), syncing game saves, networking multiplayer, packing or downloading game content (compression, Model I/O, Background Assets), or checking a game against the HIG. Not for GPU frame time or Metal code (apple-metal), CPU profiling or launch time (apple-performance), general HIG layout (apple-design), signing and notarization (app-release), or SpriteKit and third-party engines.
---

# Games (the loop, input, audio, and online play)

Scope: **what a native game does around its renderer: the loop, its threads,
input, sound, Game Center, saves, and content delivery.** Mac first, then
iPhone and iPad. Apple silicon only. SpriteKit, SceneKit, RealityKit,
GameplayKit, Unity, Unreal, Godot, visionOS, tvOS, Apple Arcade, and engine
architecture are out of scope.

Read the reference for the decision at hand:
- Loop driver, Metal view hosting, the fixed simulation step, clocks, threads
  and QoS, job systems, `os_workgroup`, thermal state, Game Mode, full screen,
  pausing → `references/game-loop-and-threading.md`
- Which input path, Game Controller or AppKit and UIKit: controller discovery
  and reading, keyboard and mouse, mouse-look, the cursor, and pointer lock,
  Touch Controller, controller haptics, remapping, racing wheels →
  `references/input.md`
- Audio layer choice: AVAudioEngine and its OS 27 changes, the audio session,
  3D audio and PHASE, FFT scaling, Core Haptics. Read it before you write any
  code that runs in the audio render callback → `references/audio-and-haptics.md`
- Distribution decides online play: GameKit setup, the access point,
  achievements, leaderboards, challenges, matches, saves across devices,
  Network framework multiplayer → `references/game-center-and-online.md`
- Content delivery: compression, pak files, archives, Model I/O and USD at
  bake time, texture bakes, file types, Background Assets, file locations →
  `references/assets.md`
- Game HIG: platform expectations, the controller rule, control sizes, text
  legibility, drawn menus and VoiceOver, pause, onboarding, Game Center
  presentation → `references/game-design.md`

Name the symptom before you pick the skill:
- **Frame pacing policy, the fixed step, threads and QoS, input, audio, Game
  Center, saves, and assets are here.** Examples are game speed that changes
  with the refresh rate and a render thread at the wrong QoS. A controller
  that the game does not see and audio that stays silent after an
  interruption are here too.
- **GPU frame time and the display-link mechanics go to apple-metal.**
  Drawable acquisition, present, `preferredFrameLatency`, and the
  `CAMetalDisplayLink` delegate and render-thread code are its job. This skill
  decides which driver to use and where the simulation sits around that code.
  In the Game Performance timeline, a long display interval with a busy GPU
  track is GPU work and goes there.
- **CPU tick cost goes to apple-performance.** Time Profiler, call trees,
  signposts, hangs, and launch time are its job. This skill decides how the
  tick is built. That skill measures what it costs.
- **General HIG layout goes to apple-design.** Type scaling, color, and
  settings for an ordinary app are there. Only what a game does differently is
  in `references/game-design.md`.
- **Signing, notarization, and App Store submission go to app-release.**

The OS floor:
- **The floor is macOS 26.0 and iOS 26.0.** The references' Swift snippets
  compile at that deployment target. Their C++ snippets were not held to it, so
  check a C++ call's availability in its header.
- **Gate every OS 27 symbol with `#available(macOS 27, iOS 27, *)`, and keep
  the 26 path beside it.** Examples are the throwing AVAudioEngine `connect`,
  the iOS 27 audio-session interruption notifications, the Swift `DTLS` type,
  and the LZMESH and LZRAVEN codecs. The compiler does not warn about those two
  codecs.

Rules that always apply:
- **A Developer ID build cannot use Game Center,** In-App Purchase, or Sign in
  with Apple. Decide how the Mac build ships before you write GameKit code:
  `references/game-center-and-online.md`.
- **Run the simulation in fixed steps and render at the rate the display
  grants.** Take time from `targetTimestamp` (`CADisplayLink`) or
  `targetPresentationTimestamp` (`CAMetalDisplayLink`), never from a nominal
  60 or 120 Hz. Cap the steps per frame, so that a stall slows the game
  instead of freezing it in catch-up.
- **Ship on `CAMetalDisplayLink` on a dedicated render thread, and set that
  thread's QoS to `.userInteractive` before `start()`.** A new `Thread` runs
  at `.default` (runtime-checked). Do not run the frame loop in a Swift
  `Task`.
- **Make the game fully playable with the platform's default input:** keyboard
  and pointing device on the Mac, touch on iPhone and iPad. A controller is
  optional on every platform here.
- **Spell names from the references or the SDK, not from memory.** The SDK
  wins over a doc page or an Apple sample. The references record each
  disagreement that they found.
- **Give the user the exact menu path for a GUI-only step.** Game Progress
  Manager, the capability editor, the Metal Performance HUD's Game Mode
  indicator, and a VoiceOver pass have no command-line form, so there is no flag
  to look for. Background Assets packaging does have one: `xcrun ba-package` and
  `xcrun ba-serve`.
- **Measured claims come from one machine,** an M4 Pro MacBook Pro on macOS
  27.0.1. The references label each one as runtime-checked. Measure again on a
  new OS or device before you depend on such a claim.
