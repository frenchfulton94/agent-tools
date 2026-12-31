# Hardening checklist and compliance mapping

Verified: from docs.dokploy.com and the v0.32.2 source, retrieved 2026-12-31, not observed against a running instance.

Contents:
- [Shared responsibility](#shared-responsibility)
- [The Security tab of a remote server](#the-security-tab-of-a-remote-server)
- [Host OS commands](#host-os-commands)
- [Docker Engine commands](#docker-engine-commands)
- [The 25-control checklist](#the-25-control-checklist)
- [Compliance mapping](#compliance-mapping)

## Shared responsibility

The Production Hardening Guide opens by drawing a line between what Dokploy secures and
what the operator has to secure. Every control below sits on the operator's side of this
line — it is exactly the list of things Dokploy does not do for you.

| Layer | Dokploy (the product) | You (the operator) |
|---|---|---|
| Access control | 2FA, passkeys, organization-wide sign-in requirement, RBAC, custom roles, SSO/OIDC/SAML, SCIM (Enterprise) | Assigning least-privilege roles, offboarding users promptly |
| API/CLI | Token-based auth scoped to your organization, per-key permissions, optional expiration, **API & CLI** member permission | Who gets that permission, setting an expiration on every token, not sharing tokens across integrations |
| Secrets | Secrets Provider integration (list in `secrets-providers.md`) — values never stored in the Dokploy DB when referenced this way | Operating the external vault, least-privilege vault credentials, not pasting raw secrets into env vars |
| Reverse proxy / TLS | Traefik auto-config, automatic Let's Encrypt certs, HTTP→HTTPS redirect on every domain with HTTPS turned on | Turning HTTPS on per domain, DNS records, custom Traefik middlewares (HSTS, rate limiting), keeping the Traefik dashboard closed |
| Docker engine | None — Dokploy is a Docker/Swarm consumer, not a daemon hardener | `daemon.json` config, socket exposure, image provenance, host-level container isolation |
| Host OS | **Security** tab on remote servers (Fail2ban, exposed ports, SSH, pending updates) | Patching, SSH configuration, firewall rules, non-root operator accounts |
| Database engine | Internal/external credential toggle, connection UI | Network placement (internal-only vs. exposed), engine patching if self-managed |
| Backups | Orchestrates backup/restore to your S3 destination, optional encryption per destination | Turning encryption on and keeping its key outside Dokploy, bucket security, retention policy, testing restores |
| Observability | Monitoring agent, Logs & Metrics shipping, Audit Logs (Enterprise), deployment notifications | Choosing a log destination, host logs, SIEM integration, alerting on auth anomalies |

## The Security tab of a remote server

**Infrastructure → the server → Security** (v0.31.0 and later) covers much of the host work on a
remote server, over SSH, with less risk of a lockout than editing files. The Dokploy server has
no such tab, so its host is hardened by hand with the commands in the next section.

- **Fail2ban**: **Install & enable** sets up an SSH jail with 5 retries in 10 minutes and a
  60-minute ban. It never bans the panel's own IP. A jail set up by hand has no such exception,
  so add the panel's IP to `ignoreip` there.
- **Exposed ports**: every port that listens publicly, with a risk level, plus UFW's status and
  default policy. Database ports and an open Docker API are flagged.
- **SSH**: password login, root login (**Key only**, **Allowed**, or **Disabled**), and
  authentication attempts. After a change Dokploy reconnects, and if it cannot, the server puts
  the old settings back within 60 seconds. That test covers Dokploy's access, not the user's
  own, so confirm that they have a key on the server first. Root login cannot be set to
  **Disabled** where Dokploy connects as root.
- **Updates**: pending security patches and whether a reboot is due, on Debian and Ubuntu.
  Dokploy does not install them.
- **Activity**: open sessions and failed logins, with **disconnect** and **ban**.

The tab writes its SSH settings to `/etc/ssh/sshd_config.d/00-dokploy.conf` and makes sshd read
that file first. sshd keeps the first value it reads, so once the tab has been used, an edit to
`sshd_config` for the same settings does nothing: change them in the tab.

It has no pass or fail result, so a review still checks each control itself.

## Host OS commands

Run on the box before, or right after, installing Dokploy — as root or via `sudo`.

Automatic security patches (control 1):

```bash
sudo apt update && sudo apt install -y unattended-upgrades apt-listchanges
sudo dpkg-reconfigure -plow unattended-upgrades
systemctl status unattended-upgrades
```

SSH — confirm your key is already in `~/.ssh/authorized_keys` before touching this, or you
lock yourself out. On a remote server, use the **Security** tab above. Elsewhere, edit
`/etc/ssh/sshd_config`:

```
PubkeyAuthentication yes
PasswordAuthentication no
PermitRootLogin prohibit-password
```

`prohibit-password` lets root log in with a key only. Dokploy's guide says `no`, but **on a
server that Dokploy manages as root, `no` locks Dokploy out**, and its own Security
Management page says root login cannot be fully disabled there. Use `no` only where Dokploy
does not connect as root: on the panel's own host, or on a remote server added with a
passwordless-sudo user (v0.29.0 and later).

Reload without closing the current session — confirm a new connection works before
disconnecting:

```bash
sudo systemctl reload ssh 2>/dev/null || sudo systemctl reload sshd
sudo sshd -T | grep -Ei '^(passwordauthentication|permitrootlogin|pubkeyauthentication)'
```

The second command prints the settings in force. If they are not the ones you wrote, a file
under `/etc/ssh/sshd_config.d/` is overriding them.

Dokploy's Security page also recommends turning PAM off (`UsePAM no`) once login is by key
only. Test a new login the same way after that change.

A non-standard SSH port is optional, added the same way (`Port 2222`, or another
choice, in the same file, then reload again and update the firewall rule below to
match). On a server that Dokploy manages, change the port in **Edit server** too, or Dokploy
loses it. It reduces automated scan noise; it is not a substitute for the three settings
above, and the guide does not carry it into the numbered checklist for that reason.

Fail2Ban (or CrowdSec), jailing SSH:

```bash
sudo apt install -y fail2ban
sudo tee /etc/fail2ban/jail.local <<'EOF'
[sshd]
enabled = true
mode = aggressive
bantime = 1h
findtime = 10m
maxretry = 5
EOF
sudo systemctl enable --now fail2ban
```

Firewall allowing only 22 (or the custom SSH port), 80, and 443. **On a custom SSH port, allow
that port before `ufw enable`, or you lock yourself out:**

```bash
sudo apt install -y ufw
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

Servers in a Swarm cluster also need the Swarm ports open to each other, and to nothing else;
`operating-dokploy-servers` has the list.

These rules do not cover ports that Docker publishes, Traefik's 80 and 443 included. The
`ufw-docker` commands that close that bypass, and the `ufw route` rules that must come first,
are in the Host OS section of `SKILL.md`.

A non-root user for day-to-day operations (log review, manual `docker` commands), in
the `docker` group, with root reserved for provisioning and the SSH key Dokploy itself
uses to manage the host:

```bash
sudo adduser deploy
sudo usermod -aG sudo,docker deploy
```

Copy the operator's public key into `/home/deploy/.ssh/authorized_keys` before relying
on this account to log in.

## Docker Engine commands

`/etc/docker/daemon.json` — the guide's baseline without its `live-restore: true`, which stops
Docker from starting in Swarm mode. Merge these keys into an existing file:

```json
{
  "userland-proxy": false,
  "log-driver": "json-file",
  "log-opts": {
    "max-size": "10m",
    "max-file": "3"
  }
}
```

Restart the daemon to apply it:

```bash
sudo systemctl restart docker
```

The restart stops every container on the host, the panel included, until Docker is back, so
agree on a time with the user. (The guide says that containers keep running, but only
`live-restore` would do that.) Check the file first with
`sudo dockerd --validate --config-file /etc/docker/daemon.json`. The log options cap
`json-file` growth, and apply only to containers created after the restart.

**Dokploy's GPU setup replaces this whole file.** After running it on a server, merge these keys
back in.

## The 25-control checklist

The guide's Final Checklist, in full and with its own numbering. Items 2, 6, and 20 carry a
correction:

| # | Item | Section |
|---|---|---|
| 1 | Ubuntu/Debian LTS with `unattended-upgrades` | Host OS |
| 2 | SSH: keys only, no root login (key-only root where Dokploy connects as root), no password auth | Host OS |
| 3 | Fail2Ban/CrowdSec active on SSH | Host OS |
| 4 | Firewall limited to 22/80/443; port 3000 not public | Host OS |
| 5 | Non-root operator user with scoped sudo | Host OS |
| 6 | `daemon.json` hardened (log rotation; the guide also lists live-restore, which must stay off under Swarm) | Docker |
| 7 | Docker socket never exposed over TCP | Docker |
| 8 | Registry credentials scoped and stored in Dokploy | Docker |
| 9 | 2FA or passkeys required org-wide (Sign-in requirement; checked per member before v0.31.11) | Dokploy |
| 10 | SSO/OIDC configured, and forced org-wide if on Enterprise | Dokploy |
| 11 | SCIM auto-deprovisioning (if on SSO) | Dokploy |
| 12 | Roles follow least privilege / Custom Roles in use | Dokploy |
| 13 | Secrets referenced via a Secrets Provider, not raw env vars | Dokploy |
| 14 | API/CLI tokens issued per-integration, with an expiration set | Dokploy |
| 15 | Audit Logs enabled | Dokploy |
| 16 | HTTPS enforced with redirect on every domain | Traefik |
| 17 | HSTS middleware applied to public domains | Traefik |
| 18 | Traefik dashboard not publicly exposed | Traefik |
| 19 | Rate limiting on public-facing services | Traefik |
| 20 | Networks isolated per project (custom networks; Isolated Deployments, which the guide names, is deprecated) | Traefik |
| 21 | Databases use the Internal connection only; Public access empty | Database |
| 22 | Backups encrypted by the destination, with the key saved outside Dokploy, and at rest in S3 | Database |
| 23 | Restore tested within the last quarter | Database |
| 24 | Logs shipped to an external system | Observability |
| 25 | Alerting on auth failures / deployment failures | Observability |

Four controls have no row in the guide's table. Check them too:

| Item | Section |
|---|---|
| `no-new-privileges` set on services | Docker |
| Image tags pinned | Docker |
| Monitoring agent deployed on every server | Observability |
| Auth secret is not the public built-in one (installations from before v0.29.3) | Dokploy |

## Compliance mapping

The guide's Section 9 maps its own sections to SOC 2 Trust Services Criteria and
ISO/IEC 27001:2022 Annex A control families, and calls the mapping "illustrative" —
"use it as a starting point and align the exact control IDs with your own GRC tooling."
It groups by **guide section**, not by each of the 25 numbered items individually: ten
groupings against six checklist sections, because "Dokploy" splits into three groupings
below (2FA/SSO/RBAC, Secrets Providers, Audit Logs — checklist rows 9–15) and "Traefik"
and "Database" each split into two (Traefik/TLS/HSTS + Network isolation for rows
16–20; Database placement + Backups & restore testing for rows 21–23).

| Guide section | SOC 2 (Trust Services Criteria) | ISO/IEC 27001:2022 Annex A |
|---|---|---|
| Host OS (patching, SSH, firewall) | CC6.1, CC6.6 — logical & physical access, network protection | A.8.8 (vulnerabilities), A.8.20 (network security) |
| Docker engine hardening | CC6.1, CC6.8 — access control, malicious software prevention | A.8.9 (config management), A.8.20 |
| Dokploy: 2FA/SSO/RBAC | CC6.1, CC6.2, CC6.3 — access provisioning & authentication | A.5.15 (access control), A.8.5 (authentication) |
| Secrets Providers | CC6.1, CC6.7 — restricted access, data transmission | A.8.24 (cryptography), A.8.12 (data leakage prevention) |
| Audit Logs | CC7.2 — monitoring for anomalies | A.8.15 (logging), A.5.28 (evidence collection) |
| Traefik / TLS / HSTS | CC6.7 — encryption in transit | A.8.24 (cryptography), A.8.26 (application security) |
| Network isolation | CC6.6 — boundary protection | A.8.20, A.8.22 (network segregation) |
| Database placement | CC6.1, CC6.6 | A.8.20, A.5.10 (acceptable use of assets) |
| Backups & restore testing | A1.2, A1.3 — availability & recovery | A.8.13 (backup), A.5.29 (continuity) |
| Observability & alerting | CC7.2, CC7.3 — monitoring & incident response | A.8.15, A.5.24 (incident management) |

If you already track these in a GRC platform (the guide names Vanta as
an example), import this table as evidence links against the matching controls rather
than re-deriving the mapping — the control IDs above are the standard families, not any
tenant's own numbering.
