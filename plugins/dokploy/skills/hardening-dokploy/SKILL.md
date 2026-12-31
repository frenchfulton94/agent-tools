---
name: hardening-dokploy
description: Hardens a self-hosted Dokploy installation against its 25-control production checklist — host SSH and Fail2Ban, UFW with ufw-docker, panel 2FA and passkeys, scoped and expiring API tokens, external secrets providers in place of raw environment variables, internal-only database credentials, encrypted and restore-tested backups, Traefik HSTS and rate limiting, and external log shipping. Use when the user asks whether their Dokploy is secure, wants it production-ready or mapped to SOC 2 or ISO/IEC 27001, or is reviewing its exposure — including symptoms like containers reachable despite firewall rules, API tokens that never expire, or departed staff retaining panel access. For scanning or signing container images, use securing-container-supply-chain; for reviewing application source code, use reviewing-code-security.
license: MIT
---

# Hardening Dokploy

Close the gap between a working Dokploy installation and a defensible one. Dokploy secures
the application layer: authentication, TLS automation, secrets referencing, and audit
trails. The operator secures everything it runs on: the host OS, the network perimeter,
database placement, and backup storage. This skill is the operator's half, organized as the
25 numbered controls in Dokploy's own Production Hardening Guide.

**For a review**, open `references/hardening-checklist.md` and go through all 25 controls,
plus the four the guide's table leaves out. Report each one as met, not met, or not checked,
with the command output or panel page that shows it. The guide calls itself "a baseline", so
report the result as evidence for a compliance conversation, not as proof that the instance
is secure. The same file has the SOC 2 and ISO/IEC 27001 mapping.

**For one control**, go to its section below.

Read the installed version first (**Settings → Instance → Web Server**), because several
controls depend on it. Panel paths here are those of v0.32; before v0.32.0 the same tools were
separate sidebar and Settings pages.

Other skills own the neighbouring work:

- Hardening the Docker daemon in general: `docker-workbench:managing-container-runtimes`
- Dockerfiles and Compose files: `docker-workbench:containerizing-apps`
- Scanning or signing images: `docker-workbench:securing-container-supply-chain`
- Application source code: `security:reviewing-code-security`
- SSO, SCIM, custom roles, and audit-log detail: `configuring-dokploy-enterprise`
- Scripting any of this: `automating-dokploy`

## Host OS

Harden the box before, or immediately after, installing Dokploy. A **remote server** has a
**Security** tab (v0.31.0 and later) for Fail2ban, SSH, and exposed ports, which undoes an SSH
change that would cut Dokploy off. The Dokploy server has no such tab and is hardened by hand.
Read `references/hardening-checklist.md` before changing SSH or the firewall either way: it
has what the tab covers, the `sshd_config` edits and the checks to make before and after them
so that you keep your own access, the Fail2Ban jail, the base UFW rules, and the non-root
operator setup.

**Docker writes directly to `iptables` and bypasses UFW's rules.** A container
published with `-p 3000:3000` stays reachable from the internet no matter what UFW
says, which is the exact symptom behind "containers are reachable despite our firewall
rules." Close it with `ufw-docker`.

**`ufw-docker install` closes every port Docker publishes, Traefik's 80 and 443 included,
and `ufw allow` does not reopen them.** Add the `ufw route` rules first, or every domain on
the host goes offline. It also closes the panel's own port 3000, so confirm first that the
panel answers on its domain.

```bash
sudo ufw route allow proto tcp from any to any port 80
sudo ufw route allow proto tcp from any to any port 443
sudo ufw route allow proto udp from any to any port 443   # HTTP/3
sudo wget -O /usr/local/bin/ufw-docker https://github.com/chaifeng/ufw-docker/raw/master/ufw-docker
sudo chmod +x /usr/local/bin/ufw-docker
sudo ufw-docker install
sudo systemctl restart ufw
```

The port in a `ufw route` rule is the container's port, not the published one. Afterwards,
load a hosted domain from outside the server.

The VPS provider's own firewall (AWS Security Groups, DigitalOcean Firewalls) is a
second, independent way to close the same gap — it sits in front of Docker's `iptables`
rules entirely, so it works even without `ufw-docker` installed.

