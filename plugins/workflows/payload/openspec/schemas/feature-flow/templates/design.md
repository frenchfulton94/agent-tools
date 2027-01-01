## Context

<!-- Current state and the constraints that shape the approach. Point at
     proposal.md for motivation rather than restating it. -->

## Goals / Non-Goals

**Goals:**

**Non-Goals:**

## Decisions

<!-- Each choice, its rationale, and the alternatives weighed, in codebase-design's
     vocabulary: module, interface, implementation, depth, seam, adapter,
     leverage, locality. Carry grill-settled decisions forward with their
     reasoning. -->

## Seams

<!-- The public boundaries this change is tested at. Every scenario in specs/ is
     observable from exactly one seam. Agreed with the user on <date>. -->

| Seam | Exposes | Covers scenarios |
|---|---|---|
|  |  |  |

<!-- One regression row per REMOVED requirement: the check and the seam it sits at. -->

## Presentation seam

<!-- Only when a surface consumes this module; delete otherwise. Impeccable builds
     the surface against this block, so it lists every state grill.md's
     breadboard and the surface brief name. -->

- **Interface:**
- **Emitted states:**
- **Error kinds:**
- **Fixtures:** <!-- one per emitted state -->
- **Consumer surface:** <!-- its name and its brief under .impeccable/surfaces/ -->

## Risks / Trade-offs

<!-- [Risk] -> Mitigation. Trade-offs the design challenge raised and the design
     keeps go here too. -->

## Migration

<!-- Expand, migrate, contract for schema and data changes; the rollback; any
     point of no return. Delete when not applicable. -->

## Open Questions

<!-- Only questions whose answer changes neither the specs, the approach, nor the
     tasks. Delete if none. -->

## Domain terms settled

<!-- Terms and ADRs written during design, matching the git diff, or "none". -->
