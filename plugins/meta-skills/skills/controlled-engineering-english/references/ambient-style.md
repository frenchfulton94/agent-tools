# Installing the ambient style

The distillation makes the core rules apply to every reply, not only to
document tasks. It is compiled to one file per harness by
`scripts/compile-targets.py`. Edit `assets/distillation.md` and recompile
rather than editing a target.

| Harness | Install |
|---|---|
| Claude Code | Copy `assets/controlled-english.output-style.md` to `.claude/output-styles/` (project) or `~/.claude/output-styles/` (user), then select it under `/config` |
| claude.ai | Paste `assets/distillation.md` into a personal style or the preferences field. Use that file, not a compiled target: the targets carry a terminal line-wrap rule that fights a browser's own reflow |
| Any agents-file harness | Paste `assets/agents-fragment.md` into `AGENTS.md` |
| SDK, CI, headless | `claude --append-system-prompt "$(cat assets/system-prompt-append.md)"`, or point `--system-prompt-file` at it |
| Subagents | Paste `assets/subagent-prompt-block.md` into the subagent's prompt |

Output styles reach the main conversation only. A subagent that writes
documents needs the paste-in block. It inherits neither the style nor the
session's register, and it cannot load this skill, which only the user can invoke.

Run `python3 scripts/compile-targets.py --check` after any rule change. It
fails when a target has drifted from the distillation.

Each compiled target ends in a terminal addendum that wraps prose at about 80
characters. It sits outside the distillation because line width belongs to the
surface, not to the language. Edit it in `scripts/compile-targets.py` and
recompile.
