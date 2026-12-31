---
name: authoring-subagents
description: Creates, audits, and debugs Claude Code subagents — agent markdown files, their tool grants, and the descriptions that drive delegation. Use when the user wants a specialized agent for a recurring task, wants noisy work kept out of the main context, wants to review an agent they already have or restrict its tools, or has one that is never delegated to, launches with no tools, returns thin results, or ignores its frontmatter. Also use when choosing between a subagent, a skill, and an agent team.
license: MIT
---

# Authoring Subagents

A subagent is a markdown file: YAML frontmatter that configures it, and a body that becomes its entire system prompt. It runs in its own context window and returns a summary to whoever called it.

The `tools` field is where authors get surprised. Several tools are removed no matter what it says, and background execution, the default, strips more — so one definition can resolve to different tools depending on how it runs.

## Subagent, skill, or main context?

| The work is... | Use... |
|---|---|
| Self-contained, verbose, and only the conclusion matters | A subagent |
| A reusable procedure the main conversation should follow itself | A skill — see `authoring-skills` |
| Iterative, or shares heavy context with what came before | The main conversation |
| Several tracks that need to talk to each other while working | An agent team |

The costs are real in both directions. A subagent starts cold and has to rediscover context, which adds latency; several returning detailed results consume as much context as doing the work inline would have. Reach for one when the output is large and the answer is small.

Read `references/patterns.md` when starting from a similar agent, chaining several, or weighing an agent team.

## Where the file goes

| Location | Scope |
|---|---|
| `.claude/agents/` | The project — checked in, shared with the team |
| `~/.claude/agents/` | All of your projects |
| `<plugin>/agents/` | Wherever the plugin is enabled — see `authoring-plugins` |

Project definitions win over user ones, and both win over a same-named plugin agent. Both `.claude/agents/` and `~/.claude/agents/` are scanned recursively, and subdirectories are organizational only — identity comes from the frontmatter `name`, never the filename or folder.

Plugin-shipped agents silently ignore `hooks`, `mcpServers`, `permissionMode`, and `initialPrompt`. This is a security restriction, not a bug, and there is no warning: the fields are simply dropped. If an agent needs them, it belongs in `.claude/agents/` instead.

New and edited files are picked up within a few seconds without a restart. The exception is `.claude/agents/` inside a directory added with `--add-dir`, which is not watched.

## Frontmatter essentials

```yaml
---
name: changelog-reviewer
description: Reviews changelog entries for clarity and completeness. Use proactively after changelog files are edited.
tools: Read, Grep, Glob
model: sonnet
---
```

Only `name` and `description` are required. `name` is lowercase letters and hyphens, unique across the tree, and is what hooks see as `agent_type`. `model` defaults to `inherit`; set `sonnet` or `haiku` deliberately when cost matters. Everything else is optional — read `references/frontmatter.md` when reaching past these four.

## The description drives delegation

Claude decides whether to delegate by reading the description, the user's request, and the current context. A description that explains what the agent *is* gets ignored; one that says when to hand work to it gets used.

```yaml
# Weak: describes the agent
description: A specialist that knows about our database migrations.

# Strong: states the trigger, and invites proactive use
description: Reviews database migrations for destructive operations and missing
  rollbacks. Use proactively whenever a migration file is added or changed, and
  before any deploy that includes schema changes.
```

Phrases like "use proactively" and "use immediately after X" increase automatic delegation. Add one when the work is self-contained and Claude should hand it off without being asked, and leave it out when the agent should run only on request: every delegation starts cold, and recent Opus models already delegate readily. Users can also invoke one explicitly by name, by `@`-mention (`@agent-<name>`, or `@agent-my-plugin:<name>` for a plugin agent), or session-wide with `claude --agent <name>` — which replaces the default system prompt entirely.

## Tool access is where it goes wrong

Four rules, in the order they apply:

1. Omitting both `tools` and `disallowedTools` inherits every tool available to subagents. Setting `tools` restricts to that list. Setting `disallowedTools` subtracts from the inherited set. Setting both applies `disallowedTools` first, then resolves `tools` against what remains.
2. Some tools are removed from every subagent regardless of what `tools` says. `AskUserQuestion` is one, so a subagent can never question the user. `references/tool-access.md` has the full list.
3. Subagents run in the background by default, and a background subagent keeps every MCP tool but only a reduced built-in set: the file, search, shell, web, `LSP`, `Skill`, worktree, and messaging tools listed in `references/tool-access.md`. Most others are dropped even when listed.
4. If nothing in `tools` resolves to a real tool, the agent usually refuses to launch and the error names the unresolved entries. A misspelling is the common cause.

On macOS, Linux, and WSL, `Grep` and `Glob` are absent by default, because Claude searches with `grep` and `find` through Bash. A subagent gets both tools back when it lists them and leaves out `Bash`. That suits a read-only agent, since `Bash` can also change files.

In YAML frontmatter `tools` is a comma-separated string or a list; in `--agents` JSON it is an array. Both fields accept `mcp__<server>` or `mcp__<server>__*` to grant or remove a whole server.

Read `references/tool-access.md` for the canonical tool names and the full resolution matrix.

## The body is the entire system prompt

A subagent receives its own body plus basic environment details — not Claude Code's system prompt, not the conversation so far, not the output style, not the main conversation's memory. CLAUDE.md and a git-status snapshot do load, except for the built-in Explore and Plan agents, which skip both. Set `omitClaudeMd: true` (v2.1.271+) to start your own agent without the user, project, and local CLAUDE.md files.

Write the body as if to someone who has never seen the project or the conversation:

- State the role and what a finished result looks like.
- Name the concrete steps where order matters, and give principles where judgment is needed.
- Say what to return, and in what shape — the caller sees only the final message.
- Name every file and fact outright. "The file we discussed" points at a conversation the agent cannot see.

Once the configuration is right, `improving-prompts` covers tightening the wording.

## Auditing an existing subagent

Symptom first, because each one has a distinct cause.

- [ ] **Never delegated to** — the description describes the agent rather than when to use it, or omits proactive phrasing on an agent meant to run unprompted; or a same-named definition at a higher-priority scope is shadowing it
- [ ] **Launches with no tools, or the wrong ones** — a misspelled entry, a tool never available to subagents, or the background filter dropping built-ins that are listed
- [ ] **Frontmatter appears ignored** — `hooks`, `mcpServers`, `permissionMode`, or `initialPrompt` in a plugin agent; or a parent running `bypassPermissions`, `acceptEdits`, plan, or auto mode, which override the child's `permissionMode`
- [ ] **Returns thin or confused results** — the body was written as a note to someone who already has context; check it stands alone
- [ ] **`memory` set but nothing persists** — auto memory is disabled at the session level, which makes the field inert
- [ ] **Costs more than expected** — `model` left to `inherit` where `haiku` or `sonnet` would do
- [ ] Description contains no sequenced workflow that the caller might follow instead of dispatching
- [ ] Deletion pass, last: instructions the agent would have got right anyway, and constraints that no longer match how it is used

## Verify

Run `bun scripts/validate_agent.ts <file> --strict` (add `--plugin` when the agent ships in a plugin) for the mechanical faults. Then dispatch it once on a real task and confirm two things: that it was delegated to without being named explicitly, if that was the intent, and that what came back was usable. An agent that runs but returns a shrug is a body problem, not a configuration problem.

## Output contract

- **Creating:** the complete agent file, plus one line on where it goes and how it will be invoked.
- **Auditing:** findings keyed to the symptom checklist first, then the diffs, each with a one-line why. If the agent is sound, say so and stop — do not invent findings.
