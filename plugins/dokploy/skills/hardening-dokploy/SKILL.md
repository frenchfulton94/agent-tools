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
plus the two the guide's table leaves out. Report each one as met, not met, or not checked,
with the command output or panel page that shows it. The guide calls itself "a baseline", so
report the result as evidence for a compliance conversation, not as proof that the instance
is secure. The same file has the SOC 2 and ISO/IEC 27001 mapping.

**For one control**, go to its section below.

Other skills own the neighbouring work:

- Hardening the Docker daemon in general: `docker-workbench:managing-container-runtimes`
- Dockerfiles and Compose files: `docker-workbench:containerizing-apps`
- Scanning or signing images: `docker-workbench:securing-container-supply-chain`
- Application source code: `security:reviewing-code-security`
- SSO, SCIM, custom roles, and audit-log detail: `configuring-dokploy-enterprise`
- Scripting any of this: `automating-dokploy`

## Host OS

Run this on the box before, or immediately after, installing Dokploy, as root or via
`sudo`. Dokploy's automated security check (Remote Servers → Security) validates most
of this for servers added that way — OS, UFW status and default policy, SSH key-based
auth, and Fail2Ban — but only for Ubuntu or Debian, the only families it currently
targets. Read `references/hardening-checklist.md` before changing SSH or the firewall: it
has the `sshd_config` edits and the checks to make before and after them so that you keep
your own access, the Fail2Ban jail, the base UFW rules, and the non-root operator setup.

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
directly from the open internet. **Confirm that the panel answers on its domain or over the
VPN before closing the port; closing it first locks everyone out of the panel.**

## Docker

The exact `daemon.json` is in `references/hardening-checklist.md`: `userland-proxy: false`,
plus `json-file` log rotation so a noisy container can't fill the disk.

**Leave out the `live-restore: true` that Dokploy's own guide recommends.** Docker refuses to
start with it in Swarm mode, and Dokploy runs on Swarm, so it takes down the panel and every
app. If a host already has it, remove the key before the next Docker restart.

`no-new-privileges` is not a daemon-wide setting — it's set per service, in the Docker
Compose file or the app's Advanced settings:

```yaml
security_opt:
  - no-new-privileges:true
```

**Never expose the Docker socket over TCP** — no `dockerd -H tcp://...`, no port
2375 or 2376 — on any host Dokploy manages. Dokploy orchestrates remote servers over
SSH, not the Docker remote API, so a TCP socket isn't needed for it to work, and one
left open is unauthenticated root on the host.

Configure private registry credentials in Dokploy itself (the fields are documented
under `deploying-apps-to-dokploy`) rather than leaving `docker login` credentials in
shell history, and scope the token to pull/push only what's needed. Pin image tags in
production — avoid `:latest` — so a redeploy doesn't silently pull an untested image.

## Dokploy access

