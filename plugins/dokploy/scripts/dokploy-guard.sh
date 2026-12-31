#!/usr/bin/env bash
#
# PreToolUse guard for Bash commands touching a Dokploy instance.
#
#   deny  — removals with no undo. A project cascades to every service inside it; a
#           database or volume removal takes data that is in no git history and, unless
#           someone configured and tested backups, in no backup either. A database
#           `rebuild` is one of these: it deletes the volumes and starts the database empty.
#   ask   — disruptive but recoverable. An application is redeployable from git, a server
#           re-addable, a password resettable, an update re-runnable.
#   allow — everything else, silently, including deployment-history operations and every
#           read.
#
# The CLI and the API are the same surface, and every rule below goes through `hits`, which
# matches the CLI command, `/api/<resource>.<method>`, and the panel's own
# `/api/trpc/<resource>.<method>`: a rule covering one spelling is bypassed by the next. The API method is read
# off `dokploy <resource> <action> --help`, which names the `/api/<resource>.<method>` call
# it makes — not derived from the kebab-case command, since the resource segment camelCases
# too (`docker-volume remove-volume` is `/api/dockerVolume.removeVolume`). See the `automating-dokploy` skill for the discovery step.

set -uo pipefail

# Fail open when jq is absent. A guard that errors on every Bash call is worse than one
# that occasionally does not fire.
command -v jq >/dev/null 2>&1 || exit 0

input=$(cat)
cmd=$(jq -r '.tool_input.command // empty' <<<"$input" 2>/dev/null) || exit 0
[[ -z "$cmd" ]] && exit 0

# Collapse newlines and repeated spaces so multi-line and padded forms match.
norm=$(printf '%s' "$cmd" | tr '\n\t' '  ' | tr -s ' ')

# The help exemption is an anchored WHITELIST over the RAW command. Five things went wrong on
# the way here, so the reasoning matters more than the regex. These are states of this file, not
# fix rounds: item 1 is how it originally shipped, and items 2-5 are fix rounds 1-4, which is the
# numbering `tests/dokploy-guard.test.ts` uses for the same history.
#
#   1. (as first shipped) The original guard had no exemption logic at all — a bare substring
#      match on `--help` or ` -h` anywhere in the command. `-h` is the host flag for pg_dump,
#      psql, mysql, mysqldump, and redis-cli, so `pg_dump -h host app > a.sql && dokploy postgres
#      remove --postgresId db1` — "dump it, then remove it" — silently disarmed every rule below.
#   2. (fix round 1) Adding a blacklist on `; | &`, anchored to end-of-string, closed that — but
#      not command substitution, which needs no separator at all: `echo $(dokploy project remove
#      …)`, backticks, `cat <(…)`.
#   3. (fix round 2) Adding `$`, backtick, `(`, and newline to the blacklist, tested against the
#      raw command, closed substitution — but not `sh -c "<destructive>" --help`, where the
#      trailing flag is swallowed as `$0`, or `curl <api-url> -o -h`, where ` -h` is an option
#      *value*. Neither contains a blacklisted character, which is the actual lesson: a blacklist
#      of "characters that could chain a command" is unsound in principle, because `sh -c "cmd"
#      --help` needs no character at all. Only whitelisting the whole permitted shape works.
#   4. (fix round 3) Replacing the blacklist with an anchored whitelist, matched against `$norm`,
#      closed the shape problem — but `norm` is built with `tr '\n\t' ' '`, so a newline becomes
#      exactly the space the pattern expects: `dokploy project remove` + newline + `-h` matched.
#   5. (fix round 4) Matching the raw `$cmd` with `[[:blank:]]` (space and tab only), which
#      excludes newline, closed that too.
#
# Hence: match `$cmd`, never `$norm`, and use `[[:blank:]]` rather than `[[:space:]]`, so a
# newline cannot serve as a token separator. Bash anchors `^` and `$` to the whole string, so a
# second statement cannot hide anywhere.
#
# This can be tight because an exemption is only ever needed for a command that would otherwise
# match a rule below. A bare `dokploy --help` needs none — it matches no rule and falls through
# to allow on its own.
#
# There is deliberately no text-tool exemption. `printf '...' > /dev/tcp/host/80` reaches the API
# from a "text" tool with no chaining, so the premise that a text tool cannot execute was false.
if [[ "$cmd" =~ ^[[:blank:]]*dokploy([[:blank:]]+[a-z][a-z-]*){1,2}[[:blank:]]+(--help|-h)[[:blank:]]*$ ]]; then
  exit 0
