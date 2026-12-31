---
name: apple-macos
description: Native Mac app structure and mechanics in SwiftUI - scenes (WindowGroup, Window, Settings, DocumentGroup, MenuBarExtra), windows and state restoration, menus, commands, keyboard shortcuts, toolbars, focus, AppKit interop, and App Sandbox file access. Use when structuring a Mac app, choosing between native SwiftUI, Mac Catalyst, and the iPad app on a Mac, adding a scene, menu, command, or shortcut, wrapping an AppKit view, or when a sandboxed app is denied a file or loses access after relaunch. Not for look-and-feel or HIG judgment (apple-design), distribution and signing (app-release), the build/run loop (xcode-loop), or iOS-only work.
---

# Native macOS (structure and mechanics)

Scope: how a proper Mac app is built. Look/feel/HIG judgment belongs to
apple-design; distribution and signing to app-release; the build/run loop
to xcode-loop.

Read the reference for the decision at hand:
- Which Mac path, scene types, Settings, document and menu-bar app shapes, lifecycle → `references/mac-app-structure.md`
- Windows and restoration, menus, commands, shortcuts, toolbars, focus → `references/mac-windows-menus-commands.md`
- SwiftUI falls short on Mac, wrapping or hosting AppKit views → `references/appkit-interop.md`
- Sandbox, entitlements, security-scoped bookmarks, file access, a denied operation → `references/mac-sandbox-and-files.md`
- Hosting a Metal view for a game, Game Mode, game full screen and cursor → `apple-games` skill

Rules that always apply:
- A Mac app is judged by its menus, shortcuts, and windows - wire the
  commands system early, not as polish.
- Design with the sandbox on from day one: retrofitting entitlements and
  scoped bookmarks onto an existing file model is rework.
- Reach for AppKit interop only after checking the current SwiftUI surface
  (appkit-interop.md's decision framework) - the gap list shrinks; verify
  against live docs before wrapping.
- Mac users expect restoration - windows, sizes, state. If it vanishes on
  relaunch, that is a bug, not a nicety.
