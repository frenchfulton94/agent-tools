# API recipes

Verified: from docs.dokploy.com and its OpenAPI specification, retrieved 2026-12-31 (v0.32.2), not observed against a running instance.

Contents:
- [Base URL and authentication](#base-url-and-authentication)
- [Who can reach the API](#who-can-reach-the-api)
- [Key permissions](#key-permissions)
- [The documented CI recipe](#the-documented-ci-recipe)
- [GitHub Actions](#github-actions)
- [Preview deployments from CI](#preview-deployments-from-ci)
- [Units the API expects](#units-the-api-expects)
- [Response shape](#response-shape)
- [Pagination](#pagination)
- [Sandboxes](#sandboxes)

## Base URL and authentication

The default OpenAPI base URL is `http://localhost:3000/api`; replace the host with the
instance's own IP or domain. Every request carries the key as an `x-api-key` header:

```bash
curl -X 'GET' \
  'https://your-domain/api/project.all' \
  -H 'accept: application/json' \
  -H 'x-api-key: <token>'
```

Queries are `GET` with their input in the query string, and everything that changes something
is `POST` with a JSON body. This is the same key the CLI uses — one credential, two
interfaces.

## Who can reach the API

By default, only an Owner or Admin can create a key or open the Swagger UI at
`<host>:3000/swagger`. A Member can do neither until an Owner or Admin grants the
**API & CLI** permission.

## Key permissions

From v0.32.0, **Permissions** on a new key limits what it can do. A key only narrows its
owner's access, and never adds to it:

| Type | Allows |
|---|---|
| **Full access** | Everything the owner can do in the organization. Keys made before v0.32.0 have this, and so does one created through the API without an `access` value, or with the CLI, which has no option for it |
| **Read-only** | Viewing services, deployments, and logs, with secrets redacted |
| **Choose permissions** | What a Member can do on services, plus the capabilities ticked |
| **Use a role** (Enterprise) | The permissions of one custom role, following later edits to it |

**Limit to specific projects** narrows every type except full access. A service added to one
of those projects later is not included, except when the key itself created it. Restricted
keys cannot create other keys, manage users, or open the terminal and live-log WebSockets.

A key acts on one organization, so script two organizations with two keys. Issue a separate
key per integration (CI, webhook, script), so one can be revoked without breaking the others, and replace a key at once when its owner
leaves or it may have been exposed.
The rest of Dokploy's hardening guidance is in `hardening-dokploy`.

## The documented CI recipe

Deploying from a pipeline is two calls: find the id, then act on it.

```bash
curl -X 'GET' \
  'https://your-domain/api/project.all' \
  -H 'accept: application/json' \
  -H 'x-api-key: <token>'
```

Applications are nested under each project's `environments[].applications[]`, not directly on
the project. Read the target's `applicationId` there, or look one up by name with
`GET /api/application.search?name=<name>`. Then:

```bash
curl -X 'POST' \
  'https://your-domain/api/application.deploy' \
  -H 'accept: application/json' \
  -H 'Content-Type: application/json' \
  -H 'x-api-key: <token>' \
  -d '{
  "applicationId": "string"
}'
```

An id does not change between deployments, so store it as a pipeline variable and skip the
lookup. The same two-step shape (find the id, then call the action) applies to any other
resource: use `dokploy <resource> --help` or Swagger to find the right id field name and the
right action for that resource, per `references/cli-command-map.md`.

**A success response means the deployment was queued, not that it worked.** To fail a pipeline
on a failed build, poll `GET /api/deployment.all?applicationId=<id>` until the newest entry's
`status` leaves `running`. It ends as `done`, `error`, or `cancelled`. A deployment still
waiting behind another one has no entry yet, so note the newest `deploymentId` before
triggering, and wait for a different one.

## GitHub Actions

For a registry with no webhook support, or a pipeline that must control when the deploy
happens, call `application.deploy` after the build-and-push step:

```yaml
      - name: Trigger Dokploy deployment
        run: |
          curl --fail-with-body -sS -X POST \
            "$DOKPLOY_URL/api/application.deploy" \
            -H 'Content-Type: application/json' \
            -H "x-api-key: $DOKPLOY_API_KEY" \
            -d '{"applicationId": "<application-id>"}'
        env:
          DOKPLOY_URL: ${{ vars.DOKPLOY_URL }}
          DOKPLOY_API_KEY: ${{ secrets.DOKPLOY_API_KEY }}
```

**Do not copy the workflow on Dokploy's Going Production page.** Its deploy step puts `uses:`
and `run:` in one step, which GitHub Actions rejects, and the action it names,
`dokploy/dokploy-action`, has no public repository.

The docs also link the *Dokploy Deployment* action on the GitHub Marketplace. It is
`benbristow/dokploy-deploy-action`, a third-party project that receives your API key, so pin
it to a commit. Its inputs are `dokploy_url`, `api_token`, `application_id`, and an optional
`service_type` of `application` or `compose`.

## Preview deployments from CI

From v0.32.0, `previewDeployment.create` deploys a preview of any branch, or of any image tag
for an application whose source is a Docker image. The CLI has no command for it.

```bash
curl --fail-with-body -sS -X POST "$DOKPLOY_URL/api/previewDeployment.create" \
  -H "x-api-key: $DOKPLOY_API_KEY" -H 'content-type: application/json' \
  -d '{"applicationId": "<id>", "branch": "feature/login"}'
```

Send `tag` instead of `branch` for an image. The response is
`{"previewDeploymentId": "…", "url": "…"}`, and calling it again for the same branch updates
that preview. **These previews are never removed automatically**, and they count toward the
application's cap, so add a job that calls `previewDeployment.delete` with the
`previewDeploymentId` when the branch merges or closes.

What a preview shares with production, and its other settings, are in
`deploying-apps-to-dokploy`.

## Units the API expects

The panel converts units and the API does not, so a value copied from the panel is wrong here:

- `memoryLimit` and `memoryReservation` are bytes, sent as strings: `"1073741824"` is 1 GB.
- `cpuLimit` and `cpuReservation` are nanoCPUs, sent as strings: `"500000000"` is half a core.
- Durations in `healthCheckSwarm`, `updateConfigSwarm`, and the other `*Swarm` objects are
  nanoseconds: `30000000000` is 30 seconds.

Read the object with `application.one` before sending a `*Swarm` value, because the new one
replaces it whole.

## Response shape

The OpenAPI specification gives every endpoint an empty response schema, so neither Swagger
nor the SDK's types say what comes back. The docs show one response, for `project.all`: an
array of projects, each with an `environments` array, each of those with `applications`,
`compose`, and one array per database engine.

Read the shape off a real response from the instance being scripted (`--json` on the CLI), and
write the script against that. Where a response has not been seen, say so rather than
asserting field names from memory or from this file.

## Pagination

`project.all` returns every project in one array. The `search` endpoints page with `limit` (20
by default, 100 at most) and `offset`, so a `search` that returns exactly 20 results has
probably been cut off. For any other listing, check Swagger for the same two parameters.

## Sandboxes

`/api/sandbox.*` (v0.31.4 or newer) runs untrusted or AI-generated code in a short-lived
container on a Dokploy server. The CLI has no command for it. The sequence is
`sandbox.create` (a `template` such as `python`, or an `image`), then `sandbox.exec` with the
returned `sandboxId` and a `cmd`, then `sandbox.remove`.

- **Files are lost when a sandbox stops**: after 5 idle minutes by default, and always after
  24 hours. Read results out with `sandbox.readFile` first. A process still running inside
  does not count as activity.
- It has no network access unless created with internet access, and no domain, ports, or
  persistent volumes. Host a service as an application instead.
- **The default runtime shares the server's kernel.** For code from people you do not trust,
  use gVisor (`"runtime": "runsc"`, installed on the server first) on a server that hosts no
  applications.
- Anyone allowed to create a sandbox fully controls what runs in it, so give that permission
  only to people trusted with the server.
