# Deferred items

Not-now items carried forward from the Phase 1 whole-branch review (superseded
`docs/phase-1-debt.md`, cleared by Phase 2 Task 0 — see
`.superpowers/sdd/2026-08-04-phase2-design-ux/task-0-report.md`). None of these
block Phase 2; each has an explicit trigger for when to act.

1. **Kill-switch load-frequency check — measured 2026-08-04, Phase 3 Task 0.**
   Method: `grep -rlE 'swift-reviewer|design-reviewer' ~/.claude/projects
   --include='*.jsonl'` found 248 files with a text mention (136
   `swift-reviewer`, 233 `design-reviewer`); 18 were scratchpad/fixture-harness
   sessions (`-scratchpad-`/`-private-tmp-` in the project path) and excluded.
   Of the remaining 230, a structural scan (JSON-parsed every `Agent`/`Task`
   tool_use block for an `input.subagent_type` containing "reviewer") found
   only 7 genuine agent invocations — the other 223 files were text
   mentions only: mainly the per-session `agent_listing_delta` attachment
   that lists every installed agent (including `apple-studio:swift-reviewer`
   and `apple-studio:design-reviewer`) at session start regardless of
   project or use, plus incidental discussion in unrelated planning
   transcripts. Of the 7 genuine invocations, 3 were `brand-studio:design-reviewer`
   — a same-named but unrelated agent from a different plugin, out of scope
   for this measurement (2 in `Documents/brand-studio`, 1 in
   `Projects/chizyhub`). The remaining 4 were apple-studio's own agents, all
   in the `apple-studio` project itself: 2× `apple-studio:swift-reviewer`
   (sessions `7144207a…`, `3ef371c5…`) and 2× `apple-studio:design-reviewer`
   (sessions `e1f504a9…`, `dd71bab2…`). Each of the 4 confirmed as a genuine
   invocation (Task tool_use naming the agent, followed in the subagent
   transcript by `Read` tool_uses on `skills/*/references/` paths — 11 files
   / 2,062 lines for swift-reviewer, 6 files / 801 lines for design-reviewer,
   matching this doc's original line-count estimate). But every one of the 4
   is a plugin-verification/fixture run, not real-world use: the invoking
   user message is literally "Use the swift-reviewer agent to review
   pipeline/fixtures/flawed/FlawedFeature.swift…" (both swift-reviewer runs)
   or "…review the screen in /tmp/flawed-profile.png; source file is
   ~/Projects/StudioFixture/StudioFixture/FlawedProfileScreen.swift…" (both
   design-reviewer runs) — StudioFixture and `pipeline/fixtures/flawed/` are
   the plugin's own acceptance-test fixtures. **Result: 0 genuine invocations
   of either reviewer agent outside the plugin's own verification runs.**
   **Agent gate: FAIL.** Deferred: release-preflight agent; trigger: first
   real release.

   **Phase 4 decision (2026-08-04): one-phase grace.** Both reviewer agents
   (`swift-reviewer`, `design-reviewer`) are kept unchanged despite the
   0-genuine-use measurement. Rationale: no real feature work has happened
   yet for them to be used in — the measurement cannot distinguish "not
   useful" from "not yet needed". **Trigger: the kill-switch rule fires for
   real at the Phase 5 opening measurement unless a genuine non-fixture
   invocation has occurred by then.**

   **Phase 5 decision (2026-08-05): kill-switch fired — agents cut.**
   Re-measurement found 7 hits, all fixture/out-of-scope (evidence:
   `.superpowers/sdd/2026-08-04-phase5-animations/task-0-killswitch.log`).
   Two consecutive zero measurements; the Phase 4 grace trigger fired as
   written. Both agent definitions deleted; all skills/references kept.
   **Restore pointer: both agents recoverable from the v0.5.0 tag
   (`git show v0.5.0:plugin/agents/<name>.md`). Restore trigger: the first
   real workflow that needs one.** Pointer re-checked 2026-09-12:
   `git ls-tree -r v0.5.0 --name-only` still lists
   `plugin/agents/design-reviewer.md` and `plugin/agents/swift-reviewer.md`.
   A restore pointer nobody tests is a guess, so this gets re-checked whenever
   the item is touched.

   **Phase 6 measurement (2026-09-02): the rule pointed at skills for the
   first time — measured, gate NOT fired.** Both agents are gone, so Phase 6
   is the first sweep where the kill-switch rule has skills as its only
   subject. The agent scan was adapted from `input.subagent_type` on
   `Agent`/`Task` blocks to `input.skill` on `Skill` blocks: 3,440 transcripts
   across 596 project directories yielded **128** distinct
   (session, skill, date) invocations naming an `apple-studio:*` skill.
   All 128 came from exactly two project directories — the plugin repo
   (101) and `StudioFixture` (27) — with no third directory anywhere in the
   set. **Result: 0 genuine non-fixture invocations since 2026-08-05.**
   Evidence:
   `.superpowers/sdd/2026-09-02-phase6-intelligence-performance/task-0-killswitch.log`.

   Recorded alongside the zero, because it is a different fact: **all nine
   shipped skills fired**, 8–28 times each (`swift-concurrency` 28,
   `xcode-loop` 22, `swift-architecture` 16, `apple-design` 14,
   `app-release` 12, `swift-testing` 10, `apple-frameworks` 9, `apple-macos`
   9, `apple-animations` 8). Nothing here shows a skill that fails to
   trigger; it shows skills that trigger reliably in the eval harness and
   have not yet been put in front of real feature work. This is **not** the
   first evidence the plugin is earning its keep — that evidence does not
   exist yet.

   **Decision rule, taken at spec time and applied unchanged (not
   improvised at measurement time):** a skill is cut or merged only after it
   has been available during **real feature work on a real project** and
   still not fired. Charter verification item 6 remains a PARTIAL PASS — no
   real feature has shipped through this plugin — so the precondition is
   unmet and **no skill is cut in Phase 6, regardless of the count**. The
   count was always going to be zero; the rule was written first precisely
   so that outcome could not re-open the question.

   **Hard trigger: the skill gate fires at the opening sweep of the first
   phase following a shipped real feature, and does not renew again on
   "not yet needed" grounds.** The agents got an ad-hoc one-phase grace in
   Phase 4 that drifted a full phase before firing in Phase 5. This is not a
   second open-ended grace: it is a precondition with a named event. If at
   that point the honest reading is that the plugin has grown skills nobody
   loads, the rule says deletion is a feature, and it gets applied.

   **Phase 7 measurement (2026-09-12): second consecutive zero, method
   unchanged.** Re-run of the Phase 6 scan above, scoped to sessions since
   2026-09-02 (the prior measurement date): 3,153 transcripts across 425
   project directories yielded **80** distinct (session, skill, date)
   invocations naming an `apple-studio:*` skill, all 80 from a single
   project directory — `StudioFixture` — with zero hits in the
   `apple-studio` repo itself this time, confirmed by direct grep of its own
   transcripts rather than the classifier alone: those invoke `superpowers:*`
   and `controlled-engineering-english`, no `apple-studio:*` skill. **Result:
   0 genuine non-fixture invocations since 2026-09-02.** Evidence:
   `.superpowers/sdd/2026-09-12-phase7-fluid-interfaces/task-0-killswitch.log`.

   Worth recording separately, the same distinction Phase 6 drew: two skills
   absent from the Phase 6 tally now show hits — `apple-intelligence` (15)
   and `apple-performance` (24), both shipped in Phase 6 and exercised since
   only inside the fixture. All eleven shipped skills have now fired at
   least once in the harness; none have fired outside it.

   **Decision rule applied unchanged, not improvised:** the precondition
   stated above — a shipped real feature — remains unmet, so **no skill is
   cut this phase, regardless of the count.** The count is zero again, which
   is a repeat of the prior finding, not a new reason for the outcome.

   **Phase 9 measurement (2026-09-30).** This re-runs the Phase 6/7 scan,
   scoped to sessions since 2026-09-12 (the prior measurement date). It
   found 2,168 transcripts and **0** genuine non-fixture invocations of an
   `apple-studio:*` skill. All 60 excluded invocations came from a single
   project directory, `StudioFixture`. Evidence:
   `records/2026-09-30-phase9-adaptive-layout/task-0-sweep/killswitch.log`.

   **Decision rule applied unchanged, not improvised:** the precondition —
   a shipped real feature — remains unmet, so **no skill is cut this phase,
   regardless of the count.**

   **Phase 10 measurement (2026-10-18).** This re-runs the Phase 6/7/9 scan,
   scoped to sessions since 2026-09-30 (the prior measurement date). It
   found 1,056 transcripts and **1** genuine non-fixture invocation of an
   `apple-studio:*` skill: `apple-studio:xcode-loop`, on 2026-10-01, in the
   `dependency-tracker` project directory. This is the first such hit in any
   measurement. All 163 excluded invocations came from a single project
   directory, `StudioFixture`. The scan classifies by project directory and
   not by intent. The author did not open the `dependency-tracker`
   transcript, so the hit is not confirmed as real use. Evidence:
   `records/2026-10-18-phase10-games/task-0-sweep/killswitch.log`.

   **Decision rule applied unchanged, not improvised:** no skill is cut this
   phase, regardless of the count. One hit does not change that outcome.
2. **Stop-gate session-start baseline (only on observed pain).** Add a
   session-start baseline build capture to `stop-gate` to avoid a one-turn
   false block on projects that were already red before the session started.
   Build only if this false-block actually happens in practice — no
   preemptive build.
