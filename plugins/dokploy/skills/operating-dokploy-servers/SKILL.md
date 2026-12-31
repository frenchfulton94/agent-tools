---
name: operating-dokploy-servers
description: Operates the Dokploy host and control panel itself, not the applications on it. Use when the user is installing, upgrading, moving, backing up, restoring, or removing a Dokploy installation; adding a remote server, build server, or Swarm node; setting build concurrency or monitoring; or sending deployment alerts to Slack or another channel. Also use for a symptom on the host — the panel is unreachable, deployments queue and never start, a volume mount is empty after redeploy, logs or metrics go missing, or Docker runs out of network address space. For installing the container runtime underneath it, use managing-container-runtimes; for securing the installation, use hardening-dokploy.
license: MIT
---

# Operating Dokploy Servers

Keep the Dokploy installation itself — the host, the panel, Traefik, and every server it
manages — running, current, and recoverable.

To install or repair the Docker runtime underneath it, use
`docker-workbench:managing-container-runtimes`. To secure a running installation, use
`hardening-dokploy`. To deploy or debug an application already running on it, use
`deploying-apps-to-dokploy`. To script any of this from the CLI or API, use
`automating-dokploy`.

## Panel backups and per-database backups are two different features

The docs call both "Backups" and never state the difference. Having one configured says
nothing about the other.

- **Web Server → Backups** archives the Dokploy *installation*: the `dokploy-postgres`
  database that holds Dokploy's own metadata, plus `/etc/dokploy`, zipped into one file and
  uploaded to an S3 destination.
- A database's own **Backup** tab exports that one database's contents, with `pg_dump`,
  `mysqldump`, or the equivalent.

**Restoring a panel backup is destructive.** It replaces `/etc/dokploy`, drops the existing
`dokploy-postgres` database, and disconnects its current users, so get the user's explicit
go-ahead before restoring over an instance that is in use. Restoring onto a different host
also needs four follow-ups that the restore does not do for you.

Read `references/backups-and-restore.md` before configuring or restoring any backup. It has
the steps for each kind, the four different-host follow-ups, volume backups for services
that have no database, and the S3 provider fields.

## Installing, updating, and removing the panel

Read `references/installation-and-updates.md` before running any of these. It has the
requirements, the commands, pinned and canary versions, the install overrides (Swarm
network, advertise address, kernels without IPVS, Proxmox LXC), the Traefik update, and the
uninstall sequence. Three points decide whether it goes safely:

- **An update restarts the panel on a live host.** Confirm first that there is a current
  panel backup and that no deployment is in progress.
- **Dokploy does not update Traefik when it updates itself**, deliberately, to avoid
  downtime for every routed service. A newer Traefik is a manual container replace. Check
  its release notes for breaking changes first: an incompatible version can produce 404s on
  domains that worked a moment before.
- **The uninstall sequence empties the whole Docker host.** It removes every Swarm service
  and prunes every unused volume, not only Dokploy's, so application databases go with it.
  Get the user's explicit go-ahead and an off-host copy of anything worth keeping.

## Where apps run: server, remote servers, and cluster

Three options, in order of how much they cost to set up:

- The **Dokploy server** itself: the default, with no configuration and no registry.
- **Remote servers** connected over SSH, isolated from the panel and from each other, which
  either run apps or are dedicated to building them. Only a build server needs a registry.
- **Swarm cluster nodes** joined to the Dokploy server's own Swarm, for replicating one
  application across machines. This always needs a Docker registry and servers of the same
  CPU architecture.

Each server has its own build queue, with a concurrency of **1** by default. Builds of the
*same* application or Compose service always run one at a time whatever the setting, so
check which service the queued builds belong to before raising it.

Read `references/remote-servers-and-cluster.md` when adding a server or node, or changing
build concurrency. It has the setup steps, the validation checklist for deployment and
build servers, the cluster requirements, and the full queue model.

## Monitoring and notifications

There are twelve notification providers: Slack, Discord, Telegram, Microsoft Teams,
Mattermost, Lark, Email, Resend, Gotify, Ntfy, Pushover, and a generic Webhook. Each has its
own form: Slack takes a Webhook URL and a channel name, Resend an API key plus From and To
addresses, Pushover a user key, an API token, and a priority level. Six actions can trigger
one: app deploy, app build error, database backup, volume backup, Docker cleanup, and a
Dokploy restart. "Send deployment failures to Slack" is the app-build-error action routed to
a Slack provider.

**Server and container metrics come from a monitoring agent**, on self-hosted instances and on
Cloud, for the Dokploy server and for remote deploy servers but not build servers. Deploy it
from **Infrastructure → the server → Monitoring → Deploy agent**. It feeds the **Monitoring**
tab of each application, Compose service, and database too. The agent arrived in v0.31.13;
before that, the server metrics page was Cloud-only, so check the installed version before
telling a self-hosted user where to look. Metrics stay on the panel, so also ship container and
host logs off the box (Docker's log driver, syslog, or a log shipper).

## Troubleshooting

Read `references/troubleshooting.md` first for any symptom on the host. It is organized by
symptom:

- the panel won't load
- deployments queue and never start
- logs or metrics are missing
- Swarm won't initialize, services can't reach each other, builds can't resolve hosts, or
  Docker's network pools are exhausted
- a mount is empty after a redeploy, or stops the app from running

A domain or Compose service that returns 404 or Bad Gateway belongs to
`deploying-apps-to-dokploy`.

## Verify before reporting an operations task done

Confirm each of these against real command output or the panel, not expectation:

- [ ] `docker ps` shows `dokploy`, `dokploy-postgres`, and `dokploy-traefik` all running
      (no `dokploy-redis` expected on v0.29.9+)
- [ ] After an install or update, the panel answers on its own domain over HTTPS, not
      just on `ip:port`
- [ ] After a panel restore, the server IP, any IP-based git provider config, DNS
      records, and `traefik.me` domains are updated if the restore landed on a new host
- [ ] A backup or volume backup actually restores somewhere, rather than only having run
      successfully — an unrestored backup is not verified
- [ ] A server added under Remote Servers shows every validation item green before
      anything is deployed to it
