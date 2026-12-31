# Compose and Stack services, and networks

Verified: from docs.dokploy.com, retrieved 2026-12-31 (v0.32.2), not observed against a running instance.

Contents:
- [Compose or Stack](#compose-or-stack)
- [The redeploy requirement](#the-redeploy-requirement)
- [Networks, for every service type](#networks-for-every-service-type)
- [Dokploy-managed domains](#dokploy-managed-domains)
- [Manual Traefik labels](#manual-traefik-labels)
- [Labels under Stack](#labels-under-stack)
- [expose, not ports](#expose-not-ports)
- [Environment variables are not injected](#environment-variables-are-not-injected)
- [Volumes that survive a deployment](#volumes-that-survive-a-deployment)
- [Overriding the compose command](#overriding-the-compose-command)
- [Deleting a stack, and fresh volumes](#deleting-a-stack-and-fresh-volumes)

For authoring the compose file itself — service definitions, healthchecks, startup
order, named volumes against bind mounts — use `docker-workbench:containerizing-apps`.
This file covers only what Dokploy adds on top.

## Compose or Stack

Dokploy offers two configuration methods for the same file:

- **Docker Compose** — standard compose behaviour.
- **Stack** — Docker Swarm orchestration. `build` is not available, so every image has
  to be built elsewhere and pulled from a registry.

The two differ in where Traefik labels go and in how ports behave, so decide first.

## The redeploy requirement

Compose services and template-created services route through Traefik **labels**, read
from Docker container metadata at deployment, so every domain add, edit, or removal needs
a redeploy before it takes effect. Configure the domain, redeploy, wait for the
deployment to finish, then test. A 404 on a Compose domain that was just changed is
this, not a Traefik fault.

## Networks, for every service type

Every application, every database, and every Compose service that has a domain joins one
shared overlay network, `dokploy-network`. Traefik reaches services through it, and anything
on it can reach everything else on that server's copy of it by name. If two stacks each put a
service named `api` on it, Docker answers `api` with either container, so requests can reach
the wrong stack.

From v0.30.0 the **Networks** card in **General → Networking** attaches a service to
networks of your own. To keep a database reachable by only one application:

1. Under **Infrastructure → the server → Networks**, create an `overlay` network, for
   example `backend`. Applications and databases run as Swarm services and need `overlay`;
   `bridge` is for standalone containers.
2. On the database, attach `backend`, turn on **Detach from dokploy-network**, and redeploy.
3. On the application, attach `backend`, leave it on `dokploy-network`, and redeploy.

- **Detaching a service that has a domain breaks the domain**, because Traefik can no longer
  reach it. Detach internal services only.
- Network changes apply on the next deployment. A network cannot be edited: delete it and
  create it again. One made outside Dokploy appears only after **Sync**.
- For Compose, the card lists each service in the file separately. To run two copies of one
  template, attach each copy's services that need no domain to a network of its own and
  detach them from `dokploy-network`. A service without a domain can also be put on `dokploy-network` from
  here (v0.31.9 or newer).

## Dokploy-managed domains

The **Domains** card in **General → Networking** works for Compose services, and this is the
recommended path. At deployment Dokploy injects the Traefik labels and network configuration
into the compose file for you. The **Preview Compose** button renders the final file that
will run, which is the way to check what was injected before deploying.

- With no domains and no attached networks, the file is deployed exactly as written — no
  labels and no network changes.
- Dokploy adds `dokploy-network` and `default` to the service the domain names, so it still
  reaches the rest of the stack. The other services do not need `dokploy-network`.

**Isolated Deployments** is deprecated since v0.30.0 and appears only on a service that
already has it on. It put the whole stack on a network named after the application. Replace
it with the **Networks** card, but compare the volume names in **Preview Compose** before and
after turning it off: Dokploy's source adds a suffix to volume names on some isolated
stacks, and a stack whose volume names change starts on new, empty volumes.

## Manual Traefik labels

The alternative is to write the routing yourself. Two steps: put the service on
`dokploy-network`, then add the labels.

```yaml
services:
  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
    expose:
      - 3000
    networks:
      - dokploy-network
    labels:
      - traefik.enable=true
      - traefik.http.routers.frontend-app.rule=Host(`frontend.dokploy.com`)
      - traefik.http.routers.frontend-app.entrypoints=web
      - traefik.http.services.frontend-app.loadbalancer.server.port=3000

networks:
  dokploy-network:
    external: true
```

Leave `container_name` unset, because it breaks logs and metrics for the service. For HTTPS,
use the `websecure` entrypoint and add
`traefik.http.routers.frontend-app.tls.certResolver=letsencrypt`.

The network declaration carries `external: true` because Dokploy's installation created
it; a compose file that omits that flag creates a second, unconnected network.

The four labels, in order: enable Traefik for this service; match the host; attach the
router to the `web` entrypoint; and name the port the service listens on inside the
container. Replace the router and service identifier — `frontend-app` above — with
something unique per service, or two services will fight over one router.

## Labels under Stack

Under Stack, labels go beneath `deploy.labels` rather than directly under `labels`, and
the service needs a pre-built image:

```yaml
services:
  frontend:
    image: your-registry.com/frontend:latest
    expose:
      - 3000
    networks:
      - dokploy-network
    deploy:
      labels:
        - traefik.enable=true
        - traefik.http.routers.frontend-app.rule=Host(`frontend.dokploy.com`)
        - traefik.http.routers.frontend-app.entrypoints=web
        - traefik.http.services.frontend-app.loadbalancer.server.port=3000
```

Labels in the wrong place are silently ignored, which produces the same 404 as a
missing redeploy.

## expose, not ports

Use `expose` rather than `ports` for anything reached through a domain. `ports`
publishes on the host, where it can collide with another application or with the panel.
`expose` keeps the port on the container network, which is all Traefik needs.

Under Stack, ports are exposed automatically, so `expose` is the correct form there too
and `ports` should be dropped.

When the domain is configured through the panel rather than by hand, give it the service
name and the port the service listens on:

```yaml
domain: my-app.com
serviceName: app
port: 3000
```

## Environment variables are not injected

Variables set in a Compose service's Environment tab are written to a `.env` file beside
the compose file. They are **not** injected into containers. Consume them explicitly,
either wholesale:

```yaml
services:
  app:
    env_file:
      - .env
```

or one at a time with `${VAR_NAME}` interpolation in the compose file. For a stack from a
Git provider, the **Create .env file** switch on that tab decides whether Dokploy writes the
file at all: off keeps the repository's own `.env`. An application
reading an unset variable at runtime, after the panel clearly shows a value, is this.

## Volumes that survive a deployment

Absolute host paths are cleaned up during deployments. Use the `../files` directory, which
sits beside the cloned repository, instead:

```yaml
volumes:
  - "../files/my-database:/var/lib/mysql"
```

Docker named volumes are the other option, and the only one Dokploy's Volume Backups
feature can back up. Bind mounts under `../files` cannot be backed up that way.

Files that come from the repository need to move into Dokploy's file mounts: **General →
Volumes → Add volume → File**, then mount `../files/<name>`. Autodeploy runs `git clone` on every deployment, which clears the
repository directory, so a relative mount such as `./config/file.conf` is empty or
missing on the next deployment.

## Overriding the compose command

Dokploy runs the compose file with a command shown in the **Command** card of **General →
Deploy**, and a custom command **replaces** it rather than appending to it. Adding one flag
means writing the whole command, for example:

```
compose -p <app-name> -f <compose-path> up -d --build --remove-orphans --force-recreate
```

The command always begins with `docker`, so the string above runs as `docker compose …`. To
pull newer images on every deployment, use the **Pull latest images on deploy** switch
rather than a custom command (v0.31.0 or newer).

Under Stack, keep `--with-registry-auth` in a custom command. The default command includes
it, and without it worker nodes cannot authenticate to a private registry and fail with
errors such as "no such image" or a Docker authentication failure.

## Deleting a stack, and fresh volumes

**Deleting a Compose service always deletes its folder on the server, including `../files`**,
so back up any data kept there first. **Also delete its volumes** is a separate checkbox, off
by default from v0.31.0: ticked, it runs `docker compose down --volumes`, and the data cannot
be recovered. It has no effect under Stack, which keeps its volumes.

**Deploy with fresh volumes**, in the Danger zone, deletes every volume of the stack and
redeploys it empty (Docker Compose only, v0.30.5 or newer). It cannot be undone. Use it to
reset a stack whose data is disposable, never to fix a deployment that will not start.