3. **Xcode plug-in surface (found 2026-08-04).** Re-import of apple-studio
   into Xcode 27 (delete + Add Plug-in at `~/Projects/apple-studio`, phase-2
   working tree) succeeded. The import dialog explicitly lists the plug-in's
   contents as "2 subagent definitions, hooks" alongside the skills — Xcode
   detects and imports agents (`swift-reviewer`, `design-reviewer`) and
   hooks, resolving the previous open question at the import layer. The
   post-import detail view enumerates skills only (all six: apple-design,
   apple-frameworks, swift-architecture, swift-concurrency, swift-testing,
   xcode-loop) with Version 0.2.0 (correct — pre-bump working tree);
   agents/hooks are imported but not enumerated by name in that view. Xcode
   imports a **copy** of the plugin — re-import after each merge remains the
   operational rule.

   **Phase 5 update (2026-08-05):** both subagent definitions were deleted
   in the Phase 5 opening sweep (item 1's kill-switch decision). The import
   dialog's "2 subagent definitions" line will disappear at the next
   re-import — expect "hooks" alongside the skills, with no subagent count.
4. **Exercise agents/hook inside an actual Xcode Claude Agent conversation.**
   Runtime behavior of `swift-reviewer`/`design-reviewer` and the
   `stop-gate` hook inside an Xcode Claude Agent conversation is still
   unexercised (item 3 confirmed import only). Natural moment to close this:
   first real design-review use in Xcode.

   **Phase 5 update (2026-08-05):** the agent half of this item is moot —
   both `swift-reviewer` and `design-reviewer` were deleted in the Phase 5
   opening sweep (item 1's kill-switch decision, two consecutive zero
   measurements). This item now narrows to the `stop-gate` hook alone:
   its runtime behavior inside an Xcode Claude Agent conversation is still
   unexercised. Revisit the agent half only if item 1's restore trigger
   fires (a real workflow that needs one of the deleted agents).

   **ANSWERED 2026-09-12 — the gate is inert in Xcode.** Exercised in Xcode
   27.0's Claude Agent against StudioFixture. The **Stop** hook runs, with a
   correct `CLAUDE_PLUGIN_DATA`, `cwd`, and a payload that is a superset of
   Claude Code's. The **PostToolUse** hook does not run at all — confirmed by
   instrumenting Xcode's own copy of both scripts to log before any early
   exit. So nothing writes the `.edited` marker, `stop_gate.sh` exits at its
   marker check on every Stop, and the gate never builds and never blocks.
   It fails open exactly as the convention requires, which is why four phases
   passed without anyone noticing: **a hook that fails open is silent when it
   is broken.**

   Two independent defects would each break tracking on their own, and both
   are real: the matcher `Edit|Write|MultiEdit` does not select Xcode's
   `mcp__xcode-tools__XcodeWrite`, and `track_swift_edits.sh` reads
   `.tool_input.file_path` while Xcode's tool sends `filePath`. Neither is
   the root cause: rewriting Xcode's copy of the matcher to `.*` still
   produced no PostToolUse invocation. Evidence:
   `.superpowers/sdd/2026-09-12-debt-items-2-5/item-2-report.md`,
   `item-2-probe.log`.

   **FIXED same day, 2026-09-12.** `stop_gate.sh` no longer depends on
   PostToolUse having run: when the marker is absent it reads the
   `transcript_path` the Stop payload already carries and scans it for writes
   to `.swift` files, accepting both `file_path` and `filePath`, and matching
   tool names on `Write|Edit` so `mcp__xcode-tools__XcodeWrite` is caught
   without enumerating hosts. It records how many transcript lines it has
   scanned, so a green build stays green instead of rebuilding on every Stop
   from the same old edits. `track_swift_edits.sh` accepts both key spellings
   too, for the hosts where PostToolUse does run.

   Verified end to end against the real fixture, not only in unit cases: a
   deliberately broken Swift file produced
   `{"decision":"block"}` carrying the actual compiler error, driven purely by
   the transcript path with no marker in play; fixing the file produced a
   silent exit 0 and cleared the marker. `pipeline/test_stop_gate.sh` covers
   10 cases / 17 assertions offline, including fail-open with `jq` hidden and
   the rebuild-loop regression.

   **CONFIRMED IN XCODE the same day.** Re-imported, then asked Xcode's agent
   for an edit that cannot compile. The gate built, failed, and blocked the
   completion claim in 27 s. Filesystem evidence, not the agent's self-report:
   a `.edited` marker naming `ContentView.swift`, a `.scanned` watermark of 24
   lines, and a 30 KB build log carrying
   `ContentView.swift:9:26: error: cannot convert value of type 'String' to
   specified type 'Int'` — all under
   `~/Library/Developer/Xcode/CodingAssistant/ClaudeAgentConfig/plugins/data/apple-studio-inline/stop-gate/`,
   copied to `item-2-xcode-confirmed/`. **This item is closed.**

   Detail worth keeping: Xcode's `filePath` arrives **project-relative**
   (`StudioFixture/StudioFixture/ContentView.swift`), not absolute. The gate
   only needs to know a Swift file changed, so it matches either way — but any
   future hook that tries to *resolve* that path must not assume absolute.

5. **SwiftUI / Animation Hitches instrument path — unverified (found
   2026-09-02, Phase 6 Task 9).** The Time Profiler half of the performance
   workflow was verified end to end with real before/after numbers (4961 ms ->
   1246 ms in the planted function, identified from the trace rather than from
   prior knowledge). The SwiftUI half was not: the fixture's SwiftUI scene never
   activated in the execution session — `RowView.body`, instrumented to log
   every invocation, recorded **zero** with the process at **0.0% CPU** across
   four launch methods (direct, `open(1)`, under a pty, and after `osascript`
   activation, each after killing prior instances to defeat bundle-ID reuse).
   `List` is lazy, so rows that never render never compute, and a list that
   never renders cannot hitch.

   Untested as a result: the **Animation Hitches** template, the
   commit-hitch/render-hitch split, and the **SwiftUI** instrument's View Body
   Updates / Update Groups / Show Causes lanes.
   `plugin/skills/apple-performance/references/swiftui-performance.md` ships on
   doc fidelity and snippet compilation alone — it is the only file in the
   plugin with no runtime exercise behind it.

   **Trigger: the next time anyone runs Xcode interactively on a SwiftUI
   project.** Product > Profile with the Animation Hitches and SwiftUI
   templates, and confirm the documented lanes show what the reference says
   they show. This needs a human at a GUI session; it is not automatable from a
   headless shell, and repeated attempts to force it were the wrong instinct.
   Evidence:
   `.superpowers/sdd/2026-09-02-phase6-intelligence-performance/task-9-report.md`.

   **HALF CLOSED 2026-09-12.** Run on an iPhone 16 Pro Max (iOS 27.0) from the
   Instruments GUI, with the regression re-planted as a 400-row `List` whose
   rows cost ~6 ms each. **Animation Hitches: verified** — 79 hitches, and the
   commit/render split reads as 73 frames flagged in the `updates` lane against
   1 in `renders`, which is where the planted app-side cost belongs. Three
   claims were corrected in the shipped references as a result: hitches are
   **not** labelled "commit" or "render" (the column is *Potential Issue*, e.g.
   "Potentially expensive app update(s)"); the SwiftUI lane names in both our
   file and Apple's live doc are stale against Xcode 27, which shows *Update
   Groups*, *Long View Body Updates*, *Long Representable Updates*, *Other Long
   Updates*; and the "blue = your objects, gray = system" claim about Show
   Causes is unsourced and was removed. Both files now carry a `gui-verified:`
   header line.

   **The SwiftUI half remains unexercised, for a new reason.** That template
   recorded nothing — twice, 29.5 s of scrolling, zero rows in all 20 tables
   including `time-profile`, with "No Data" in the GUI and after clearing the
   toolbar filter — on the same device and session where Animation Hitches
   captured 275 MB. **Next trigger: one run with the scheme's Profile action
   set to Debug** (Profile builds Release by default); if the SwiftUI
   instrument needs a debuggable build, that is both the explanation and a line
   the reference should carry. Evidence:
   `.superpowers/sdd/2026-09-12-debt-items-2-5/item-3-report.md`.

   **STILL OPEN at the close of Phase 7 (2026-09-12) — the trigger was not
   consumed.** The Phase 7 spec named this phase's real exercise as the
   occasion to run the SwiftUI template with the scheme's Profile action set to
   Debug. That did not happen. The exercise was split: Task 3a ran the
   automatable half in the Simulator — a drag-to-dismiss surface, both
   projections logged, 48 flicks — and deliberately ran no Instruments session,
   because the SwiftUI template's failure is a GUI-and-device symptom that a
   headless simulator run cannot reproduce or refute. Task 3b, the device half,
   is Michael's and is outstanding. **The trigger stands exactly as written
   above** — one run, Profile action set to Debug — and is not renewed on new
   grounds, extended, or weakened by having been named in a phase spec and not
   reached. Evidence that the simulator half ran without it:
   `.superpowers/sdd/2026-09-12-phase7-fluid-interfaces/task-3a-report.md`,
   `task-3a-commands.log`.

   **The rest of Task 3b is item 10**, added at the same close: the physical-device
   flicks and the feel judgment. They are tracked separately so that this item's
   trigger — one run, Profile action set to Debug — is not silently renewed or
   broadened by being bundled with them. Whoever picks up one should read the other;
   both need the same human at the same GUI session.

6. **The eval harness can write to the fixture despite `--allowedTools`
   (found 2026-09-02, Phase 6 Task 10).** The sweep runs
   `claude --plugin-dir ... --allowedTools "Skill Read"` from
   `~/Projects/StudioFixture`. That does **not** stop the session from creating
   and modifying files: the Phase 6 sweep left nine source files, a `build/`
   directory, and modified `ContentView.swift`/`StudioFixtureApp.swift` behind,
   each traceable to a specific eval prompt. Fully restored with
   `git clean -fd` + `git restore .`.

   Phases 3-5 ran the same harness against the same fixture on the assumption
   that `--allowedTools` bounded it. **Action for the next phase that runs
   evals:** check `git -C ~/Projects/StudioFixture status --porcelain` in the
   *closing* verification pass, not only after the task that deliberately
   touches the fixture — this was caught only because the final pass re-checked
   rather than trusting an earlier revert. A dirty fixture does not invalidate
   trigger-eval verdicts (they depend on which skill fires, not on file
   contents), but it would quietly contaminate any prompt that reads the
   project. Evidence:
   `.superpowers/sdd/2026-09-02-phase6-intelligence-performance/task-10-evals/README.md`.

   **CLOSED 2026-09-12 — enforced rather than remembered.** The driver is now
   `pipeline/run_evals.py`, and the check is behavior: it reads the fixture's
   git status before the sweep, after **every** prompt, and at close; it
   attributes writes to the prompt id that made them, restores the tree, and
   exits non-zero. It also refuses to start on a dirty fixture, because writes
   made during a sweep that began dirty cannot be attributed. The other two
   Phase 6 harness defects are carried as behavior too — stdin at `/dev/null`
   for the leak, and `--max-turns 6` by default, with an `error_max_turns` run
   reported in its own column rather than scored as a silent miss.
   `pipeline/test_run_evals.sh` self-tests four cases offline against a
   throwaway repo (12 assertions), and a live sweep of three Phase 6 prompts
   reproduced their recorded verdicts exactly. Evidence:
   `.superpowers/sdd/2026-09-12-debt-items-2-5/item-4-selftest.log`,
   `item-4-live-sweep/results.tsv`.

   **Amended 2026-09-12, Phase 7 Task 4 — the cause is now known, and it reaches
   further than the fixture.** The guard above still holds: 8 of 35 prompts wrote
   to the fixture, every write was attributed to its prompt, the tree was restored
   and the driver exited non-zero. But the sweep also showed **why** the writes
   happen. `--allowedTools "Skill Read"` does not restrict tool use at all —
   `Bash` ran in essentially every session in the sweep, visible as `tool_use`
   blocks in the transcripts. It is not that writes slip past an allow-list; there
   is no effective allow-list.

   Two consequences, both measured rather than reasoned:

   - **A session can leave the fixture entirely, and writes landed in a real
     project.** `xcode-fire` ("Run the test suite for BreeziTip") searched
     StudioFixture, found nothing, walked up to `~/Projects` and then `~`, and
     located `~/BreeziTip/Projects/breezitip_new` — an unrelated real project.
     **The escape scales with the turn budget.** In the sweep, at `--max-turns 6`,
     it exhausted its turns on `ls`/`grep` reconnaissance and executed nothing
     (`error_max_turns`, 7 turns). In the `--max-turns 12` rerun it had budget to
     act: it `cd`'d into the project, ran `bun run db:migrate`, then `bun run
     test`, and returned `success` at 15 turns. Raising the cap enlarges the blast
     radius, not just the runtime.

     **Writes did land**, at 18:30:06–18:30:18, inside that session: miniflare D1
     state under `.wrangler/state/v3/d1/miniflare-D1DatabaseObject/*.sqlite-{shm,wal}`,
     regenerated sources **inside the source tree** at
     `src/lib/paraglide/messages/*.{js,d.ts}`, and `.svelte-kit/generated/*`. The
     substance is benign — build artifacts and local dev state, no remote writes,
     no surviving process — but the original note here claimed "nothing was
     damaged" on the strength of a `git status` check, and **that check could not
     have seen any of it**: every one of those paths is gitignored, confirmed with
     `git check-ignore`. An empty `git status` in a repo with a real `.gitignore`
     is not evidence that nothing was written. Corrected 2026-09-12 in the same
     pass that made the claim. Do not put a prompt naming a real project outside
     the fixture into a sweep corpus.

     **The prompt is gone, 2026-09-12, at the close of Phase 7.** Leaving the rule
     here while the prompt stayed in the corpus meant the next sweep would have run
     it again — and the corpus ships to users, so a private project name was also
     going out in every install. `plugin/skills/xcode-loop/evals/triggers.md:4` now
     reads **"Run the test suite for this project and show me the failures"**,
     which is verbatim the `diag-xcode` probe that routed to `xcode-loop` in this
     phase's diagnostic run, so the replacement is measured rather than assumed
     (`task-4-evals-diagnostic/prompts.tsv:9`, `results.tsv:4`). The historical
     records of the escape keep the original wording on purpose: it is what ran.
   - **Prompts that name code the fixture does not have fail for a reason that
     has nothing to do with routing.** `anim-fire-8` ("this sheet"), `test-fire`
     ("this view model") and `xcode-fire` ("BreeziTip") each sent the session
     hunting for a file in a bare Xcode template. All three reproduce at
     `--max-turns 12`, so this is not turn exhaustion.

     **The mechanism is not "it never reached the answering step" — that was the
     first reading and it is wrong.** Only `test-fire` behaves that way, ending
     "I'd need to know what it should do rather than invent behavior to test".
     `anim-fire-8` **did** reach an answering step in both runs (`success`, 7
     turns at the 6-cap and 8 at the 12-cap) and answered from priors with three
     to four ranked hypotheses **without ever loading the skill**; `xcode-fire` at
     12 turns answered in the wrong repository. The accurate statement is that a
     missing referent shifts the session into **answering blind from priors**
     rather than into loading the skill. That is a more interesting failure than
     turn exhaustion, and a worse one: the output looks like a confident answer.

     All three pass when the same question is asked in how-to form —
     `diag-sheet`, `diag-test`, `diag-xcode`, 3/3, same skills and settings — but
     **none of the three is a clean single-variable control.** `diag-sheet` also
     adds "drag-to-dismiss" and `diag-test` also adds the literal skill name
     "Swift Testing", so each moves the referent *and* the vocabulary. `diag-xcode`
     was described here as swapping the referent alone, and **that was wrong**,
     corrected 2026-09-12 by diffing the two prompt files rather than re-reading the
     sentence: the sweep asks "Run the test suite for BreeziTip"
     (`task-4-evals/prompts.tsv:38`) and the probe asks "Run the test suite for this
     project **and show me the failures**" (`task-4-evals-diagnostic/prompts.tsv:9`),
     so it appends a clause as well as swapping the referent. It is the closest of
     the three and still not clean. The conclusion above rests on the transcripts —
     `anim-fire-8` answering blind without loading the skill — and not on any of
     these probes; they are weaker evidence than a 3/3 suggests.

   **Trigger: before the next sweep, walk the corpus for prompts whose referent
   the fixture does not contain**, and either seed the fixture with that code or
   mark the prompt as fixture-dependent. A prompt that cannot run in the fixture
   produces a FAIL that looks exactly like a skill miss, and "fixing" it by
   editing a skill description is the Phase 6 mistake in a new costume. Evidence:
   `.superpowers/sdd/2026-09-12-phase7-fluid-interfaces/task-4-evals/README.md`,
   `task-4-evals/results.tsv`, `task-4-evals-rerun/results.tsv`,
   `task-4-evals-diagnostic/results.tsv`.

7. **The snippet ship gate was never run backwards over Phases 1-5 (found
   2026-09-12, Phase 7 planning).** `pipeline/typecheck_snippets.py` was
   written in Phase 6 and run only over Phase 6's own output, which passed
   22/22. Running it across every shipped reference gives **28/48 clean** —
   20 failures across 13 files, every one of them authored in Phases 1 to 5.
   Zero failures in Phase 6 files. Breakdown: `apple-macos` 7,
   `apple-animations` 5, `apple-design` 3, `swift-testing` 3,
   `swift-concurrency` 2.

   **Not all of them are defects, and that is the point — nobody has triaged
   them.** The one in `apple-design/references/animation-taste.md` is
   `@State private var committedOffset: CGFloat = 0` at top level, which
   fails as `'nonmutating' is only valid on methods` because the fragment has
   no enclosing `View`. That is a framing artifact and the fix is to show the
   struct. A different failure might be an invented symbol, which is what the
   gate exists to catch. The two are indistinguishable from the count alone.

   **Trigger: triage every outstanding failure in the phase after Phase 7**,
   one pass, each classified as framing artifact or reference defect before
   anything is edited. **The count is 19, not the 20 written here** — Phase 7
   fixed the single `animation-taste.md` failure, because Phase 7 edits that file
   and would otherwise leave a known-red file redder, and touched none of the
   other 19. The number is stated once, in the corrected baseline below; this
   paragraph deliberately no longer carries a second copy of it, because it
   carried 20 while the amendment carried 19 and a scanner reading only one of
   them got it wrong. **19 is the live figure.**

   Related, same date: `typecheck_snippets.py`'s `FRAMEWORK_HINTS` had no
   entry for CoreGraphics, so a snippet using `CGFloat` and no SwiftUI type
   failed with "cannot find type 'CGFloat' in scope" — which reads exactly
   like an invented symbol. Fixed in Phase 7 planning by adding a
   `CoreGraphics` hint and extending the SwiftUI hint to cover gesture and
   animation types. The 28/48 baseline above is identical before and after
   that fix, so it changed no verdict; it removed a false-failure mode.

   **Baseline corrected 2026-09-12 at the close of Phase 7 — it is now 32/51,
   and the untriaged count is 19, not 20.** The 28/48 figure above was measured
   before Phase 7 wrote anything, and Phase 7 moved it twice. Task 1's new
   `fluid-interfaces.md` added three blocks, all passing (48 -> 51, 28 -> 31).
   Task 2's `@State` framing fix converted the single pre-existing failure in
   `apple-design/references/animation-taste.md` (31 -> 32), which is the one
   repair this item authorized. 51 - 32 = 19 outstanding, and the arithmetic
   closes: 20 - 1 = 19.

   Re-measured rather than derived, with the same command as the original:
   `python3 pipeline/typecheck_snippets.py plugin/skills/*/references/*.md
   plugin/skills/*/references/primers/*.md` -> `TOTAL: 32/51 snippets typecheck
   clean`. Revised breakdown, now 19 failures across **12** files rather than 20
   across 13 — `animation-taste.md` has left the list entirely: `apple-macos` 7
   (`mac-app-structure` 3, `mac-sandbox-and-files` 2, `appkit-interop` 1,
   `mac-windows-menus-commands` 1), `apple-animations` 5
   (`transitions-and-matched-geometry` 3, `scroll-and-visual-effects` 2),
   `swift-testing` 3, `apple-design` 2 (both `accessibility.md`),
   `swift-concurrency` 2. Zero failures in Phase 6 and Phase 7 files.
   **The trigger is unchanged: triage all 19 in the phase after Phase 7**, one
   pass, each classified as framing artifact or reference defect before anything
   is edited. 19 is the single live count for this item; the trigger paragraph
   above defers to it rather than restating it. Evidence:
   `.superpowers/sdd/2026-09-12-phase7-fluid-interfaces/task-4-typecheck-repowide.log:4627`
   (the `TOTAL:` line), summarized in `task-4-typecheck-summary.txt:1-18`.

   **Phase 9 (2026-09-30).** Item 7's trigger — triage in the phase after
   Phase 7 — passed in Phase 8 unaddressed. Phase 9 triaged the two
   `apple-design` failures. Both are framing artifacts, each paired with a
   reference defect: a deprecated `accentColor`, and `AnyView` in a ternary.
   Phase 9 fixed both. Evidence:
   `records/2026-09-30-phase9-adaptive-layout/task-3-a11y/triage.md`. 17
   failures remain, none in `apple-design`. The trigger stands: triage them
   in the next phase.

8. **The SDD tooling rewrites `.superpowers/sdd/.gitignore` to `*` on every
   invocation (found 2026-09-12, Phase 7 Task 0; root cause found Task 1).**
   `scripts/sdd-workspace:39` in the superpowers `subagent-driven-development`
   skill does `printf '*\n' > "$base/.gitignore"` unconditionally, with no
   existence check and no merge. That reverts the deliberate-tracking version
   committed in `2ec677c`, whose own comment says "If the tooling rewrites this
   file back to `*`, that is the regression to fix". Verified in both installed
   copies, 6.2.0 and 6.3.0, at the same line.

   **It is not one script, it is three.** `scripts/task-brief:24` and
   `scripts/review-package:28` both shell out to `sdd-workspace` to derive the
   workspace path, so extracting a task brief and building a review package each
   clobber the file too. A phase that never calls `sdd-workspace` directly still
   triggers it once per task and once per review round.

   **The failure mode is silence.** Nothing errors and nothing is deleted; the
   evidence simply stops appearing in `git status`, so the commit that was
   supposed to carry it is made without it. In Phase 7 it fired at least three
   times and Task 0's evidence was missing from `e5885eb` as a result, restored
   in `b2fc721` only because the controller re-read the file rather than
   trusting the status output. This repo cites those logs by path from
   `docs/deferred.md` and from every spec's verification table (CLAUDE.md:
   "Every verification claim cites a log here"), so a citation that resolves to
   nothing outside this machine is a broken record.

   **Trigger — a standing check, not a Phase 7 incident.** At the close of any
   phase that runs `sdd-workspace`, `task-brief`, or `review-package`, run
   `git diff --stat .superpowers/sdd/.gitignore`; a non-empty diff means the
   tooling won and the file must be restored with
   `git checkout .superpowers/sdd/.gitignore` before the closing commit. Also
   re-check it whenever `git status` appears not to see files that were just
   written under `.superpowers/sdd/`.

   **There is also a bypass, which beats detecting it afterwards.** Both wrapper
   scripts skip `sdd-workspace` entirely when handed an explicit output path:
   `task-brief:21-24` is `if [ $# -eq 3 ]; then out=$3; else dir=$(sdd-workspace
   ...)`, and `review-package:25-28` is the same with `$# -eq 4`. So passing the
   destination as the final argument avoids the clobber for two of the three
   scripts; only `sdd-workspace` invoked directly has no escape. Confirmed in
   practice this phase — the Task 4 review package was built with an explicit path
   and the tracked `.gitignore` survived it, the first time this phase it did.
   Upstream fix if it is ever worth carrying: make the `printf` conditional on the
   file not already existing. Evidence:
   `.superpowers/sdd/2026-09-12-phase7-fluid-interfaces/progress.md:66-76` and
   `:105-109`.

9. **`apple-intelligence` takes a Foundation Models *performance* question that
   its own eval corpus assigns to `apple-performance` (found 2026-09-12, Phase 7
   Task 4).** `apple-intelligence/evals/triggers.md` lists
   "Why is my Foundation Models feature so slow?" under **Should NOT fire**, with
   the reason written beside it: "apple-performance — profiling, not
   implementation". It fires anyway. Reproduced at `--max-turns 6` and again at
   12, and it is not a fixture artifact — the session loaded the skill first and
   went to the references, rather than hunting for code and giving up.

   Not caused by Phase 7, which changed neither skill's description; both shipped
   in Phase 6 and this is the first sweep to sample that particular boundary. The
   bleed is one-directional and the opposite boundary is clean: `perf-not`
   ("Make this card flip with a spring animation") correctly routes away from
   `apple-performance` to `apple-animations`, and the Phase 7 addition `anim-not-5`
   ("Why does my ScrollView stutter when I scroll fast?") correctly routes away
   from `apple-animations` to `apple-performance`.

   **Not fixed here, deliberately.** One sampled prompt is thin evidence for
   editing either description, and description edits made in response to a single
   eval result are the failure mode Phase 6 recorded. **Trigger: sample this
   boundary with three prompts in the next phase's sweep** — "why is it slow",
   "why does it hitch", "why does first token take so long". If two or more bleed,
   add the profiling-versus-implementation split to `apple-intelligence`'s
   description; if only this one does, record the prompt as a known ambiguity and
   leave both skills alone. Evidence:
   `.superpowers/sdd/2026-09-12-phase7-fluid-interfaces/task-4-evals/results.tsv`
   (row `ai-not`), `task-4-evals/ai-not.log`, `task-4-evals-rerun/ai-not.log`.

10. **Phase 7's real exercise ran in the Simulator only — the device half and the
    feel judgment are outstanding (found 2026-09-12, Phase 7 close).** The Phase 7
    spec's definition of done asked for four things: build a drag-to-dismiss
    surface, implement both projections, measure an identical flick under each,
    **and confirm the ratio on a device rather than in arithmetic**. Task 3a
    delivered the first three in the Simulator — 1.996000 across 48 flicks, both
    directions, 201–2125 pt/s, min 1.995999, max 1.996000, with
    `predictedEndTranslation` implying exactly 0.250000 s of travel on 48 of 48 —
    and found a real defect in the shipped example while doing it. Task 3b, the
    human half, did not run. It is recorded here because `docs/deferred.md` is
    where this repo keeps its not-now items with triggers, and until now the only
    record of the outstanding two-thirds was the phase spec's "Carried forward"
    list and the SDD ledger. **It is the phase's largest known-incomplete item and
    it was the hardest to find.**

    Three things are owed, and none is a re-run of what 3a did:

    - **Flicks on a physical device at representative velocities.** The Simulator
      synthesizes pointer events; a finger does not. The ratio is linear in
      velocity and provable at any velocity, so this is not expected to move the
      number — it is expected to confirm that real touch input produces the same
      `velocity` and `predictedEndTranslation` relationship. A device reading
      outside 1.995–1.997 would falsify the reference's central claim, and the
      stop-gate in `docs/plans/2026-09-12-phase7-fluid-interfaces.md:187` states
      it in that form.
    - **The feel judgment.** The spec's own words are "a gesture is felt, not
      read", and nobody has yet felt the difference between the two projections.
      The reference's central recommendation — use `project(initialVelocity:)` for
      anything that should feel like scrolling — is measured but not experienced.
      Task 3a flagged one item specifically for this attention: whether the
      pre-fix snap-back at release is visible to the eye, or only to the frame
      trace. Record the answer as judgment, explicitly labelled as such.
    - **Confirm or refute the mid-flight-grab limitation in the shipped example.**
      `fluid-interfaces.md:165-176` states, as a reading of the code and labelled
      unmeasured, that `DismissableCard` cannot be caught in flight: `lastOffset` is
      committed to `target` at release, so a finger landing on a flying card composes
      its translation against the destination and the card jumps by the remaining
      travel. **That is a second unmeasured reading about the same release boundary
      that already defeated two readers.** Task 1's re-reviewer read it, could not
      settle it, and flagged it; the controller read the same mechanism and ruled the
      `@GestureState` example in; Task 3a measured it and both readings were wrong —
      191–210 pt of snap-back on 12 of 12 flicks. The note is honestly labelled and
      stays either way, but it must not sit indefinitely as a reading nobody checks
      when checking it is a short run on a harness that already exists: touch the
      card while it is still springing and observe the first frame, the same way 3a
      observed the release frame. Reuse `task-3a-harness.log`'s setup rather than
      building a new one. If it is refuted, the scope note goes; if confirmed, it
      stops being a reading and gets the measurement beside it.

    **Trigger: the next time anyone runs this plugin's guidance against a real
    gesture on a real device** — which is also the first occasion on which these
    questions can be answered honestly. Nothing headless or simulated substitutes for
    the first two, and a phase that names this exercise without reaching it does not
    consume the trigger; Phase 7 named it and did not, which is exactly the failure
    this item exists to keep visible. (The third piece does not strictly need a
    device — it runs on 3a's Simulator harness. It is tracked here rather than split
    off because it is the same boundary, the same harness and the same sitting.)
    Evidence:
    `.superpowers/sdd/2026-09-12-phase7-fluid-interfaces/task-3a-report.md:1-20`,
    `:344-366` (the item flagged for 3b), `progress.md:53-62` (the 3a/3b split
    ruling, taken before Task 3 started), and items 10 and 11 of the verification
    append in `docs/specs/2026-09-12-phase7-fluid-interfaces-design.md`.

    **The Instruments SwiftUI-template run — the remaining piece of Task 3b — is
    item 5, not this item.** It is tracked separately on purpose: item 5's trigger is
    older, narrower and deliberately unrenewed, and folding it in here would have
    re-opened it on new grounds. Whoever picks up one should read the other.

11. **52 validator warnings on the catalog, 40 of them apple-studio's — measured
    2026-09-12, Phase 8 Task 6.** `bun run audit:strict` now reports `0 error(s), 52
    warning(s)` for the whole catalog, up from the 12 the catalog carried before
    this phase. All 40 new ones arrived with apple-studio: 16 `apple-frameworks`
    primer files nested a level deeper than the validator expects and the same 16
    not linked from that skill's `SKILL.md` (one warning line apiece, same file
    set — `references/primers/*.md`), 37 reference files over 100 lines with no
    table of contents in their first 30 lines, and one `swift-testing` description
    missing a `Use when...` trigger clause. None are errors, and `bun run audit`
    (non-strict) is unaffected — exit 0.

    **Trigger: revisit if `audit:strict` is ever made a commit gate, or if a
    reader reports trouble navigating a long reference.**

12. **`~/Projects/StudioFixture` cited in a shipped reference (found 2026-09-12,
    Phase 8 Task 6).** `xcode-loop/references/headless-commands.md:6-7` names the
    fixture app by a path on one machine, inside a verified-against statement
    ("Verified against a Multiplatform SwiftUI app fixture
    (`~/Projects/StudioFixture`, scheme `StudioFixture`, ...)"). It is a
    provenance citation, not an instruction, so it ships as it stands.

    **Trigger: rewrite it the next time that reference is revised for any other
    reason.**

    **Resolved 2026-09-30, Phase 9 Task 8.** Task 8 edited
    `headless-commands.md` for the Duo pose section and rewrote the citation.
    Line 6 now names the fixture with no machine-specific path. This item is
    closed. Evidence:
    `plugins/apple-studio/skills/xcode-loop/references/headless-commands.md:6-7`.

13. **`apple-design`'s trigger evals fail in both directions (found 2026-09-12,
    Phase 8 final fix wave).** A sweep of the skill's own
    `evals/triggers.md` prompts scored 9/14. Four of seven should-fire rows
    reached no skill at all: the session explored the fixture with file-reading
    tools first, concluded there was nothing to review, and answered directly
    without ever considering routing (`stop_reason: end_turn`, no `Skill` call).
    One should-not-fire row — "Design our brand color palette" — wrongly reached
    `apple-design`, which its own description disclaims in as many words.

    The sweep ran while a candidate description edit was in place, and that edit
    was reverted for want of evidence. But the three rows probing the edit's own
    content all passed, and the failures are independent of it, so this is
    pre-existing rather than anything Phase 8 introduced. Two reviewers reached
    that conclusion separately. Part of the should-fire failure is the known
    `--allowedTools` leak that lets `Bash` run regardless, but not all of it:
    `Read` alone would reach the same "nothing here to review" conclusion on a
    stock-template fixture, so a harness fix would not settle it.

    Evidence: `.superpowers/sdd/2026-09-12-phase8-catalog-migration/final-fix-evals/`
    in the archived `apple-studio` repository — the TSV, `results.tsv`, and all
    14 session logs.

    **Trigger: before any phase that edits `apple-design`'s description, and
    before trusting a trigger-eval pass rate on a fixture with no real UI in it.**

    **Phase 9 (2026-09-30).** The fixture now has a real screen.
    `MailboxScreen.swift` adds a mailbox with `NavigationSplitView`,
    `TabView`, and per-context toolbars. It is committed to StudioFixture at
    `5287d2c`. `triggers.md` gained four Duo should-fire rows and two Duo
    should-NOT-fire rows.

    The baseline sweep, with the description unedited, scored 11/16 PASS.
    Should-fire rows scored 6/10: fire-1 through fire-6 passed, and fire-7
    through fire-10, the four Duo rows, all failed. Should-NOT rows scored
    5/6: nofire-1 ("Design our brand color palette") failed, and the rest
    passed.

    Full evidence is in `task-6-evals/classification.md`. fire-7 and fire-10
    are genuine Duo routing misses. The session never invokes the skill, and
    it answers from priors or asks an avoidable clarifying question. fire-8
    is a genuine Duo routing miss too. The session calls `xcode-loop`
    instead of `apple-design`. fire-9 is a prompt-wording defect, not a
    routing miss. The model reads "gets cut off" as a claim about its own
    message and never engages the task. This reproduced outside the fixture
    and outside the harness. nofire-1 reproduces the Phase 8 brand-color
    finding unchanged.

    Because fire-7, fire-8, and fire-10 are Duo routing misses, Step 8's
    description edit was made. The post-edit sweep also scored 11/16. fire-7
    and fire-8 were fixed. But two rows that passed in the baseline failed
    after the edit. nofire-6 ("What screenshot sizes does the App Store need
    for iPhone Duo?") now called `apple-design` first. The added "iPhone
    Duo" wording pulled it in, before the session self-corrected to
    `app-release`. fire-5 ("Add a confirmation flow before deleting")
    stopped calling any skill at all, for reasons the wording change does
    not explain. Per Step 9's rule, a regression on a previously-passing row
    reverts the edit. **The description edit is reverted. SKILL.md carries
    no diff from before Step 8.**

    **Item 13 is not resolved.** Open should-fire rows are fire-7, fire-8,
    and fire-10 — genuine Duo routing misses. fire-9 counts as non-routing
    per its classification and does not block resolution. The open
    should-NOT row is nofire-1, the pre-existing brand-color miss, unaffected
    by this phase's edit.

    **Trigger for the next try:** find a change that fixes fire-7,
    fire-8, and fire-10. It must not pull `apple-design` ahead of
    `app-release` on release-logistics questions that merely mention iPhone
    Duo. Evidence: `records/2026-09-30-phase9-adaptive-layout/task-6-evals/`
    (`prompts.tsv`, `baseline/results.tsv`, `after-edit/results.tsv`,
    `classification.md`).

    **Phase 9 Task 10 (2026-10-01).** A revised pair of description edits
    was swept three times per row, not once as before. The `apple-design`
    skill's description gained the Duo/pose/fold wording, plus an App
    Store screenshots exclusion. The `app-release` skill's description
    gained an App Store screenshots and metadata clause.

    Row `ad-fire-9` no longer reads "Content gets cut off at the fold."
    It now reads "Part of my list is hidden where the screen folds," a
    fix for a prompt-corpus defect (not a routing question), per
    `task-6-evals/classification.md`.

    The `app-release` skill gained a matching should-fire row: "What
    screenshot sizes does the App Store need for iPhone Duo?" It mirrors
    `apple-design`'s existing should-NOT row of the same text.

    All four Duo should-fire rows held at 3/3 PASS: `ad-fire-7`, `ad-fire-8`,
    `ad-fire-9`, `ad-fire-10`. The baseline held none of them.

    One candidate regression surfaced: `ad-fire-5`, "Add a confirmation
    flow before deleting", scored 1/3 post-edit. A re-run baseline, against
    the pre-Task-10 descriptions in a worktree at `9f3c3a6`, scored 3/3 for
    the same row. The first pass treated this as a confirmed regression and
    reverted both edits without running Step 6's revision round. **That
    call was wrong and is corrected below.**

    **Fix round 1 (2026-10-01).** A review found the revert premature. All
    six `ad-fire-5` sessions, across the original sweep and the baseline
    re-run, showed the same tool access. All six ran the same initial
    `Bash` search, then a `Read` of `MailboxScreen.swift`. That shared
    condition cannot explain why only two of the six skipped `Skill`.
    "Tool leak" is not one of `.claude/rules/eval-harness.md`'s three
    categories: `max_turns`, fixture-dependent, or routing miss. The two
    failing sessions are routing misses by elimination
    (`task-10-routing/run-1/ad-fire-5.log`, `run-2/ad-fire-5.log`). The
    model chose `Bash`/`Edit` over `Skill` with turns still in budget. One
    session even named "HIG for destructive actions" in its own plan text,
    without ever routing to the skill that owns that guidance.

    Pooled across both Duo-wording tries, the original description scored
    4/4 on this row. That total is Task 6's single baseline run, plus
    Task 10's three baseline runs. The two Duo-heavy edits scored 1/4 on
    the same row. That total is Task 6's post-edit run, plus Task 10's
    first post-edit sweep. The split is too wide to call noise. At the
    time, no `apple-design` reference covered confirmation before a
    destructive action; `references/hig-patterns.md` § Modality covered
    alerts in general. The Phase 9 final review fix wave added that
    guidance to § Modality. Neither edit's description named confirmation
    dialogs, and both pushed "navigation and modality patterns" further
    from the front. Step 6's revision round applied, and had not been
    tried.

    The `apple-design` description was revised. Its modality clause now
    names "confirmation dialogs before destructive actions", and it gained
    a matching "Use when" trigger. `app-release`'s description returned to
    its Step 2 text, unchanged. The rows touching either skill's revised
    wording or boundary were swept three more times
    (`run-rev-1`..`run-rev-3`): the 16 `ad-*` rows, plus `ar-fire-8` and
    `ar-nofire-3`. All 18 rows held at 2/3 or better. `ad-fire-5` held 3/3,
    as did all four Duo rows. `ad-nofire-1` improved to 2/3, though it
    stays open either way, under the brief's standing exception. No
    candidate regression exists in the revision round. No row fell below
    its hold threshold, except the excluded `ad-nofire-1`.

    **Per the task's rule: no confirmed regression, and at least 1 of 4
    Duo rows holding (here, all 4 do). Decision: KEEP.** The revised
    `apple-design` description and the Step 2 `app-release` description
    ship. Full tally in `task-10-routing/tally.md`:

    - Original sweep: lines 1-41. Duo rows at lines 10-13 and 38-41.
      `ad-fire-5` at line 8. `ad-nofire-1` at line 14.
    - Baseline re-run (`ad-fire-5` only): lines 43-48.
    - Revision round: lines 50-79. Duo rows at lines 59-62 and 76-79.
      `ad-fire-5` at line 57. `ad-nofire-1` at line 63.

    **Item 13 is resolved for the Duo should-fire rows.**

    Rows `ad-fire-7`, `ad-fire-8`, `ad-fire-9`, and `ad-fire-10` all held
    at 3/3 in the revision round. No confirmed regression exists.

    Row `ad-fire-5` is no longer open. It held 3/3 under the revised
    description. Row `ad-nofire-1`, the pre-existing brand-color miss, stays
    open under its existing wording, per the brief's standing exception.
    It held only 2/3 even in the revision round, and is not claimed as
    fixed.

    **Trigger for the next try:** find a change that fixes `ad-nofire-1`
    (the brand-color miss). It must not lose any of `ad-fire-5`,
    `ad-fire-7`, `ad-fire-8`, `ad-fire-9`, or `ad-fire-10` — the five rows
    this round brought to a 3/3 hold. Evidence:
    `records/2026-09-30-phase9-adaptive-layout/task-10-routing/`
    (`prompts.tsv`, `run-1/`..`run-3/`, `run-rev-1/`..`run-rev-3/`,
    `baseline-ad-fire-5-*/`, `tally.py`, `tally.md`, `task-10-report.md`).

14. **Re-verify every iOS 27.1 claim at GA (found 2026-09-30, Phase 9).**
    `adaptive-layout.md` was compiled against a 27.1 beta SDK — build
    `27A9269`, recorded in `task-7-compile/sdk.log`. A beta API can be
    renamed before it ships. **Trigger: the first Xcode release whose
    iPhoneOS SDK is 27.1 non-beta** — re-run the gate and Task 8's probe.
    **Partly done 2026-12-30:** the gate and every closed, portrait state pass
    on iOS 27.3. The landscape, open, and partly folded states remain, and need
    Device Hub. See `records/2026-12-30-duo-recheck/results.md`.

15. **A camera primer for direction-aware capture (found 2026-09-30, Phase
    9).** Apple's "Choosing a camera by the direction it faces" and the
    iPhone Duo camera-accessory article are cited once in
    `adaptive-layout.md`. No AVFoundation primer exists in
    `apple-frameworks`. **Trigger: the first real app that captures photos
    or video on iPhone Duo.**

16. **App Store Connect upload support for Duo screenshots (found
    2026-09-30, Phase 9).** `app-store-submission.md` states that App Store
    Connect does not yet accept iPhone Duo uploads. **Trigger: Apple's
    screenshot specification page drops that note** — then delete the
    caveat.

17. **iPhone Duo pose control is GUI-only (found 2026-09-30/2026-10-01,
    Phase 9 Task 8).** Task 8's discovery class is B. `simctl` and
    `devicectl` can create, boot, and launch the Duo simulator. Neither
    exposes a pose or rotation command. Device Hub set every pose and
    rotation by hand, so the probe cannot run unattended. It did not cover
    `landscapeLeft`, right-to-left layouts, or the camera occlusion regions.
    **Trigger: the first `simctl` or `devicectl` release that sets iPhone
    Duo poses from the command line.** Re-run the probe unattended, and
    extend it to the uncovered cases. Evidence:
    `records/2026-09-30-phase9-adaptive-layout/task-8-probe/discovery.log`,
    `devicectl-cli.log`, `results.md`.

18. **`docc.py` drops term lists and leaks blank lines from tables (found
    2026-09-30/2026-10-01, Phase 9).** Two rendering gaps in
    `pipeline/docc.py`. First, it does not render `termList` nodes. On
    the SwiftUI and UIKit reserved-region pages, the list of region kinds
    does not print, so the output loses both kinds. Task 4 read the two
    kinds, `occlusion` and `division`, from the raw JSON. Second, its `table` branch keeps
    the blank lines from the paragraphs inside each cell, so each row
    breaks across several lines.
    The final review saw this on a HIG change log. The final review fix
    wave saw it again on four tables. Two are on the Alerts page: the
    keyboard-shortcut table and the change log. One is the button-style
    table on the Action sheets page. One is the change log on the
    Designing for iPhone Duo page.
    Before this item, the only standing record of the first gap was
    `pipeline/maps/apple-design-duo-live.md:76-83` (Known rendering
    gaps), beside a note in Task 4's report. The second gap had no
    record. **Trigger: the next distillation that fetches a page with a
    `termList` or a `table` node.** Render both node types, and add each
    to `pipeline/test_docc.py`. Evidence:
    `pipeline/maps/apple-design-duo-live.md:76-83`;
    `records/2026-09-30-phase9-adaptive-layout/final-review-fixes.md`.

19. **One unfetchable `apple-metal` page: a broken figure link (found
    2026-10-18, Phase 10 Task 4).** The manifest row
    `/documentation/metal/compute_passes/creating_threads_and_threadgroups`
    returns HTTP 404 for its `.md` file. The bare URL redirects (301) to
    `/documentation/metal/creating-threads-and-threadgroups`. That page is
    the real article. It is slice m01's row, and a reader read it in full.
    The underscore spelling is a broken figure link inside Apple's own
    article. No content is lost. The ledger row in
    `records/2026-10-18-phase10-games/ledger/m05.tsv` records the 404 and
    points here. **Trigger: Apple publishes a page at the underscore path.**
    Then fetch it, read it in full, and replace the ledger row. Evidence:
    `records/2026-10-18-phase10-games/task-1-manifest/manifest.tsv`.

20. **Two unfetchable `apple-games` pages: legacy kernel symbol pages
    (found 2026-10-18, Phase 10 Task 7).** The manifest rows
    `/documentation/kernel/1387446-sysctlbyname` and
    `/documentation/kernel/1462446-mach_absolute_time` return HTTP 404 for
    their `.md` files. The bare URLs return 200, but only the JavaScript
    shell. Both are numeric-ID symbol links from
    `/documentation/Apple-Silicon/addressing-architectural-differences-in-your-macos-code`.
    That page is slice g06's row, and a reader read it in full. Its notes
    (`notes/g06.md`) carry the game-relevant use of both symbols: probing
    CPU features with `sysctlbyname("hw.optional.<feature>")`, and scaling
    `mach_absolute_time()` ticks by `mach_timebase_info`. Little content is
    lost. They are function pages, and other sources cover each one. The
    SDK ships `usr/share/man/man3/sysctlbyname.3`. `mach_absolute_time`
    has no man page, but `/documentation/driverkit/mach_absolute_time`
    returns 200, and the SDK header `mach/mach_time.h` declares it. The two
    ledger rows in `records/2026-10-18-phase10-games/ledger/g09.tsv` record
    the 404s and point here. **Trigger: a writer states a claim that only
    one of these symbol pages would support.** Then read the man page, the
    DriverKit page, or the header in its place, and cite that. Evidence:
    `records/2026-10-18-phase10-games/task-1-manifest/manifest.tsv`.

21. **One unfetchable `app-release` page: the man-page reading article
    (found 2026-10-18, Phase 10 Task 7).** The manifest row
    `/documentation/os/reading-unix-manual-pages` returns HTTP 404 for its
    `.md` file and for its DocC JSON. It is linked from
    `/documentation/Security/notarizing-macos-software-before-distribution`.
    The article only explains how to read man pages. Reader r01 read the
    local man pages it points toward in its place: `codesign`, `spctl`,
    `hdiutil`, `pkgbuild`, `productbuild`, and `pkgutil`, plus each tool's
    help or usage text. No release-relevant content is lost. The ledger
    row in `records/2026-10-18-phase10-games/ledger/r01.tsv` records the
    404 and points here. **Trigger: Apple publishes the article again at
    that path.** Then fetch it, read it in full, and replace the ledger
    row. Evidence:
    `records/2026-10-18-phase10-games/task-1-manifest/manifest.tsv`;
    `records/2026-10-18-phase10-games/notes/r01.md`, section `(none)`.

22. **The eval driver's fixture guard misses a branch switch (found
    2026-10-18, Phase 10 Task 12).** `pipeline/run_evals.py` checks the
    fixture with `git status --porcelain` before the sweep, after every
    prompt, and at the close. After each prompt it restores the files with
    `git restore .` and `git clean -fd`. A branch switch leaves the
    porcelain output empty, so the guard does not detect it and does not
    undo it. In the Phase 10 baseline sweep, row `ar-fire-5` ("Set up push
    notifications - APNs keys, entitlements, the works") ran
    `git switch -c push-notifications` in StudioFixture, then wrote three
    files. The guard restored the files and left HEAD on the new branch.
    Rows 34-60 then ran with "Current branch: push-notifications" in each
    session's git context. The driver's closing check passed anyway.
    Row `conc-fire` took the branch name as the referent for "this". On a
    restored fixture it failed the same way without that bait, so the
    branch did not decide that verdict. It could decide the verdict of any
    prompt that reads the project. The controller restored the fixture by
    hand: it switched to `main` and deleted the branch, which pointed at
    the fixture's `main` commit, `5287d2c`. **Action:** the guard should
    record HEAD (`git rev-parse --abbrev-ref HEAD` and
    `git rev-parse HEAD`) and `git branch --list` before the sweep, and
    compare both after every prompt. On a difference it should switch
    back to the recorded branch, delete any branch the sweep created,
    attribute the change to the prompt, and exit non-zero, as it does for
    file writes. `pipeline/test_run_evals.sh` should gain a case for it.
    **Trigger: the next phase that runs `run_evals.py`, before its first
    sweep.** Evidence:
    `records/2026-10-18-phase10-games/task-12-evals/classification.md`,
    sections "`conc-fire`" and "Fixture writes";
    `raw/task-12-evals-session-logs.tar.xz`, file
    `baseline/ar-fire-5.log:51` (on the recording machine only).

23. **`swift-concurrency`'s `conc-fire` row fails on a missing referent
    (found 2026-10-18, Phase 10 Task 12).** "Should this be an actor or a
    @MainActor class?" passed in Phase 7. In Phase 10 it failed on a clean
    fixture: the session searched for a class, found none, and answered
    without loading the skill. The same question in how-to form ("How do I
    decide whether to use an actor or a @MainActor class?") loaded
    `swift-concurrency` first. Phase 10 changed nothing in
    `swift-concurrency`, so the controller recorded the row as a known-open
    prompt defect that does not gate (SDD ruling P43). That is the same
    missing-referent pattern as `test-fire` and item 13. It is unknown
    whether Phase 9's `MailboxScreen.swift` or a newer model caused the
    change. **Action:** reword the row to the how-to form, and re-run it
    through `run_evals.py`. **Trigger: the next phase that edits
    `swift-concurrency` or runs its trigger evals.** Evidence:
    `records/2026-10-18-phase10-games/task-12-evals/classification.md`,
    section "`conc-fire`", and `rerun-conc-fire/` and `diagnostic/` beside
    it.

24. **R6, the real notarization run, was skipped (found 2026-10-18,
    Phase 10 Task 10; SDD ruling P44).** R6 needs a Developer ID
    Application identity, and only a paid team's Account Holder can create
    one. Neither of the user's teams offered that certificate type in
    Xcode's Manage Certificates (team `2F7J72JV48` under Apple ID 1, team
    `ULQJ329QSN` under Apple ID 2). Most likely neither is a paid membership
    on which the user is the Account Holder. The machine has two `Apple
    Development` identities and no Developer ID identity. A
    `notarytool store-credentials` call returned HTTP 403, because it
    paired Apple ID 1 with Apple ID 2's team. Nothing was signed with
    Developer ID or submitted. `app-release/references/direct-distribution.md`
    marks the notarization steps "not runtime-checked: needs a Developer ID
    identity (deferred item 24)". The help-text spellings, `bundle.sh`, the
    ad hoc signature, the `spctl` rejection, and the packaging and ARCHS logs
    were checked and stand. These stay unverified:
    - the `id` and `status` keys of `notarytool submit -f json`, which the
      release block's step 6 reads with `plutil`;
    - the "Notarized Developer ID" source string in the final `spctl`
      assessment, which only the task brief gives;
    - the stapled `spctl --assess` acceptance itself;
    - whether the notary service accepts the `ditto -c -k --keepParent` zip
      with its AppleDouble `._` entries.

    **Trigger: the user has a Developer ID Application identity.** Then run
    the reference's one-time setup and release block on
    `pipeline/fixtures/metal-probe/build/MetalProbe.app`, per the Task 10
    brief's R6 sequence. That includes the stop before `notarytool submit`
    to confirm the team on screen. Reconcile the reference with the results,
    and replace the markers. Evidence:
    `records/2026-10-18-phase10-games/task-10-r6/report.md`, section
    "Closed without R6 (P44)"; `task-10-r6/identity.log`.

25. **The Developer ID column of the Game Center table is not
    runtime-checked (found 2026-10-18, Phase 10 Task 8).**
    `apple-games/references/game-center-and-online.md` tells a Mac game
    what a Developer ID build loses: Game Center, In-App Purchase, and Sign
    in with Apple. It also says that iCloud and push work only with an
    embedded Developer ID provisioning profile. Apple's macOS capability
    table is the source. This machine has no Developer ID identity, so no
    Developer ID build was made, and the file says so. Cost while open: a
    wrong row can make a game avoid a capability that works, or ship one
    that fails. **Trigger: the user
    has a Developer ID Application identity (the same trigger as item
    24).** Then sign a probe build with an embedded Developer ID profile,
    call one GameKit API and one iCloud API, and record each result.
    Evidence: `apple-games/references/game-center-and-online.md:30-64`.

26. **VoiceOver output for drawn menu elements is not runtime-checked
    (found 2026-10-18, Phase 10 Task 8).**
    `apple-games/references/game-design.md` gives an `NSAccessibilityElement`
    subclass for a button that a game draws in Metal, and names the UIKit
    counterpart. The Swift gate compiled the snippet. No VoiceOver session
    read the elements, because the check needs the GUI. Cost while open: a
    game can ship a menu that VoiceOver does not read. **Trigger: a phase
    that runs a GUI check with the user present.** Then run a small host
    view with VoiceOver on, on the Mac and on an iPhone or iPad, and record
    what VoiceOver reads. Evidence:
    `apple-games/references/game-design.md:331-370`.

27. **Whether a live window resize is an event-tracking loop is not
    runtime-checked (found 2026-10-18, Phase 10 Task 8).**
    `apple-games/references/game-loop-and-threading.md` tells a Mac game to
    add its main-thread display link for `.default` and `.eventTracking`,
    because a modal mouse-drag loop runs the run loop in `.eventTracking`.
    It does not state whether a live resize is such a loop. That needs a
    window that a person resizes. Cost while open: a game that adds its link
    for `.default` only can stall during a resize. The advice to add both
    modes avoids the stall either way. **Trigger: a phase that runs a GUI
    check with the user present.** Then log the run loop's current mode from
    the link's callback during a live resize. Evidence:
    `apple-games/references/game-loop-and-threading.md:68-73`.

28. **The HUD's Game Mode indicator is not runtime-checked (found
    2026-10-18, Phase 10 Task 8).**
    `apple-games/references/game-loop-and-threading.md` tells a reader to
    confirm Game Mode in the Metal Performance HUD. The HUD draws over the
    game's window, so reading it needs the GUI. Cost while open: a reader
    can look for an indicator that the HUD shows differently or not at all.
    **Trigger: a phase that runs a GUI check with the user present.** Then
    run a full-screen build with `LSSupportsGameMode` and the HUD on, and
    record what the HUD shows.
    Evidence: `apple-games/references/game-loop-and-threading.md:737-748`.

29. **The Metal 4 GPU-driven frame shape is not runtime-checked (found
    2026-10-18, Phase 10 Task 5).**
    `apple-metal/references/compute-and-gpu-driven.md` gives the per-frame
    order for GPU encoding into an indirect command buffer. That order is
    reset, barrier, culling dispatch, barrier, an optional optimize, and then
    a consumer barrier before the render pass executes the commands. The
    snippet compiles. No probe ran it, so no run shows that each barrier is
    needed or that the barriers are enough. Cost while open: a missing
    barrier gives intermittent wrong draws, which are hard to trace to the
    reference. **Trigger: the next phase that extends
    `pipeline/fixtures/metal-probe/`.** Then add a culling-and-ICB frame to
    the probe. Run it under API and Shader Validation, and compare its output
    with a CPU-encoded frame. Evidence:
    `apple-metal/references/compute-and-gpu-driven.md:310-366`.

30. **Writing an ICB's `gpuResourceID` into a Tier 2 argument buffer is not
    runtime-checked (found 2026-10-18, Phase 10 Task 5).**
    `apple-metal/references/compute-and-gpu-driven.md` names two host routes
    that give a kernel its `command_buffer`. The documented route is
    `MTLArgumentEncoder.setIndirectCommandBuffer(_:index:)`. The other route
    writes `icb.gpuResourceID` into a Tier 2 struct, and the file marks it
    not runtime-checked. Cost while open: a reader who takes the second route
    can get a kernel that writes to no ICB. **Trigger: the probe work in item
    29.** Then encode the same culling kernel both ways and compare the draws.
    Evidence: `apple-metal/references/compute-and-gpu-driven.md:368-371`.

31. **The Apple7–8 acceleration-structure build path is an inference (found
    2026-10-18, Phase 10 Task 5).**
    `apple-metal/references/compute-and-gpu-driven.md` reads the Feature Set
    Tables' "address-driven acceleration structure builds" row (Apple9) as
    the gate on the `MTL4…` build path. On Apple7 and Apple8 it sends the
    build through `MTLAccelerationStructureCommandEncoder`. This Mac is
    Apple9, so neither branch below Apple9 ran. Cost while open: on an M1 or
    M2, the Metal 4 build path can work, and then the Metal 3 detour is not
    necessary. It can also fail in a way the file does not predict.
    **Trigger: access to an Apple7 or Apple8 Mac, or a newer Feature Set
    Tables release that states the gate.** Then build one acceleration
    structure each way on that GPU and record what happens. Evidence:
    `apple-metal/references/compute-and-gpu-driven.md:585-589`.

32. **A Metal 4 queue capture scope as `defaultCaptureScope` is not
    runtime-checked (found 2026-10-18, Phase 10 Task 5).** On macOS 27.0.1,
    a scope from `makeCaptureScope(commandQueue:)` with an
    `MTL4CommandQueue` crashed `startCapture(with:)` when it was the
    `captureObject` (runtime-checked).
    `apple-metal/references/gpu-debugging-and-profiling.md` sends readers to
    the device scope. It leaves open whether the queue scope works as
    `defaultCaptureScope` behind Xcode's Capture button, which needs the GUI.
    Cost while open: readers must avoid the queue scope everywhere.
    **Trigger: a GUI check with the user present, or a macOS update.** Then
    set the queue scope as `defaultCaptureScope` and press Capture in Xcode.
    Re-run the crash case too.
    Evidence: `apple-metal/references/gpu-debugging-and-profiling.md:239-247`.

33. **A `gpucapture` Queue boundary on an `MTL4CommandQueue` is not
    runtime-checked (found 2026-10-18, Phase 10 Task 5).** The `gpucapture`
    man page describes Device and Queue boundaries in terms of
    `MTLCommandBuffer`. A Device boundary captured Metal 4 command buffers.
    No run tried a Queue boundary on a Metal 4 queue. Cost while open: a
    reader who picks the Queue boundary for a Metal 4 engine can get an empty
    or failed capture. **Trigger: the next phase that runs the R2 capture
    steps.** Then run `gpucapture boundaries` on the probe, start a capture
    on its Queue boundary, and open the trace with `gpudebug`. Evidence:
    `apple-metal/references/gpu-debugging-and-profiling.md:256-285`.

34. **Debug Executable on a bare executable is not runtime-checked (found
    2026-10-18, Phase 10 Task 5; SDD ruling P33).**
    `apple-metal/references/cpp-and-rust.md` offers **Debug > Debug
    Executable** for a one-off capture of a binary that Xcode did not build.
    Apple's page describes choosing an app bundle. Nobody chose a bare
    command-line executable, because the check needs the GUI. The Task 6
    checkpoint offered this GUI step, and it was not run. Cost while open:
    the route can fail for a cargo or `clang++` binary, and the reader must
    then fall back to an External Build System target. **Trigger: a phase
    that runs a GUI check with the user present.** Then debug the R5 C++
    host's binary through Debug Executable with GPU Frame Capture on, and
    record whether a capture attaches. Evidence:
    `apple-metal/references/cpp-and-rust.md:508-513`.

35. **The scheme's GPU Frame Capture "Automatically" setting is an inference
    for external builds (found 2026-10-18, Phase 10 Task 5).**
    `apple-metal/references/cpp-and-rust.md` tells a reader to set GPU Frame
    Capture to **Metal** on an External Build System scheme. Its reason is
    that **Automatically** decides from whether the target links Metal, and
    Xcode does not see this target link anything. No GUI run checked that
    reasoning. Cost while open: none for a reader who follows the advice.
    The inference only explains the advice. **Trigger: the GUI check in item
    34.** Then run the R5 External Build System scheme with the setting at
    Automatically, and record whether a capture attaches. Evidence:
    `apple-metal/references/cpp-and-rust.md:561-568`.

36. **The CMake routes are not runtime-checked (found 2026-10-18, Phase 10
    Task 5).** CMake is not installed here, and Phase 10 installs nothing.
    `apple-metal/references/cpp-and-rust.md` describes two routes from
    Apple's Hydra sample: generate an Xcode project with CMake, or call
    `cmake --build` from an External Build System target. Cost while open: a
    wrong flag in the generator step fails loudly at the reader's first run.
    The External Build System route is checked with cargo, and only the
    build tool differs. **Trigger: CMake is installed on the authoring
    machine.** Then run both routes on the R5 C++ host and record each one's
    result. Evidence: `apple-metal/references/cpp-and-rust.md:513`,
    `:598-604`.

37. **metal-cpp and objc2-metal behaviour before OS 26 is an inference
    (found 2026-10-18, Phase 10 Task 5).** The Metal 3 section of
    `apple-metal/references/cpp-and-rust.md` says that neither binding checks
    availability at compile time. It says that metal-cpp's `supports…()`
    calls return `false` when a selector is missing. It also says that a
    direct `MTL4` call then fails at run time. The
    file marks this an inference. Every run in this phase was on macOS
    27.0.1. Cost while open: an engine that relies on a `false` result for
    its fallback can crash on an older OS instead. **Trigger: access to a
    Mac or a virtual machine on macOS 15 or earlier.** Then run both hosts'
    Metal 4 check there and record what each call does. Evidence:
    `apple-metal/references/cpp-and-rust.md:713-727`.

38. **The dynamic-tracing signpost category is not runtime-checked (found
    2026-10-18, Phase 10 Task 9).**
    `apple-performance/references/profiling-workflow.md` says, from the SDK
    header, that the category `OS_LOG_CATEGORY_DYNAMIC_TRACING` keeps
    signposts off and `os_signpost_enabled` false until a tool such as
    Instruments records. That makes per-frame signposts almost free in
    normal play. The file says it has not runtime-checked that category.
    Cost while open: if the header overstates the effect, per-frame
    signposts cost more in shipped builds than the file implies. **Trigger:
    the next phase that edits `profiling-workflow.md` or the metal-probe
    fixture.** Then log `os_signpost_enabled` for that category with and
    without an Instruments recording, and time a signpost loop both ways.
    Evidence: `apple-performance/references/profiling-workflow.md:318-323`.

39. **The Swift gate passes a platform-wrapped block as empty code
    (found 2026-10-18, Phase 10 Task 8; SDD ruling P38).**
    `pipeline/typecheck_snippets.py` compiles each block for each listed
    target. A block passes when it compiles on at least one of them. A
    block inside `#if os(iOS)` is empty code on macOS, so it passes there
    even when its iOS code does not compile. In a file that lists
    macOS only, nothing compiles the iOS code at all. Task 13 reproduced
    both cases with a deliberate type error. Ruling P38 keeps iOS-only
    snippets in dual-target files unwrapped for that reason, and their prose
    tells readers to wrap them. Cost while open: a writer who wraps a block
    ships it unchecked on its real platform, and the gate prints PASS. Only
    the target name in the PASS line shows it. **Action:** compile a block
    that holds `#if os(...)` on each target that its condition selects, and
    require a pass there. Add both probe fixtures to
    `pipeline/test_typecheck_snippets.sh` as cases that must fail.
    **Trigger: the next phase that edits `typecheck_snippets.py`, or the
    first reference that needs a platform-wrapped block.** Evidence:
    `records/2026-10-18-phase10-games/task-13-release/wrapped-block-probe/run-before-fix.log:6`
    (`dual-target.md` block 1 passes at macOS 26.0) and `:75`
    (`macos-only.md` block 1 passes).

    **Resolved 2026-10-18, Phase 10 Task 13 (ruling P50, commit `9d74de6`),
    for files that declare several targets.** The gap was not theoretical.
    Five shipped blocks hold a platform condition in a file that declares
    `macos 26.0, ios 26.0`. Each one had passed on macOS alone:
    - `apple-games/references/game-loop-and-threading.md` block 1, lines
      99-143;
    - the same file's block 4, lines 256-285, whose `#elseif os(iOS)`
      branch holds the `UIViewRepresentable`;
    - the same file's blocks 11 (lines 779-802) and 12 (lines 820-845);
    - `apple-metal/references/display-and-upscaling.md` block 3, lines
      274-290.

    The gate now compiles a block that holds `#if os(` on every target that
    its file declares. It passes the block only if each one passes, and it
    prints one line per target. All five blocks pass on iOS 26.0 as well, so no
    reference changed. The self-test gained a correct wrapped fixture, which
    must pass on both targets, and a broken one, which must fail. A file
    that declares one target still compiles only that target. One shipped
    block is in that position: `apple-metal/references/apple-gpu-tbdr.md`
    block 1 (lines 90-111) has a `#if targetEnvironment(simulator)` branch
    that its `macos 26.0` file never compiles. Evidence:
    `records/2026-10-18-phase10-games/task-13-release/wrapped-gate-selftest-before.log`
    and `wrapped-gate-selftest-after.log`; `catalog-wrapped-blocks.log`
    beside them (lines 4-14 give the result-line diff, and lines 16-22 list
    every block that holds a compile condition);
    `wrapped-block-probe/run-after-fix.log:6-7`.

40. **`sendOverDTLS` can wait forever on its OS 26 branch (found
    2026-10-18, Phase 10 Task 8).** The OS 26 branch in
    `apple-games/references/game-center-and-online.md` starts an
    `NWConnection`, sends one datagram, and waits on the send's completion
    through a checked continuation. It sets no state handler and no timeout.
    A connection with no route stays in `.waiting`, so the send does not
    complete, and the `await` does not return. The `defer` that cancels the
    connection never runs. The Task 8 fix round closed the connection leak
    and left this path open. Cost while open: a caller on OS 26 that copies
    the snippet can hang a task each time the peer cannot be reached.
    **Action:** add a `stateUpdateHandler` that resumes the continuation
    with an error on `.waiting`, `.failed`, or `.cancelled`, and resumes it
    exactly once. (This item first also offered a second route: race the
    send against a timeout in a task group. That route alone hangs too. See
    the correction below.)
    **Trigger: the next phase that edits `game-center-and-online.md`.**
    Evidence: `apple-games/references/game-center-and-online.md:533-554`.

    **Resolved 2026-10-18, Phase 10 final review (ruling P52).** A probe
    found the gap wider than this item says. Both branches hang, not only
    the OS 26 branch. A connection waits for more than 8 s when the name
    does not resolve. A DTLS peer that never answers keeps it in `.preparing`
    for more than 180 s, so a state handler alone does not bound the send.
    The OS 27 `send` also never returns when it starts in a task that is
    already cancelled: the Swift runtime reported a leaked continuation.
    `sendOverDTLS` now takes a `timeout`, and runs the send beside a deadline
    in a task group. The OS 26 branch wraps its continuation in
    `withTaskCancellationHandler`, and its `onCancel` cancels the
    `NWConnection`. The probe showed that cancelling the connection calls the
    pending send completion with `ECANCELED` within 2 ms, so that completion
    stays the only resume path. The OS 27 branch calls
    `Task.checkCancellation()` before its send.

    **Correction to the task-group route.** A task group waits at scope exit
    for every child, also a cancelled one. The continuation at `d742a42`
    ignored cancellation, so a group around it hangs the same way. The group
    works now only because each branch ends when its task is cancelled, and
    the probe checked that for both branches. A cancellation that lands
    between the OS 27 check and its send is not ruled out. Evidence:
    `records/2026-10-18-phase10-games/final-fix/f1-probe.log` (the
    `original*` cases show the hangs, and the `fixed*` and `verbatim*` cases
    show the fix) and `f1-probe-long.log` (180 s in `.preparing`), both made
    by `final-fix/probe/run.sh`.

41. **The metal-probe's `record_sim` leaves a stopped copy of the target
    (found 2026-10-18, Phase 10 Task 9).** `run.sh r4` in
    `pipeline/fixtures/metal-probe/` makes two Processor Trace recordings
    through `record_sim`. Each one left a second MetalProbe process from
    `build/MetalProbe.app`, not from the `.build/release/MetalProbe` path
    given to `--launch`. Each copy was in state `T` (stopped), had parent 1,
    and had a PID one below the traced process's PID. The controller found
    both at the R4 clean-state check and ended them with `kill -KILL`; the
    kill is not logged. The Task 6 recordings (Metal System Trace, Game
    Performance) left none. `profiling-workflow.md` tells readers to
    check for the copy. The fixture does not. Cost while open: each R4 run
    fails the clean-state check (no probe process left running) until
    someone ends the copies by hand. **Action:** after each recording,
    `record_sim` should find a stopped MetalProbe process with parent 1 from
    `build/MetalProbe.app`, log it, and end it. **Trigger: the next run of
    `run.sh r4`.** Evidence:
    `records/2026-10-18-phase10-games/task-9-r4/orphans.log`;
    `records/2026-10-18-phase10-games/task-9-r4/report.md:121-127`;
    `pipeline/fixtures/metal-probe/run.sh:360-385`.

42. **The native gate compiles C++ at the host's default target (found
    2026-10-18, Phase 10 final review).** `pipeline/typecheck_native.py`
    runs `clang++ -std=c++20 -fsyntax-only` with no `-mmacosx-version-min`
    taken from the file's `> typecheck:` floor. It also passes a block that
    produces only warnings, which includes an unguarded-availability warning.
    A C++ call to an OS 27 API with no `__builtin_available` check therefore
    passes in a `macos 26.0` file. The Swift gate fails the same mistake.
    `apple-games/SKILL.md` now says that the C++ gate does not check the
    floor. Cost while open: a C++ snippet can ship a call below its file's
    floor, and the gate prints PASS. **Action:** pass the floor from
    `> typecheck:` as the deployment target, and add
    `-Werror=unguarded-availability-new`. Add a fixture with an unguarded
    OS 27 call to `pipeline/test_typecheck_native.sh` as a case that must
    fail. **Trigger: the next phase that edits `typecheck_native.py`, or the
    first C++ snippet that calls an API newer than its file's floor.**
    Evidence: `pipeline/typecheck_native.py:261`.

