---
name: apple-intelligence
description: Implementing on-device generative AI with Foundation Models, and exposing app actions and data to the system with App Intents. Use when writing or debugging FoundationModels or AppIntents code - prompts, streaming, transcripts, image attachments, Generable output that comes back wrong, a tool that never gets called, a context-window overflow, guardrails and refusals, Apple Intelligence being unavailable, Private Cloud Compute, or an intent or entity that never appears in Siri or Spotlight. Not for whether a feature should use AI at all or what it costs, or for widgets and Live Activities (apple-frameworks primers), cloud LLM APIs, Vision, Speech, or Core ML, or a model feature that runs slowly (apple-performance).
---

# On-device intelligence (implementation)

Scope: how the code is written. **Whether** to use on-device AI at all, what it
costs, and on-device-vs-cloud are adoption judgment and belong to
apple-frameworks (its `foundation-models` and `app-intents` primers), as do
widgets, Controls and Live Activities (`widgetkit`/`activitykit` primers).
Profiling runtime cost is apple-performance (its `profiling-workflow`
reference). Classical ML — Vision, Speech, Core ML — is out of scope.

Read the reference for the decision at hand:
- Sessions, Instructions vs Prompt, streaming, context window, transcripts, attachments, locales, availability mechanics → `references/foundation-models-sessions.md`
- Generable/Guide, generation schemas, GeneratedContent, partial values, the Tool protocol and call loop, Vision's ready-made tools → `references/guided-generation-and-tools.md`
- Guardrails, refusals, the error surface case by case, unavailable-state UX, untrusted input, Private Cloud Compute → `references/safety-availability-and-errors.md`
- AppIntent, AppEntity, queries, App Shortcuts, Spotlight/Siri, the extension target, testing → `references/app-intents-implementation.md`

Rules that always apply:
- **This API is post-training-data. Verify every symbol before you write it:**
  fetch the current page, then compile it. A 200 on a doc page is not evidence a
  symbol exists, and names moved between SDKs: `ImageReference.resolved(in:)` was
  `resolve(in:)` in the Xcode 27.0 beta, and `SystemLanguageModel.variant` was
  missing there. Both match the docs in Xcode 27.3. Apple's own samples do not always compile either, so compile a
  sample before trusting it.
- **`GenerationError` does not exist** as a bare type. Current code catches
  `LanguageModelError`; the deprecated `LanguageModelSession.GenerationError`
  is what macOS 26 targets still use.
- **Read the on-device context window at runtime,** from
  `SystemLanguageModel.contextSize` and `tokenCount(for:)`: Apple's prose says
  4096 where a Mac measured 8192. PCC's 32K is the one figure safe to state.
- **Check availability before anything else, and branch on every case.**
  Ineligible device, Apple Intelligence off, and model-not-ready are different
  situations with different user recourse; one boolean hides the only one the
  user can act on.
- **`Instructions` is trusted, `Prompt` is not.** The model is trained to obey
  instructions over prompt content, which makes the split an injection-safety
  boundary. User and remote content goes in the prompt — never interpolated
  into instructions.
- **Prefer guided generation to parsing prose.** A `Generable` type is both the
  parse and the contract, and it throws a typed refusal where a plain string
  only reads like one.
