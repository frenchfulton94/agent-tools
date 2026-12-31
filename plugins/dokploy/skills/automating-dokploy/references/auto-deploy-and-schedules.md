# Auto-deploy webhooks and scheduled jobs

Verified: from docs.dokploy.com, retrieved 2026-12-31 (v0.32.2), not observed against a running instance.

Contents:
- [What Auto Deploy applies to](#what-auto-deploy-applies-to)
- [GitHub needs no webhook](#github-needs-no-webhook)
- [Setting up a webhook](#setting-up-a-webhook)
- [Docker Hub and GHCR: Applications only, and the tag must match](#docker-hub-and-ghcr-applications-only-and-the-tag-must-match)
- [Branch Not Match](#branch-not-match)
- [A push that deploys nothing](#a-push-that-deploys-nothing)
- [Deploying via API instead of a webhook](#deploying-via-api-instead-of-a-webhook)
- [Scheduled jobs](#scheduled-jobs)

## What Auto Deploy applies to

Auto Deploy is valid for **Applications** and **Docker Compose** services only. It is not
a feature of standalone databases. The service's **Autodeploy** switch, in **General →
Source**, has to be on: while it is off, Dokploy rejects the webhook with "Automatic
deployments are disabled".

## GitHub needs no webhook

A service that uses the **GitHub** provider deploys through the Dokploy GitHub App, which
sends the events itself. **Trigger Type** on the service chooses what counts:

- **On Push** (default) — every push to the selected branch. Watch paths apply.
- **On Tag** — every tag pushed to the repository, ignoring watch paths. From v0.32.1,
  **Tag Patterns** limits it to matching tags.

## Setting up a webhook

Every other source needs one, including a GitHub repository added by **Public Git URL**:

1. Turn on **Autodeploy** in **General → Source**.
2. In the service's **Deployments** tab, open the options menu (`…`) and click **Copy webhook
   URL**.
3. Register the URL with the provider, triggered by pushes:

| Provider | Where | Trigger |
|---|---|---|
| GitLab | Repository **Settings → Webhooks** | **Push events** |
| Bitbucket | **Repository settings → Webhooks** | **Repository push** |
| Gitea | Repository **Settings → Webhooks**, type **Gitea** | **Push Events** |
| Azure DevOps | **Project settings → Service hooks → Web Hooks** | **Code pushed** |
| GitHub, for a Public Git URL source | Repository **Settings → Webhooks**, content type `application/json` | Push |

**The webhook URL is a credential.** Anyone who has it can trigger a deployment, so keep it
out of public logs and repositories. **Regenerate webhook**, in the same menu, replaces it and
stops the old URL working.

Every deployment triggered this way is tracked with full build logs, the same as a manual
deploy.

## Docker Hub and GHCR: Applications only, and the tag must match

Both work for Applications whose source is a Docker image, and not for Compose services.
Dokploy deploys only when the pushed **tag** matches the one in the application's
**Docker Image** field; for GHCR the image name must match as well.

- **Docker Hub** — paste the webhook URL into the repository's **Webhooks** tab.
- **GHCR** — in the GitHub repository or organization that publishes the package, add a
  webhook with content type `application/json`, choose individual events, and select
  **Registry packages** only.

Any other registry has no webhook support. Call the API from the pipeline that pushes the
image instead.

## Branch Not Match

For every Git-based provider, the branch configured on the Dokploy service must equal
the branch actually pushed to. A mismatch returns the specific error **"Branch Not Match."**
The webhook delivery succeeded, and Dokploy rejected the push because the branch didn't match,
not because the webhook itself is broken.

One repository can back multiple Dokploy applications — for example development, staging,
and production — each pointed at its own branch, each triggering independently on a push
to that branch.

## A push that deploys nothing

Check in this order: the **Autodeploy** switch, the response recorded in the provider's own
webhook delivery log, the branch or tag, and then the service's watch paths, which skip a push
that changes no matching file. On GitHub, a commit message containing `[skip ci]`,
`[ci skip]`, `[no ci]`, `[skip actions]`, or `[actions skip]` also deploys nothing.

## Deploying via API instead of a webhook

A webhook is provider-initiated; the alternative is to trigger a deploy from your own
script or CI job with `application.deploy`, covered in `references/api-recipes.md`. The
difference is what triggers the deployment, not what it does.

## Scheduled jobs

Schedule Jobs run automated tasks on a cron expression; each run writes a log entry with
output and status. The job types:

| Type | Runs where | Mechanism |
|---|---|---|
| **Application** | Inside the application's own container | `docker exec <container_id> bash -c "<command>"`, without a TTY |
| **Compose** | Inside one service of the Compose stack | The same, in that service's container |
| **Database** (v0.32.1 or newer) | Inside the database's container | The same |
| **Server** | Directly on a remote server's host | A bash script with access to anything installed on that host |
| **Dokploy Server** | Inside the Dokploy container itself | A bash script with access to the Docker socket (`docker ps`, `docker image prune`, `docker system prune`). The docs state that these jobs are not executed directly on the host |

Service jobs are in the service's **General → Schedules**. The two server types are on the
**Schedules** tab of a server under **Infrastructure**: open **Dokploy Server** for the last
type.

- **The timezone defaults to UTC.** Set it on the job when the hour matters.
- An image without `bash`, such as an Alpine one, needs the job's shell set to `sh`.
- The target container must be running for a container job to execute.
- A cron expression needs 5 or 6 fields, or an alias such as `@daily`. From v0.32.0 an invalid
  one is refused on save, including when you edit an older job that has one, even to turn it
  off.
- Leave `COMPOSE_PROJECT_NAME` alone on a stack a job targets — Dokploy uses it to identify
  the project.
- **Run now** and **Runs** on the job test it and show its log. Run a new job by hand before
  relying on the schedule.

Two examples from the docs:

```bash
#!/bin/bash
docker system prune --force
```

Scheduled every 15 minutes (`*/15 * * * *`), this is a Dokploy Server job that cleans up
unused Docker resources from inside the Dokploy container. It leaves volumes alone. Never
schedule `docker volume prune --all` the same way: it deletes every volume no container is
using, which includes a stopped service's data.

```bash
#!/bin/bash
backup_date=$(date +%Y%m%d_%H%M%S)
backup_file="database_${backup_date}.backup"
container_name=$(docker ps --filter "name=clickhouse" --format "{{.Names}}")
docker exec $container_name clickhouse-client --query "BACKUP DATABASE mydb TO '/backups/$backup_file'"
```

A Dokploy Server job backing up a database engine Dokploy doesn't natively support (here,
ClickHouse) by shelling into its container. Leave `-it` off `docker exec` in a scheduled
script, because there is no terminal for it to attach to. The backup lands inside the
container's own `/backups`, so copy it to other storage before counting it as a backup.

Handle errors inside the script rather than assuming the job will retry, and account for the
load of whatever runs on a schedule.
