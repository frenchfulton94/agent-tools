---
name: configuring-dokploy-enterprise
description: Configures Dokploy's paid enterprise tier — licence activation, single sign-on over OIDC or SAML, SCIM provisioning, custom roles, audit logs, whitelabeling, and gating deployed applications behind SSO. Use when the user wants to connect Dokploy to an identity provider such as Microsoft Entra ID, Okta, Keycloak, Auth0, or Zitadel, provision or deprovision panel users automatically, define a custom role with permissions beyond Owner/Admin/Member, trace who deployed or changed what, put an internal app behind SSO login, rebrand the panel, or asks which Dokploy features require a licence. For free-tier access control — 2FA, passkeys, the built-in Owner/Admin/Member roles, and scoping one of those roles to particular projects or environments — use hardening-dokploy.
license: MIT
---

# Configuring Dokploy Enterprise

Everything here comes from docs.dokploy.com and has not been checked against a running
instance. Use only the field names, endpoints, and setup steps shown in this skill or in
the docs.

Scripting any of this from the CLI or API is `automating-dokploy`'s job. This skill owns
what each feature does and how it is configured from the panel.

## Check whether the request needs a license at all

The sharpest way to get this wrong is answering a free-tier question with a paywall.

| Feature | Free self-hosted | Plain Dokploy Cloud | Enterprise |
|---|---|---|---|
| 2FA, passkeys, the Owner/Admin/Member roles, and scoping a Member to particular projects, services, or environments | Yes | Yes | Yes |
| SSO, SCIM, audit logs, Application Authentication | No | No | Yes |
| Custom roles | No | Depends on the plan | Yes |
| Whitelabeling | No | No, but see [Whitelabeling](#whitelabeling) | Self-hosted only |

Two requests sound like Enterprise work and are not. Both belong to `hardening-dokploy`:

- **"Restrict a contractor to one project's staging environment."** This scopes a role
  Dokploy already has, through the free "Project Permissions" feature. Enterprise Custom
  Roles are for *defining a new role*.
- **"Force 2FA for every panel user."** No tier has an organization-wide "require 2FA"
  toggle. Each user enrolls from Settings → Profile, so forcing it is a policy to
  communicate and audit. Forcing SSO organization-wide is a different, Enterprise lever.

Inviting a user through Settings → Users, with no custom role or automatic provisioning, is
ordinary panel administration and belongs to `operating-dokploy-servers`.

## Two ways to unlock Enterprise

- **Enterprise Self-Hosted** — a license key on your own instance: Settings → License →
  enter the key → Activate. The license is validated daily against Dokploy's servers, which
  receive only your server's IP address. This is also the one that supports air-gapped
  networks and whitelabeling.
- **Enterprise Cloud** — a custom Dokploy Cloud plan, with the control plane managed by
  Dokploy.

Read `references/scim-and-roles.md#license-keys` when activating a key, comparing the two,
or after the server's IP address changes.

## Single sign-on (OIDC or SAML)

Microsoft Entra ID, Okta, and Auth0 have a setup guide for both OIDC and SAML. Keycloak and
Zitadel have one for OIDC only. Any other OIDC- or SAML-compliant provider works too,
configured by hand against the same flow.

Read `references/sso-providers.md` before setting up any of them: it has the per-provider
steps and field names. **Register the callback URL that Dokploy's own setup screen shows for
that provider.** The pattern differs between providers, and Zitadel's OIDC path does not
match the other four.

**Forcing SSO organization-wide removes the password fallback entirely**, and whatever MFA
the identity provider requires then applies to everyone. Have an Owner sign in through SSO
successfully before enforcing it, or a broken connection locks everyone out of the panel.

## SCIM provisioning

SCIM 2.0 creates, deactivates, and removes panel users from the identity provider: Okta,
Microsoft Entra ID, JumpCloud, or any other SCIM 2.0 provider. It works with or without SSO.
Every provisioned user arrives as a Member. Suspending a user in the IdP deactivates the
Dokploy account and revokes its sessions; unassigning a user removes the account.

Three limits shape the setup:

- It does not provision groups, so roles are still managed inside Dokploy.
- It does not link existing accounts. Provisioning an email that already exists in Dokploy
  returns `409 Conflict`.
- The Bearer token is shown once, and rotating it means deleting the provider and
  generating a new one.

Read `references/scim-and-roles.md#scim-provisioning` before setting it up: it has the
endpoint, the Okta and Entra ID steps, the supported operations, and the user lifecycle.

## Custom roles

An Enterprise license builds named roles (for example `developer`, `viewer`, `deployer`)
from over 25 permission categories, each with its own subset of
Read/Create/Update/Delete/Deploy/Cancel/Restore/Write. Create one in Settings → Custom
Roles, and assign it in Settings → Users.

Read `references/scim-and-roles.md#custom-roles` for the category table before proposing a
role.

## Audit logs

Settings → Audit Logs records every create, update, delete, login, logout, deployment, and
configuration change. It filters by user, name, action, and resource, and not by date: the
timestamp is a field on each entry. For "who deployed to production last Tuesday", filter
Action = `Deployed`, narrow by the resource's name, and read the timestamps.

Read `references/scim-and-roles.md#audit-logs` for the full list of fields and logged
categories.

## Whitelabeling

Settings → Whitelabel rebrands the panel: application name, logos, favicon, custom CSS, page
title, footer text, sidebar links, and error pages, with a live preview before saving.

The docs contradict themselves on Dokploy Cloud. The editions table marks it self-hosted
only, while the Cloud Plans table includes it on the Enterprise and Agency plans. Read
`references/scim-and-roles.md#whitelabeling` before answering for a Cloud customer.

## Gating a deployed application behind SSO

Application Authentication puts an SSO login in front of a **deployed application**, not the
panel. Dokploy deploys a `dokploy-forward-auth` service per server, built on oauth2-proxy and
Traefik's `forwardAuth` middleware, and each application domain turns protection on
separately. Check these limits before promising it:

- **Any user who can sign in to the identity provider gets in.** Dokploy has no allow-list
  by email, domain, or group, so restrict access on the identity provider side.
- It covers application domains only, not Compose service domains.
- It needs an OIDC provider already registered in Dokploy. SAML is not supported.
- It needs a shared auth domain (such as `auth.acme.com`) on the same base domain as the
  protected application.

Read `references/sso-providers.md#application-authentication-forward-auth` for setup and
removal.

## Verify before reporting an enterprise task done

- [ ] The request was actually free-tier (2FA, passkeys, built-in roles, or
      project/environment scoping of them) before reaching for a licensed answer
- [ ] A license or Enterprise Cloud plan is confirmed active, not assumed, before
      walking through SSO, SCIM, custom roles, audit logs, or whitelabeling setup
- [ ] A provider's callback URL was read from what Dokploy's own setup screen shows for
      that provider, not carried over from a different provider's guide
- [ ] Application Authentication is being set up on an application domain, not a
      Compose service domain, and the identity provider limits who can sign in
