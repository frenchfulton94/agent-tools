---
name: apple-frameworks
description: Map of Apple's first-party frameworks - what exists, what each is for, and planning-grade guidance (privacy costs, entitlements, availability, pitfalls) for the frameworks most apps use. Use when designing a feature ("does Apple already ship this?"), choosing between a first-party framework and building custom, or assessing what adopting a framework will cost.
---

# Apple frameworks

1. Feature design starts with: does Apple already ship this? Check
   `references/framework-catalog.md` (generated from the live Technologies
   index - includes frameworks newer than model training data).
2. If a primer exists in `references/primers/`, read it before deciding to
   adopt - it carries the privacy/entitlement/review costs and pitfalls.
3. For implementation detail, fetch the framework's current
   developer.apple.com pages: these APIs change every year, so treat memory of
   them as stale.
   The catalog answers "what exists"; primers answer "should I";
   live docs answer "how".
4. Implementing with Metal goes to the `apple-metal` skill. In a game,
   implementing with the game frameworks (Game Controller, GameKit, PHASE,
   Core Haptics, Background Assets) goes to the `apple-games` skill. This
   catalog keeps the adoption judgment.