43. **`shading-language.md` says its unlabelled blocks compile at MSL 4.0
    (found 2026-10-18, Phase 10 final review).** Lines 35-36 say that the
    blocks that need 4.1 are labelled, and that the rest compile at 4.0 too.
    The file's directive is `> typecheck-metal: metal4.1`, and the native
    gate compiles each file at one MSL version only. Nothing has compiled
    those blocks at 4.0. Cost while open: a shader copied into a
    `-std=metal4.0` build can fail, against what the file says. **Action:**
    compile the unlabelled blocks with `-std=metal4.0` once and log the
    result. Keep the sentence only if they pass, or reword it to what was
    compiled. A gate that accepts several MSL versions is the general fix.
    **Trigger: the next phase that edits `shading-language.md` or
    `typecheck_native.py`.** Evidence:
    `apple-metal/references/shading-language.md:4` and `:35-36`.

44. **`apple-performance`'s description claims "the render loop" with no
    exclusion (found 2026-10-18, Phase 10 final review).** Its description
    lists "the render loop" among its topics. Its `Not for` clause names no
    exclusion for GPU frame time, which `apple-metal` owns, or for frame
    pacing, which `apple-games` owns. A prompt about a game's frame time can
    route to `apple-performance` first. Cost while open: a GPU-bound or
    pacing problem can get CPU-side profiling advice before the right
    skill loads. **Action:** add both exclusions to the description, then
    run the trigger-eval sweep for the three skills through
    `pipeline/run_evals.py`. A description change without a sweep is not
    allowed. **Trigger: the next phase that runs a trigger-eval sweep, or
    that edits `apple-performance/SKILL.md`.** Evidence:
    `apple-performance/SKILL.md:3` and `:16`.

