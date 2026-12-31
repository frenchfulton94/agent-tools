---
name: operating-dokploy-servers
description: Operates the Dokploy host and control panel itself, not the applications on it. Use when the user is installing, upgrading, moving, backing up, restoring, or removing a Dokploy installation; adding a remote server, build server, or Swarm node; setting build concurrency, monitoring, or log shipping; sending deployment alerts to Slack or another channel; or getting back into a panel after losing the password or 2FA. Also use for a symptom on the host — the panel is unreachable, deployments queue and never start, a volume mount is empty after redeploy, logs or metrics go missing, or Docker runs out of network address space. For installing the container runtime underneath it, use managing-container-runtimes; for securing the installation, use hardening-dokploy.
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

**Check the installed version before naming a screen.** Panel paths in this skill are those
of v0.32, which put every server and its tools under **Infrastructure** and sorted Settings
into groups (Integrations, Security, Instance, Organization, Enterprise). Before v0.32.0 the
same tools were separate sidebar pages: Remote Servers, Web Server, Monitoring, Docker,
Traefik File System, Requests.

## Panel backups and per-database backups are two different features

The docs call both "Backups". Having one configured says nothing about the other.

- **Settings → Instance → Web Server → Backups** archives the Dokploy *installation*: the
  `dokploy-postgres` database that holds Dokploy's own metadata, plus `/etc/dokploy`, zipped
  into one file and uploaded to an S3 destination.
- A database's own **Backups** tab exports that one database's contents, with `pg_dump`,
  `mysqldump`, or the equivalent.

**Both kinds of restore overwrite live data, so get the user's explicit go-ahead first.** A
panel restore replaces `/etc/dokploy`, drops the existing `dokploy-postgres` database, and
disconnects its current users. A database restore replaces what is in the target database.

**Some secrets are not in a panel backup, or cannot be read from it alone:** the key of an
encrypted destination, and the auth secret that protects 2FA. Save both outside Dokploy
before they are needed.

Read `references/backups-and-restore.md` before configuring or restoring any backup, or
moving to another host. It has the steps for each kind, the keys to save, the follow-ups on a
different host, volume backups for services that have no database, and the S3 provider fields.

## Installing, updating, and removing the panel

Read `references/installation-and-updates.md` before running any of these. It has the
requirements, the commands, pinned and canary versions, the install overrides (Swarm
network, advertise address, kernels without IPVS, Proxmox LXC), the Traefik update, and the
uninstall sequence. Four points decide whether it goes safely:

- **Update with `sh -s update` or from the panel, never by running the plain install command
  again.** The install path runs `docker swarm leave --force`, which removes every service on
  the host. The same applies to a host that already runs a Swarm of its own.
- **An update restarts the panel on a live host.** Confirm first that there is a current
  panel backup and that no deployment is in progress or queued, because the restart clears
  the queue.
- **Dokploy does not update Traefik when it updates itself**, deliberately, to avoid
  downtime for every routed service. Update it from the server's **Traefik** menu, which
  rolls back if the new container fails to start.
- **The uninstall sequence empties the whole Docker host.** It removes every unused volume,
  not only Dokploy's, so application databases go with it. Get the user's explicit go-ahead
  and an off-host copy of anything worth keeping.

## Where apps run: server, remote servers, and cluster

Three options, in order of how much they cost to set up:

- The **Dokploy server** itself: the default, with no configuration and no registry.
- **Remote servers** connected over SSH, isolated from the panel and from each other, which
  either run apps or are dedicated to building them. Only a build server needs a registry.
- **Swarm cluster nodes** joined to the Swarm of the Dokploy server or of a remote server,
  for replicating one application across machines. This always needs a Docker registry and
  servers of the same CPU architecture.

Each server has its own build queue, with a concurrency of **1** by default. Builds of the
*same* application or Compose service always run one at a time whatever the setting, so
check which service the queued builds belong to before raising it.

Read `references/remote-servers-and-cluster.md` when adding a server or node, moving a
service to another server, enabling a GPU, or changing build concurrency. It has the setup
steps, the validation checklist for deployment and build servers, the cluster requirements
and ports, and the full queue model.

## Monitoring, logs, and notifications

Three separate features, and none of them does another's job:

- The **monitoring agent** (v0.31.13 and later on self-hosted) keeps server and container
  metrics on the panel.
- **Logs & Metrics** (v0.31.0 and later) ships container logs and metrics to a provider such
  as Loki, Datadog, or CloudWatch.
- **Notifications** send events. "Send deployment failures to Slack" is the **Build failed**
  event on a Slack provider. CPU and memory threshold alerts are Cloud-only.

Read `references/monitoring-and-logs.md` when setting up any of the three, or when logs or
metrics are missing.

## Troubleshooting

Read `references/troubleshooting.md` first for any symptom on the host. It is organized by
symptom:

- the panel won't load, or Traefik is down after a reboot
- nobody can sign in: a lost password, a lost 2FA device, or an owner who has left
- deployments queue and never start
- Swarm won't initialize, services can't reach each other, builds can't resolve hosts, or
  Docker's network pools are exhausted
- a mount is empty after a redeploy, or stops the app from running

**Never create a new auth secret for an existing installation while repairing it.** It makes
the environment variables, SSH keys, and backup keys stored in Dokploy unreadable. The
recreate steps in that file say how to find and reuse the current one.

A domain or Compose service that returns 404 or Bad Gateway belongs to
`deploying-apps-to-dokploy`.

## Verify before reporting an operations task done

Confirm each of these against real command output or the panel, not expectation:

- [ ] `docker ps` shows `dokploy`, `dokploy-postgres`, and `dokploy-traefik` all running
      (no `dokploy-redis` expected on v0.29.9+)
- [ ] After an install or update, the panel answers on its own domain over HTTPS, not
      just on `ip:port`
- [ ] After a panel restore, a service's environment variables show in clear text and 2FA
      sign-in works; on a new host, the server IP, any IP-based git provider config, DNS
      records, and generated `sslip.io` domains are updated too
- [ ] A backup or volume backup actually restores somewhere, rather than only having run
      successfully — an unrestored backup is not verified
- [ ] A server added under Infrastructure shows every item green in **Setup server → 2. Check**
      before anything is deployed to it
