# SDK, infrastructure as code, and MCP

Verified: from docs.dokploy.com, retrieved 2026-12-31, with published versions checked the same day. Not observed against a running instance.

Contents:
- [Which one to use](#which-one-to-use)
- [TypeScript SDK](#typescript-sdk)
- [Terraform and OpenTofu](#terraform-and-opentofu)
- [Pulumi](#pulumi)
- [MCP server](#mcp-server)

## Which one to use

| Need | Use |
|---|---|
| One action from a shell or pipeline | The CLI or `curl` |
| A program that makes many calls | The TypeScript SDK |
| Projects, services, and domains kept in version control and re-created on demand | Terraform or OpenTofu |
| An AI assistant that manages Dokploy | The MCP server |

All four authenticate as an API key or a signed-in user, with that user's access. **This
plugin's guard hook sees only Bash commands that name Dokploy**, so none of its checks apply
to an SDK script, a `terraform` run, or an MCP tool call.

## TypeScript SDK

```ts
import { client, applicationDeploy } from "@dokploy/sdk";

client.setConfig({
	baseUrl: "https://your-dokploy-instance.com/api",
	headers: { "x-api-key": process.env.DOKPLOY_API_KEY },
});

const { error } = await applicationDeploy({ body: { applicationId: "app-id" } });
```

- Each endpoint is one function named after its route: `application.one` is `applicationOne`.
  Queries take their input in `query`, and mutations in `body`.
- Functions return `{ data, error }` and do not throw on a failed request, so check `error`.
- Responses are typed as empty objects, because the API specification declares no response
  shapes. Validate or cast `data` yourself.
- Match the SDK version to the Dokploy version. The newest published one is 0.30.7, so call
  newer endpoints with `fetch`.

## Terraform and OpenTofu

The official provider is `dokploy/dokploy`. It needs Dokploy v0.31.8 or newer, and reads
`DOKPLOY_URL` and `DOKPLOY_API_KEY` from the environment. An owner's or admin's key is
recommended. One provider configuration manages the one organization its key belongs to.

It covers projects, environments, applications, Compose services, databases (not libSQL),
domains, ports, mounts, backups, schedules, servers, SSH keys, and registries.

- **The state file holds secrets in plain text**: variables, passwords, and keys. Use an
  encrypted remote backend, and keep state out of git.
- **Read the plan before every apply.** A database that is destroyed or replaced is removed
  with no confirmation, and its replacement starts empty. Set
  `lifecycle { prevent_destroy = true }` on databases.
- `terraform import dokploy_project.shop <projectId>` adopts something that already exists.
  Every resource except `dokploy_deployment` supports it. Import before the first apply, or
  Terraform creates a duplicate.
- Creating or changing a domain, mount, or port does not redeploy its service. A
  `dokploy_deployment` resource with those in its `triggers` does, and fails the apply when
  the deployment fails.
- Escape Dokploy's own references in HCL with a second dollar sign: `"$${{project.X}}"`.

## Pulumi

The Pulumi provider is bridged from the Terraform one and covers the same resources from
TypeScript, Python, Go, or .NET. It is in preview, and its npm package, `@dokploy/pulumi`, was
not published on 2026-12-31. Check <https://github.com/Dokploy/pulumi-dokploy> for a release
before planning around it, and use Terraform until there is one.

## MCP server

**Built in** (v0.32.0 or newer, recommended). The instance owner turns on **Enable MCP** in
the **MCP** card of their **Profile**, which needs a panel domain with HTTPS. Then:

```bash
claude mcp add --transport http dokploy https://dokploy.example.com/api/mcp
```

The client opens Dokploy in a browser to sign in and choose one organization. It acts with
that user's own permissions, cannot delete services or projects, and gets secrets redacted.
**Disconnect** in the profile revokes one app, and turning **Enable MCP** off blocks them all.

**Standalone** (`@dokploy/mcp`), for older instances, for clients without OAuth, or for
endpoints the built-in server leaves out:

```bash
claude mcp add dokploy-mcp -- npx -y @dokploy/mcp
```

Give it `DOKPLOY_URL` and `DOKPLOY_API_KEY`.

- **It can do whatever its key allows, including deleting projects.** Give it a read-only key,
  or one limited to the projects it needs.
- It loads every endpoint as a tool, several hundred of them. Set `DOKPLOY_TOOL_PRESET` to
  `minimal`, `core`, `deploy`, `databases`, or `git` to load fewer.
- It lags the server like the CLI does, so endpoints newer than 0.30.7 are missing.
