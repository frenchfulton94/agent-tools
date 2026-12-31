# Traefik middleware: HSTS and rate limiting

Verified: the Dokploy middleware keys, labels, and example values are from
docs.dokploy.com, and how a domain save rewrites a router is from the v0.32.2 source, both
retrieved 2026-12-31, not observed against a running instance. The HSTS semantics around
them — what a browser does with the header and how a policy is revoked or a preload entry
removed — are from RFC 6797 and hstspreload.org, cited inline at each claim.

Contents:
- [Where to define and attach a middleware](#where-to-define-and-attach-a-middleware)
- [HSTS middleware](#hsts-middleware)
- [Rate-limit middleware](#rate-limit-middleware)
- [Routes written by hand](#routes-written-by-hand)
- [Traefik dashboard](#traefik-dashboard)
- [Isolating services from each other](#isolating-services-from-each-other)

## Where to define and attach a middleware

HSTS and rate limiting have no switch in the panel; both are Traefik middlewares. The same
two steps work for Applications and Compose services, from v0.29.0 on:

1. **Define it once per server**, in the **Traefik** tab of **Infrastructure → the server**, under
   `http.middlewares` in `dynamic/middlewares.yml`. Add to what is there: Dokploy keeps its own
   entries in that file, `redirect-to-https` among them. Invalid YAML can take Traefik, and
   every app behind it, offline, so load a hosted domain straight after saving.
2. **Attach it to each domain**, in the service's **General → Networking → Domains →** edit
   **→ Advanced → Middlewares**, as `<name>@file`, for example `secure-headers@file`. It
   applies at once to an Application; a Compose service has to be redeployed.

**Do not attach it by editing the app's own Traefik card**, which is how Dokploy's guide does
it. Dokploy rebuilds a domain's router every time that domain is saved, so a middleware added
to the router by hand disappears at the next edit, with no warning. A name defined in two
files is also a conflict, so do not repeat the definition per app.

Dokploy attaches the middleware to the HTTPS router. With HTTPS on and no custom entrypoint,
the HTTP router only redirects.

## HSTS middleware

```yaml
http:
  middlewares:
    secure-headers:
      headers:
        stsSeconds: 86400
```

Start with a day, as above. Dokploy's guide goes straight to `stsSeconds: 31536000`,
`stsIncludeSubdomains: true`, and `stsPreload: true`.

Each key, in plain terms:

- **`stsSeconds`** — how long, in seconds, a browser that has loaded this response
  should refuse to speak plain HTTP to this host. `31536000` is one year.
- **`stsIncludeSubdomains`** — extends that refusal from just the domain that sent the
  header to every subdomain of it, whether or not that subdomain has ever sent the
  header itself.
- **`stsPreload`** — opts into being added to browser vendors' hard-coded HSTS preload
  lists, so the refusal applies even on a visitor's very first connection, before the
  browser has ever talked to the host at all. **This is the genuinely hard-to-undo
  key**: per [hstspreload.org's removal process](https://hstspreload.org/#removal),
  getting off the list means dropping the `preload` directive from the header (which is
  what makes the domain eligible), submitting the removal form, and then waiting for
  browser vendors to ship a new release carrying the updated list — the page's own words
  are that "it takes months for a change to reach users with a Chrome update and we cannot
  make guarantees about other browsers." Months, not a `max-age`. Getting listed in the
  first place isn't automatic from sending the header either; it requires a submission to
  the same site.

`stsSeconds` and `stsIncludeSubdomains`, by contrast, are revocable — but only
actively, never by doing nothing:

1. **Silence does not revoke.** Deleting this middleware from the router leaves the
   cached policy in force on every browser that already saw it, for whatever's left of
   `stsSeconds`.
2. **Revoking is something you serve, not something you stop serving.** Set
   `stsSeconds: 0` (a `Strict-Transport-Security: max-age=0` response) and keep serving
   it. Per [RFC 6797 §6.1.1](https://www.rfc-editor.org/rfc/rfc6797#section-6.1.1), a
   user agent that receives `max-age=0` from a Known HSTS Host ceases to regard it as
   one at all, `includeSubDomains` included.
3. **It only reaches browsers that come back.** One that doesn't revisit the host
   before the original `max-age` would have lapsed anyway stays under the old policy
   until it does reconnect. Revocation is prompt for active users and slow for everyone
   else, so prove out a short `stsSeconds` (hours or days) before adopting a year.
4. **The parent domain that asserted `includeSubDomains` is where the undo happens.**
   Serving `max-age=0` from the domain that set the directive clears the whole entry,
   subdomains included — so a subdomain that can't yet serve HTTPS, and therefore can't
   send its own revoking header, is still recoverable from the domain where the mistake
   was made.

So turn `stsIncludeSubdomains` on only once every current and near-future subdomain is
actually served over HTTPS.

After attaching it, check that the header arrives: `curl -sI https://<domain> | grep -i
strict-transport-security`.

## Rate-limit middleware

```yaml
http:
  middlewares:
    rate-limit:
      rateLimit:
        average: 100
        burst: 50
```

`average` is requests/second sustained per source; `burst` is the short spike allowed
above it. The guide gives no recommended values beyond this example — tune both to the
actual traffic pattern before relying on them.

A domain can carry both: add `secure-headers@file` and `rate-limit@file` to its list.

## Routes written by hand

Two kinds of route get no HTTPS redirect from Dokploy, so add one yourself:

- **Traefik labels written by hand in a compose file.** Give the service a second router on
  the `websecure` entrypoint with a cert resolver, and put `redirect-to-https@file`, which
  Dokploy already defines, in the `middlewares` label of the `web` router. The panel's
  **Preview Compose** button, on a service with an HTTPS domain added in the panel, shows the
  exact labels to copy. The routing labels themselves are in `deploying-apps-to-dokploy`.
- **A domain with a custom entrypoint.** Dokploy creates one router, on that entrypoint only.

## Traefik dashboard

It is off by default. **Enable Dashboard**, in the **Traefik** menu of the server's header,
publishes it on port 8080 with no login, and the control is confirming that it is off. If
someone needs it for a debugging session, close port 8080 at the provider's firewall first,
since UFW alone does not stop a port that Docker publishes, and disable it afterwards.

## Isolating services from each other

By default every service on a server joins `dokploy-network`, where any of them can reach any
other by name. From v0.30.0, custom networks close that:

1. **Infrastructure → the server → Networks → Add network**. Use the `overlay` driver:
   Applications and databases run as Swarm services.
2. On each service that should share it, **General → Networking → Networks**: select it and
   save. For Compose, this is per service of the file.
3. On a service that has no domain, such as a database, also turn on **Detach from
   dokploy-network**. **Leave it off for anything with a domain**: Traefik reaches services
   through that network, so detaching one takes its domains offline.
4. Redeploy each service. Nothing changes until then.

**Isolated Deployments**, which the guide's checklist still names, is the older way for Compose,
deprecated in v0.30.0. Its card now appears only on services that already have it on. It gives
the stack a network named after its `appName` and connects Traefik to it. Such a stack is
isolated and counts as meeting the control; move it to **Networks** when it is next changed.

One caveat applies to those stacks on a **custom installation** that runs Traefik as a Swarm
service instead of the standalone container: after a system restart, services can lose their
network connection to Traefik and need a manual redeploy.
