---
name: automating-dokploy
description: Scripts a Dokploy instance from its CLI and REST API — authentication, finding the right command or endpoint, deploys from CI pipelines, auto-deploy webhooks from git providers and DockerHub, and scheduled jobs. Use when the user wants to deploy to Dokploy from a pipeline, automate it in a script, call its API, set up a deploy webhook, schedule a job, list or change things across projects, or find a CLI command the published documentation does not list — including webhook failures reporting "Branch Not Match". For deciding what a setting should be rather than how to set it, use deploying-apps-to-dokploy or operating-dokploy-servers.
license: MIT
---

# Automating Dokploy

Drive a self-hosted Dokploy instance from a script, a CI pipeline, or a `curl` command
instead of the panel.

This skill owns the mechanism that applies a decision already made. For deciding *what* a
build type, domain, or server setting should be, use `deploying-apps-to-dokploy` or
`operating-dokploy-servers`.

## Read every command and API method off `--help`

The CLI is generated from the API, and each subcommand's own `--help` line names the
`/api/<resource>.<method>` call it makes:

```
$ npx --yes @dokploy/cli@0.30.6 docker-volume --help
...
  remove-volume [options]       dockerVolume removeVolume
```

So `docker-volume remove-volume` is `/api/dockerVolume.removeVolume`. Take the method from
that line rather than converting the command name by hand. A kebab-to-camel conversion goes
wrong in two ways: 13 of the 57 resource names also change form, and acronyms stay upper
case as a unit (`sso enforce-sso` is `sso.enforceSSO`, `settings check-gpustatus` is
`settings.checkGPUStatus`). The mistake is silent until the live call. A derived name that
works for `application`, which has neither problem, proves nothing about the next resource.

Two commands reach the whole surface: `dokploy --help` lists every resource group, and
`dokploy <resource> --help` lists every action on it. Version 0.30.6 has `auth` plus 57
groups, including `sso`, `scim`, `custom-role`, `rollback`, `preview-deployment`,
`schedule`, and `vault-provider`. The published CLI docs describe five, and get names wrong:
they show `dokploy app` and `dokploy env pull`, where the real resources are `application`
and `environment`, and `environment` has no `pull` or `push`. Confirm every name from the
docs against `--help` on the installed version before it goes into a script.

Swagger at `<host>:3000/swagger` documents request and response shapes for the installed
version. It is admin-only by default; an Owner or Admin can grant a Member the
`Access to API/CLI` permission.

Read `references/cli-command-map.md` when a documented command does not exist, when you need
the full list of groups, or when asked which groups need an Enterprise license.

## Authenticate

CLI:

```bash
dokploy auth -u <url> -t <token>
dokploy user session
```

`dokploy user session` reads the config `auth` just stored and confirms it's live. The
docs' `dokploy verify` does not exist on 0.30.6.

API: send the same token as an `x-api-key` header. Mint the token at
`/settings/profile`, in its API/CLI section; by default only an Owner or Admin can
generate one or reach Swagger, though that access can be granted to a Member. An access
token never expires unless you set an expiration when creating it — do, for any token a
script or CI job will hold.

**Use the installed `dokploy` binary, not `npx`, for anything state-changing.** This
plugin's guard hook (`${CLAUDE_PLUGIN_ROOT}/scripts/dokploy-guard.sh`) matches a Bash command against
`dokploy` followed by whitespace. `npx --yes @dokploy/cli@0.30.6 project remove --projectId x`
starts with `npx`, not `dokploy`, so it reaches a live host with none of the checks in
the guard section below applied. Install the binary once and call it directly:

```bash
npm install -g @dokploy/cli
dokploy application deploy --applicationId <id>
```

`npx` is fine for `--help`, where nothing changes state.

## The documented CI recipe

Two calls: `project.all` (`dokploy project all`) to find the target `applicationId`, then
`application.deploy` (`dokploy application deploy --applicationId <id>`) to trigger the
build. Read `references/api-recipes.md` before writing a pipeline or a `curl` call: it has
the worked requests, a GitHub Actions workflow and the syntax error in the docs' version of
it, and what is and isn't documented about response shape, pagination, and token scoping.

## What the guard denies and asks

`${CLAUDE_PLUGIN_ROOT}/scripts/dokploy-guard.sh` inspects every Bash command, on the CLI or
the equivalent `curl` against `/api/<resource>.<action>`, and decides one of three ways:

| Decision | Commands |
|---|---|
| **Deny** | `dokploy project remove`; `dokploy {postgres,mysql,mongo,mariadb,redis,libsql} remove`; `dokploy docker-volume remove-volume`; `dokploy docker-volume delete-volume-file` |
| **Ask** | `dokploy application delete`; `dokploy backup remove`; `dokploy server remove`; `dokploy {postgres,mysql,mongo,mariadb,redis,libsql} change-password`; `install.sh ... -s update` |
| **Allow** | Everything else, including every read, `clear-deployments`, `drop-deployment`, `cancel-deployment`, and `kill-build` |

A denied command is blocked outright; an asked one stops for a human decision. **Leave both
kinds to a person at a terminal, and keep them out of pipelines**: removing a project or
database, deleting an application, removing a backup, detaching a server, rotating a
database password, or running `install.sh ... update`. Build a pipeline around the allowed
surface: deploy, redeploy, read logs, and the rest. The guard is silently off on a machine
without `jq`, so hold to this table whether or not it fires.

The guard's only exemption is `dokploy <resource> [<action>] --help` or `-h` with nothing
else on the line.

## Webhooks: trigger a deploy from your git provider

Auto Deploy applies to **Applications and Docker Compose services only**. Read
`references/auto-deploy-and-schedules.md` before setting up a webhook or a scheduled job: it
has the steps per provider, DockerHub's limits, and the four job types.

- GitHub needs no webhook: installing the Dokploy GitHub App deploys on every push.
- GitLab, Bitbucket, Gitea, and DockerHub (Applications only) need the application's
  **Webhook URL** registered with the provider.
- **Branch Not Match** means the webhook arrived and Dokploy rejected the push, because the
  branch pushed to is not the branch configured on the application. For DockerHub the same
  rule applies to the image tag.

Scheduled jobs run on a cron expression against an application, a Compose service, a remote
server, or the Dokploy container itself.

## Verify before reporting an automation task done

- [ ] A state-changing command actually ran as `dokploy <resource> <action>`, not `npx @dokploy/cli ...`
- [ ] The action name came from `dokploy <resource> --help` on the target version, not memory
- [ ] A deny or ask guard decision was handed to a human, not retried or routed around
- [ ] A webhook's configured branch (or DockerHub tag) matches what's pushed; any script or CI token has an expiration
