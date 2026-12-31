# Troubleshooting

Verified: from docs.dokploy.com and the v0.32.2 source, retrieved 2026-12-31, not observed against a running instance.

Contents:
- [The panel is unreachable](#the-panel-is-unreachable)
- [Recreating the Dokploy containers](#recreating-the-dokploy-containers)
- [Nobody can sign in](#nobody-can-sign-in)
- [Deployments queue and never start](#deployments-queue-and-never-start)
- [Domains and Traefik](#domains-and-traefik)
- [Networking and DNS](#networking-and-dns)
- [Volumes and mounts](#volumes-and-mounts)

Missing logs or metrics are in `monitoring-and-logs.md`.

## The panel is unreachable

If the panel loads but misbehaves, try **Infrastructure → Dokploy Server** first: its
**Server** and **Traefik** menus have **Reload** and **View Logs**.

Three containers back the panel: `dokploy`, `dokploy-postgres`, and `dokploy-traefik`.
(A `dokploy-redis` container appears only on installs older than v0.29.9; self-hosted
Dokploy has not used Redis since.) `docker ps` should show all three running.

**`dokploy-traefik` is missing after a reboot.** `docker ps -a --filter name=dokploy-traefik`
shows `Exited (128)`: Docker tried to start it before the Swarm network was ready, and does
not retry. Start it with `docker start dokploy-traefik`. A systemd timer,
`dokploy-traefik.timer`, does this every minute on current installs. If
`systemctl status dokploy-traefik.timer` finds nothing, `install.sh` with `-s update` adds it
while it updates Dokploy; on a remote server, run **Setup server** again.

**Out of disk space.** Enough deployments can fill the disk and push the Dokploy database
into recovery mode, which blocks the UI. **Start every stopped container that should survive,
`dokploy-traefik` above all**, because `docker system prune` deletes stopped containers. Then
free space:

```bash
docker system prune -a
docker builder prune -a
docker image prune -a
```

Leave volumes alone here: pruning them deletes the data of any service that is stopped. Once
the panel is back, the server's **Space** menu does the same cleanups and skips the container
step while Traefik is stopped. The **Daily** cleanup under **Settings → Instance → Web Server →
Maintenance** is on by default; it also removes images of Compose services that only run on
demand.

**All three containers running, UI still down — check logs first:**

```bash
docker service logs dokploy
docker service logs dokploy-postgres
docker logs dokploy-traefik
```

A frequent case is Postgres starting after `dokploy`, so `dokploy` never connects — its
log shows `getaddrinfo ENOTFOUND dokploy-postgres`. Fix by cycling the service, not the
whole stack:

```bash
docker service scale dokploy=0
docker service scale dokploy=1
```

**The panel's domain works but `ip:3000` does not**, or the reverse. Port 3000 may have been
closed on purpose. The command that opens it again is in "Completing setup" in
`installation-and-updates.md`.

**Traefik logs show a config error** (for example `field not found, node:
passHostHeader`). Restart it first — `docker restart dokploy-traefik` — and if the error
persists, the fault is in `/etc/dokploy/traefik`: a manually edited router file with a
field nested under the wrong key. `passHostHeader` belongs as a sibling of `servers:`
under the service, not inside a list item alongside a server URL.

## Recreating the Dokploy containers

The last resort. It removes the services but not the volumes; still, confirm that backups are
current first. The full `docker service create` and `docker run` commands are in the "Recreate"
sections of <https://docs.dokploy.com/docs/core/troubleshooting/instance>. Work in this order:

1. **Before removing anything**, record how the `dokploy` service gets its auth secret, and
   its other settings:

   ```bash
   docker service inspect dokploy --format '{{range .Spec.TaskTemplate.ContainerSpec.Env}}{{println .}}{{end}}'
   docker service inspect dokploy --format '{{range .Spec.TaskTemplate.ContainerSpec.Secrets}}{{println .SecretName .File.Name}}{{end}}'
   ```

2. `docker service rm dokploy-postgres`, then recreate it with the existing
   `dokploy_postgres_password` Docker secret.
3. Recreate `dokploy-traefik` — standalone `docker run` or `docker service create`,
   matching however it was originally run.
4. `docker service rm dokploy`, then recreate it with **the same auth secret**, plus every
   other variable from step 1, such as `ENCRYPTION_KEY_FILE`, `TZ`, or `BETTER_AUTH_URL`.

**Do not create a new auth secret for an existing installation.** A different one signs
everyone out, breaks 2FA for every user, and, unless `ENCRYPTION_KEY` is set, makes the
environment variables, SSH private keys, and backup keys in the database unreadable. What
step 1 printed decides what to pass:

| Step 1 shows | In the new command |
|---|---|
| `BETTER_AUTH_SECRET_FILE=/run/secrets/dokploy_auth_secret` | The documented command as it is |
| `BETTER_AUTH_SECRET_FILE=/run/secrets/dokploy-auth-secret` | The same, with `dokploy-auth-secret` in both the `--secret` and the `BETTER_AUTH_SECRET_FILE` lines |
| `BETTER_AUTH_SECRET=...` | That variable and value, in place of those two lines |
| Neither | An installation from before v0.29.3, still on the public built-in secret. While the service is still running, run the migration under "Updating" in `installation-and-updates.md`, then use `dokploy-auth-secret` |

To replace a leaked secret on purpose, follow "Rotate the Auth Secret" on the same docs page.

On Proxmox LXC, add `--endpoint-mode dnsrr` to every one of these `docker service
create` commands, matching what the installer applies automatically on first install.

## Nobody can sign in

These run on the Dokploy host, in the container whose name starts with `dokploy.` (not
`dokploy-postgres` or `dokploy-traefik`). Whoever runs them takes over an account, so confirm
that the user is entitled to it.

```bash
DOKPLOY_CONTAINER=$(docker ps --filter "label=com.docker.swarm.service.name=dokploy" --format "{{.ID}}" | head -n1)

# Lost password: prints a new random one for the owner
docker exec -it "$DOKPLOY_CONTAINER" bash -c "pnpm run reset-password"
# The same for another user (v0.30.4 and later)
docker exec -it "$DOKPLOY_CONTAINER" bash -c "pnpm run reset-password user@example.com"
# Lost authenticator: turns off the owner's 2FA, and no one else's
docker exec -it "$DOKPLOY_CONTAINER" bash -c "pnpm run reset-2fa"
# The owner has left: makes an existing user the instance owner at once (v0.31.5 and later)
docker exec -it "$DOKPLOY_CONTAINER" bash -c "pnpm run transfer-ownership newowner@example.com"
```

- `no credential account found for this user` means that the user only signs in through SSO and
  has no password to reset.
- `reset-2fa` leaves passkeys and any organization **Sign-in requirement** in place, so Dokploy
  may ask for 2FA to be set up again.
- After an ownership transfer, the previous owner becomes a **Member**, and API keys they made
  keep working with only a member's permissions. Automation that needs more needs a new key.
- A sign-in that hangs or fails with the right password, through a VPN address or behind
  Cloudflare Access, is an untrusted origin. Dokploy accepts `https://<panel domain>` and
  `http://<server-ip>:3000`. Add one more with
  `docker service update --env-add BETTER_AUTH_URL=<origin> dokploy`.

## Deployments queue and never start

Not necessarily broken — check whether the queued builds are all the **same**
application or Compose service first. Every server's build queue defaults to
concurrency **1**, and builds of the same service are always serialized regardless of
concurrency. Raising the server's concurrency (**Settings → Instance → Builds**) only helps
*different* services build in parallel; it does nothing for a backlog of the same
service. See `remote-servers-and-cluster.md` for the full queue model.

**Overview → Deployments → Queue** lists every job with its state and error. To clear a
blockage, start with the smallest step:

1. In the service's **Deployments** tab, the `…` menu has **Cancel queued deployments**, for
   what is waiting, and **Kill build**, for what is running.
2. **Infrastructure → Dokploy Server → Server → Clean all deployment queue** drops every
   waiting deployment on the instance, for every organization, and leaves running ones alone.
3. Restarting Dokploy also drops everything waiting, because the queue is held in memory.

## Domains and Traefik

A domain that returns 404 or Bad Gateway, or never gets a certificate, belongs to
`deploying-apps-to-dokploy`. One fact about the Traefik container itself belongs here:

**`use of closed network connection` during a Traefik restart is expected, not a
failure.** Log lines like these appear whenever Traefik restarts and mean nothing beyond
that:

```
ERR: error="accept tcp [::]:443: use of closed network connection" entryPointName=websecure
ERR: error="accept tcp [::]:9000: use of closed network connection" entryPointName=traefik
ERR: error="accept tcp [::]:80: use of closed network connection" entryPointName=web
```

No action follows from seeing them.

## Networking and DNS

**Docker Swarm fails to initialize** with an error about not being able to identify a
system address. The installation did not finish, so run it again with an explicit advertise
address:

```bash
curl -sSL https://dokploy.com/install.sh | sudo ADVERTISE_ADDR=your-ip sh
```

Pass it inline as shown — an `export`ed value doesn't survive `sudo`, which resets the
environment before the script runs.

**Services can't reach each other, and the UI never comes up on port 3000**, on a
minimal or appliance-style distribution (ZimaOS, other Buildroot-based images) or a
custom kernel. Cause: Swarm's default VIP service discovery needs IPVS kernel support,
which these kernels lack. Confirm with `sudo modprobe ip_vs && lsmod | grep ip_vs`, or by
checking `/boot/config-$(uname -r)`, or `zcat /proc/config.gz`, for `CONFIG_IP_VS` and related
options. Fix: switch to DNSRR mode — `ENDPOINT_MODE=dnsrr` on a fresh install, or
`docker service update --endpoint-mode dnsrr <service>` (for both `dokploy` and
`dokploy-postgres`) on an existing one. DNSRR trades away VIP load balancing and ingress
port publishing (only `mode=host` works), so it's a fallback for broken IPVS, not a
general-purpose choice. Applications you deploy are still VIP-mode Swarm services even
under this fix — reach one from another container with `tasks.<app-name>:<port>`, not
`<app-name>:<port>`, since the `tasks.` prefix resolves straight to container IPs and
skips the broken load balancer.

**Builds fail with `Could not resolve host` or similar**, most often reported on
Hetzner Cloud's default resolvers. Every build type shows a different symptom for the
same root cause — Docker inheriting a host DNS configuration that can't resolve
recursively from inside a container: Nixpacks says `Could not resolve host: github.com`,
Railpack says `server misbehaving`, a Dockerfile build hangs on `npm ci`/`apt-get`, and
domain validation in the UI fails with `queryA ENOTFOUND` even though `nslookup` from the
host resolves fine. Fix by adding a `dns` key to `/etc/docker/daemon.json` (merge into
the existing file if one exists — don't overwrite it) and restarting Docker. The command
below replaces the whole file, so use it only on a host that has no `daemon.json` yet:

```bash
echo '{"dns": ["1.1.1.1", "8.8.8.8"]}' | sudo tee /etc/docker/daemon.json
sudo systemctl restart docker
```

The restart briefly interrupts every container on the host, the panel included. Confirm the
fix with `docker run --rm alpine nslookup github.com`.

**A deployment fails with `all predefined address pools have been fully subnetted`.**
Docker's default pools allow roughly 31 local networks, and every Compose project
creates at least one. `docker network ls | wc -l` near 30 confirms it, as does
**Infrastructure → the server → Docker → Health**, which also shows IP usage per network.
`docker network prune -f` is an immediate but temporary fix — it only removes networks that no
container is using. The permanent fix is larger pools in `/etc/docker/daemon.json` (again,
merge, not overwrite):

```json
{
  "default-address-pools": [
    { "base": "172.16.0.0/12", "size": 24 },
    { "base": "10.100.0.0/16", "size": 24 }
  ]
}
```

Pick `base` ranges that don't overlap the VPS's own private network or any VPN in use —
`192.168.0.0/16` is a common LAN range and worth avoiding for that reason. Restarting
Docker briefly restarts every container including Dokploy itself, but `dokploy` and
`dokploy-postgres` are Swarm services and `dokploy-traefik` runs with `--restart
always`, so everything recovers on its own; existing networks and their subnets are
untouched, and nothing needs redeploying. Confirm the new pools with `docker info | grep
-A 5 "Default Address Pools"`.

## Volumes and mounts

**A mount makes the app fail to run, even though the deployment reports success.**
Swarm silently refuses to run a service with an invalid mount. Switch the service's **Logs**
tab to **Swarm** mode to see the actual error, or run `docker service ps <appName> --no-trunc`.

**A Compose volume doesn't work as a host-path mount.** An absolute host path
(`/folder:/path/in/container`) is invalid; Dokploy stores Compose file mounts under a
per-application `/files` directory instead, so the compose file has to reference them
relatively:

```yaml
volumes:
  - "../files/my-database:/var/lib/mysql"
```

**A file or directory from the repository is empty or missing after a redeploy.**
AutoDeploy performs a fresh `git clone` on every deployment, which clears the repository
directory; anything mounted straight from a repository path (`./config/app.conf`) is gone the
moment the second deploy re-clones.
The fix is to stop mounting from the repository at all: copy the file's content into a
**File** mount (**General → Volumes → Add volume**), then reference it from `compose.yaml`
under `../files/`:

```yaml
volumes:
  - "../files/my-config.json:/etc/my-app/config"
```

This persists across every redeploy, because the file mount lives outside the
repository checkout that AutoDeploy wipes.
