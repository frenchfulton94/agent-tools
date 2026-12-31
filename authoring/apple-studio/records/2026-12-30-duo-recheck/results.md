# iPhone Duo recheck on released iOS (deferred item 14)

2026-12-30. Xcode 27.3 (27C47), iOS 27.3 simulator (24C64), a fresh iPhone Duo device,
closed and in portrait. The probe is `pipeline/fixtures/duo-probe/`, unchanged. The claims are
those of `../2026-09-30-phase9-adaptive-layout/task-8-probe/results.md`, which ran on the
27.1 beta.

| Claim | Rechecked | Result |
|---|---|---|
| R1, bar edge | Outer display, portrait | Same: vertical, trailing |
| R2, title-only item | Fully | Same: not in the vertical bar (`outer-portrait-r2.png`) |
| R3, fold division | Closed only | Same: no division |
| R4, sheet bars | Fully | Same: vertical by default, horizontal with `.disabled` (`outer-sheet*.png`) |
| R5, default query | Closed only | Same: empty. The open pose decides this claim |
| R6, `.secondaryAction` | Outer display | Same: not in the bar (`r7-messagedetail.png`) |
| R7, `visibilityPriority` | Fully | Same: P-High stays, P-Low leaves (`r7-control.png`, `r7-priority.png`) |

All four snippets in `adaptive-layout.md` pass `typecheck_snippets.py` with the 27.3 SDK.

**Not rechecked:** both landscape states, and every open or partly folded state (R1 on the
inner display, R3 and R5 when open, R6 on the inner display). They need Device Hub.
`devicectl device orientation set` still reports the new orientation and changes nothing, and
neither `simctl` nor `devicectl` has a fold command in Xcode 27.3.
