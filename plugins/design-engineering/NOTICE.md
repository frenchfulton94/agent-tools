# Attribution

This plugin has two origins. Seven skills are adapted from one upstream and are
covered first. The eighth, `designing-ai-interfaces`, is original work informed
by three public references; see [designing-ai-interfaces](#designing-ai-interfaces)
at the end.

## The seven motion and craft skills

Seven skills in this plugin are adapted from
[emilkowalski/skills](https://github.com/emilkowalski/skills) by Emil Kowalski.

- **Source:** https://github.com/emilkowalski/skills
- **License:** MIT — see the upstream `LICENSE`
- **Vendored at:** 2026-09-10

They are **adapted, not reproduced**: rewritten for the Svelte and SvelteKit
stack, re-scoped against each other, and edited to this catalogue's skill
conventions. Do not treat any passage here as a verbatim quotation of the
upstream text.

The underlying design philosophy is documented at
[emilkowal.ski](https://emilkowal.ski/) and taught at
[animations.dev](https://animations.dev/). `fluid-interfaces` additionally draws on
Apple's public WWDC design talks — chiefly *Designing Fluid Interfaces* (2018),
*Designing Audio-Haptic Experiences*, *The Details of UI Typography* (2020), and
*Principles of Great Design*.

## Name mapping

| Upstream | Here |
|---|---|
| `animate` | `animating-interfaces` |
| `review-animations` | `reviewing-animations` |
| `improve-animations` | `improving-animations` |
| `find-animation-opportunities` | `finding-animation-opportunities` |
| `emil-design-eng` | `design-engineering` |
| `animation-vocabulary` | `animation-vocabulary` |
| `apple-design` | `fluid-interfaces` |

Renamed to this catalogue's descriptive/gerund convention, which every other
plugin here follows. Upstream ships further skills — `animate-expo`,
`write-swift`, `pick-ui-library`, `prototype`, `ask-sonner` — that were not
brought over; they target React Native, Swift, and Emil's own libraries rather
than this stack.

## What was changed

**Stack.** React, Framer Motion, and Base UI examples were replaced with Svelte
5, `svelte/transition`, `svelte/motion`, `svelte/animate`, and Bits UI. Every
Svelte default and API claim was verified against the `svelte` package source or
the current documentation rather than recalled; the easing correspondences were
measured numerically.

**Added.** Svelte-specific findings with no upstream equivalent: the built-in
transition defaults that break the bar; the Web Animations API reason a CSS
`prefers-reduced-motion` rule never reaches a Svelte transition; `transition:`
against `in:`/`out:` for interruptibility; `animate:flip` on an unkeyed `{#each}`;
`crossfade` without a `fallback`; `tick` against `css` in custom transitions;
component custom properties driving per-frame transforms; SvelteKit view
transitions as high-frequency motion.

**Removed.** `emil-design-eng`'s scripted opening message, which withheld
content until the user asked a question — it conflicts with how skills load
here. Its animation catalogue was also cut back to a pointer at the sibling
skills that own it, so the seven descriptions do not compete to answer the same
request.

**Editorial.** Frontmatter descriptions were rewritten to this catalogue's
trigger conventions, bodies were split into `references/` against the 500-line
skill limit, and emphasis inflation was removed.

## designing-ai-interfaces

This skill is **original to this catalogue**, not adapted from an upstream
skill. Its guidance was written after reading three public references on AI
interface design in full, and it is indebted to them for the ground it covers:

| Source | Author | Licence | What it contributed |
|---|---|---|---|
| [The Shape of AI](https://www.shapeof.ai) | Emily Campbell | CC BY-NC-SA | A pattern language for prompting surfaces, tuning, oversight, trust, and AI identity, and a sceptical reading of caveats, ratings, and AI-specific visual treatment |
| [AI UX Playground](https://aiuxplayground.com) | AI UX Playground | © AI UX Playground; no open licence stated | Teardowns of shipped products, state models for run and failure states, and detailed treatment of approval, budgets, and agent payments |
| [AI Interaction Atlas](https://ai-interaction.com/atlas) | quietloudlab | Apache 2.0 | A system view of AI interactions by layer, and per-task guidance on risk, oversight, and how to show uncertainty |

- **Read at:** 2027-01-01
- **Scope read:** every pattern and category page of The Shape of AI; every
  entry under Teardowns, Patterns, Guides, and Glossary of AI UX Playground;
  every entry of the Atlas.

It is **informed by, not derived from** these sources. No passage, catalogue
structure, pattern name list, or example set is reproduced. The skill is
organised around its own frame (three sizing questions, six moments of a run,
and a set of context-dependent calls), states its rules in its own words, and
takes its own position where the sources disagree with one another. Do not
treat any passage as a quotation of them.

Because nothing is reproduced or adapted, the skill is offered under this
plugin's MIT licence. Anyone extending it by copying text from a source above
takes on that source's licence: The Shape of AI's is non-commercial and
share-alike, which is not compatible with MIT.

What was deliberately left out: commerce and media-editing patterns with little
bearing on AI interfaces, the Atlas's data-type and system-operation taxonomy,
and the Playground's guides about designers using AI tools.
