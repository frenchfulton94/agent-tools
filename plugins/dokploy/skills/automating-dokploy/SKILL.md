---
name: automating-dokploy
description: Scripts a Dokploy instance from its CLI and REST API — authentication, finding the right command or endpoint, deploys from CI pipelines, auto-deploy webhooks from git providers and container registries, and scheduled jobs — and covers its SDK, Terraform and Pulumi providers, and MCP server. Use when the user wants to deploy to Dokploy from a pipeline, automate it in a script, call its API, manage it as code, connect an AI assistant to it, set up a deploy webhook, schedule a job, list or change things across projects, or find the command or endpoint for a Dokploy feature — including webhook failures reporting "Branch Not Match". For deciding what a setting should be rather than how to set it, use deploying-apps-to-dokploy or operating-dokploy-servers.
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
$ npx --yes @dokploy/cli@0.30.7 docker-volume --help
...
  remove-volume [options]       dockerVolume removeVolume
```

So `docker-volume remove-volume` is `/api/dockerVolume.removeVolume`. Take the method from
that line rather than converting the command name by hand. A kebab-to-camel conversion goes
wrong in two ways: 13 of the 57 resource names also change form, and acronyms stay upper
case as a unit (`sso enforce-sso` is `sso.enforceSSO`, `settings check-gpustatus` is
`settings.checkGPUStatus`). The mistake is silent until the live call. A derived name that
works for `application`, which has neither problem, proves nothing about the next resource.

Two commands list everything the CLI has: `dokploy --help` for the resource groups, and
`dokploy <resource> --help` for the actions on one.

**The CLI trails the server.** The newest CLI, 0.30.7, dates from September 2026, so a feature
added in v0.31 or v0.32 usually has an endpoint and no command: Azure DevOps, project export
and import, sandboxes, resource limits, and creating a preview deployment among them. When
`--help` has nothing, look in Swagger before saying it cannot be scripted.

Swagger at `<host>:3000/swagger` documents every endpoint and its parameters for the installed
version, but not what it returns. It is admin-only by default; an Owner or Admin can grant a Member the **API & CLI**
permission.

Read `references/cli-command-map.md` when a command does not exist, when you need the full
list of groups, when asked which groups need an Enterprise license, or to say what a removal
leaves behind.

## Authenticate

Create an API key under **Profile → API keys → Add API key**. It is shown once, and acts on
the one organization chosen when it is created. By default only an Owner or Admin can create
one, though that access can be granted to a Member. For any key a script or CI job will hold:

- **Set an expiration.** A key never expires unless you do.
- **Give it the least access that works** (v0.32.0 or newer). **Permissions** offers **Full
  access**, **Read-only**, **Choose permissions**, and **Use a role** (Enterprise), and every
  type except full access can be limited to chosen projects. A key's permissions cannot be
  edited later, so replace the key to change them.

API: send the key as an `x-api-key` header.

CLI, in CI and scripts: set `DOKPLOY_URL` and `DOKPLOY_API_KEY`. Both must be set, or the CLI
falls back to its saved credentials. On your own machine, `dokploy auth -u <url> -t <token>`
checks the key and saves it once, in plain text inside the CLI's install directory. Confirm
either with a read, such as `dokploy project all`.

**Use the installed `dokploy` binary, not `npx`, for anything state-changing.** This
plugin's guard hook (`${CLAUDE_PLUGIN_ROOT}/scripts/dokploy-guard.sh`) matches a Bash command against
`dokploy` followed by whitespace. `npx --yes @dokploy/cli@0.30.7 project remove --projectId x`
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
the worked requests, a GitHub Actions step to replace the docs' broken one, previews from CI,
sandboxes, the units the API expects, how to tell when a deployment has finished, and what is
known about response shapes and pagination.

Read `references/sdk-iac-and-mcp.md` before using the TypeScript SDK, Terraform, OpenTofu, or
Pulumi against Dokploy, or connecting an AI assistant to it over MCP.

## What the guard denies and asks

`${CLAUDE_PLUGIN_ROOT}/scripts/dokploy-guard.sh` inspects every Bash command, on the CLI or
the equivalent `curl` against `/api/<resource>.<action>` or `/api/trpc/…`, and decides one of three ways:

| Decision | Commands |
|---|---|
| **Deny** | `project remove`; `organization delete`; any database `remove` or `rebuild`; `compose delete`; `compose deploy` or `redeploy` with `--freshVolumes`; `docker-volume remove-volume` or `delete-volume-file`; `docker delete-container-file`; `settings clean-unused-volumes`; and two API-only methods, `cloudServer.delete` and `user.deleteAccount` |
| **Ask** | `application delete`; `server remove`; any database `change-password`; `backup remove`, `volume-backups delete`, or `destination remove`; `docker remove-container`; `dns-provider delete-record`; `sso delete-provider`, `settings update-enforce-sso`, `license-key deactivate`, or `user remove`; `install.sh` piped to a shell, to install or to update |
| **Allow** | Everything else, including every read, `clear-deployments`, `drop-deployment`, `cancel-deployment`, and `kill-build` |

A denied command is blocked outright; an asked one stops for a human decision. **Leave both
kinds to a person at a terminal, and keep them out of pipelines.** Build a pipeline around
deploy, redeploy, and reads.

Three of these do more than their names say:

- A database **`rebuild` deletes its volumes and starts it empty.** Use `deploy` or `reload` to
  restart one.
- `compose delete` always deletes the stack's `../files` folder, and its volumes too with
  `--deleteVolumes`.
- `settings clean-unused-volumes` prunes every volume no container is using, which includes the
  data of a database that was removed or is stopped.

The guard reads only the Bash command itself. It does not see `terraform destroy`, an SDK
script, or an MCP tool call, and it is silently off on a machine without `jq`, so hold to
this table whether or not it fires. Its only exemption is
`dokploy <resource> [<action>] --help` or `-h` with nothing else on the line.

## Webhooks: trigger a deploy from your git provider

Auto Deploy applies to **Applications and Docker Compose services only**, and only while the
service's **Autodeploy** switch (**General → Source**) is on. Read
`references/auto-deploy-and-schedules.md` before setting up a webhook or a scheduled job: it
has the steps per provider, the registries' limits, and the job types.

- GitHub needs no webhook: the Dokploy GitHub App deploys on every push.
- GitLab, Bitbucket, Gitea, Azure DevOps, Docker Hub, and GHCR (the last two for Applications
  only) need the service's **webhook URL** registered with them.
- **Branch Not Match** means the webhook arrived and Dokploy rejected the push, because the
  branch pushed to is not the branch configured on the application. For Docker Hub and GHCR
  the same rule applies to the image tag.

Scheduled jobs run on a cron expression against an application, a Compose service, a database,
a remote server, or the Dokploy container itself.

## Verify before reporting an automation task done

- [ ] A state-changing command actually ran as `dokploy <resource> <action>`, not `npx @dokploy/cli ...`
- [ ] The action name came from `dokploy <resource> --help` or Swagger on the target version, not memory
- [ ] A deny or ask guard decision was handed to a human, not retried or routed around
- [ ] A webhook's configured branch (or image tag) matches what's pushed; any script or CI key has an expiration and only the access it needs
