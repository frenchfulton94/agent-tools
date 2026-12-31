---
name: swift-architecture
description: Architecture and code-structure judgment for Apple-platform apps. Use when designing a new app or feature, choosing or questioning a pattern (MVVM, Redux/TCA, coordinators), deciding where state, logic, or a dependency lives, splitting an app into Swift packages, choosing a persistence stack (SwiftData, Core Data, CloudKit, files), or restructuring shipped code, including mixed UIKit and SwiftUI.
---

# Swift app architecture

Before designing or restructuring, read the reference for the decision at hand:
- Choosing or keeping an architecture, whether a view model, coordinator, or use case earns its place, who owns fetched data, how to split a SwiftUI view → `references/architecture-patterns.md`
- State ownership, state that resets or won't reset, Observation, dependency injection → `references/state-and-di.md`
- Splitting into modules or Swift packages, access control between them → `references/module-boundaries.md`
- Storing or syncing data, and schema migration → `references/persistence.md`
- Changing shipped code: seams, incremental refactors, UIKit or Combine beside SwiftUI → `references/existing-code.md`

Process:
1. State the decision explicitly, in one sentence.
2. Read the matching reference and apply its criteria to this app's size and
   constraints. Done when you can name the criterion that decided it.
3. Choose the simplest structure the criteria allow; ceremony is a cost.
4. Record a non-obvious choice in a code comment only where the code cannot
   show the why.