Keep Dokploy's own UI port, **3000**, closed to the public internet. Reach it through
Traefik on a domain instead, or behind a VPN such as Tailscale — never `ip:3000`
directly from the open internet. **Confirm that you can sign in to the panel on its domain or
over the VPN before closing the port; closing it first locks everyone out.** Over a VPN address
the page can load and sign-in still fail, because Dokploy trusts only its own domain and
`http://<server-ip>:3000`. The fix, and the command that reopens the port, are in
`operating-dokploy-servers`.

## Docker

The exact `daemon.json` is in `references/hardening-checklist.md`: `userland-proxy: false`,
plus `json-file` log rotation so a noisy container can't fill the disk.

**Leave out the `live-restore: true` that Dokploy's own guide recommends.** Docker refuses to
start with it in Swarm mode, and Dokploy runs on Swarm, so it takes down the panel and every
app. If a host already has it, remove the key before the next Docker restart.

**`no-new-privileges`** goes on each service of a Compose file:

```yaml
security_opt:
  - no-new-privileges:true
```

Docker ignores `security_opt` in a **Stack**, and the panel has no field for it on an
Application, although the guide says that it does. To cover those, set
`"no-new-privileges": true` in `daemon.json`. It then applies to every container created on
the host and breaks any that needs `sudo` or another setuid binary, so test it first.

**Never expose the Docker socket over TCP** — no `dockerd -H tcp://...`, no port
2375 or 2376 — on any host Dokploy manages. Dokploy orchestrates remote servers over
SSH, not the Docker remote API, so a TCP socket isn't needed for it to work, and one
left open is unauthenticated root on the host.

Configure private registry credentials in Dokploy itself (**Settings → Integrations →
Registries**) rather than leaving `docker login` credentials in shell history, and scope the
token to pull/push only what's needed. Pin image tags in production — avoid `:latest` — so a
redeploy doesn't silently pull an untested image.

## Dokploy access

Read `references/panel-access.md` before changing any of these: it has the panel paths, the
effect on people who are signed in, and what to do before each switch.

- **Require 2FA or passkeys for everyone**, with the organization's **Sign-in requirement**
  (v0.31.11 and later, no license needed). Passkeys are phishing-resistant and preferred. **It
  blocks members who do not comply at once, open sessions included**, and existing API keys keep
  working through it.
- **Verify identity for sensitive actions** (v0.31.5 and later), off by default: turn it on.
- **Offboard promptly.** With forced SSO and SCIM Provisioning, a member who leaves the IdP loses
  Dokploy access automatically — see `configuring-dokploy-enterprise`. Without SCIM, someone has
  to delete the user in the panel.
- **Least-privilege roles.** Make people **Members** with only the permissions they need, not
  Admins. Only a Member can be scoped, so restricting a contractor to one project's staging
  environment means a scoped Member. An Enterprise license adds Custom Roles — see
  `configuring-dokploy-enterprise`.
- **API/CLI tokens**: always set an expiration, because a key without one never expires; pick the
  narrowest permissions (v0.32.0 and later); and issue a separate one per integration (CI,
  webhook, script).
- **Replace the built-in auth secret.** An installation from before v0.29.3 that never ran the
  migration script still signs sessions with a secret that is public in Dokploy's source, and
  updating Dokploy does not fix it.

**Audit Logs**, an Enterprise feature, as the primary who-did-what trail — logins, role
changes, deployments, and infrastructure changes.

## Secrets and data

**External secrets providers instead of raw values in environment variables.** From v0.30.0,
values are fetched at deploy time and never stored in Dokploy's database. Nine are supported:
HashiCorp Vault/OpenBao, Infisical, AWS Secrets Manager, AWS Parameter Store, Doppler, Azure Key
Vault, Scaleway Secret Manager, Phase, and 1Password. Read `references/secrets-providers.md`
before setting one up or limiting which projects can use it: it has each provider's credentials,
panel fields, reference format, and first version. Writing the resulting
`${{vault.<provider-name>.<ref>}}` reference into an environment editor is covered in
`deploying-apps-to-dokploy`.

**Internal-only database credentials.** Use the **Internal connection** on a database's
**Connection** tab for anything on the same server. Leave **Public access** empty: Docker
publishes that port, so UFW does not stop it. If there is a real requirement for one, restrict it
with the provider's firewall or a VPN.

