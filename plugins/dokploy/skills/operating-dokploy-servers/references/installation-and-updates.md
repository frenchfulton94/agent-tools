# Installation and updates

Verified: from docs.dokploy.com, the live `install.sh`, and the v0.32.2 source, retrieved 2026-12-31, not observed against a running instance.

Contents:
- [Requirements](#requirements)
- [Installing](#installing)
- [Customizing the install](#customizing-the-install)
- [Completing setup](#completing-setup)
- [Updating](#updating)
- [Updating Traefik](#updating-traefik)
- [Uninstalling](#uninstalling)

## Requirements

| Use | RAM | Disk |
|---|---|---|
| Prebuilt images only, or builds on a separate build server | 1 GB, with swap | 20 GB |
| Building and running a few apps on the same server | 2 GB minimum | 30 GB |
| Production with several apps and databases | 4 GB or more | 50 GB or more |

Builds use most of the memory: one Node.js build can take 1–2 GB, and a server that runs out
mid-build can freeze. Add swap on a small server.

Ports 80, 443, and 3000 have to be free, or the installer fails. The script has to run as
root, on Linux, outside a container.

The script installs Docker 28.5.0 if Docker is missing, falling back to the newest version
where that one is not packaged (Ubuntu 26.04), and holds the Docker packages on apt-based
systems. An existing Docker is kept as it is. That automatic step covers Ubuntu LTS (22.04,
24.04, 26.04), Debian 12 and 13, Raspberry Pi OS, Fedora, CentOS Stream, RHEL, Rocky,
AlmaLinux, and Oracle Linux. On anything else, such as Arch, Alpine, Amazon Linux, or
openSUSE, install Docker first. Avoid releases past end of life, such as Ubuntu 20.04 or
Debian 11.

Remote servers use a different setup script with its own list; see
`remote-servers-and-cluster.md`.

## Installing

**Run this only on a host that has no Docker Swarm of its own.** The script runs
`docker swarm leave --force` before it creates one, which removes every service the existing
Swarm was running. On such a host, follow the "Existing Docker Swarm" section of
<https://docs.dokploy.com/docs/core/manual-installation> on a manager node instead.

```bash
curl -sSL https://dokploy.com/install.sh | sh          # as root
curl -sSL https://dokploy.com/install.sh | sudo sh     # as another user
```

It installs the latest stable release and writes its full output to
`/var/log/dokploy-install.log`; read that file when a step fails.

For the development build, set `DOKPLOY_VERSION`:

```bash
curl -sSL https://dokploy.com/install.sh | sudo DOKPLOY_VERSION=canary sh
```

To install an exact version, use that release's own `install.sh` asset. The main script
always carries the latest release's setup, so pointing `DOKPLOY_VERSION` at an older tag can
produce a setup that version does not support:

```bash
curl -sL https://github.com/Dokploy/dokploy/releases/download/v0.31.13/install.sh | sh
```

## Customizing the install

Pass every variable inline after `sudo`, as shown. `sudo` resets the environment, so an
exported `ADVERTISE_ADDR`, `DOKPLOY_VERSION`, `DOCKER_SWARM_INIT_ARGS`, or `ENDPOINT_MODE`
never reaches the script, and it silently falls back to its default.

**Custom Swarm network**, to avoid a CIDR conflict with a cloud provider's VPC:

```bash
curl -sSL https://dokploy.com/install.sh | sudo DOCKER_SWARM_INIT_ARGS="--default-addr-pool 172.20.0.0/16 --default-addr-pool-mask-length 24" sh
```

**Manual advertise address**, when the script can't detect the server's IP or Swarm
should bind a specific interface (a VPN/WireGuard IP, for example). By default it prefers a
private address and falls back to the public one. Nodes that will join the Swarm have to be
able to reach it:

```bash
curl -sSL https://dokploy.com/install.sh | sudo ADVERTISE_ADDR=192.168.1.100 sh
```

**Kernels without IPVS support** — some minimal or appliance-style distributions (ZimaOS
and other Buildroot-based images) ship without it, which Docker Swarm's default service
discovery needs. Install with DNS round-robin instead:

```bash
curl -sSL https://dokploy.com/install.sh | sudo ENDPOINT_MODE=dnsrr sh
```

The symptom on an affected kernel: installation appears to succeed, but the UI never
becomes reachable on port 3000 and containers can resolve each other's names but not
connect. See `troubleshooting.md` for diagnosing this on an existing install.

**Proxmox LXC** is auto-detected, and the installer applies `--endpoint-mode dnsrr`
automatically — no flag needed.

## Completing setup

Open `http://<server-ip>:3000` and create the administrator account at once: until someone
does, whoever reaches the page first becomes the owner. Then, before anything else:

- Put a domain with HTTPS on the panel, under **Settings → Instance → Web Server → Server
  Domain** (see `deploying-apps-to-dokploy` for the DNS-before-domain and Let's Encrypt
  mechanics — they apply to the panel's own domain the same as to an application's).
- Only after that domain works, optionally close `ip:port` access. From v0.31.0, use
  **Infrastructure → Dokploy Server → Server → Disable Port 3000**, which refuses unless a
  panel domain is set and you are connected through it. The command form has no such check,
  and running it before the domain works locks everyone out of the panel:

  ```bash
  docker service update --publish-rm "published=3000,target=3000,mode=host" dokploy
  # To get back in:
  docker service update --publish-add published=3000,target=3000,mode=host dokploy
  ```

Set the panel's timezone with:

```bash
docker service update --env-add TZ=America/New_York dokploy
```

**Headless mode** (v0.31.13 and later) serves only `/api` and returns 404 for every page:
`docker service update --env-add DOKPLOY_HEADLESS=true dokploy`, and `--env-rm
DOKPLOY_HEADLESS` to undo it. Create the owner and connect the OAuth git providers first,
since both need the pages. Driving a headless instance belongs to `automating-dokploy`.

## Updating

Before any update on a live host, confirm that there is a current panel backup and that no
deployment is running or queued. The panel restarts, and the queue lives in its memory.

From the panel: **Settings → Instance → Web Server → Maintenance → Check for updates**. From
v0.31.13 it downloads the new image first and restarts only once the download succeeds.

From the host:

```bash
curl -sSL https://dokploy.com/install.sh | sh -s update                               # latest stable
curl -sSL https://dokploy.com/install.sh | sudo DOKPLOY_VERSION=canary sh -s update   # canary
curl -sL https://github.com/Dokploy/dokploy/releases/download/v0.31.13/install.sh | sh -s update  # one version
```

**Keep `-s update` in every one of them.** The docs label a command without it
"Install/Update to Canary", but without `update` the script takes the install path. On a
healthy host that stops at "something is already running on port 80". On a host whose panel
and Traefik are down, the port check passes, and it leaves the Swarm and removes every
service.

**Coming from a version older than v0.29.3**, the installation still signs sessions with a
secret that is public in Dokploy's source, and updating does not change that. After the
update, run the migration once as root. It does nothing if a secret is already set, and
everyone signs in again afterwards:

```bash
curl -sSL https://dokploy.com/security/0.29.3.sh | bash
```

## Updating Traefik

Dokploy does **not** update the Traefik container when Dokploy itself is updated. That is
deliberate, to avoid unexpected downtime for every routed service. An update recreates the
container, so every app on that server can be unreachable for a few seconds.

**From the panel** (v0.31.0 and later), on each server separately: **Infrastructure → the
server → Traefik → Check Version**, then **Update** if it is behind the version that this
Dokploy release recommends. It keeps environment variables, port mappings, and networks, and
puts the old container back if the new one does not start. Changes made to the container
outside Dokploy, such as extra mounts, labels, or ports bound to one host IP, are lost. The
same goes for every other Traefik menu action that recreates the container. A custom Traefik
image is never updated.

**By hand**, for a different version or an older Dokploy. Check the Traefik release notes for
breaking changes first: an incompatible one causes routing issues such as 404s on domains
that worked before. This form has no rollback, and it drops any environment variables or
extra ports set from the panel, so add those to the command:

```bash
docker rm -f dokploy-traefik

docker run -d \
  --name dokploy-traefik \
  --restart always \
  -v /etc/dokploy/traefik/traefik.yml:/etc/traefik/traefik.yml \
  -v /etc/dokploy/traefik/dynamic:/etc/dokploy/traefik/dynamic \
  -v /var/run/docker.sock:/var/run/docker.sock:ro \
  -p 80:80/tcp \
  -p 443:443/tcp \
  -p 443:443/udp \
  traefik:v3.8.3

docker network connect dokploy-network dokploy-traefik
```

`v3.8.3` is the version that Dokploy v0.32 recommends.

## Uninstalling

**This empties the whole Docker host, not only Dokploy.** The `--all` and `--volumes` prunes
delete every unused volume, including the databases of applications deployed through
Dokploy, and leaving the Swarm removes every service in it. Before running any of it, get the
user's explicit go-ahead and copy off the host anything worth keeping.

On the Dokploy server, in this order. The first step stops a timer that would otherwise start
Traefik again every minute:

```bash
sudo systemctl disable --now dokploy-traefik.timer dokploy-traefik.service
sudo rm -f /etc/systemd/system/dokploy-traefik.service /etc/systemd/system/dokploy-traefik.timer
sudo systemctl daemon-reload

docker service remove dokploy dokploy-postgres
docker container remove -f dokploy-traefik
docker secret remove dokploy_postgres_password dokploy_auth_secret
docker volume remove -f dokploy dokploy-postgres
docker network remove -f dokploy-network
docker network remove -f ingress
```

If there is a cluster, run `docker service rm $(docker service ls -q)` on a manager, which
removes every service in the Swarm, then `docker system prune -a -f` and `docker swarm leave`
on each worker. Then, on each manager:

```bash
docker swarm leave --force
docker container prune --force
docker image prune --all --force
docker volume prune --all --force
docker builder prune --all --force
docker system prune --all --volumes --force
sudo rm -rf /etc/dokploy
```

Expect a "not found" for anything the installation never had, such as the timer on an older
one. The secret is named `dokploy-auth-secret` where the v0.29.3 migration created it. An
installation last updated before v0.29.9 also has a `dokploy-redis` service and volume to
remove.

**Remote servers are not cleaned up by any of this**, nor by **Delete server** in the panel.
Each keeps its own Traefik, Swarm, and `/etc/dokploy`. With the same go-ahead, run on each
one the three timer commands above, then:

```bash
docker container remove -f dokploy-traefik
docker network remove dokploy-network
docker swarm leave --force
sudo rm -rf /etc/dokploy
```

The prune commands above then remove its remaining containers, images, and volumes.
