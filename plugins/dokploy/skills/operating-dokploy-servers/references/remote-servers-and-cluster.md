# Remote servers and cluster

Verified: from docs.dokploy.com and the v0.32.2 source, retrieved 2026-12-31, not observed against a running instance.

Contents:
- [Three ways to run apps](#three-ways-to-run-apps)
- [Adding a remote server](#adding-a-remote-server)
- [Validating a server](#validating-a-server)
- [Build servers](#build-servers)
- [Cluster (Swarm nodes)](#cluster-swarm-nodes)
- [Moving a service to another server](#moving-a-service-to-another-server)
- [Concurrent builds](#concurrent-builds)
- [GPU setup](#gpu-setup)
- [Securing a remote server](#securing-a-remote-server)

## Three ways to run apps

All three use the same deployment engine; they differ in where apps run and how the
servers relate to each other.

| | Dokploy Server | Remote Servers | Swarm Nodes (Cluster) |
|---|---|---|---|
| Where apps run | Same machine as the UI | Independent servers | Nodes of a shared Swarm |
| Connection | — | SSH | Swarm join token |
| Docker registry required | No | Only for build servers | Yes |
| Isolation between servers | — | High, fully independent | Low, shared cluster |
| Replicas across servers | No | No | Yes |
| Automatic storage cleanup | On by default | On by default | No |
| Setup complexity | None | Low | High |

Start with the Dokploy Server and scale vertically (more CPU/RAM through the VPS
provider) — it covers most cases with no extra configuration. Move to Remote Servers for
isolation: production apps kept off the machine running the UI, one server per project or
region, or a dedicated build server. Move to Swarm Nodes only to replicate the *same*
application across machines with load balancing. The options combine: a common pattern is
a small server running only the Dokploy UI, which needs about 250 MB of RAM, with
applications on remote servers.

## Adding a remote server

Two types:

- **Deploy** servers run and host applications: routing through their own Traefik,
  deployments, updates, volumes.
- **Build** servers only clone, build, and push an image to a registry. They run no
  containers, and support Applications only, not Docker Compose.

The login user is `root`, or from v0.29.0 a user with passwordless `sudo`. Its default shell
has to be bash. The setup installs Docker itself on Debian, Ubuntu, and their derivatives, on
Fedora, CentOS, RHEL, Rocky, AlmaLinux, Oracle, and Amazon Linux, and on OpenCloudOS, Arch,
and Alpine. On SLES, openSUSE, and Ubuntu 24.10, install Docker first. It stops if Docker came
from snap: remove that with `snap remove docker`.

**Infrastructure → + (Add server)** opens two ways to connect:

- **Run a command** (v0.31.2 and later). Set a name, the type, and **Docker cleanup**, leave
  **Run setup on connect** on, and click **Generate command**. Run the `curl … | sudo bash`
  command it shows on the new server as root. It adds an SSH key, registers the server as
  `root` on port 22, and runs the setup. The command works once and expires after an hour;
  **Start over** makes a new one. The server has to be able to reach the panel's URL. If the
  registered IP is wrong, correct it with **Edit server** before the setup runs.
- **Manual (SSH)**, for a chosen key, port, or user. Create the key in **Settings → Security →
  SSH Keys** or with **New key** in the dialog, add its public half to the server, and fill in
  the form. Then open the server, check the connection with **Open Terminal**, and run
  **⋯ → Setup server → 1. Setup → Setup server**. **Edit script** shows the script first.

Setup runs once. A later Dokploy update only needs it rerun if the release notes say so.

**Delete server** is refused while the server still has services. It only detaches the server;
see "Uninstalling" in `installation-and-updates.md` to clean the machine itself.

## Validating a server

**⋯ → Setup server → 2. Check** shows a green check per item. Nothing should be deployed to
the server until all are green.

- **Deploy server**, nine items: Docker, RClone, Nixpacks, Railpack, and Buildpacks
  installed; Docker Swarm initialized; the Dokploy network created; Traefik installed; and the
  main directory created.
- **Build server**, five: Docker, Nixpacks, Railpack, and Buildpacks installed, and the main
  directory created.
- **Both** also show the login user: **Privilege Mode** must not read "No sudo access", and a
  non-root user must be in the `docker` group. Run the setup again if that row is red.

## Build servers

Purpose: compile on a dedicated, disposable machine instead of the deployment server, so
a resource-hungry build can't freeze production alongside it.

Add the server with type **Build**. Add a Docker registry under **Settings → Integrations →
Registries**. Then, on the application, set the **Server** and the **Registry** in **General →
Build → Build server** and save. Setting both back to **None** builds on the deployment
server again.

On deploy, Dokploy connects to the build server over SSH, clones, builds, and pushes the
image; then connects to the deployment server, pulls, and runs it. Allow a few moments after
the push before the image is deployable.

Disk fills up fast on a build server. Keep **Docker cleanup** on, which removes unused images
daily, or schedule `docker image prune -af`.

## Cluster (Swarm nodes)

Any deploy server can be the manager: the Dokploy server, or a remote server, since each runs
its own Swarm. A node added on one server's page joins that server's cluster only.

Requirements:

- At least one more server with the **same CPU architecture**.
- A configured Docker registry, so that other nodes can pull the images. **Add worker** and
  **Add manager** stay disabled until one exists.
- `2377/tcp`, `7946/tcp` and `7946/udp`, and `4789/udp` open between all the servers. Without
  them, Traefik returns 502 for apps on other nodes.

**Allow those ports only from the other cluster servers, never from the internet.** Swarm
traffic between nodes is not encrypted by default, so connect them over a private network or a
WireGuard or Tailscale mesh where possible, and join them by private IP.

**Infrastructure → the manager → Docker → Swarm → Add worker** or **Add manager** shows two
commands to run on the new server: one installs the same Docker version as the manager, and
one joins the Swarm. **Managers** hold cluster state and schedule services; **workers** only
run containers. **Remove**, in a node's ⋯ menu, drains the node first, so its services move
to the others.

Exhaust **vertical** scaling (more CPU/RAM on the existing server) before going
**horizontal**: it is faster and needs no extra configuration.

Dokploy does not clean storage on cluster nodes. To get cleanup, add the node as a remote
server too, without running the setup on it, or schedule a cleanup job.

Keeping one application up when a node fails (v0.31.8's **High availability** card) belongs to
`deploying-apps-to-dokploy`. It does not cover the manager: Traefik runs there, so traffic
stops while the manager is down.

## Moving a service to another server

**Transfer to another server**, in a service's header (v0.31.0 and later), moves an
application, a Compose service, or a database, with its volumes, bind mounts, file mounts,
configuration, and logs. It copies over SSH, with no S3 bucket.

- **The service is stopped while its data is copied**, so plan for downtime in proportion to
  the size of its volumes.
- **Back up its data first, and leave "Remove volumes from the source server after the
  transfer" off** until the service is confirmed working on the target. That option deletes
  the original.
- If the copy fails, the service starts again on the source. If only the deployment fails, the
  service stays on the target: fix the problem and click **Deploy**.
- Afterwards, point its DNS at the new server, reattach any custom network that exists only on
  the source, and delete the source's bind mount directories, which are never removed.

To move configuration between two Dokploy *instances*, see "Moving one project" in
`backups-and-restore.md`.

## Concurrent builds

The build queue is scoped **per server** — the Dokploy server and every remote or build
server each get their own concurrency setting and their own queue partition, so a busy build
server never blocks builds elsewhere.

Two rules govern what runs inside one server's queue:

- Up to *N* jobs run in parallel, where *N* is that server's configured concurrency.
- Multiple builds of the **same** application or Compose service are always serialized
  (FIFO), regardless of concurrency, to avoid two builds of the same service colliding on
  the same source directory or container name.

So raising concurrency lets *different* applications on one server build at once; it does
not parallelize repeated builds of the same service.

The default is **1** per server, configurable from **1** to **100** under **Settings →
Instance → Builds**. It needs no license from v0.29.11 on, and does not exist on Dokploy
Cloud. Before v0.29.9 there was one queue for all servers together.

To see and clear the queue, see "Deployments queue and never start" in `troubleshooting.md`.

## GPU setup

**GPU setup** makes a server's NVIDIA GPU available to Swarm services: on a remote server in
the ⋯ menu, on the Dokploy server in the **Server** menu. The driver and
`nvidia-container-runtime` must already be installed.

**It replaces `/etc/docker/daemon.json` and restarts Docker**, which interrupts every container
on the server. Back the file up first, then merge its old keys (log limits, DNS, address
pools) into the new one.

## Securing a remote server

Each remote server has a **Security** tab (v0.31.0 and later) for Fail2ban, exposed ports, SSH
settings, pending updates, and login activity. How to use it, the `ufw-docker` setup, and the
rest of the hardening checklist are in `hardening-dokploy`. Read it before opening a server to
the internet: Docker bypasses UFW, so a published port stays reachable whatever UFW says.
