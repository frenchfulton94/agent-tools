# CLI command map

Verified: observed against @dokploy/cli 0.30.7 on 2026-12-31, and compared with the OpenAPI
specification docs.dokploy.com published for v0.32. What a removal leaves behind was read
from the v0.32.2 source, not observed on an instance.

Contents:
- [The mapping rule](#the-mapping-rule)
- [Two ways deriving it fails](#two-ways-deriving-it-fails)
- [Names that look right and do nothing](#names-that-look-right-and-do-nothing)
- [All resource groups observed](#all-resource-groups-observed)
- [What the API has and the CLI does not](#what-the-api-has-and-the-cli-does-not)
- [What a removal leaves behind](#what-a-removal-leaves-behind)
- [Enterprise-gated groups](#enterprise-gated-groups)
- [Reading a resource's own help](#reading-a-resources-own-help)

## The mapping rule

Read the API method straight off `--help`; do not derive it. The `@dokploy/cli` package is
a generated client for Dokploy's API, and every subcommand's own `--help` description
already names the `/api/<resource>.<method>` call it makes, both halves camelCased.
Captured directly from `npx --yes @dokploy/cli@0.30.7 application --help`:

```
Usage: dokploy application [options] [command]

application commands

Commands:
  cancel-deployment [options]        application cancelDeployment
  ...
  deploy [options]                   application deploy
  ...
  read-logs [options]                application readLogs
  ...
```

`dokploy application deploy` is `/api/application.deploy`; `dokploy application read-logs`
is `/api/application.readLogs`; `dokploy application cancel-deployment` is
`/api/application.cancelDeployment`.

## Two ways deriving it fails

A hand-rolled kebab-to-camel transform gets `application`'s actions right and is wrong
elsewhere on the CLI, silently: the command still parses and `--help` still prints
something, so nothing catches the mistake until the live call, or a guard rule, is
compared against it.

**1. The resource segment camelCases too, not only the action.** Thirteen of the 57
resource groups have a multi-word kebab-case name, and every one of them camelCases on the
API side the same way an action would:

```
$ npx --yes @dokploy/cli@0.30.7 docker-volume --help
...
  delete-volume-file [options]  dockerVolume deleteVolumeFile
  remove-volume [options]       dockerVolume removeVolume
```

`docker-volume remove-volume` is `/api/dockerVolume.removeVolume`, not
`/api/docker-volume.removeVolume`: the camelCase form is what `--help` shows, and the only
form the guard matches. How a live server answers the kebab-case spelling is untested.
Affected: `audit-log`, `custom-role`, `dns-provider`, `docker-disk-usage`,
`docker-image`, `docker-volume`, `forward-auth`, `git-provider`, `license-key`,
`preview-deployment`, `ssh-key`, `vault-provider`, `volume-backups`.

**2. Acronyms don't capitalize the way a mechanical transform expects.** A hyphen-boundary
rule would produce `Sso`, `Sshkey`, `Gpustatus`; the CLI keeps each acronym upper-case as a
unit instead:

```
$ npx --yes @dokploy/cli@0.30.7 sso --help
...
  enforce-sso [options]              sso enforceSSO
  show-sign-in-with-sso [options]    sso showSignInWithSSO

$ npx --yes @dokploy/cli@0.30.7 settings --help
...
  check-gpustatus [options]          settings checkGPUStatus
  clean-sshprivate-key [options]     settings cleanSSHPrivateKey

$ npx --yes @dokploy/cli@0.30.7 server --help
...
  with-sshkey [options]              server withSSHKey
```

## Names that look right and do nothing

**An unknown group does not error.** `dokploy app --help` prints the top-level help, because
there is no `app` group, so a wrong name can pass for a working one. Names in older docs and
scripts that do not exist, and what replaces them:

| Not a command | Use |
|---|---|
| `dokploy app …` | `dokploy application …` |
| `dokploy env pull` / `env push` | `dokploy application save-environment`, or the same action on the service's own group. It replaces all variables rather than merging |
| `dokploy database postgresql …`, `database mongodb …` | One group per engine: `postgres`, `mysql`, `mongo`, `mariadb`, `redis`, `libsql` |
| `dokploy project list` / `project info` | `dokploy project all` / `project one` |
| `dokploy verify` | `dokploy project all` |

Deleting is `delete` on `application` and `compose`, and `remove` on databases, projects, and
environments.

**On 0.30.7 a true-or-false option is a bare flag, so the CLI can only turn it on.**
`application update --autoDeploy` enables autodeploy and nothing disables it, and
`application save-environment` requires `--createEnvFile`. Send `false` through the API.

## All resource groups observed

`npx --yes @dokploy/cli@0.30.7 --help` lists 58 top-level commands: `auth` — the
authentication command itself, taking `-u`/`-t` flags rather than a further action — and
57 resource groups, each taking a kebab-case action per the mapping rule:

```
admin, ai, application, audit-log, backup, bitbucket, certificates, cluster, compose,
custom-role, deployment, destination, dns-provider, docker, docker-disk-usage,
docker-image, docker-volume, domain, environment, forward-auth, gitea, github, gitlab,
git-provider, libsql, license-key, mariadb, mongo, mounts, mysql, network, notification,
organization, overview, patch, port, postgres, preview-deployment, project, redirects,
redis, registry, rollback, schedule, scim, security, server, settings, ssh-key, sso,
stripe, swarm, tag, user, vault-provider, volume-backups, whitelabeling
```

Four are easy to misread. `forward-auth` gates *deployed applications* behind SSO, not the
panel (see `configuring-dokploy-enterprise`). `security` is an application's basic
authentication. `sso enforce-sso` only reads the setting, and `settings update-enforce-sso`
changes it. `docker-volume` reads and writes files in raw volumes, not only database data.

Every command takes `--json`. Output is a table in a terminal and plain JSON in a pipe.
`<resource> search` finds a service by name, and exists on `application`, `compose`,
`environment`, `project`, and every database except `libsql`.

## What the API has and the CLI does not

Call these with `curl` or the SDK:

| API resource | Missing from CLI 0.30.7 |
|---|---|
| `azureDevops`, and `application.saveAzureDevopsProvider` | The whole Git provider |
| `sandbox` | All of it |
| `projectExportImport` | `export`, `importPreview`, `import` |
| `resourceLimitProfile` | All of it |
| `previewDeployment` | `create` and `deploy`; the CLI has only `all`, `one`, `redeploy`, `delete` |
| `application` | `setHighAvailability`, `highAvailabilityStatus`, `rebalanceHighAvailability` |
| `forwardAuth` | `setAllowlist`, `setPreviewEnabled` |
| `auditLog` | `export` |
| `organization` | `updateSignInRequirement`, `updateSensitiveActionVerification` |

Transferring a service to another server is in neither: it runs only from the panel.

## What a removal leaves behind

Tell the person who will run it what it does not do:

- **`project remove`** deletes the records of every service in the project, with their
  variables, domains, and credentials. The panel refuses to delete a project that still has
  services; the API and CLI do not check. The containers keep running with nothing managing
  them, so delete the services first.
- **A database's `remove`** stops the service and deletes its record and credentials. The
  Docker volume stays on the host until someone prunes unused volumes.
- **`application delete`** also removes its previews, its deployment history, and its folder
  on the server, including the content of its file mounts.
- **`environment remove`** fails while the environment has services, and always on the
  default one.

An API key skips the panel's typed confirmation and its **Verify identity for sensitive
actions** check, so nothing else stops a script.

## Enterprise-gated groups

Six resource groups exist on the CLI and respond to `--help` with a real action list, but
most of their actions need a paid license (a self-hosted license key or an Enterprise Cloud
plan) to run. Activating or configuring them is `configuring-dokploy-enterprise`'s job:

| Group | Actions observed | Covers |
|---|---|---|
| `sso` | `add-trusted-origin`, `delete-provider`, `enforce-sso`, `get-trusted-origins`, `list-providers`, `one`, `register`, `remove-trusted-origin`, `show-sign-in-with-sso`, `update`, `update-trusted-origin` | OIDC/SAML identity providers |
| `scim` | `delete-provider`, `generate-token`, `list-providers` | SCIM provisioning |
| `custom-role` | `all`, `create`, `get-statements`, `members-by-role`, `remove`, `update` | Roles beyond Owner/Admin/Member |
| `license-key` | `activate`, `deactivate`, `get-enterprise-settings`, `have-valid-license-key`, `update-enterprise-settings`, `validate` | Self-hosted license activation |
| `audit-log` | `all` | Organization audit trail |
| `whitelabeling` | `get`, `get-public`, `reset`, `update` | Rebranding the panel |

`forward-auth` needs the license too, and so does `resourceLimitProfile` on the API.

## Reading a resource's own help

This file is a snapshot of 0.30.7. On any other version, confirm a resource or action name
with `dokploy <resource> --help` before scripting it.