**2FA or passkeys** for every member with panel access, from Settings → Profile.
Passkeys are phishing-resistant (WebAuthn, bound to the panel's own domain) and
preferred for day-to-day sign-in; 2FA protects the password fallback. Without SSO,
there is no organization-wide "require 2FA" toggle — enrollment is per-user, so treat it
as a policy communicated and audited (via Audit Logs) rather than an enforced setting.
On an Enterprise license, forcing SSO org-wide removes the password fallback entirely,
so whatever MFA the identity provider requires becomes mandatory for everyone — see
`configuring-dokploy-enterprise`. Combine forced SSO with SCIM Provisioning so a member
who leaves the IdP loses Dokploy access automatically. Without SCIM, removing a departed
member's access is a manual step in the panel, and their API tokens need revoking too.

**Least-privilege roles.** Three built-in roles: **Owner** (one per organization,
intransferable, full access), **Admin** (full access except deleting or editing another
admin or the owner), and **Member**, whose access is exactly the permissions granted:
Create/Delete Projects, Create/Delete Services, Create/Delete Environments, Access to
Traefik Files, Access to Docker, Access to API/CLI, Access to SSH Keys, and Access to
Git Providers, plus per-project or per-environment scoping, which only a Member grant
carries — restricting a contractor to one project's staging environment means a scoped
Member, not an Admin. Don't hand out Admin by default. An Enterprise license adds Custom
Roles with over 25 permission categories across
Read/Create/Update/Delete/Deploy/Cancel/Restore/Write — see
`configuring-dokploy-enterprise`.

**API/CLI tokens.** Restrict the `Access to API/CLI` permission to who actually needs
it. A token minted at `/settings/profile` never expires unless an expiration is set at
creation — always set one instead of leaving a token to stand forever. Issue a separate
token per integration (CI, webhook, script) so one can be revoked without breaking the
others, and regenerate immediately on offboarding or suspected exposure.

**Audit Logs**, an Enterprise feature, as the primary who-did-what trail — logins, role
changes, deployments, and infrastructure changes.

## Secrets and data

**External secrets providers instead of raw values in environment variables.** Six
providers are supported as of v0.30.0 — HashiCorp Vault/OpenBao, Infisical, AWS Secrets
Manager, Doppler, Azure Key Vault, Scaleway Secret Manager. Values are fetched at
deploy time and never stored in Dokploy's database. Read `references/secrets-providers.md`
before setting one up or limiting which projects can use it: it has each provider's
credentials, panel fields, and reference format. Writing the resulting
`${{vault.<provider-name>.<ref>}}` reference into an environment editor is covered in
`deploying-apps-to-dokploy`.

**Internal-only database credentials.** Use **Internal Credentials** for anything an
application in the same network needs. Never enable **External Credentials** — a
published port — unless there's a real requirement, and if there is, restrict it with a
firewall rule or a VPN rather than leaving it open to the internet.

**Backups encrypted at rest.** Dokploy doesn't encrypt the backup archive itself, so
turn on the S3 destination's own encryption (SSE-S3 or SSE-KMS) and scope its
credentials to that one bucket.

**Test restores, not just backups.** The guide's own line: "A backup you haven't
restored isn't a backup." Schedule a periodic restore drill, at least quarterly. The
restore steps for panel, per-database, and volume backups are in
`operating-dokploy-servers`. Restoring a panel backup overwrites the installation it runs
on, so drill on a separate host.

## Traefik and TLS

TLS is automatic for Applications: Let's Encrypt via `certResolver`, with an HTTP
router that redirects to HTTPS by default. **Docker Compose domains route through
Traefik labels instead and need that same redirect added explicitly** — nothing
enforces it for you there.

HSTS and rate limiting have no panel toggle today; both go through a custom middleware
on the Application's Traefik File System config. Read `references/traefik-middleware.md`
before adding or removing either: it has the exact YAML, what each key does, how to undo
it, and what the guide leaves out for Compose services. Two HSTS mistakes are slow to undo:

- **`stsPreload` takes months to reverse.** Set it only when the user wants the domain on
  the browsers' preload lists.
- **Deleting the middleware does not revoke the policy.** Browsers keep it until
  `stsSeconds` lapses. Serve `max-age=0` instead. Start with a short `stsSeconds`, and turn
  on `stsIncludeSubdomains` only once every subdomain is served over HTTPS.

Keep the **Traefik dashboard** off the public internet. It isn't exposed by a default
Dokploy install, and the control is confirming it stays that way rather than putting it
behind auth and opening it up.

**Isolate networks per project.** By default, applications share `dokploy-network`.
Enable **Isolated Deployments** on Compose stacks so each gets its own network and
can't reach unrelated projects by service name. How it works, and one Swarm-restart caveat
on custom installs, is in `references/traefik-middleware.md`.

## Observability

**Ship logs externally.** Send container and host logs (Docker's log driver, syslog, or a
log shipper) to something outside the box, so a compromised host can't erase its own trail.
Dokploy's built-in Monitoring does not cover this: it collects metrics and keeps them on the
panel.

**Alert on auth anomalies** — repeated Fail2Ban bans, spikes in Traefik 401/403
responses, failed Dokploy logins. Wire up a notification provider (Slack, email,
webhook) for at least deployment failures and server thresholds as a baseline signal.
The providers and the actions that can trigger them are in `operating-dokploy-servers`.

## Verify before reporting a hardening task done

Confirm each of these against real command output or the panel, not expectation:

- [ ] `ufw status verbose` shows only the intended ports, and a port published by a
      running container is actually unreachable from outside the host — not just that
      `ufw-docker` is installed
- [ ] Every hosted domain and the panel still load from outside the host after a firewall
      or Docker change
- [ ] `/etc/docker/daemon.json` has no `live-restore` key and sets `userland-proxy: false`;
      `docker info` has no field for the second, so the file is the only way to check it
- [ ] Every member with panel access has 2FA or a passkey registered, checked
      per-member rather than assumed from one test account
- [ ] Every long-lived API/CLI token has an expiration set, and each integration holds
      its own token rather than a shared one
- [ ] A restore of the most recent backup has actually been run and verified within the
      last quarter, not only scheduled
- [ ] The Traefik dashboard returns nothing when hit from outside the host
