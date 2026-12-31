# Panel access

Verified: from docs.dokploy.com and the v0.32.2 source, retrieved 2026-12-31, not observed against a running instance.

Contents:
- [Requiring 2FA or passkeys](#requiring-2fa-or-passkeys)
- [Confirming sensitive actions](#confirming-sensitive-actions)
- [Offboarding](#offboarding)
- [The built-in auth secret](#the-built-in-auth-secret)
- [Roles](#roles)
- [API and CLI keys](#api-and-cli-keys)

## Requiring 2FA or passkeys

From v0.31.11, the owner sets **Settings → Organization → Members → Security → Sign-in
requirement**, with no license needed. The owner's own account has to meet it first.

- **Two-factor authentication**: everyone with a password must have 2FA on. Members who only use
  SSO are not affected.
- **Passkey**, the stronger choice, because passkeys are phishing-resistant and bound to the
  panel's own domain. Members must sign in with a passkey or the organization's SSO; a password
  with 2FA is no longer enough.

Before turning it on:

- **It applies at once, to open sessions too.** Dokploy lists who does not comply. Warn them
  first, because they are blocked until they enrol.
- **Existing API keys keep working**, even for members who do not comply.
- **With Passkey, the owner keeps 2FA enabled on their own account**, as the way back in after
  losing a device.

Before v0.31.11 each member enrols under **Profile**, so check them one by one. On an Enterprise
license, forcing SSO removes password and passkey sign-in, and the identity provider's MFA
applies instead — see `configuring-dokploy-enterprise`.

## Confirming sensitive actions

On the same tab, the owner turns on **Verify identity for sensitive actions** (v0.31.5 and
later, off by default). Deleting resources, restoring service backups, and changing credentials
or roles then need a sign-in from the last 5 minutes. API keys are exempt.

## Offboarding

With forced SSO and SCIM Provisioning, a member who leaves the IdP loses Dokploy access
automatically. Without SCIM, use **Delete user** in **Settings → Organization → Members**. On a
self-hosted instance that deletes their API keys too, so move any automation to a new key
first. If the owner is leaving, transfer the ownership (v0.31.5 and later; see
`operating-dokploy-servers`). The owner can end anyone's open session under **Sessions**.

## The built-in auth secret

An installation from before v0.29.3 that never ran the migration script still signs sessions
with a secret that is public in Dokploy's source, and updating Dokploy does not fix it. If this
prints nothing, run the migration under "Updating" in `operating-dokploy-servers`:

```bash
docker service inspect dokploy --format '{{range .Spec.TaskTemplate.ContainerSpec.Env}}{{println .}}{{end}}' | grep -o '^BETTER_AUTH_SECRET[_A-Z]*'
```

## Roles

Three built-in roles: **Owner** (one per organization, full access), **Admin** (the same,
except editing or deleting another admin or the owner, and creating organizations), and
**Member**, whose access is what **⋯ → Edit permissions** grants:

- **Capabilities**: create and delete projects, environments, and services; and access to Docker,
  Traefik files, API & CLI, SSH keys, and Git providers. **Docker** and **Traefik files** are
  server-wide, whatever the project scope, so grant them as you would an admin role.
- **Projects**: which projects, environments, and services the member can reach. An Admin cannot
  be scoped, so restricting a contractor to one project's staging environment means a scoped
  Member.

An Enterprise license adds Custom Roles with over 30 permission categories — see
`configuring-dokploy-enterprise`.

## API and CLI keys

Give the **API & CLI** permission only to who needs it. For each key, under
**Profile → API keys**:

- **Set an expiration.** Without one, a key never expires.
- **Pick the narrowest Permissions** (v0.32.0 and later), such as **Read-only**, with **Limit to
  specific projects**. **Full access** does everything its creator can, and every key made before
  v0.32.0 has it. Permissions cannot be edited later, so replace those keys.
- **Make one per integration** (CI, webhook, script), so that one can be revoked without breaking
  the others. Replace it immediately on suspected exposure.
