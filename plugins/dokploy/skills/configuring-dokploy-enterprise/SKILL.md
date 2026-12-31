---
name: configuring-dokploy-enterprise
description: Configures Dokploy's paid enterprise tier — licence activation, single sign-on over OIDC or SAML, SCIM provisioning, custom roles, audit logs, resource limits per server, whitelabeling, and gating deployed applications behind SSO. Use when the user wants to connect Dokploy to an identity provider such as Microsoft Entra ID, Okta, Keycloak, Auth0, or Zitadel, provision or deprovision panel users automatically, define a custom role with permissions beyond Owner/Admin/Member, trace who deployed or changed what, put an internal app behind SSO login, cap the CPU and memory members can use, rebrand the panel, or asks which Dokploy features require a licence. For free-tier access control — 2FA, passkeys, the built-in Owner/Admin/Member roles, and scoping one of those roles to particular projects or environments — use hardening-dokploy.
license: MIT
---

# Configuring Dokploy Enterprise

Everything here comes from docs.dokploy.com, or from Dokploy's source where it says so, and
has not been checked against a running instance. Use only the field names, endpoints, and
setup steps shown in this skill or in the docs. Panel paths are for v0.32: Enterprise settings
are under **Settings → Enterprise**, and roles under **Settings → Organization → Members**.

Scripting any of this from the CLI or API is `automating-dokploy`'s job. This skill owns
what each feature does and how it is configured from the panel.

## Check whether the request needs a license at all

The sharpest way to get this wrong is answering a free-tier question with a paywall.

| Feature | Free self-hosted | Dokploy Cloud (Hobby, Startup) | Enterprise |
|---|---|---|---|
| 2FA, passkeys, requiring either for the whole organization, the Owner/Admin/Member roles, and scoping a Member to particular projects, services, or environments | Yes | Yes | Yes |
| SSO, SCIM, custom roles, audit logs, resource limits, Application Authentication | No | No | Yes |
| Assigning particular Git providers or servers to a Member, and hiding repositories from a Git provider | No | No | Yes |
| Whitelabeling, Enforce SSO, Remote servers only | No | No | Self-hosted only |

Two requests sound like Enterprise work and are not. Both belong to `hardening-dokploy`:

- **"Restrict a contractor to one project's staging environment."** This scopes a role
  Dokploy already has, through the member's free **Edit permissions** dialog. Enterprise
  Custom Roles are for *defining a new role*.
- **"Force 2FA for every panel user."** From v0.31.11 the owner can require 2FA or a passkey
  for the whole organization under **Settings → Organization → Members → Security**, on every
  tier. Forcing SSO is a different, Enterprise lever.

Inviting a user, with no custom role or automatic provisioning, is ordinary panel
administration and belongs to `operating-dokploy-servers`.

## Two ways to unlock Enterprise

- **Enterprise Self-Hosted** — a license key on your own instance: **Settings → Enterprise →
  License**, which only the owner can open. The key is checked against Dokploy's servers every
  three days, and is tied to the server's IP address. This is the one that supports private
  networks and whitelabeling.
- **Enterprise Cloud** — a custom Dokploy Cloud plan, with the control plane managed by
  Dokploy.

Read `references/scim-and-roles.md#license-keys` when activating a key, comparing the two,
before blocking the server's outbound traffic, or before its IP address changes.

## Single sign-on (OIDC or SAML)

Microsoft Entra ID, Okta, and Auth0 have a setup guide for both OIDC and SAML. Keycloak and
Zitadel have one for OIDC only. Any other OIDC- or SAML-compliant provider works too,
configured by hand against the same flow.

Read `references/sso-providers.md` before setting up any of them: it has the per-provider
steps and field names. **Choose the Provider ID first.** It is part of the callback URL and
cannot be changed later, so register the callback URL that Dokploy's own dialog shows.

Everyone who signs in through SSO for the first time joins with the organization's **default
role**, which is Member unless the owner changed it. Check it before connecting a directory:
a default of Admin makes every one of those users an admin.