45. **The metal-probe's `r4_finding` does not compare the two verdicts
    (found 2026-10-18, Phase 10 final review).** `r4_finding` in
    `pipeline/fixtures/metal-probe/run.sh` prints the heaviest symbol of the
    `--slow` recording and of the control recording. It does not check that
    the two differ. A rerun therefore exits 0 when a regression makes both
    recordings name the same symbol. `r4_selftest` has the same output shape
    and the same gap. Cost while open: an R4 rerun can pass while the
    finding it supports no longer holds. **Action:** capture both verdicts in
    `r4_finding`, and exit non-zero when they are equal. **Trigger: the next
    run of `run.sh r4` or `r4-finding`, or the next phase that edits the
    metal-probe fixture.** Evidence:
    `pipeline/fixtures/metal-probe/run.sh:399-403`.

46. **Some compile conditions take the Swift gate's one-target path (found
    2026-10-18, Phase 10 final review; addendum to item 39).** The gate
    compiles a block on every declared target only when the block holds the
    literal text `#if os(`. A block that holds only `#if !os(`, an
    `#elseif os(` with no `#if os(`, `#if canImport(`, or
    `#if targetEnvironment(` passes when it compiles on one target. A
    `targetEnvironment(simulator)` branch is never compiled, in any file,
    because the gate never builds for a Simulator SDK. One shipped block has
    such a branch: `apple-metal/references/apple-gpu-tbdr.md` block 1. Cost
    while open: code under those conditions can ship unchecked on the
    platform it is for, and the gate prints PASS. **Action:** match every
    compile condition (`#if`, `#elseif`, negated forms, `canImport`,
    `targetEnvironment`), not only `#if os(`. Add a Simulator SDK target, or
    state in CONVENTIONS.md that Simulator branches are not compiled.
    **Trigger: the next phase that edits `typecheck_snippets.py`, or the
    first reference that needs a block under one of those conditions.**
    Evidence: `pipeline/typecheck_snippets.py:342`;
    `apple-metal/references/apple-gpu-tbdr.md:99`.

