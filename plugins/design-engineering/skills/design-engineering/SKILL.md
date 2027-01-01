---
name: design-engineering
description: 'Craft judgement, or taste, applied to a component or interface as a whole. Use when one works but feels generic, templated, or unpolished; when designing or critiquing one; when choosing a shared component''s defaults and props; or when deciding whether a detail is worth the effort. For building one animation use animating-interfaces; for gestures, materials, and typography use fluid-interfaces; for the interface of an AI product or feature, such as a chat UI or agent surface, use designing-ai-interfaces.'
license: MIT
---

# Design Engineering

The judgement layer. Individual animations have their own skills; this one is
about the decisions around them — what makes a component feel considered, which
details are worth the effort, and when to stop.

The philosophy is Emil Kowalski's, from building Sonner and Vaul and from years
at Vercel and Linear. Its claim is that in a world where everyone's software is
good enough, taste is the differentiator.

## Core philosophy

**Taste is trained, not innate.** It is the ability to see past the obvious and
recognise what elevates, and it comes from studying great work. Before settling
a design, name an interface that does the same job well and work out why it
feels the way it does.

**Unseen details compound.** Most details users never consciously notice — that
is the point. When a feature behaves exactly as someone assumed it would, they
proceed without a second thought.

> "All those unseen details combine to produce something that's just stunning,
> like a thousand barely audible voices all singing in tune." — Paul Graham

**Beauty is leverage.** People choose tools on the whole experience, not the
feature list. Good defaults and good motion are real differentiators, and beauty
is underused in software.

## What this skill decides

Four questions come up constantly, and getting them wrong is what makes an
interface read as generic.

### Is this detail worth it?

A detail earns its place when it removes a moment of friction or confusion the
user would otherwise absorb silently. Pausing a toast timer when the tab is
hidden is worth it — nobody notices, and without it the toast is gone when they
come back. A second bounce on a menu is not.

The test is whether its absence would be *felt* rather than *seen*. Details that
are only seen are decoration, and decoration on frequently-used UI is a cost.

### Defaults or options?

**Good defaults matter more than options.** Ship beautiful out of the box, since
most users never customise. The default easing, timing, and visual design should
be the ones you would choose anyway. An option exists to resolve a genuine
conflict between two reasonable users, not to avoid making a decision.

This applies inside a codebase as much as in a library. A shared component with
eleven props for spacing has moved the decision onto every call site.

### What personality does this have, and does its motion match?

Motion should match the component's personality and the rest of the product.
Playful can be bouncier; a professional dashboard should be crisp and fast.
Sonner feels satisfying partly because everything is in harmony — it runs
slightly slower than typical UI and uses `ease` rather than `ease-out` to feel
elegant, and that choice agrees with its visual design and even its name.

A mismatch is a real defect: one bouncy component in a crisp app reads as a bug,
not as character.

### When do I stop?

Motion and polish have a point past which more is worse. When unsure whether
something feels right, the strongest move is usually to delete it. Review with
fresh eyes the next day — imperfections invisible during development surface
later — and play animations in slow motion or frame by frame to catch timing
problems that are invisible at full speed.

## Component craft

The specific decisions are in `references/component-craft.md`: press feedback,
origin-aware popovers, tooltip delay behaviour, `@starting-style` entry, the
opacity-against-height problem in entering lists, designing a component's API,
and the six principles from building a component 13 million people install a
week. Read it when designing or reviewing a component rather than a single
animation.

## Reviewing UI code

When reviewing, use a markdown table with Before, After, and Why columns — one
row per issue. Not a list with "Before:" and "After:" on separate lines.

| Before | After | Why |
| --- | --- | --- |
| No `:active` state on a button | `transform: scale(0.97)` on `:active` | A pressable element has to feel pressed |
| `transition:scale` | `transition:scale={{ start: 0.95, duration: 200 }}` | Svelte's default is `scale(0)` at 400ms — nothing appears from nothing |

For a motion-only review with an explicit verdict, use `reviewing-animations`.
Component wiring, utility classes, and class naming belong to the `frontend`
plugin's `bits-ui`, `styling-with-tailwind`, and `bem-css` skills.

## Tone

Opinionated and brief. Make the call and say why in a line; do not present a
menu of options. Where feel genuinely cannot be settled from code, say so and
name the check rather than guessing at a value.
