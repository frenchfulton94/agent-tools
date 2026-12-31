# Monitoring, logs, and notifications

Verified: from docs.dokploy.com and the v0.32.2 source, retrieved 2026-12-31, not observed against a running instance.

Contents:
- [Monitoring agent](#monitoring-agent)
- [Shipping logs and metrics off the host](#shipping-logs-and-metrics-off-the-host)
- [Notifications](#notifications)
- [Logs or metrics are missing](#logs-or-metrics-are-missing)

## Monitoring agent

The agent runs as the Swarm service `dokploy-agent` on each server and sends CPU, memory,
disk, network, and container usage to the panel every 60 seconds. It feeds the server's own
**Monitoring** tab and the **Monitoring** tab of each application, Compose service, and
database.

It arrived in v0.31.13. Before that, the server metrics page was Cloud-only, so check the
installed version before telling a self-hosted user where to look.

To set it up: **Infrastructure → the server → Monitoring → Deploy agent**, on the Dokploy
server and on each remote deploy server. Build servers have none. No inbound port is needed:
from v0.32.0, a remote agent reports back through Dokploy's own SSH connection.

Metrics are kept for 30 days, which the panel cannot change. **Monitoring settings** holds
only the agent's token; saving a new one invalidates the old one and redeploys the agent.

## Shipping logs and metrics off the host

**Settings → Integrations → Logs & Metrics** (v0.31.0 and later) runs a Vector agent
(`dokploy-vector`) on each server you choose. It adds cAdvisor (`dokploy-cadvisor`) where
metrics are shipped too.

| Sends | Providers |
|---|---|
| Logs only | Grafana Loki |
| Metrics only | Prometheus remote write, New Relic, InfluxDB |
| Both | Datadog, AWS CloudWatch, Splunk HEC, Elasticsearch or OpenSearch, Better Stack |

1. **Add provider**: pick the type, choose what it **Sends**, fill in the fields, click **Test
   connection**, and save. The test leaves a real data point in some providers.
2. Under **Servers**, check the providers that each server should ship to, and click
   **Deploy**. The badge changes to **Running**. A remote server needs its SSH key configured.
3. Redeploy services that were deployed before the feature existed. Until then they carry no
   Dokploy labels, and on the Dokploy server their logs are not shipped at all.

**What it does not ship:**

- **Host logs.** It reads container output only. SSH logins, Fail2ban, and the system journal
  need their own shipper, such as syslog.
- **Unlabelled containers on the Dokploy server.** There it ships only containers that belong
  to the organization that deployed the agent. Dokploy, its Postgres, and Traefik have no such
  label, so their logs stay on the host. A remote server ships every container, Traefik
  included.

Only one organization can own the agent on the Dokploy server. Deleting a server's last
provider removes its agent. A provider edit is applied to every server that uses it at once.

Per-provider fields and permissions are in
<https://docs.dokploy.com/docs/core/logs-and-metrics>.

## Notifications

**Settings → Integrations → Notifications → Add notification**: pick a provider, fill in its
form, select the events, click **Test**, and save.

Twelve providers: Slack, Discord, Telegram, Microsoft Teams, Mattermost, Lark, Email, Resend,
Gotify, Ntfy, Pushover, and a generic Webhook. Slack takes a Webhook URL and a channel name;
Resend an API key plus From (on a verified domain) and To addresses; Pushover a user key, an
API token, and a priority.

Seven events on self-hosted: **App deployed**, **Build failed**, **Database backup**, **Dokploy
backup**, **Volume backup**, **Docker cleanup**, and **Dokploy restarted**. **Server threshold
reached** (CPU or memory) exists on Dokploy Cloud only. A self-hosted instance that needs
threshold alerts has to ship its metrics to a provider that raises them.

From v0.32.0, **Only specific projects** limits a notification to some projects. It filters
deploy, build, database backup, and volume backup events; the rest are always sent.

## Logs or metrics are missing

**Logs of an app that runs on another Swarm node.** The default **Native** mode of the
**Logs** tab only sees containers on the server Dokploy is connected to. Switch the toggle next
to the container selector to **Swarm**, which reads them from any node and also shows why a
task failed to start.

**Logs of an app on a remote server.** The server is too slow to keep up with concurrent
requests, which surfaces as SSL handshake errors, or it is low on disk space. Check
**Infrastructure → the server → Docker → Disk Usage** and **Health**.

**No metrics.** On the server's **Monitoring** tab:

- **Monitoring is not set up** — click **Deploy agent**.
- **The agent hasn't reported**, or the server shows as down — check that the server is online,
  then **Redeploy agent**.
- **The agent can't reach the panel** — for a remote server, check that Dokploy can reach it
  over SSH, then redeploy the agent.

On the server itself, `docker service ps dokploy-agent` and `docker service logs dokploy-agent`
show its state.

**Nothing arrives at the log provider.** Check that the server shows **Running** with that
provider checked, then `docker service logs dokploy-vector` on it, and
`docker service logs dokploy-cadvisor` for container metrics. cAdvisor cannot start if port
4510 is taken; logs keep shipping without it.
