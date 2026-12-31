# Hook event catalog

Checked on 2026-12-30 against the Claude Code docs. Version notes mark when a behavior arrived.

Contents:
- [Common input fields](#common-input-fields)
- [Blocking summary](#blocking-summary)
- [Session lifecycle](#session-lifecycle)
- [Prompt events](#prompt-events)
- [Tool events](#tool-events)
- [Turn and agent events](#turn-and-agent-events)
- [Task and teammate events](#task-and-teammate-events)
- [Environment events](#environment-events)
- [Compaction and elicitation](#compaction-and-elicitation)

## Common input fields

Every event receives some subset of: `session_id`, `prompt_id` (v2.1.196+, absent until the first user input), `transcript_path`, `cwd`, `scratchpad_dir` (v2.1.257+), `permission_mode`, `effort`, `model` and `context_window` (v2.1.345+), `hook_event_name`, and — inside a subagent — `agent_id` and `agent_type`.

`transcript_path` is written asynchronously and may lag the current turn. On `Stop` and `SubagentStop`, read `last_assistant_message` instead of parsing the transcript.

`permission_mode` is one of `default`, `plan`, `acceptEdits`, `auto`, `dontAsk`, `bypassPermissions`. The mode labeled *Manual* in the UI arrives as `default`, never `manual`. Not every event carries the field.

`model` arrives on events such as `PreToolUse`, `PostToolUse`, `PermissionRequest`, `Stop`, and `SubagentStop`. `SessionStart` can omit it, so check before reading. To follow the model as it changes, use `PostModelSwitch`.

Field names that differ from the obvious guess: `UserPromptSubmit` uses `prompt`, `Setup` uses `trigger`, `FileChanged` uses `event`, `PostToolBatch` uses `tool_calls`, and `PostToolUse` uses `tool_response`.

## Blocking summary

| Event | Exit 2 does |
|---|---|
| `PreToolUse` | Blocks the tool call |
| `UserPromptSubmit` | Blocks processing and erases the prompt |
| `UserPromptExpansion` | Blocks the expansion |
| `PreSkillShellCommand` | Blocks the command; the skill loads without its output |
| `Stop` | Prevents stopping; the conversation continues |
| `SubagentStop` | Prevents the subagent stopping |
| `TeammateIdle` | Keeps the teammate working |
| `TaskCreated` | Rolls back task creation |
| `TaskCompleted` | Prevents completion |
| `ConfigChange` | Blocks the reload that follows the change, except for `policy_settings` |
| `PostToolBatch` | Stops the agentic loop before the next model call |
| `PreCompact` | Blocks compaction |
| `PreModelSwitch` | Blocks the model switch |
| `Elicitation` | Denies the elicitation |
| `ElicitationResult` | Blocks the response; the action becomes decline |
| `WorktreeCreate` | **Any** non-zero exit fails creation |
| `WorktreeRemove` | **Any** non-zero exit fails removal, if the directory still exists afterward |
| `PermissionRequest` | Nothing — exit 2 is not read as a decision; return the `decision` object |
| `PostToolUse`, `PostToolUseFailure` | Nothing — stderr is shown to Claude; the tool already ran |
| `PermissionDenied` | Nothing — use `hookSpecificOutput.retry: true` |
| `SessionStart`, `SubagentStart`, `PostModelSwitch`, `SessionEnd`, `CwdChanged`, `FileChanged`, `PostCompact` | Nothing — the user sees stderr and Claude does not |
| `Setup`, `Notification`, `DirectoryAdded`, `InstructionsLoaded`, `StopFailure`, `Interrupt`, `MessageDisplay` | Nothing |

Since v2.1.214, a hook that exits 2 while printing JSON that fails schema validation still blocks, using stderr as the reason.

## Session lifecycle

**`SessionStart`** — matchers `startup`, `resume`, `clear`, `compact`, `fork` (`fork` added v2.1.214; earlier versions reported `resume`). Input carries `source`, optionally `model` and `session_title`. Plain stdout already reaches Claude for this event. Output fields: `additionalContext`, `initialUserMessage`, `sessionTitle` (applied on `startup`/`resume`/`fork`, ignored on `clear` and `compact`), `watchPaths` (absolute paths that will drive `FileChanged`), `reloadSkills`. Handler types: `command` and `mcp_tool` only.

**`Setup`** — matchers `init`, `maintenance`. Fires only with `--init-only`, or `--init` / `--maintenance` in `-p` mode. Input field is `trigger`. Claude Code discards the hook's JSON output, so `Setup` cannot add context; use `SessionStart` for that. Handler type: `command` only.

**`SessionEnd`** — matchers `clear`, `resume`, `logout`, `prompt_input_exit`, `other`. Default timeout is **1.5 seconds**, not 600. The overall budget rises to the highest per-hook `timeout` across settings files, capped at 60 s; timeouts on plugin-provided hooks do not raise it. Override with `CLAUDE_CODE_SESSIONEND_HOOKS_TIMEOUT_MS`.

**`InstructionsLoaded`** — matchers `session_start`, `nested_traversal`, `path_glob_match`, `include`, `compact`. Input: `file_path`, `memory_type` (`User`/`Project`/`Local`/`Managed`), `load_reason`, `globs`, `trigger_file_path`, `parent_file_path`. No decision control; the exit code is ignored. Also fires when Claude reads `AGENTS.md` directly (v2.1.346+).

`CLAUDE_ENV_FILE` is available to `SessionStart`, `Setup`, `CwdChanged`, and `FileChanged` only. Appending `export` lines to it makes them a preamble before every Bash command:

```bash
if [ -n "$CLAUDE_ENV_FILE" ]; then
  echo 'export NODE_ENV=production' >> "$CLAUDE_ENV_FILE"
fi
```

## Prompt events

**`UserPromptSubmit`** — no matcher. Input field is `prompt`. Output: `decision: "block"` (which erases the prompt), `reason`, `additionalContext`, `sessionTitle`, `suppressOriginalPrompt`. Timeout drops to 30 s for command, HTTP, and MCP handlers; a timed-out hook is canceled and its output discarded, while the prompt still reaches Claude. This event cannot replace the prompt text.

**`UserPromptExpansion`** — matches the command name. Input: `expansion_type` (`slash_command` or `mcp_prompt`), `command_name`, `command_args`, `command_source`, `prompt`. This covers the path `PreToolUse` misses — typing `/skillname` directly never produces a `Skill` tool call.

**`PreSkillShellCommand`** (v2.1.332+) — matches the tool that runs the command, `Bash` or `PowerShell`. Fires before a shell command that a skill injects with `` !`<command>` ``, which `PreToolUse` never sees. Input: `tool_name`, `tool_input.command`, `command_name`, `command_source`, `invoked_by`. It can only block: exit 2, or the `PreToolUse` JSON format with `deny`. `ask`, `defer`, and `updatedInput` also block. Earlier versions run injected commands without calling the hook.

**`MessageDisplay`** — no matcher. Input: `turn_id`, `message_id`, `index`, `final`, `delta`. Output: `hookSpecificOutput.displayContent`, which is display-only — the transcript and Claude both keep the original. Timeout 10 s. In `-p` and SDK runs it fires once per message with `index: 0`, `final: true`, and the full text in `delta`; treat `final` rather than a non-empty delta as end-of-message.

## Tool events

All five tool events match on the tool name.

**`PreToolUse`** — input: `tool_name`, `tool_input`, `tool_use_id`. Output goes in `hookSpecificOutput`: `permissionDecision` (`allow`/`deny`/`ask`/`defer`), `permissionDecisionReason`, `updatedInput`, `additionalContext`.

```json
{
  "hookSpecificOutput": {
    "hookEventName": "PreToolUse",
    "permissionDecision": "deny",
    "permissionDecisionReason": "Force-push to main is blocked by policy."
  }
}
```

- Fires before any permission-mode check, in every mode including `dontAsk` and `bypassPermissions`. A `deny` blocks even under `--dangerously-skip-permissions`. Hooks tighten; they never loosen.
- `permissionDecisionReason` is shown to the user for `ask` and to Claude for `deny`. For `allow` and `defer` it goes to the debug log only.
- `updatedInput` replaces the entire input object — include the fields you are not changing.
- `defer` works only in `-p` mode and only when the turn contains a single tool call.
- Does not fire for files referenced with `@` in a prompt (no tool call is made — use a `Read` deny rule), or for `EndConversation`.
- Top-level `decision`/`reason` is deprecated for this event.

Per-tool `tool_input` shapes: **Bash** `command, description, timeout, run_in_background`; **Write** `file_path, content`; **Edit** `file_path, old_string, new_string, replace_all`; **Read** `file_path, offset, limit`; **Glob** `pattern, path`; **Grep** `pattern, path, glob, output_mode`; **WebFetch** `url, prompt`; **WebSearch** `query, allowed_domains, blocked_domains`; **Agent** `prompt, description, subagent_type, model`.

**`PostToolUse`** — input adds `tool_response` and `duration_ms`. Output: `decision: "block"` with `reason` (which appends to the result — Claude still sees the original output), `additionalContext`, `updatedToolOutput`. `updatedToolOutput` must match the tool's own output shape; a mismatch on a built-in tool is silently ignored and the original is used.

**`PostToolUseFailure`** — input adds `error`, `is_interrupt`, `duration_ms`. Output: `additionalContext` only. Does not fire for pre-execution rejections such as an unknown tool, a schema-validation failure, or a permission denial — those fire neither `PreToolUse` nor this event.

**`PermissionRequest`** — input adds `permission_suggestions` and has **no** `tool_use_id`. Output is `hookSpecificOutput.decision` with `behavior` (`allow`/`deny`), plus `updatedInput` and `updatedPermissions` for `allow`, and `message` and `interrupt` for `deny`. In a `-p` run nobody can answer the prompt, so the call is denied unless something such as this hook approves it.

**`PermissionDenied`** — fires only for auto-mode classifier denials, not for manual denials, `PreToolUse` blocks, or deny rules. Output: `hookSpecificOutput.retry: true`.

**`PostToolBatch`** — no matcher. Input field is `tool_calls`, an array whose `tool_response` holds the serialized content the model sees, which differs from the structured object `PostToolUse` receives.

## Turn and agent events

**`Stop`** — no matcher. Input: `stop_hook_active`, `last_assistant_message`, `background_tasks`, `session_crons` (the last two need v2.1.145+). Output: `decision: "block"` with a required `reason`, or `hookSpecificOutput.additionalContext` to continue the turn under the same loop protections without a hook-error notice.

Claude Code overrides a `Stop` hook after it blocks 8 consecutive times. Guard on the input flag so the hook stands down once it has had its say:

```bash
#!/bin/bash
INPUT=$(cat)
if [ "$(jq -r '.stop_hook_active' <<<"$INPUT")" = "true" ]; then exit 0; fi
```

Raise the cap with `CLAUDE_CODE_STOP_HOOK_BLOCK_CAP`. `Stop` does not fire on user interrupts, which fire `Interrupt`; API errors fire `StopFailure`.

**`StopFailure`** — matchers `rate_limit`, `authentication_failed`, `oauth_org_not_allowed`, `account_on_hold`, `billing_error`, `invalid_request`, `model_not_found`, `server_error` (an overloaded 529 arrives as this), `max_output_tokens`, `cloud_credential_error`, `unknown`. Input: `error`, `error_details`, and a `last_assistant_message` that holds the API error string rather than a reply. Output and exit code are both ignored. Its matcher uses the narrow exact-match set: letters, digits, `_`, and `|` only.

**`Interrupt`** (v2.1.335+) — matchers `user`, `session`, `system`. Fires when an interrupt ends Claude's turn in the main conversation. Input: `source`, `reason` (`stop`, `permission_denied`, `rewind`, `other`), and optional `via`. Output and exit code are ignored. Default timeout 30 s.

**`SubagentStart` / `SubagentStop`** — match the agent type (`general-purpose`, `Explore`, custom names, or plugin-scoped `^my-plugin:reviewer$`). `SubagentStart` output is `additionalContext`, injected into the *subagent's* context. To inject into the parent after a subagent returns, hook `PostToolUse` on the `Agent` tool instead. `SubagentStop` carries `agent_transcript_path` and `last_assistant_message`.

In subagent frontmatter, a `Stop` hook is automatically converted to `SubagentStop`.

## Task and teammate events

**`TaskCreated` / `TaskCompleted`** — no matcher. Input: `task_id`, `task_subject`, `task_description`, `teammate_name`, and a deprecated `team_name`. **`TeammateIdle`** — no matcher; input `teammate_name`. All three block via exit 2 or `decision: "block"` with a `reason`. `TaskCreated` ignores `continue: false`.

**`Notification`** — matchers `permission_prompt`, `idle_prompt`, `auth_success`, `auth_storage_failure`, `elicitation_dialog`, `elicitation_url_dialog`, `elicitation_complete`, `elicitation_response`, `agent_needs_input`, `agent_completed`, `quota_auto_resume_fired`, `quota_auto_resume_stale`, `quota_auto_resume_disabled`, `plugin_notification`. Input: `message`, `title`, `notification_type`.

## Environment events

**`ConfigChange`** — matchers `user_settings`, `project_settings`, `local_settings`, `policy_settings`, `skills`. Input: `source`, `file_path`. Blocking works except for `policy_settings`.

**`CwdChanged`** — no matcher. Input: `old_cwd`, `new_cwd`. Output: `watchPaths`, which replaces the dynamic watch list; matcher-configured paths are always watched, and an empty array clears the dynamic list.

**`DirectoryAdded`** — matchers `slash_command`, `register_repo_root`. Fires after `/add-dir` or an SDK client adds a directory, not for the `--add-dir` startup flag. Input: `directory`, `source`. Runs in the background and cannot block.

**`PreModelSwitch` / `PostModelSwitch`** (v2.1.251+) — match the canonical name of the new model, such as `claude-opus-5` or `.*opus.*`. Input: `from_model`, `to_model`, `requested_model`, `source`, `context_tokens`, `prompt_cache_warm`, `cache_ttl`, `estimated_cache_write_usd`, `pricing`. `PreModelSwitch` runs only for switches a person or client requests; it takes `permissionDecision` (`allow`, `deny`, `ask`) or `decision: "block"`, and a timeout blocks the switch. `PostModelSwitch` runs after any change and can add `additionalContext`. Default timeout for both is 30 s.

**`FileChanged`** — input field is `event` (`change`, `add`, `unlink`), plus `file_path`. Its matcher does double duty: split on `|` it builds the literal-filename watch list in the working directory, and it also filters which groups run, matched against the changed file's basename. Regex is useless in the first role — `^\.env` watches a file literally named `^\.env`. Like `StopFailure`, its matcher uses the narrow exact-match set, so only `|` separates alternatives.

**`WorktreeCreate` / `WorktreeRemove`** — no matcher. `WorktreeCreate` input carries `name`; a command hook returns the worktree path as the last non-empty line of stdout, with everything else redirected to stderr, while an HTTP hook returns `hookSpecificOutput.worktreePath`. Configuring a `WorktreeCreate` hook replaces default git behavior entirely, so `.worktreeinclude` is not processed. Absolute paths containing `.` or `..` segments, and any path passing through a symlink below the repo root, are refused (v2.1.216+). Any non-zero exit fails creation. `WorktreeRemove` runs only for worktrees a `WorktreeCreate` hook made; check for uncommitted work before deleting.

## Compaction and elicitation

**`PreCompact` / `PostCompact`** — matchers `manual`, `auto`. `PreCompact` input carries `trigger` and `custom_instructions`, and its stdout on exit 0 becomes instructions for the summary; `PostCompact` carries `trigger` and `compact_summary`. Blocking a proactive auto-compaction skips it and continues; blocking one triggered to recover from a context-limit error the API already returned makes the underlying error surface and the request fail.

**`Elicitation` / `ElicitationResult`** — match the MCP server name. `Elicitation` input: `mcp_server_name`, `message`, `mode` (`form` or `url`), `requested_schema` or `url`, optional `elicitation_id`. Output: `hookSpecificOutput.action` (`accept`/`decline`/`cancel`) and `content`. `ElicitationResult` reports the resolved `action` and `content`.
