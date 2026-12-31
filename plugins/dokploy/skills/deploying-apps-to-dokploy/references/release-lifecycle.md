# Release lifecycle

Verified: from docs.dokploy.com, retrieved 2026-12-31 (v0.32.2), not observed against a running instance.

Contents:
- [Zero-downtime deployment](#zero-downtime-deployment)
- [High availability](#high-availability)
- [Rollbacks](#rollbacks)
- [Preview deployments](#preview-deployments)
- [Going production](#going-production)
- [Resource limits](#resource-limits)
- [Watch paths](#watch-paths)
- [Patches](#patches)
- [Deployment history and the queue](#deployment-history-and-the-queue)
- [Moving a service or a project](#moving-a-service-or-a-project)

## Zero-downtime deployment

Dokploy starts the new container before stopping the old one. Without a healthcheck, Swarm
counts the new container as ready the moment it starts, so traffic reaches an application
that is still initialising and the domain returns Bad Gateway. A healthcheck removes that
gap: Swarm waits for the new container to report healthy before sending it traffic.

Two prerequisites, both easy to miss:

1. The application answers on a health route — conventionally `/health`, returning 200.
2. `curl` exists inside the image. Alpine-based images do not ship it, and the
   healthcheck below fails on every attempt without it.

In **General → Deploy**, open **Advanced service spec** in the **Swarm** card, then
**Health check**:

| Field | Value |
|---|---|
| Test (one argument per row) | `CMD`, `curl`, `-f`, `http://localhost:3000/health` |
| Interval | `30` |
| Timeout | `10` |
| Start period | `30` |
| Retries | `3` |

Redeploy to apply it, as with every Swarm setting.

**These forms take seconds from v0.32.0, and took nanoseconds before it.** The CLI and API
take nanoseconds on every version, so 30 seconds is `30000000000` there. A value entered in
the wrong unit makes the healthcheck fail or never run.

## High availability

From v0.31.8, the **High availability** card in **General → Deploy** runs an application as
at least two replicas on different nodes of a Swarm cluster, so a crashed container or a lost
worker does not take it down. The card checks these requirements and blocks **Enable** until
all pass:

- No volumes or file mounts, because a mount lives on one node's disk
- An image every node can pull: either a Docker image source, or a **Registry** selected in
  the **Swarm** card so Dokploy pushes what it builds
- At least two nodes ready, or two workers with **Workers only** on
- A healthcheck, replicated mode, and no port published in host mode

Then deploy. Two things stay unprotected: the manager node, where Traefik receives all
traffic, and any database that runs on a single node. After a lost node returns, its replicas
stay where Swarm moved them until you click **Rebalance**.

Adding nodes to the cluster belongs to `operating-dokploy-servers`.

## Rollbacks

Two independent mechanisms, and choosing between them is the point:

| | Swarm automatic | Registry-based |
|---|---|---|
| Trigger | A failed healthcheck during deployment | A person clicking Rollback |
| Reaches | The immediately previous version | Any previous deployment |
| Needs | A healthcheck, and an update config that rolls back | A configured Docker registry |

**Swarm automatic.** Add the healthcheck above, then set **Update config** in the same place:

| Field | Value |
|---|---|
| Parallelism | `1` |
| Delay | `10` (seconds) |
| Failure action | Rollback |
| Order | Start first |

An unhealthy new container now reverts to the previous one on its own. This only fires
on healthcheck failure — a deployment that is healthy but wrong stays deployed. A custom
update config replaces Dokploy's own default, which also rolls back, so keep **Failure
action** set when you change any other field.

**Registry-based.** In the **Deployments** tab, open the options menu (`…`), choose
**Rollback settings**, turn on **Enable rollbacks**, and select a registry. Dokploy then tags
and pushes every deployment's image, links each deployment record to its tag, and puts a
Rollback button beside each entry. Only deployments made after this is on can be rolled back
to. After clicking Rollback, the image has to be pulled first: the container does not appear
in the Logs tab immediately, and waiting a few seconds is expected rather than a failure.

Neither kind rolls back a database or a volume.

## Preview deployments

A preview runs a copy of an application on its own URL. Three things can create one:

| From | Works with | Created | Removed |
|---|---|---|---|
| A pull request | GitHub only | Automatically, once **Deploy pull requests** is on | When the pull request closes or merges |
| A branch (v0.32.0 or newer) | Any Git source | **Create preview**, or the API | By hand, or the API |
| An image tag (v0.32.0 or newer) | Docker image source | **Create preview**, or the API | By hand, or the API |

For GitLab, Bitbucket, and the rest, create a branch preview from CI and delete it when the
branch merges; `automating-dokploy` has the calls. Compose services and applications deployed
from an uploaded `.zip` have no previews.

Settings are in **General → Preview deployments → Configure**:

- **Previews do not inherit the application's variables or build arguments.** Set every one
  the preview needs in this dialog. Dokploy adds `DOKPLOY_DEPLOY_URL`, which holds the
  generated host, for values such as `APP_URL=https://${{DOKPLOY_DEPLOY_URL}}`.
- **Keep Isolated volumes on**, so each preview gets its own empty volumes and skips bind
  mounts. With it off, a preview reads and writes the application's production data.
  Applications created before the setting existed have it off.
- Hosts are `sslip.io` by default, over HTTP only. For your own, set the wildcard domain to
  `*.mydomain.com` and point a wildcard DNS record at the server; hosts then follow
  `preview-${appName}-${uniqueId}.mydomain.com`.
- The default container port is 3000 and the default cap is 3 previews per application,
  counting every kind. Requests over the cap are rejected.
- A pull request creates a preview only when it targets the branch configured on the
  application. One aimed anywhere else creates nothing, which is the usual reason a team
  sees no previews at all. **Trigger labels** narrows this further to pull requests carrying
  at least one of the labels.
- Each new commit to the pull request rebuilds its preview. **Deploy** on a preview pulls the
  latest code by hand. **Rebuild** (the hammer icon) re-runs the
  build on the existing code, for picking up changed variables or retrying a failed build.
- Security and redirect configuration on the application is inherited by its previews.
  Published ports are not.

Dokploy recommends against pull request previews on public repositories, because an outsider's
pull request can then run a build on the server. **Collaborators only**, on by default, limits
them to people with write access to the repository; keep it on.

## Going production

The documented production path moves the build off the deployment server. Nixpacks and
Heroku buildpack builds are resource-hungry: they can time out, and they can freeze a
small VPS, taking every application on it down.

Adding CPU, RAM, and disk is the expensive answer. Building in CI is the recommendation:

1. Build the image in CI — GitHub Actions, GitLab CI, Gitea Actions — and push it to a
   registry.
2. In **General → Source**, choose **Docker image** and give it the image name and tag.
3. Deploy. The server pulls and runs; it never builds.
4. Add a domain with the port the image listens on.

A Dokploy build server is the other route, and keeps Dokploy building from Git: see
`operating-dokploy-servers`.

Keep it deploying automatically afterwards. Docker Hub and GHCR can call the application's
webhook URL when the configured tag is pushed, and any other registry's pipeline calls the
API. Both, and the matching rules that come with webhooks, belong to `automating-dokploy`.

The same page combines this with the healthcheck and update config above, so the server
only ever pulls and switches containers.

## Resource limits

Memory and CPU limits are in the **Resources** card of **General → Deploy**. Redeploy after
changing them, or the change does not apply.

| | Memory | CPU |
|---|---|---|
| Panel, v0.32.0 or newer | MB: `1024` is 1 GB | Cores: `0.5` is half a core |
| Older panels, and the CLI and API on every version | Raw bytes: `1073741824` is 1 GB | NanoCPUs: `1000000000` is one core |

The CLI and API do not parse units. `1024m` is read as 1024 bytes, below Docker's minimum of
roughly 6 MB, and `1.5` as 1 nanoCPU, and both fail the deployment with a generic Swarm
error. Keep each reservation at or below its limit.

If saved values are lowered on deploy, or the card refuses a higher one, the server has an
Enterprise resource profile: see `configuring-dokploy-enterprise`.

## Watch paths

Watch paths scope which changed files trigger a rebuild — the answer to "only rebuild
when `apps/web` changes" in a monorepo. They work on applications and Compose services,
and take an array of patterns:

- `src/*` rebuilds on any change inside `src/`.
- `src/index.js` watches one file.

Supported patterns include `**` for any depth, `*.js` extensions, negations (`!a/*.js`,
`*!(b).js`), extended globs (`+(x|y)`, `!(a|b)`), POSIX classes
(`[[:alpha:][:digit:]]`), brace expansion (`foo/{1..5}.md`, `bar/{a,b,c}.js`), regex
character classes (`foo-[1-5].js`), and regex alternation (`foo/(abc|xyz).js`).

They work with GitHub (**On Push** trigger only), GitLab, Bitbucket, and Gitea. GitHub needs
no other setup; the rest need their autodeploy webhook first. Two sources behave differently:

- **Public Git URL** reads changed files only from GitHub, GitLab, and Gitea webhooks. From
  Bitbucket no push ever matches, so every deployment is skipped. Use the Bitbucket provider
  instead.
- **Azure DevOps** has no watch paths, so every push to the branch deploys.

## Patches

Patches apply file-level changes to the cloned repository during the build: after the
clone, before the build step, on every build. They are the way to change a file the
build needs without forking upstream or committing the change. They need a repository, so
they are absent for Docker image sources and raw compose files.

Three operations, all from **General → Patches**: edit an existing file, create a new file,
or mark a file for deletion. Each patch names its target path and its operation, and has a
switch that turns it off without losing it.

Two limits:

- A patch is persistent and applies to every future build. An obsolete patch keeps
  modifying builds until it is removed or turned off.
- A patch whose target file no longer exists does not fail the build. An edit recreates the
  file at the old path, and a deletion does nothing, so check the patches after renaming or
  moving files in the repository.

The source repository is never modified; patches exist only inside the build.

## Deployment history and the queue

The **Deployments** tab of a service keeps the last 10 deployments, with live build output
while one runs. **Overview → Deployments** lists every service's, with **Building**,
**Failed**, and **Queue** views.

The options menu (`…`) on the service's tab stops work, and the two actions do different
things:

- **Kill build** stops the build that is running now.
- **Cancel queued deployments** drops the ones still waiting, and does not touch a running
  build.

To stop everything, cancel the queue first and then kill the build. Otherwise the next queued
deployment starts. **Clear deployments** deletes old records and logs only.

Each server builds one deployment at a time by default, and two deployments of the same
service never run in parallel. Restarting Dokploy drops the deployments that were still
waiting. Raising concurrency and clearing the whole queue belong to
`operating-dokploy-servers`.

## Moving a service or a project

| Move | How | What it carries |
|---|---|---|
| To another environment or project | **More actions → Move to…** | Everything; the containers are not touched |
| To another server | **Transfer to another server** in the service header (v0.31.0 or newer) | Volumes, bind mounts, file mounts, and configuration |
| To another Dokploy instance | **Export project** and **Import project** on the Projects page (v0.31.2 or newer) | Configuration only |

A transfer stops the service and copies its data; an export carries no data at all. Before doing
either, read the `operating-dokploy-servers` references: `remote-servers-and-cluster.md` for a
transfer, and "Moving one project" in `backups-and-restore.md` for an export.