fi

decide() {
  jq -nc --arg d "$1" --arg r "$2" \
    '{hookSpecificOutput:{hookEventName:"PreToolUse",permissionDecision:$d,permissionDecisionReason:$r}}'
  exit 0
}

DBS='postgres|mysql|mongo|mariadb|redis|libsql'
MENTION="If you were only searching for this command, quoting it, or reading about it, do that part yourself: this guard sees the text of a command and cannot tell a mention from an invocation."

# hits <cli regex> <api method regex> — true when either spelling is in the command. Pass an
# empty CLI regex for a method that the CLI does not have.
hits() {
  local cli=$1 api=$2
  [[ -n "$cli" && "$norm" =~ dokploy[[:space:]]+($cli)([^a-z-]|$) ]] && return 0
  [[ "$norm" =~ /api/(trpc/)?($api)([^A-Za-z]|$) ]]
}

# --- deny: removals with no undo ---------------------------------------------

if hits 'project[[:space:]]+remove' 'project\.remove'; then
  decide deny "Removing a Dokploy project deletes the record of every application, database, and Compose service in it, with their configuration, and leaves their containers and volumes running with nothing to manage them. List what the project holds first with 'dokploy project one --projectId <id>', confirm with the user which services are safe to lose, and let them run the removal themselves. $MENTION"
fi

if hits "($DBS)[[:space:]]+remove" "($DBS)\\.remove"; then
  decide deny "Removing a Dokploy database deletes the instance and its configuration, credentials and backup schedules included, and its volume is left behind unmanaged for the next prune to delete. Check whether a backup exists and is recent with 'dokploy backup list-backup-files', then let the user run the removal. $MENTION"
fi

if hits "($DBS)[[:space:]]+rebuild" "($DBS)\\.rebuild"; then
  decide deny "Rebuilding a Dokploy database deletes its volumes and starts it empty, so all of its data is lost. To restart one, use 'dokploy <engine> reload' or 'deploy'. If the user does want an empty database, check for a recent backup and let them run it. $MENTION"
fi

if hits 'compose[[:space:]]+delete' 'compose\.delete'; then
  decide deny "Deleting a Compose service deletes its files directory, where its bind-mounted data lives, and its volumes too with deleteVolumes. Check what it stores and whether a backup exists, then let the user delete it. $MENTION"
fi

if { hits 'compose[[:space:]]+(deploy|redeploy)' '' && [[ "$norm" =~ --freshVolumes ]]; } \
   || { hits '' 'compose\.(deploy|redeploy)' && [[ "$norm" =~ freshVolumes[^a-z]*true ]]; }; then
  decide deny "Deploying with fresh volumes deletes the stack's volumes first, so its data is lost. Deploy without that option to keep the data. If the user does want empty volumes, let them run it. $MENTION"
fi

if hits 'docker-volume[[:space:]]+(remove-volume|delete-volume-file)' 'dockerVolume\.(removeVolume|deleteVolumeFile)'; then
  decide deny "This deletes volume data on the Dokploy host, which is where database and application state lives. Inspect it first with 'dokploy docker-volume get-volumes' and 'dokploy docker-volume list-volume-files', and let the user perform the deletion. $MENTION"
fi

if hits 'settings[[:space:]]+clean-unused-volumes' 'settings\.cleanUnusedVolumes'; then
  decide deny "This prunes every volume that no container is using, named ones included, across the whole server. A stopped service's data and a removed database's data are both in that set. List the volumes with 'dokploy docker-volume get-volumes' and let the user decide which to delete. $MENTION"
