---
name: apple-animations
description: Animation and motion code in SwiftUI - springs and timing curves, phase and keyframe sequences, transitions and matched geometry, scroll-driven effects, gesture-driven motion, and the Metal shader effect modifiers (colorEffect, layerEffect, distortionEffect). Use when writing, tuning, or debugging animation code - a spring that feels wrong, a transition that jumps instead of animating, a hero or zoom expansion, a multi-step sequence, or a drag, fling, or sheet that snaps back, overshoots, or lags the finger. Not for whether or how much to animate, reduce-motion policy, or general layout and styling (apple-design), scroll stutter (apple-performance), an engine's Metal shaders (apple-metal), or the build/run loop (xcode-loop). For motion on the web or the Svelte stack, use fluid-interfaces.
---

# Animations & motion (implementation)

Scope: how animation code is written. Whether, when, and how much to animate
belongs to apple-design (its `animation-taste` reference); reduce-motion policy
to apple-design (its `accessibility` reference); the build/run loop to
xcode-loop.

Read the reference for the decision at hand:
- withAnimation vs .animation, springs, timing, Transaction, completion callbacks, custom Animatable data, contentTransition → `references/animation-fundamentals.md`
- Multi-step sequences: PhaseAnimator, KeyframeAnimator, TimelineView → `references/keyframe-and-phase-animators.md`
- Views entering or leaving, matchedGeometryEffect, zoom navigation transitions, and anything that jumps instead of animating → `references/transitions-and-matched-geometry.md`
- scrollTransition, visualEffect, shader effect modifiers → `references/scroll-and-visual-effects.md`
- Gesture-driven motion — drags, sheets, carousels, flick-to-dismiss → `references/fluid-interfaces.md`
- Shaders for an engine's Metal render or compute pipeline → the `apple-metal` skill; the SwiftUI shader modifiers stay here

Rules that always apply:
- Animate state, not side effects: drive every animation from a state
  change the framework can interpolate; imperative timers are the last
  resort (TimelineView exists for the time-driven cases).
- Scope animations with the value: prefer `.animation(_:value:)` bound to
  the changing value, or `withAnimation` at the mutation site - unscoped
  animation modifiers animate things you did not intend.
- Springs are the default feel on Apple platforms; tune with the modern
  parameterization (duration/bounce) before reaching for custom curves.
- One namespace, one source: most matchedGeometryEffect failures are two
  active sources or mismatched identity - check `isSource` and view
  identity before rewriting the layout.
