# Animation audit playbook

The eight audit categories and what to hunt for in each. The rules and exact
values behind them live in one place, the `reviewing-animations` skill's
[`standards.md`](../../reviewing-animations/references/standards.md). Load it
alongside this file, and copy values from it into findings and plans rather than
approximating.

## Contents

- [1. Purpose and frequency](#1-purpose-and-frequency)
- [2. Easing and duration](#2-easing-and-duration)
- [3. Physicality and origin](#3-physicality-and-origin)
- [4. Interruptibility](#4-interruptibility)
- [5. Performance](#5-performance)
- [6. Accessibility](#6-accessibility)
- [7. Cohesion and tokens](#7-cohesion-and-tokens)
- [8. Missed opportunities](#8-missed-opportunities)

## 1. Purpose and frequency

Standards: *Should it animate?*

- Animation on keyboard-initiated actions.
- A command palette with an open/close transition.
- Decorative motion on list items or hover states hit constantly.
- A `startViewTransition` in the root layout firing on every navigation.

The strongest fix is usually to **delete it**.

## 2. Easing and duration

Standards: *Easing*, *Duration*, and *Svelte defaults that fail the bar*.

- `ease-in` anywhere on UI.
- Bare `linear` on an entrance, including `fade` and `Tween` left on their
  default easing.
- Any Svelte transition or `Tween` with no explicit `duration`, and
  `animate:flip` with none.
- Durations over budget.
- A weak built-in easing on deliberate motion. Plans introduce the strong custom
  curves as tokens, matching repo conventions.
- A drawer easing on `cubicOut`, where the CSS token and the JavaScript easing
  should be the same sampled curve.
- A delay plus animation on every tooltip in a toolbar, where after the first
  they should be instant.

## 3. Physicality and origin

Standards: *Physicality*.

- `transition:scale` with no `start`.
- Pure-fade entrances with no initial transform, and `fly` with no `x` or `y`.
- Trigger-anchored content with no `transform-origin`, or with `center`. Modals
  are exempt, so leave `transform-origin: center` on one unreported.
- Pressable elements with no `:active` feedback.

## 4. Interruptibility

Standards: *Interruptibility*, *Asymmetric timing*, *Springs*, and *Gestures and
drag*.

- `in:`/`out:` or `@keyframes` on anything triggered rapidly or reversible
  mid-motion: stacking toasts, toggles, drags, expand and collapse.
- A `Tween` driving something a finger controls.
- A `Spring` config copied from a Motion example (`stiffness: 100`), which
  silently clamps.
- Symmetric timing on press-and-release or hold interactions.
- Drags that dismiss on distance alone, and hard stops at drag boundaries.
- `animate:flip` on an unkeyed `{#each}`, where it silently never runs.
- `crossfade` with no `fallback`.

## 5. Performance

Standards: *Performance*.

- `transition: all`, which animates unintended properties off the GPU.
- Animated layout properties.
- `transition:slide` outside accordions. It compounds on a list.
- Custom transitions with `tick` and no `css`.
- Component custom properties updated per frame (`<Card --offset="{x}px" />`).
- `requestAnimationFrame` loops doing what CSS could.
- A shared `@keyframes` copied into several components, because component styles
  scope it by name hashing.
- Transition-time `filter: blur()` of 20px or more.

## 6. Accessibility

Standards: *Accessibility*.

- A CSS-only `prefers-reduced-motion` rule alongside `transition:` directives.
  The rule does not reach them, so that codebase has no reduced-motion handling
  at all while looking as though it does. This is the highest-value accessibility
  finding on this stack.
- Movement with no reduced-motion handling.
- Reduced-motion implementations that remove all feedback, where opacity and
  colour changes should stay.
- `onNavigate` view transitions with no preference check.
- Ungated `:hover` motion.

## 7. Cohesion and tokens

Standards: *Cohesion* and *Stagger*.

- Mismatched personality, such as one bouncy component in a crisp app.
- Near-identical easings and durations typed by hand, including the same
  `{ duration: 200, easing: quintOut }` literal repeated across twenty components
  rather than exported once from `$lib`.
- List and grid entrances with no stagger, and stagger delays with no cap.
- Crossfades that visibly double-expose.

## 8. Missed opportunities

The additive category: places that do not animate but should.

- State changes that teleport (content swaps, `{#if}` blocks with no transition,
  layout jumps) where a brief transition would prevent a jarring change.
- Spatially-connected UI, such as a panel appearing from a trigger, with no motion
  explaining where it came from.
- Keyed `{#each}` lists that reorder with no `animate:flip`.
- Rare, high-emotion moments (first run, success, celebration) rendered with
  none of the delight budget they are allowed.

The usual tools are `translateY(100%)` percentages and `clip-path: inset()`
reveals rather than hardcoded pixel offsets. Report at most a handful, grounded
in UX seams you actually observed.