**Enforce SSO** (self-hosted) removes password, passkey, and social sign-in for everyone,
including the owner, and whatever MFA the identity provider requires then applies to everyone.
**A broken connection or a lapsed license then locks everyone out of the panel.** Read
`references/sso-providers.md#enforce-sso-without-locking-everyone-out` before turning it on.

## SCIM provisioning

SCIM 2.0 creates, deactivates, and removes panel users from the identity provider: Okta,
Microsoft Entra ID, JumpCloud, or any other SCIM 2.0 provider. It works with or without SSO.
Every provisioned user arrives with the default role. Suspending a user in the IdP deactivates
the Dokploy account and revokes its sessions; unassigning a user removes them from the
organization.

Three limits shape the setup:

- It does not provision groups, so roles are still managed inside Dokploy.
- It does not link existing accounts. Provisioning an email that already exists in Dokploy
  returns `409 Conflict`.
- The Bearer token is shown once, and rotating it means deleting the provider and
  generating a new one.

Read `references/scim-and-roles.md#scim-provisioning` before setting it up: it has the
endpoint, the Okta and Entra ID steps, the supported operations, and the user lifecycle.

## Custom roles

An Enterprise license builds named roles (for example `developer`, `viewer`, `deployer`) from
over 30 permission categories, each with its own subset of actions, and can also restrict
which domains the role's members may use. Create one in **Settings → Organization → Members →
Roles**, and assign it from the member's `⋯` menu.

Read `references/scim-and-roles.md#custom-roles` for the category table before proposing a
role. Four grants reach far past their names, and that section says how: `Docker → Read`,
`Servers → Terminal`, `Traefik Files → Write`, and `Sandboxes → Create`.

## Audit logs

**Settings → Enterprise → Audit Logs** records every create, update, delete, login, logout,
deployment, and configuration change. It filters by user, name, action, resource, and date
range, and exports what matches. For "who deployed to production last Tuesday", filter Action
= `Deployed`, set the date range, and narrow by the resource's name.

Read `references/scim-and-roles.md#audit-logs` for the full list of fields, the logged
categories, and the export limit.

## Resource limits

**Settings → Enterprise → Resource Limits** (v0.32.0 or newer) caps CPU and memory by service
type on each server, so members cannot raise them. Read
`references/scim-and-roles.md#resource-limits` before setting a profile, or when a service's
limits come out lower than the values entered.

## Whitelabeling

**Settings → Enterprise → Whitelabeling** rebrands the panel: application name, logos,
favicon, custom CSS, footer text, sidebar links, error pages, and the password reset
instructions. Only the owner of a self-hosted instance has it. No Dokploy Cloud plan does,
Enterprise included, because the control plane there is shared.

Read `references/scim-and-roles.md#whitelabeling` for the fields.

## Gating a deployed application behind SSO

Application Authentication puts an SSO login in front of a **deployed application**, not the
panel. Dokploy deploys a `dokploy-forward-auth` service per server, built on oauth2-proxy and
Traefik's `forwardAuth` middleware, and each application domain turns protection on
separately. Check these limits before promising it:

- **Any user who can sign in to the identity provider gets in** until you set **Access
  restrictions** on the application, by email, group, or email domain (v0.31.5 or newer). On
  an older version, restrict access on the identity provider side.
- It covers application domains and preview deployments, not Compose service domains.
- It needs an OIDC provider already registered in Dokploy. SAML is not supported.
- It needs a shared auth domain (such as `auth.acme.com`) on the same base domain as the
  protected application.

Read `references/sso-providers.md#application-authentication-forward-auth` for setup and
removal.

## Verify before reporting an enterprise task done

- [ ] The request was actually free-tier (2FA, passkeys, requiring them, built-in roles, or
      project/environment scoping of them) before reaching for a licensed answer
- [ ] A license or Enterprise Cloud plan is confirmed active, not assumed, before
      walking through setup of any licensed feature
- [ ] A provider's callback URL was read from what Dokploy's own dialog shows, and its
      Provider ID segment matches the identity provider exactly
- [ ] An SSO sign-in as Owner succeeded, and a way back in exists, before Enforce SSO went on
- [ ] Application Authentication is being set up on an application domain, not a
      Compose service domain, and something limits who can sign in
