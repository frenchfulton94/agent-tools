# SSO providers and Application Authentication

Verified: from docs.dokploy.com, retrieved 2026-12-31 (v0.32.2), not observed against a running instance. Statements marked "from the source" were read in Dokploy's v0.32.2 code.

Contents:
- [OIDC vs SAML, and which providers have which](#oidc-vs-saml-and-which-providers-have-which)
- [Adding a provider in Dokploy](#adding-a-provider-in-dokploy)
- [Callback URLs](#callback-urls)
- [How users sign in](#how-users-sign-in)
- [Microsoft Entra ID (Azure AD)](#microsoft-entra-id-azure-ad)
- [Okta](#okta)
- [Auth0](#auth0)
- [Keycloak](#keycloak)
- [Zitadel](#zitadel)
- [Enforce SSO without locking everyone out](#enforce-sso-without-locking-everyone-out)
- [Remote servers only](#remote-servers-only)
- [Application Authentication (Forward Auth)](#application-authentication-forward-auth)

## OIDC vs SAML, and which providers have which

Enterprise SSO supports two protocols: OpenID Connect (OIDC) and SAML. Five providers
have a dedicated setup guide: Microsoft Entra ID (Azure AD), Okta, Auth0, Keycloak, and
Zitadel. Any other OIDC- or SAML-compliant provider works too, configured manually
against the same endpoints and flow — the docs don't walk through a sixth provider by
name, so treat the five below as the worked examples, not an exhaustive list.

Auth0, Entra ID, and Okta each have a guide for both protocols. Keycloak and Zitadel have
one for OIDC only. That does not mean those two can't do SAML, only that the docs carry no
steps for it, so say so if it is asked for.

Choose OIDC when either would do: Application Authentication works only with an OIDC provider.

## Adding a provider in Dokploy

In **Settings → Enterprise → SSO**, click **OIDC** or **SAML**, fill in the dialog, and click
**Add provider**. Every provider below uses the same fields:

| Field | What goes in it |
|---|---|
| Provider ID | A unique name you choose. It becomes part of the callback URL and **cannot be changed later** |
| Issuer URL | OIDC: the provider's issuer, given below. SAML: the identity provider's Entity ID |
| Email domains | The email domains whose users sign in with this provider, comma-separated (e.g. `acme.com`) — **not** the Dokploy instance's own URL. Each domain can belong to only one provider |
| Client ID, Client secret (OIDC) | From the application you register with the provider |
| Scopes, under Advanced (OIDC) | Leave empty for the default, `openid email profile` |
| Claim mapping, under Advanced (OIDC) | Which claims hold the user ID, email, name, and image, when the defaults come through empty |
| IdP SSO URL, Signing certificate (X.509) (SAML) | From the identity provider |
| IdP metadata XML, under Advanced (SAML) | Optional |

To change the **Issuer URL** of an existing provider, first add the new issuer's origin under
**Trusted origins** on the same page, or the change is rejected. **Details** on a provider's
row shows its settings and callback URL again.

## Callback URLs

The dialog shows the exact URL to register with the identity provider. One pattern per
protocol covers every provider:

| Protocol | Callback URL |
|---|---|
| OIDC | `https://your-dokploy-domain.com/api/auth/sso/callback/<Provider ID>` |
| SAML (ACS URL) | `https://your-dokploy-domain.com/api/auth/sso/saml2/callback/<Provider ID>` |

A redirect URI mismatch is the most common failure with all five providers. Compare the
protocol, the host, the `/sso/` segment, and the Provider ID, character by character. For
SAML, Dokploy's own Entity ID (the audience) is the bare instance URL,
`https://your-dokploy-domain.com`.

## How users sign in

On the login page the user clicks **SSO**, enters a work email, and is sent to the provider
whose **Email domains** match it. A first sign-in creates the account and joins the
organization with its default role; set that role first
(`scim-and-roles.md#the-default-role`).

## Microsoft Entra ID (Azure AD)

**OIDC**

1. Azure Portal → **Microsoft Entra ID** → **App registrations** → **New registration**.
   Set **Redirect URI** (type **Web**) to the callback URL for the Provider ID you chose.
2. Register; note the **Application (client) ID** and **Directory (tenant) ID**.
3. **Certificates & secrets** → **New client secret**; note its value immediately — it
   isn't shown again. It expires, and SSO stops working when it does.
4. Issuer URL: `https://login.microsoftonline.com/{tenant-id}/v2.0` (some setups expect
   a trailing slash; multi-tenant apps may use `common` in place of the tenant ID).
5. In Dokploy, add an OIDC provider with that issuer, the client ID, and the client secret.
6. Back in Azure, confirm the callback URL under **Authentication → Web → Redirect URIs**.
   Under **Token Configuration**, add the optional claims **email**, **preferred_username**,
   and **upn**.

Troubleshooting the docs name: invalid client (check the client ID/secret and that the secret
hasn't expired), wrong tenant (use the correct Directory ID, or `common` for
multi-tenant apps), missing scopes (confirm the app registration grants `openid`,
`email`, `profile`), and a missing email (add the `email` optional claim; Dokploy pre-fills
the claim mapping with `email` and `name` for this issuer).

**SAML**

1. Azure Portal → **Microsoft Entra ID** → **Enterprise applications** → **New
   application** → **Create your own application** (non-gallery) → **Single sign-on**
   → **SAML**.
2. Note the **Identifier (Entity ID)** and **Login URL**; download the **Certificate
   (Base64)** and the **Federation Metadata XML**.
3. In Dokploy, add a SAML provider: Issuer URL (Azure's Entity ID,
   e.g. `https://sts.windows.net/YOUR_TENANT_ID/`), IdP SSO URL (Azure's Login URL), the
   certificate, and optionally the metadata XML.
4. Back in Azure, under **Basic SAML Configuration**, set **Identifier (Entity ID)** to the
   Dokploy base URL and **Reply URL (ACS)** to the callback URL.

Troubleshooting: ACS URL mismatch, certificate format (Base64 as provided, or convert
to PEM if Dokploy expects it), and Entity ID mismatch between the two sides.

## Okta

**OIDC**

1. Okta Admin Console → **Applications** → **Create App Integration** → **OIDC – OpenID
   Connect**, **Web Application**.
2. Note the **Client ID** and **Client Secret**. The issuer is
   `https://your-domain.okta.com`, or, for a custom authorization server, its own issuer
   (e.g. `https://your-domain.okta.com/oauth2/default`).
3. In Dokploy, add an OIDC provider with that issuer, client ID, and secret.
4. Back in Okta, set **Sign-in redirect URIs** to the callback URL, and add the Dokploy
   URL under **Trusted Origins** if CORS requires it.

Troubleshooting: invalid client (confirm the grant type includes
Authorization Code), wrong issuer (use the full authorization-server issuer URL), and
scopes not permitted by the authorization server.

**SAML**

1. Okta Admin Console → **Applications** → **Create App Integration** → **SAML 2.0**.
2. Set the **Single sign-on URL** to the callback URL and the **Audience URI (SP
   Entity ID)** to the Dokploy instance URL.
3. From the **Sign On** tab, note the **Issuer** (Entity ID) and the **Single sign-on
   URL**; from **Signing Certificate**, download the active x509 certificate and the
   IdP metadata XML.
4. In Dokploy, add a SAML provider with the issuer, SSO URL, certificate, and optionally the
   metadata XML.

Troubleshooting: ACS URL mismatch, using the certificate that actually signs assertions,
and matching the Entity ID on both sides.

## Auth0

**OIDC**: create a Regular Web Application in the Auth0 Dashboard, note Domain/Client
ID/Client Secret, then in Dokploy add an OIDC provider with Issuer URL
`https://YOUR_AUTH0_DOMAIN/` (trailing slash required). Back in Auth0, set **Allowed
Callback URLs** to the callback URL, and **Allowed Logout URLs** and **Allowed Origins** to
the bare Dokploy URL.

**SAML**: in the same kind of application, enable the **SAML 2 Web App** add-on and set
its callback to the SAML callback URL. In Dokploy, add a SAML provider with the add-on's
Entity ID, Single Sign-On URL, and certificate. Back in Auth0's add-on **Settings**, paste
this JSON, with your own URL and Provider ID in all three places. The keys are reproduced
from the docs, because getting one wrong silently drops an attribute rather than erroring:

```json
{
  "audience": "https://your-dokploy-domain.com",
  "recipient": "https://your-dokploy-domain.com/api/auth/sso/saml2/callback/myorg-name-auth0-saml",
  "destination": "https://your-dokploy-domain.com/api/auth/sso/saml2/callback/myorg-name-auth0-saml",
  "signResponse": true,
  "signAssertion": true,
  "nameIdentifierFormat": "urn:oasis:names:tc:SAML:1.1:nameid-format:emailAddress",
  "nameIdentifierProbes": ["email"],
  "mappings": {
    "email": "email",
    "displayName": "name",
    "givenName": "given_name",
    "surname": "family_name"
  }
}
```

Troubleshooting (both): client ID/secret or certificate
format, and scopes (`openid`, `email`, `profile`) for OIDC.

## Keycloak

OIDC only, per the docs. Create a client under the target realm (**Clients → Create
client**, Client type OpenID Connect), set its **Root URL** to the Dokploy base URL,
set **Access type** to confidential and note the secret from the **Credentials** tab.
From **Realm settings → OpenID Endpoint Configuration**, note the **Issuer** (e.g.
`https://keycloak.example.com/realms/your-realm`). In Dokploy, add an OIDC provider with
that issuer and the client ID/secret. Back in Keycloak, set
**Valid redirect URIs** to the callback URL,
and **Valid post logout redirect URIs** / **Allowed Origins** to the bare Dokploy URL.

Troubleshooting: client not confidential or not enabled, missing
scopes, and, if the user's name or email doesn't come through, the **Claim mapping** under
Advanced. The defaults are `sub`, `email`, `email_verified`, `preferred_username` for the
name, and `picture`.

## Zitadel

OIDC only, per the docs. Create a **Web**
application in a Zitadel project, authentication method **CODE** (Authorization Code
with `client_secret_basic` — PKCE is not supported for this server-side flow), and add
the callback URL as its redirect URI. Note the
Client ID and Client Secret before closing the dialog. The issuer is the instance's own base
domain (Cloud: `https://your-instance.zitadel.cloud`; self-hosted: your own domain) — Dokploy
fetches the OIDC discovery document from `{issuer}/.well-known/openid-configuration`
automatically. In Dokploy, add an OIDC provider with that issuer, client ID, and secret.

Troubleshooting:
invalid client, wrong authentication method (must be CODE, not PKCE), HTTPS required in
production (Zitadel's own Development Mode is the only way around that for testing),
and the user not existing in the Zitadel project or missing the `email` scope.

## Enforce SSO without locking everyone out

**Enforce SSO**, under **Restrictions** in **Settings → Enterprise → SSO**, is for self-hosted
instances only. It is enforced on the server: email and password, social, and passkey sign-in
are all rejected, for the owner too. SSO becomes the only door, so prepare a second one first:

1. Sign in through SSO as the owner, in a separate browser, and confirm the account that
   arrives has the **Owner** role. An SSO account that landed as a Member cannot undo this.
2. Create a **Full access** API key as the owner and store it outside Dokploy. Sign-in rules
   do not apply to API keys.
3. Turn **Enforce SSO** on, and sign in again before closing the first session.

If SSO breaks later, turn enforcement off with that key. The CLI cannot send `false`, so call
the API:

```bash
curl --fail-with-body -X POST https://your-dokploy-domain.com/api/settings.updateEnforceSSO \
  -H 'x-api-key: <owner key>' -H 'content-type: application/json' \
  -d '{"enforceSSO": false}'
```

From the source, that call needs a valid license, and a lapsed license also removes SSO from
the login page while enforcement stays on. In that case, renew the license or restore the
server's access to the license server, call `licenseKey.validate` with the same key, and then
make the call above. Confirm the key works while you can still sign in.

## Remote servers only

The other toggle under **Restrictions**, self-hosted only, makes every new service deploy to a
remote server, which keeps workloads off the machine that runs the panel. Add a remote server
first: with it on, creating a service without choosing a server fails.

## Application Authentication (Forward Auth)

A separate feature from panel SSO: it puts a login gate in front of **deployed
applications**, not the Dokploy panel itself. Built on
[oauth2-proxy](https://oauth2-proxy.github.io/oauth2-proxy/) and Traefik's `forwardAuth`
middleware.

**Prerequisites**: a valid Enterprise license, and an OIDC provider already registered
under **Settings → Enterprise → SSO** — SAML providers are not supported for this feature,
OIDC only. A domain you control as the shared **auth domain** (e.g. `auth.acme.com`), pointed
at the target server. The auth domain must share the **same base domain** as any application
domain being protected (`auth.acme.com` can protect `app.acme.com`, not
`app.other.com`), because the authentication cookie is scoped to that shared base
domain.

**How it works**: Dokploy deploys a dedicated `dokploy-forward-auth` service
(oauth2-proxy) on a server, configured with one of the registered OIDC providers. Every
application domain that enables SSO protection gets a `forwardAuth` middleware pointing
at the auth domain. An unauthenticated visitor is redirected to the identity provider,
then back to the app once authenticated. This is deployed **per server**: one
oauth2-proxy instance covers every protected domain on that server, and only one auth
domain and one OIDC provider can be configured per server — different providers for
different applications means deploying on different servers.

**Setup**: **Settings → Enterprise → SSO → Application authentication** → **Set up** beside
the server → set the auth domain, HTTPS, and certificate → choose the identity provider →
register the **Callback URL** the dialog shows with it → **Deploy**.

**Protecting a domain**: the application's **General → Networking → Domains** card → shield
icon next to the domain → toggle **Protect this domain with SSO**. It applies at once, and is
enabled per domain — an application with several domains can protect some and not others, and
an unprotected one, or a published port, is a way around the gate. **Docker Compose service
domains are not supported for this feature.**

**Limiting who gets in**: by default any user who can sign in to the identity provider is
granted access. **Access restrictions**, in the same dialog (v0.31.5 or newer), takes allowed
emails, groups, and email domains, one per line, and covers every protected domain of the
application and its previews. Others get a `403`.

- With more than one list set, a user must match **all** of them.
- Emails are case-sensitive and must match what the identity provider sends.
- Groups work only if the SSO provider's scopes include `groups`.
- `acme.com` matches only that domain. `.acme.com` also matches its subdomains.

Before v0.31.5 there is no allow-list, so restrict who can sign in to the OIDC application on
the identity provider side.

**Previews**: **Protect with SSO** in **General → Preview deployments → Configure** covers
every preview domain (v0.31.4 or newer). The preview wildcard must be under the auth domain's
base domain, and must use HTTPS if the auth domain does.

**Removing protection**: toggle the domain off to stop protecting one domain, or click the
trash button for the server under **Application authentication** to tear down the entire
proxy. That removes the `dokploy-forward-auth` service, and no application on that server can
enable SSO protection again until it's redeployed.
