# Providers, domains, and secrets

Verified: from docs.dokploy.com, retrieved 2026-12-31 (v0.32.2), not observed against a running instance.

Contents:
- [Source providers](#source-providers)
- [Git app setup, per provider](#git-app-setup-per-provider)
- [Docker registries](#docker-registries)
- [Domain fields](#domain-fields)
- [Certificates](#certificates)
- [Creating DNS records from Dokploy](#creating-dns-records-from-dokploy)
- [Path rewriting](#path-rewriting)
- [Environment variables](#environment-variables)
- [Vault-backed secrets](#vault-backed-secrets)

## Source providers

Set the source in the service's **General → Source**. Three are restricted to one service
type:

| Source | Available on |
|---|---|
| GitHub, GitLab, Bitbucket, Gitea, Azure DevOps | Applications and Docker Compose |
| Public Git URL (any provider) | Applications and Docker Compose |
| Docker image (from a registry) | Applications only |
| Upload (a `.zip` file) | Applications only |
| Raw (a compose file typed into the editor) | Docker Compose only |

For **Public Git URL**, a public repository needs only the HTTPS `Repository URL` and a
branch name. A private one needs an SSH key: generate an RSA or ED25519 key under
**Settings → Security → SSH Keys**, add the public key to the provider account, select the
key on the service, and use the SSH URL — `git@github.com:user/repo.git`, not the HTTPS URL.

Every Git source has an **Enable Submodules** switch, off by default. Private submodules
must be readable with the same credentials, and a submodule that cannot be cloned fails the
deployment. On Bitbucket, only submodules with a relative URL use the provider's
credentials.

Every service has an **Autodeploy** switch in the same section, and a push deploys nothing
while it is off. GitHub then needs no more setup, because its GitHub App delivers the
events. Every other source needs the service's webhook URL registered with the provider:
`automating-dokploy` has those steps.

## Git app setup, per provider

Connect a provider once under **Settings → Integrations → Git**, then select it on each
service. A provider marked **Action required** is not installed or authorized yet.

- **GitHub** — Dokploy creates a GitHub App for you, on a personal account or an
  organization, on GitHub.com or GitHub Enterprise. Create it with a unique name, install
  it, and choose all repositories or specific ones. **Trigger Type** on the service is
  either **On Push**, which deploys only pushes to the selected branch, or **On Tag**, which
  deploys when a tag is pushed. Three applications on one repository with three different
  branches is the documented way to run development, staging, and production.
- **GitLab** — an OAuth application at `/-/profile/applications` with the `api`,
  `read_user`, and `read_repository` scopes and the redirect URI the Dokploy form shows.
  Paste its `Application ID` and `Secret` into Dokploy, then click **Authorize GitLab**.
  `Groups` (under **Advanced**) is optional and accepts nested groups, for example
  `dokploy-panel/frontend`.
- **Bitbucket** — an Atlassian API token *with scopes*, for the Bitbucket app, carrying
  `read:repository`, `read:pullrequest`, `read:webhook`, `read:workspace`, and
  `write:webhook`. Supply the Bitbucket `Username` and the Atlassian account `Email` with
  it: the form marks `Email` optional, but Dokploy cannot list repositories without it.
  Atlassian stopped accepting App Passwords on 2026-07-28, so a provider marked
  **Deprecated** can no longer clone. Edit it and add an email and an API token; its
  services keep working without reconfiguration.
- **Gitea** — an OAuth2 application on the Gitea instance, marked as a confidential
  client, with the redirect URI the Dokploy form shows. Paste its `Client ID` and
  `Client secret`, then click **Authorize** in the Gitea tab that opens.
- **Azure DevOps** (v0.31.13 or newer) — a personal access token with the **Code → Read**
  scope and the `Organization URL`, for example `https://dev.azure.com/my-organization`, or
  the collection URL on Azure DevOps Server. When the token expires, Dokploy can no longer
  list or clone repositories. Watch paths are not available.

A provider belongs to the user who added it. That user can turn on **Shared** to let the
whole organization use it, and deleting a shared provider removes everyone's access.

## Docker registries

Two ways to authenticate an image pull.

Per application, in **General → Source** with **Docker image** selected:

| Setting | Value |
|---|---|
| **Docker Image** | The full image name including the registry, for example `nginx:latest` or `ghcr.io/myorg/myapp:v1.0` |
| **Registry URL** | The registry to log in to, for example `ghcr.io`; empty for Docker Hub. It is not added to the image name |
| **Username** | The registry username |
| **Password** | A password or, better, a read-only access token. GHCR accepts only a personal access token with `read:packages` |

Public images need no username or password.

Or once, organization-wide, under **Settings → Integrations → Registries** — `Name`,
`Registry host` (a hostname with no `https://` and no path, or empty for Docker Hub),
`Username`, `Password`, and under **Advanced** an optional `Image prefix`, which turns
`my-app:latest` into `my-org/my-app:latest`. Credentials stored there are reused by every
application and by remote servers, which is the reason to prefer it over per-application
fields. Dokploy pushes images to these registries as well as pulling, so give the token
write access if you use any of the features below.

A configured registry is also a prerequisite for registry-based rollbacks, for high
availability of an image Dokploy builds (both in `release-lifecycle.md`), and for building
on a separate build server.

## Domain fields

Add a domain in **General → Networking → Domains**. A Compose service asks first which
`Service` in the file the domain routes to.

| Field | Meaning |
|---|---|
| **Host** | The domain name, for example `api.dokploy.com` |
| **Path** | The path under the domain where the application answers |
| **Container port** | The port inside the container that Traefik routes to |
| **HTTPS** | Enables HTTPS and the redirect from HTTP. Off by default |
| **Certificate** | `Let's Encrypt`, `Uploaded certificate`, or `Custom resolver` |
| **Internal path** (Advanced) | The path the application itself expects to receive |
| **Strip path** (Advanced) | Removes **Path** from the request before forwarding |
| **Custom entrypoint** (Advanced) | A Traefik entrypoint other than `web` and `websecure` |
| **Middlewares** (Advanced) | Extra Traefik middlewares, such as `rate-limit@file`, that already exist in Traefik |

**`Container port` exposes nothing.** It exists so Traefik can direct traffic to the
right port inside the container. It is a different mechanism from the **Ports** card, which
publishes a host port for `IP:port` access and interferes with domain routing.

**A custom entrypoint fails unless it is already defined in Traefik's static
configuration.** Dokploy creates a single router on it and adds no HTTP-to-HTTPS redirect.

Two ways to get a Host:

- **Generated** — the dice button next to `Host` produces a free `sslip.io` domain that
  contains the server's IP address (`traefik.me` before v0.29.3). Set `Path` to `/`, set
  `Container port` to the port the app listens on, and leave HTTPS off. Good for
  development and testing, and no DNS work.
- **Custom** — add an `A` record at the DNS provider pointing the host at the server's
  IPv4 address, *then* add the domain in Dokploy with HTTPS on and `Certificate` set to
  `Let's Encrypt`. Adding the domain before the record exists is what breaks issuance.

**Check DNS** on a domain reports whether the host resolves to the server: **DNS ok**,
**Via** a CDN such as Cloudflare, **Wrong IP**, or **DNS error**. The switch beside it turns
a domain off without deleting its settings (v0.30.0 or newer).

For `www`, add a `CNAME` from `www` to the apex, create the domain in Dokploy with the
`www` host, and add the **Redirect to non-www** preset in **Networking → Redirects**.

A Static build, or a Nixpacks build with a `Publish Directory`, needs `Container port`
`80`, because NGINX serves the result.

## Certificates

Generated `sslip.io` domains are HTTP only, and the HTTPS and certificate options have no
effect on them. HTTPS needs a domain you own.

To use your own certificate, upload it under **Settings → Security → Certificates**: a
`Name`, the certificate as PEM (a full chain is accepted), its private key, and the `Server`
that serves it if there are remote servers. Then choose `Uploaded certificate` on the
domain. Traefik picks the uploaded certificate whose name matches the host, so do not use
`Custom resolver` for one. Uploaded certificates are not renewed: the list warns when 30
days or fewer remain, and a domain whose certificate is deleted falls back to Traefik's
default certificate.

Behind Cloudflare, match the SSL mode to the domain. In **Full (Strict)** the origin needs a
valid certificate, from Let's Encrypt or an uploaded Cloudflare Origin CA certificate. In
**Flexible** leave HTTPS off in Dokploy. Cloudflare's free certificates cover one level of
subdomain, so `staging.api.example.com` does not work on them.

If Dokploy warns that an old Let's Encrypt certificate is still served for a host, use
**Fix Certificate Conflicts** on the server's **Traefik** tab under **Infrastructure**.

## Creating DNS records from Dokploy

**Settings → Integrations → DNS Providers** connects Cloudflare, AWS Route53, Porkbun,
Infomaniak, or OVHcloud, so records can be managed without the provider's own dashboard
(Cloudflare and Route53 from v0.30.0, the others by v0.30.6).

- Adding a domain to a service does not create its record. Create the record here first,
  then add the domain.
- **Add record** never replaces a record that has different content. It adds a second one
  beside it, so edit the existing record to change where a host points.
- **Deleting a record removes it at the DNS provider**, not only from Dokploy.
- Only owners and admins have access, unless an Enterprise custom role grants it.

Give the credential DNS edit access to only the zones Dokploy manages. Two providers reject
a credential that looks correct: OVHcloud needs `GET /domain/zone` granted separately from
`/domain/zone/*`, and Porkbun needs **API Access** turned on for each domain.

## Path rewriting

`Internal path` and `Strip path` are Traefik middlewares. When both are set, Strip path
runs first and Internal path is applied to the result:

- Host `service.dokploy.com`, `Path` `/public`, Strip path enabled, `Internal path`
  `/app/v2`. A request for `/public/api/users` reaches the container as
  `/app/v2/api/users`.

An application that generates absolute URLs or redirects has to agree with whatever
rewriting is configured, or the result is a redirect loop.

## Environment variables

Variables can be declared at three levels, and are referenced across them:

- **Project-level (shared)** — available to every service in the project. Reference with
  `${{project.DATABASE_URL}}`.
- **Environment-level** — scoped to one environment, and overrides the project value.
  Reference with `${{environment.DATABASE_PASSWORD}}`.
- **Service-level** — scoped to one service, and overrides both. Reference another of
  the same service's variables with `${{DATABASE_USER}}`.

A multiline value is wrapped in double quotes inside single quotes:
`'"here_is_my_private_key"'`.

Preview deployments do not inherit the application's variables; `release-lifecycle.md`
covers what they get instead.

Compose services treat this tab differently: the values are written to a `.env` file
next to the compose file and are *not* injected into containers automatically. See
`compose-services.md`.

## Vault-backed secrets

Available from Dokploy v0.30.0. A Secrets Provider connects Dokploy to an external
secret manager, and environment variables then hold a reference rather than a value:

```
${{vault.<provider-name>.<ref>}}
```

`<provider-name>` is the name given to the provider when it was created. It is unique
per organization and may contain only letters, numbers, dashes, and underscores.
`<ref>` is provider-specific:

| Provider | Ref format | Example |
|---|---|---|
| HashiCorp Vault / OpenBao | `<path>:<field>` | `myapp/prod:DB_PASSWORD` |
| Infisical | `<SECRET_NAME>`, or `<path>:<SECRET_NAME>` for another folder (v0.30.6) | `DB_PASSWORD` |
| AWS Secrets Manager | `<secret-name>` or `<secret-name>:<field>` | `prod/myapp:password` |
| AWS Parameter Store (v0.30.6) | `<parameter-name>`, with its leading slash | `/prod/myapp/db-password` |
| Doppler | `<SECRET_NAME>` | `DB_PASSWORD` |
| Azure Key Vault | `<secret-name>` | `db-password` |
| Scaleway Secret Manager | `[folder/]<secret-name>[:field]` | `prod/database:password` |
| Phase (v0.30.4) | `<SECRET_KEY>` | `DB_PASSWORD` |
| 1Password (v0.32.1) | `<VARIABLE_NAME>` in the configured 1Password Environment | `DB_PASSWORD` |

So a database password becomes:

```
DB_PASSWORD=${{vault.prod-vault.myapp/prod:DB_PASSWORD}}
```

What to know before relying on it:

- Values are fetched **at deploy time** and never stored in Dokploy's database. The
  vault stays the single source of truth, and what a panel member sees in the editor is
  the reference, not the secret. A rotated secret takes effect on the next deployment.
- References work everywhere that feeds a deployment: service variables on
  applications, Compose services, and databases; project-level and environment-level
  shared variables; and build-time arguments and build secrets.
- They resolve **before** `${{project.X}}` and `${{environment.X}}` interpolation, so a
  shared variable can hold the vault reference and services can consume it through the
  ordinary project or environment syntax.
- **A provider works only in the projects and environments assigned to it**, and one with no
  assignment works nowhere. A deployment that references an unassigned provider, or a secret
  that does not exist, fails with an explicit error.
- Every environment evaluates project-level variables. A project-level reference to a
  provider assigned only to `production` therefore breaks deployments to every other
  environment, so put that reference at the environment or service level.

Which providers to enable, and how to scope their access, belongs to
`hardening-dokploy`.