fi

if hits 'docker[[:space:]]+delete-container-file' 'docker\.deleteContainerFile'; then
  decide deny "This deletes a file inside a running container, which may be on a volume that holds live data. Look at it first, and let the user perform the deletion. $MENTION"
fi

if hits 'organization[[:space:]]+delete' 'organization\.delete'; then
  decide deny "Deleting an organization deletes every project, service, and setting in it. Nothing here is recoverable from git. Let the user do this from the panel. $MENTION"
fi

if hits '' 'cloudServer\.delete|user\.deleteAccount'; then
  decide deny "This permanently deletes a managed server or a user account, with what it holds. Let the user do this from the panel. $MENTION"
fi

# --- ask: disruptive, recoverable --------------------------------------------

if hits 'application[[:space:]]+delete' 'application\.delete'; then
  decide ask "This deletes the application and its Dokploy configuration — domains, environment variables, and build settings. The code is still in git, but the configuration is not, and it has to be rebuilt by hand. $MENTION"
fi

if hits 'backup[[:space:]]+remove|volume-backups[[:space:]]+delete|destination[[:space:]]+remove' \
        'backup\.remove|volumeBackups\.delete|destination\.remove'; then
  decide ask "This stops future scheduled backups: it removes a schedule, or the S3 destination that schedules use. Confirm that something else covers this data first. For an encrypted destination, confirm that its key is saved outside Dokploy too, because the backups in it cannot be read without that key. $MENTION"
fi

if hits 'server[[:space:]]+remove' 'server\.remove'; then
  decide ask "This detaches a remote server from the panel, so Dokploy stops managing and monitoring whatever is deployed on it. The containers keep running, unmanaged. $MENTION"
fi

if hits "($DBS)[[:space:]]+change-password" "($DBS)\\.changePassword"; then
  decide ask "Rotating a database password breaks every application still holding the old credentials until each is redeployed. Confirm which services connect to it first. $MENTION"
fi

if hits 'docker[[:space:]]+remove-container' 'docker\.removeContainer'; then
  decide ask "This removes a container from the host. Swarm replaces one that belongs to a service, but anything written inside it and not on a volume is lost. Confirm which container this is first. $MENTION"
fi

if hits 'dns-provider[[:space:]]+delete-record' 'dnsProvider\.deleteRecord'; then
  decide ask "This deletes the record at the DNS provider, so whatever uses that name stops resolving. Note the record's current type and value first, so that it can be recreated. $MENTION"
fi

if hits 'sso[[:space:]]+delete-provider|settings[[:space:]]+update-enforce-sso|license-key[[:space:]]+deactivate|user[[:space:]]+remove' \
        'sso\.deleteProvider|settings\.updateEnforceSSO|licenseKey\.deactivate|user\.remove'; then
  decide ask "This changes who can sign in to the panel, and can lock people out: with SSO enforced, a missing provider or a lapsed license leaves no way to sign in. Confirm that an owner has a working way in first. $MENTION"
fi

if [[ "$norm" =~ install\.sh ]] && [[ "$norm" =~ -s([[:space:]]+--)?[[:space:]]+update ]]; then
  decide ask "This upgrades Dokploy in place on a live host and restarts the panel. Confirm there is a current panel backup and that no deployment is mid-flight. $MENTION"
fi

if [[ "$norm" =~ dokploy\.com/install\.sh[^\|]*\|[[:space:]]*(sudo[[:space:]]+)?([A-Za-z_]+=[^[:space:]]+[[:space:]]+)*(ba)?sh([[:space:]]|$) ]]; then
  decide ask "This is the fresh-install script. It runs 'docker swarm leave --force', so on a host that already runs a Swarm it can take down every service in it. Confirm that this host has no Dokploy and no Swarm. To upgrade an existing Dokploy, add '-s update'. $MENTION"
fi

exit 0