**Encrypted backups.** From v0.31.8, turn on **Encrypt backups** on the S3 destination; before
that, Dokploy uploads the archive as it is. **Save the key outside Dokploy**: without it the
backups cannot be restored, and Dokploy's own copy is inside the encrypted panel backup. Panel
backups need it most, because by default they carry the key that decrypts the secrets in them.
Keep the bucket's own encryption (SSE-S3 or SSE-KMS) as a second layer, and scope the credentials
to that one bucket.

**Test restores, not just backups.** The guide's own line: "A backup you haven't
restored isn't a backup." Schedule a periodic restore drill, at least quarterly. The
restore steps for panel, per-database, and volume backups are in
`operating-dokploy-servers`. **Every one of them overwrites what it restores onto, so drill on a
separate host.**

## Traefik and TLS

**Turn HTTPS on for every domain.** The switch is off by default when a domain is added. Once on,
Dokploy issues the certificate through Let's Encrypt and redirects HTTP to HTTPS, for
Applications and Compose services alike. Two routes get no redirect: Traefik labels written by
hand in a compose file, and a domain with a custom entrypoint.

HSTS and rate limiting have no panel toggle. Each is a Traefik middleware, defined once per
server and attached in every domain's **Middlewares** field. Read
`references/traefik-middleware.md` before adding or removing either: it has the exact YAML, what
each key does, how to undo it, and why the guide's way of attaching it does not last. Two HSTS
mistakes are slow to undo:

- **`stsPreload` takes months to reverse.** Set it only when the user wants the domain on
  the browsers' preload lists.
- **Deleting the middleware does not revoke the policy.** Browsers keep it until
  `stsSeconds` lapses. Serve `max-age=0` instead. Start with a short `stsSeconds`, and turn
  on `stsIncludeSubdomains` only once every subdomain is served over HTTPS.

Keep the **Traefik dashboard** off. A default install does not expose it, but the server's
**Traefik** menu can publish it on port 8080 with no login, so confirm that nobody has.

**Isolate networks per project.** By default, every service on a server shares
`dokploy-network` and can reach every other by name. From v0.30.0, attach services to a custom
network, and detach those with no domain, such as databases, from the shared one. **Detaching a
service that has a domain takes the domain offline.** This replaces **Isolated Deployments**,
which the guide still names. The steps are in `references/traefik-middleware.md`.

**Run untrusted code only in a sandbox, on a server that hosts nothing else.** A Dokploy sandbox
(v0.31.4 and later) shares the host's kernel unless it uses a runtime such as gVisor.

## Observability

**Ship logs externally**, so a compromised host can't erase its own trail. **Logs & Metrics**
(v0.31.0 and later) sends container logs to a provider such as Loki or Datadog, but it leaves two
gaps in a security trail: it never sends host logs, so ship SSH and Fail2ban logs with syslog or
another shipper; and on the Dokploy server it leaves out Dokploy's and Traefik's own logs. The
setup is in `operating-dokploy-servers`.

**Deploy the monitoring agent** on every server (v0.31.13 and later). It opens no inbound port.
It keeps its metrics on the panel, so it does not replace shipping logs.

**Alert on auth anomalies** — repeated Fail2Ban bans, spikes in Traefik 401/403
responses, failed Dokploy logins. None of Dokploy's notification events covers these, and its
server threshold alerts are Cloud-only, so build them in the provider that receives the logs.
Wire up a notification provider (Slack, email, webhook) for at least deployment failures as a
baseline signal; `operating-dokploy-servers` has the events and providers.

## Verify before reporting a hardening task done

Confirm each of these against real command output or the panel, not expectation:

- [ ] `ufw status verbose` shows only the intended ports, and a port published by a
      running container is actually unreachable from outside the host — not just that
      `ufw-docker` is installed
- [ ] Every hosted domain and the panel still load from outside the host after a firewall
      or Docker change
- [ ] `/etc/docker/daemon.json` has no `live-restore` key and sets `userland-proxy: false`;
      `docker info` has no field for the second, so the file is the only way to check it
- [ ] The Sign-in requirement is set and no member shows **Not compliant**; before v0.31.11,
      each member's 2FA or passkey was checked rather than assumed from one test account
- [ ] Every API/CLI token has an expiration and the narrowest permissions that work, and each
      integration holds its own token rather than a shared one
- [ ] A restore of the most recent backup has actually been run and verified within the
      last quarter, not only scheduled, using the encryption key saved outside Dokploy
- [ ] The Traefik dashboard (port 8080) returns nothing when hit from outside the host