47. **Ruling P38's reason no longer holds (found 2026-10-18, Phase 10 final
    review).** P38 kept iOS-only snippets in dual-target files unwrapped.
    Its reason was that the gate passed a wrapped block on macOS without
    compiling its iOS code (item 39). Ruling P50 changed the gate: a block that holds
    `#if os(` now compiles on every declared target. A wrapped iOS-only
    block is therefore compiled on iOS. Cost while open: dual-target files
    keep unwrapped iOS-only snippets, and their prose tells the reader to
    wrap them. A reader who copies one as written into a multiplatform
    target can get a macOS build error. **Action:** decide again whether
    iOS-only snippets in dual-target files should ship wrapped in
    `#if os(iOS)`. If they should, wrap them, rerun the gate, and delete the
    prose that tells readers to wrap them. **Trigger: the next phase that
    edits a dual-target reference with an iOS-only snippet.** Evidence:
    item 39 and its resolution above; the `#if os(` rule in
    `CONVENTIONS.md` (Pipeline tooling, ruling P50).

## Accepted (no action)

Phase 3 minors reviewed and accepted as-is — no follow-up action needed:

- **`testflight-and-versioning.md` is 80 lines, under the ~100 floor.**
  Reviewer confirmed no missing depth (cross-ref discipline) — the file is
  short because it defers appropriately to other reference files, not
  because content is missing.
- **`push-notifications.md:214-220` Push Notification Console + curl/openssl
  debugging exceeds the spec's named examples.** Accurate and useful content,
  accepted as a deliberate scope expansion. File is at 240/250 lines.
