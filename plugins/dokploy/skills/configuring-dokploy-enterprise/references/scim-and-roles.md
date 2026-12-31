# License keys, custom roles, SCIM, audit logs, resource limits, and whitelabeling

Verified: from docs.dokploy.com, retrieved 2026-12-31 (v0.32.2), not observed against a running instance. Statements marked "from the source" were read in Dokploy's v0.32.2 code.

Contents:
- [License keys](#license-keys)
- [Custom roles](#custom-roles)
- [SCIM provisioning](#scim-provisioning)
- [Audit logs](#audit-logs)
- [Resource limits](#resource-limits)
- [Whitelabeling](#whitelabeling)

## License keys

Two separate ways to unlock Enterprise, not one:

| | Enterprise Self-Hosted | Enterprise Cloud |
|---|---|---|
| Activation | A license key on your own instance | A custom Dokploy Cloud plan |
| Control plane | You manage it | Dokploy manages it |
| Whitelabeling, Enforce SSO, Remote servers only | Included | Not included |
| Private networks | Supported | Not supported |

Both flavors include SSO, SCIM provisioning, custom roles, audit logs, resource limits, and
Application Authentication, and both automatically pick up every future Enterprise feature at
no extra cost.

**Activating a self-hosted key**: **Settings → Enterprise → License**, as the owner. Click
**Turn on** if it says Enterprise features are off, paste the key, and click **Activate**.
**Validate** on the same page checks the key again at once. **Deactivate** stops every
Enterprise feature until a key is activated again.

**How validation works**: the license is checked every three days against Dokploy's own
servers, which receive the server's IP address and confirm the key is valid for that server.
If the server's IP changes, contact Dokploy.

**Plan for a failed check.** From the source, a check that cannot reach
`licenses-api.dokploy.com` marks the license invalid, the same as an expired key, and it stays
invalid until someone clicks **Validate** successfully. The docs describe Enterprise
Self-Hosted as suitable for air-gapped networks and do not say how the check passes there, so
get that from Dokploy in writing before relying on it, and otherwise allow outbound HTTPS to
that host. When a license lapses:

- Resource profiles are ignored at deploy time, and API keys that use a custom role stop
  working.
- **Enforce SSO stays on while SSO sign-in disappears from the login page**, which locks
  everyone out. Turn Enforce SSO off before a license is due to lapse or the IP changes, and
  see `sso-providers.md` for the way back in.

## Custom roles

A custom role goes beyond the three built-in roles (Owner, Admin, Member). It is a named
role built from permission categories, each with its own subset of actions:

| Category | Actions offered |
|---|---|
| Users | Read, Create, Update, Delete |
| Projects | Create, Delete |
| Services | Create, Read, Delete |
| Environments | Create, Read, Delete |
| Docker | Read |
| SSH Keys | Read, Create, Delete |
| Git Providers | Read, Create, Delete |
| Traefik Files | Read, Write |
| API / CLI | Read |
| Volumes | Read, Create, Delete |
| Deployments | Read, Deploy, Cancel |
| Service Env Vars | Read, Write |
| Project Shared Env Vars | Read, Write |
| Environment Shared Env Vars | Read, Write |
| Servers | Read, Create, Delete, Terminal |
| Registries | Read, Create, Delete |
| Certificates | Read, Create, Update, Delete |
| Backups | Read, Create, Update, Delete, Restore |
| Volume Backups | Read, Create, Update, Delete, Restore |
| Schedules | Read, Create, Update, Delete |
| Sandboxes | Read, Create, Delete |
| Domains | Read, Create, Delete |
| S3 Destinations | Read, Create, Delete |
| Notifications | Read, Create, Update, Delete |
| Tags | Read, Create, Update, Delete |
| Logs | Read |
| Monitoring | Read |
| Logs & Metrics | Read, Create, Delete |
| Audit Logs | Read |
| Resource Limits | Override |
| Secrets Providers | Read, Create, Update, Delete |
| DNS Providers | Read, Create, Update, Delete |
| AI Settings | Read, Create, Update, Delete |

Grant these only to people trusted with the server itself:

- `Servers → Terminal` opens a root shell on remote servers.
- `Traefik Files → Write` can change the routing of every service.
- `Sandboxes → Create` gives full control over what a container on the server runs.
- `Docker → Read` is far wider than its name. From the source, it also allows stopping and
  removing containers, changing files inside them, and deleting volumes.

Two names mislead. The host **Monitoring** page needs `Docker → Read` as well as
`Monitoring → Read`. On DNS providers, creating or editing a record needs `Update`, and
deleting one needs `Delete`; without a custom role, only owners and admins have any access.

**Creating a role**: **Settings → Organization → Members → Roles** → **Add role** → enter a
name (the docs' examples: `developer`, `viewer`, `deployer`) → optionally **Start from a
preset** (Viewer, Developer, Deployer, or DevOps) → adjust the permissions → **Add role**.

**Assigning it**: the **Members** tab → the member's `⋯` menu → **Change role** → **Save**.
Access applies immediately. From v0.32.0 an API key can also use a role.

**Best practices the docs state**: least privilege (a developer who only deploys
doesn't need user or certificate management), clear names describing what the role can
do, and periodic review as the team and workflows change.

### The default role

The owner sets **Default role** at the top of the **Roles** tab: Member, Admin, or a custom
role. It is given to everyone who joins through SSO or SCIM. Set it to the least access a new
person should have, before connecting either one.

### Domain restrictions

From v0.31.5, **Domain restrictions** on a role limits which domains its members can create:
one wildcard per line under **Allowed domains**, and optionally **Require HTTPS**. Empty means
no restriction, and the built-in roles are never restricted.

- A pattern matches exactly one label: `*.lab.example.com` allows `app.lab.example.com`, and
  neither `lab.example.com` nor `a.b.lab.example.com`.
- A restricted role cannot also have `Traefik Files → Write` or `Servers → Terminal`.
- **It does not check Traefik labels written inside a Compose file**, so a member who can edit
  one can still route any domain. Domains that existed already keep working.

## SCIM provisioning

SCIM (System for Cross-domain Identity Management, 2.0) automates the user *lifecycle*
— who exists and whether they're active — as a complement to SSO, which handles
*authentication*. They're independent: SCIM can be used with or without SSO configured.
Supported identity providers: Okta, Microsoft Entra ID, JumpCloud, or any SCIM 2.0
compatible IdP.

**Configure Dokploy**:

1. **Settings → Enterprise → SSO** → **SCIM**.
2. Copy the **Endpoint URL**: `https://your-dokploy-domain.com/api/auth/scim/v2`.
3. Under **New provider**, enter a lowercase provider ID
   (letters, numbers, dashes — e.g. `okta`, `entra`) and click **Generate token**.
4. Copy the Bearer token — **it is shown only once**. To rotate it later, delete the
   provider and generate a new one; there is no in-place rotation.

The token belongs to the organization it was created in, and provisioned users join that
organization. Multiple SCIM providers can coexist (one per IdP connection). Deleting a provider stops
the IdP from syncing but does not remove users it already provisioned.

**Configure the identity provider** — generally two values: the SCIM endpoint URL as
the Base/Tenant URL, and OAuth Bearer Token auth using the token Dokploy generated.

- **Okta**: app integration with SCIM provisioning enabled → **Provisioning** tab → SCIM connector base URL = the
  Dokploy endpoint; unique identifier field for users = `userName`; authentication =
  HTTP Header with the Bearer token; under **Provisioning to App**, enable **Create
  Users**, **Update User Attributes**, **Deactivate Users**; assign users to the app.
- **Microsoft Entra ID**: Enterprise applications → your app → **Provisioning** →
  Provisioning Mode **Automatic** → Tenant URL = the Dokploy endpoint, Secret Token =
  the Bearer token → **Test Connection** → save → assign users.
- Any other SCIM 2.0 IdP: point it at the same endpoint URL and authenticate the same
  way.

**Supported operations** (the SCIM 2.0 User resource):

| Operation | Endpoint | Effect |
|---|---|---|
| Provision | `POST /Users` | Create a user, add to the organization |
| List / filter | `GET /Users` | List provisioned users, supports `filter` |
| Read | `GET /Users/{id}` | Fetch one user |
| Replace | `PUT /Users/{id}` | Replace a user's attributes |
| Update | `PATCH /Users/{id}` | Partial update, including activate/deactivate |
| Deprovision | `DELETE /Users/{id}` | Remove the user from the organization |

Discovery endpoints (`/ServiceProviderConfig`, `/Schemas`, `/ResourceTypes`) are also
available for IdP auto-detection.

**User lifecycle**:

| Action in the IdP | Effect in Dokploy |
|---|---|
| Assign / provision | User created, added with the [default role](#the-default-role) |
| Update profile | Attributes updated |
| Suspend (`active: false`) | Marked Deactivated, sessions revoked |
| Reactivate (`active: true`) | Access restored |
| Unassign (`DELETE`) | Removed from the organization |

The docs name no sync cadence, so say that it is undocumented if asked how fast a departed
user loses access.

**Limitations, stated directly in the docs**:

- **No group provisioning.** The Groups resource isn't supported, so there's no
  group-to-role mapping — roles are still managed inside Dokploy. Access other than the
  default role needs a manual role change.
- **Existing users aren't linked.** SCIM only creates new users; provisioning a user
  whose email already exists in Dokploy returns `409 Conflict`. Keep managing that account
  by hand, or remove it so the IdP can create it again.
- **Tokens are shown once** and can't be rotated in place.

## Audit logs

**Settings → Enterprise → Audit Logs**. Every entry captures:

| Field | Description |
|---|---|
| Date | When the action occurred |
| User | Email of the user who performed it |
| Action | `Created`, `Updated`, `Deleted`, `Deployed`, `Redeployed`, `Cancelled`, `Downloaded`, `Login`, `Logout`, and other operations such as restore, run, start, stop, move, export, and import |
| Resource | Type affected (`application`, `Custom Role`, `Settings`, `Session`, `Domain`, etc.) |
| Name | The resource's own name or identifier |
| Role | The acting user's role at the time |
| Metadata | Additional context when available |

**What's logged**: authentication (logins, logouts, sessions); user management
(creating, updating, removing users, role changes); custom roles; projects and services
(create, update, deploy, delete for applications, databases, Compose stacks); domains;
environment variables (service, project, and environment level); settings (org
settings, whitelabel configuration, version updates); infrastructure (servers,
registries, certificates, SSH keys, S3 destinations); backups and schedules; notification
providers; secrets provider connections; DNS provider connections; and sandboxes, AI
settings, logs and metrics providers, cluster nodes, previews, networks, mounts, ports,
redirects, and organizations.

**Filtering**: by user, by name (a specific resource's name), by action type, by resource
type, and by date range, which includes the whole end day. The action filter offers the common
actions only, so find a restore or an export by date and name.

**Exporting** (v0.31.0 or newer): **Export** downloads every entry matching the filters as
CSV, TSV, or JSON. **One export holds only the newest 10,000 entries**, so narrow the date
range and export in parts for an older or complete record. The docs state no retention period:
export on a schedule that suits your compliance needs rather than assuming the log keeps
everything.

## Resource limits

**Settings → Enterprise → Resource Limits** (v0.32.0 or newer), visible to the owner and
admins. A **profile** sets a memory limit and reservation in MB, and a CPU limit and
reservation in cores, for each service type. Assign it to a server under **Servers**; the
Dokploy server itself is listed as **Local**. Each server uses one profile.

A profile's values are both the default and the maximum, and apply on each service's next
deployment:

- An empty field on a service takes the profile's value.
- A higher value is lowered to the profile's, and the deployment log says so.
- A lower value is kept.

For Compose they apply per container. While a limit applies, a custom Compose **Command** is
refused.

**Exempting one service** needs the `Resource Limits → Override` permission, which the owner
and admins have: turn on **Override server limits for this service** in its **Resources**
card, or the matching switch in a Compose service's **Resource Limits** card.

What a profile does not do: it never limits builds, it does not reach a database that is only
started rather than deployed, and removing it leaves the old limit on a running Compose
container until that container is recreated.

## Whitelabeling

**Settings → Enterprise → Whitelabeling**, for the owner of a self-hosted instance only.

| Section | Customizes |
|---|---|
| Branding | App name (replaces "Dokploy" everywhere, including the browser tab), Tagline, Logo URL, Login logo URL, Favicon URL (`.ico`, `.png`, `.svg`), OG image URL for link previews. **Use light mode logos** sets a second set for the light theme |
| Appearance | A Custom CSS editor injecting global styles; **Load defaults** seeds it with the base theme's CSS variables to edit from |
| Links | Footer text, Support URL, Documentation URL |
| Error page | Title, Description |
| Password reset | A Guide and a Support email that replace the default **Forgot password?** link, which otherwise opens Dokploy's own guide and needs shell access. The support email turns this on |

The **Preview** block at the top shows only the sidebar header, before saving. **Reset to
defaults** reverts every whitelabel setting; **Save changes** applies them.

**Best practices the docs state**: high-resolution (2×) logos, SVG where possible for
clean scaling; sufficient color contrast in custom CSS; and testing the login page,
dashboard, and key workflows in both themes after applying changes.
