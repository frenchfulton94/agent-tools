---
name: apple-design
description: Apple Human Interface Guidelines conformance for iOS, iPadOS, and macOS apps - layout, typography and Dynamic Type, color and materials, navigation and modality, platform idioms, accessibility, and animation judgment. Use when designing, building, or reviewing UI, making an app feel native, choosing a navigation or presentation pattern, confirming a destructive action, fixing accessibility, Dynamic Type, or contrast issues, or adapting a screen to a new size, pose, or foldable such as iPhone Duo (content hidden in the fold, arrangement views, toolbars that move to the side). Not for brand identity, custom visual styling, animation code (apple-animations), or App Store screenshots (app-release).
---

# Apple design (native correctness)

Scope: HIG conformance only. Brand identity, custom look-and-feel, and visual
distinctiveness belong to other tooling; this skill makes screens correctly
Apple.

Read the reference for the decision at hand:
- Layout, typography, color, materials, SF Symbols → `references/hig-foundations.md`
- Navigation, search, sheets and alerts, destructive-action confirmation, feedback, loading, empty states, forms, onboarding, settings → `references/hig-patterns.md`
- Anything that differs between iPhone, iPad, and Mac in one codebase: commands, input, windows, density, when to branch code → `references/platform-idioms.md`
- Layout across sizes, poses, and foldables (iPhone Duo), reserved regions, bars that move to the side → `references/adaptive-layout.md`
- Accessibility (VoiceOver, Reduce Motion, targets, contrast), and the screen-review checklist → `references/accessibility.md`
- Implementing design in SwiftUI: modifier order, control styles, stacks, grids, `GeometryReader`, Mac panes → `references/swiftui-design-implementation.md`
- Whether and how to animate → `references/animation-taste.md`
- Mac structure and mechanics (windows, scenes, menu bar) → `apple-macos` skill
- Animation implementation (springs, keyframes, transitions API, shader effects) → `apple-animations` skill
- Game-specific HIG (game controls, text on a game screen, pause, Game Center presentation) → `apple-games` skill, its `game-design.md`

Rules that always apply:
- System-provided first: text styles (never fixed point sizes), semantic
  colors, system components, SF Symbols. Custom only with a stated reason.
- Every screen ships accessible: Dynamic Type, VoiceOver labels, 44pt
  targets, sufficient contrast, Reduce Motion respected.
- UI work is done when screenshots of every changed screen, captured through
  the `xcode-loop` skill, pass each item of `references/accessibility.md`
  § Screen-review checklist. For iPhone Duo, also check each item of
  `references/adaptive-layout.md` § Checking a layout on iPhone Duo.
- The current HIG wins over anything written here:
  https://developer.apple.com/design/human-interface-guidelines
