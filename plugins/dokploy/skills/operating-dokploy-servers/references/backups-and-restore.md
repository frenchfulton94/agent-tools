# Backups and restore

Verified: from docs.dokploy.com and the v0.32.2 source, retrieved 2026-12-31, not observed against a running instance.

Contents:
- [Which backup covers what](#which-backup-covers-what)
- [Panel backups](#panel-backups)
- [Keys to save outside Dokploy](#keys-to-save-outside-dokploy)
- [Restoring a panel backup](#restoring-a-panel-backup)
- [Moving to a different host](#moving-to-a-different-host)
- [Moving one project](#moving-one-project)
- [Per-database backups](#per-database-backups)
- [Restoring a database](#restoring-a-database)
- [Volume backups](#volume-backups)
- [S3 destinations](#s3-destinations)
- [Encrypted destinations](#encrypted-destinations)
- [Test the restore, not just the backup](#test-the-restore-not-just-the-backup)

## Which backup covers what

| | Panel backups | Per-database backups | Volume backups |
|---|---|---|---|
| Backs up | The Dokploy installation itself | One database's contents | One Docker named volume |
| Configured at | Settings → Instance → Web Server → Backups | The database's **Backups** tab | The service's **General → Volume backups** |
| Contains | `dokploy-postgres` (Dokploy's own metadata DB) + `/etc/dokploy`, zipped | A `pg_dump`/`mysqldump`/etc. export | The volume's files |
| Restoring it | Replaces the whole installation | Overwrites one named database | Creates one volume |

A panel backup holds no application database and no named volume, so a server is covered only
when all three are in place where they apply.

## Panel backups

Prerequisite: an S3 destination under **Settings → Integrations → S3 Destinations**.

**Settings → Instance → Web Server → Backups → Add backup**: choose the destination and a cron
schedule, and optionally a prefix, a file name, and **Keep latest** (empty keeps every backup).
On each run, Dokploy dumps the `dokploy-postgres` database, copies `/etc/dokploy`, compresses
both into one `.zip`, and uploads it. An encrypted destination stores it as `.zip.bin`.

**Include encryption key** (v0.29.12 and later) is on by default. Dokploy encrypts
environment variables, SSH private keys, and similar values in its database, and without this
option a restore onto a new host cannot read them. With it, anyone who has the backup file
can. Keep it on, and send the backup to an encrypted destination.

## Keys to save outside Dokploy

Save these in a password manager when backups are first set up. Neither can be recovered from
the backup that needs it:

1. **The encryption key of the S3 destination**, if it has one. It is stored in the Dokploy
   database, which is inside the encrypted backup.
2. **The auth secret.** It encrypts everyone's 2FA, and **Include encryption key** does not
   carry it. Read it on the current host, as root, and do not leave it in a log:

   ```bash
   DOKPLOY_CONTAINER=$(docker ps --filter "label=com.docker.swarm.service.name=dokploy" --format "{{.ID}}" | head -n1)
   docker exec "$DOKPLOY_CONTAINER" sh -c 'if [ -n "$BETTER_AUTH_SECRET" ]; then printf %s "$BETTER_AUTH_SECRET"; else cat "$BETTER_AUTH_SECRET_FILE"; fi'
   ```

## Restoring a panel backup

**Settings → Instance → Web Server → Backups → Restore**: choose the destination, pick the
backup file, review the summary, and confirm. This is destructive, not additive:

- Clears the existing `/etc/dokploy` and replaces it with the backup's contents.
- Disconnects current database users and drops the existing `dokploy-postgres` database.
- Restores the database from the backup.

From v0.31.13, Dokploy checks that the archive is a valid backup before it clears anything. An
older version clears `/etc/dokploy` first, so a bad file leaves nothing behind it: take a fresh
backup beforehand.

A re-login may be needed afterward, and restarting Traefik may be needed to get every
service properly configured again.

## Moving to a different host

Install Dokploy on the new host, at the same version or newer. If the destination is encrypted,
create it there with the same bucket and the key you saved. Then restore, and do these
follow-ups. None of them is automatic:

1. **Server IP** — **Infrastructure → Dokploy Server → Server → Update Server IP**.
2. **Git provider configuration** — reconfigure any provider that was set up using the
   old IP address. (Providers set up with a domain name instead of an IP need nothing here.)
3. **DNS records** — point them at the new IP.
4. **Generated domains** — recreate them. They are `sslip.io` hosts from v0.29.3 on and
   `traefik.me` hosts before that, and both have the old server's IP in their name.
5. **2FA** — the new host has its own auth secret, so existing codes stop working. With the
   old secret saved, the script that Dokploy ships for rotating the secret should re-encrypt
   the 2FA records. The docs describe it for a rotation, not for a restore:

   ```bash
   # DOKPLOY_CONTAINER as above; NEW_SECRET is the new host's secret, read with the command above
   docker exec -e OLD_SECRET="$OLD_SECRET" -e NEW_SECRET="$NEW_SECRET" "$DOKPLOY_CONTAINER" \
     sh -c "cd /app && pnpm run migrate-auth-secret"
   ```

   Without the old secret, turn off the owner's 2FA; see "Nobody can sign in" in
   `troubleshooting.md`.
6. **The restored encryption key** — copy `/etc/dokploy/encryption.key` somewhere safe. It is
   what lets the new host read values the old one encrypted, and backups that the new host
   takes leave it out. Saving a value again in the panel re-encrypts it with the new host's
   key.

Skipping 1 to 4 leaves something pointed at a server that no longer exists: a build that can't
reach its git provider, or a domain that resolves to the wrong IP.

Application databases and volumes are not in the panel backup. Restore them separately from
their own backups.

## Moving one project

To copy one project's configuration to another instance, or to Dokploy Cloud, use **Export
project** and **Import project** on the **Projects** page (v0.31.2 and later, owners and
admins). The `.dokploy` file holds service settings, environment variables, credentials,
domains, and mounts, encrypted with a passphrase of at least 12 characters. It cannot be
imported without that passphrase.

It holds **no data**: volumes and databases have to be moved with their own backups. It also
leaves out git providers, registries, SSH keys, S3 destinations, and custom networks, which
have to be reconnected. The import makes a new project, leaves its domains
disabled, and deploys nothing, so review it first. A named volume that already exists on the target under the same name is shared, not
copied.

To move a service between servers of the *same* instance, use the transfer in
`remote-servers-and-cluster.md`.

## Per-database backups

Available for Postgres, MySQL, MariaDB, MongoDB, and libSQL. **Redis has none**; back up its
volume instead.

On the database's **Backups** tab, **Add backup** takes a destination, the database name, a
cron schedule, an optional prefix and file name, **Keep latest**, and an enabled toggle (on by
default). **Run now** (the play icon) runs one immediately; check the bucket for the result.
**Backup Files** lists and downloads what is there.

For a database inside a Compose service, use the Compose service's own **Backups** tab, which
also asks for the database type, the service, and its credentials.

Default commands, by engine:

| Engine | Command |
|---|---|
| Postgres | `pg_dump -Fc --no-acl --no-owner -h localhost -U "$DB_USER" --no-password "$DB_NAME" \| gzip` |
| MySQL | `mysqldump --default-character-set=utf8mb4 -u root --password="$DB_PASS" --single-transaction --no-tablespaces --quick --routines --events "$DB_NAME" \| gzip` |
| MariaDB | `mariadb-dump --user="$DB_USER" --password="$DB_PASS" --single-transaction --quick --databases "$DB_NAME" \| gzip` |
| MongoDB | `mongodump -d "$DB_NAME" -u "$DB_USER" -p "$DB_PASS" --archive --authenticationDatabase admin --gzip` |
| libSQL | `tar cf - -C /var/lib/sqld "$DB_NAME" \| gzip` |

MySQL dumps from before v0.31.5 have no stored routines or events in them.

## Restoring a database

On the same tab, **Restore**: pick the destination, the backup file (it autocompletes,
including nested folders), and the target database name.

**A restore writes into the existing database and replaces its data.** Take a fresh backup
first if the current data may be needed, and get the user's go-ahead. What is lost depends on
the engine:

- **Postgres**: every table, view, and function in the backup is dropped and recreated.
- **MySQL and MariaDB**: every table in the backup is dropped and recreated.
- **MongoDB**: every collection in the backup is dropped and restored.
- **libSQL**: the files in the backup overwrite the current ones.

Objects that are not in the backup stay, so the result can be a mix of old and new.

A backup that Dokploy made restores with the matching command. Other formats are not
guaranteed to work.

## Volume backups

For a service that doesn't fit a database backup — SQLite storage, or no database at all
— back up the Docker **named volume** directly. Bind mounts (`../files/...`) cannot be
backed up this way; migrate to a named volume first. They cover Applications and Compose
services.

An Application's volume comes from **General → Volumes → Add volume**, with the **Volume**
type; a Compose service's from a named volume in its compose file. Then, in **General → Volume
backups → Add backup**, set a name, the service (Compose only), the volume, a cron schedule, a
destination, and optionally how many to keep.

**Turn on "Stop service during backup"**, the safer choice. It stops the service for the backup
and starts it again after, so plan for that downtime. With it off, a write in progress can
leave a corrupt copy.

Restoring: **Restore**, then the destination, the backup file, and the target **Volume name**.

**If a volume of that name exists and no container uses it, the restore deletes it without
asking, then creates it again from the backup.** The docs say that it fails, but the code does
this. So back up the current volume first if its data may be needed, and get the user's
go-ahead. If any container uses the volume, even a stopped one, the restore does fail: stop
the service and remove its containers first.

For a Compose service, the volume name follows `{appName}_{volumeName}` (for example, app
`n8n-n8n-kqlble` with volume `n8n_data` restores to `n8n-n8n-kqlble_n8n_data`) — check the
Compose file and the app's name in Dokploy to get this right before restoring.

## S3 destinations

All three backup features draw from **Settings → Integrations → S3 Destinations**. Each
destination needs a provider type, an access key ID, a secret access key, a bucket, a region,
and an endpoint. Extra rclone flags go under **Advanced**.

| Provider | Credentials and endpoint |
|---|---|
| AWS S3 | An IAM policy scoped to the one bucket: `s3:ListBucket` on the bucket, and `s3:GetObject`, `s3:PutObject`, `s3:DeleteObject` on `bucket/*`. The endpoint is optional |
| Backblaze B2 | An Application Key with Read & Write; endpoint from the Bucket Card, e.g. `https://s3.us-west-002.backblazeb2.com` |
| Google Cloud Storage | A service account with the `Storage Admin` role, HMAC keys from Interoperability; endpoint `https://storage.googleapis.com` |
| Cloudflare R2 | A User API Token with Object Read & Write; endpoint is the account-specific `*.r2.cloudflarestorage.com` URL |

**An AWS instance role instead of keys** (v0.31.13 and later, self-hosted): the organization
owner leaves both keys empty. Every server that runs the backup needs the role. For the
Dokploy server, the instance owner also turns on **Use this server's IAM role** at the top of
the page. On EC2, set the IMDSv2 hop limit to 2 or more so that the container can reach the
role.

Every destination form has a **Test** button that confirms the connection before
anything is scheduled against it.

## Encrypted destinations

From v0.31.8, **Encrypt backups** on a destination encrypts every backup sent to it (database,
Compose, volume, and panel) with rclone crypt before upload. Click **Generate**, or paste a
key of at least 16 characters.

**Save the key outside Dokploy at once. Without it, those backups cannot be restored.** It
cannot be changed later; a different key needs a new destination.

Only new backups are encrypted. Encrypted files end in `.bin`, and a restore from Dokploy
decrypts them automatically. File names stay readable in the bucket. To decrypt a downloaded
file by hand, run this in its folder, with `<FILE>` as the name *without* `.bin`:

```bash
rclone copyto --crypt-remote=. --crypt-password="$(rclone obscure '<KEY>')" \
  --crypt-filename-encryption=off ':crypt:<FILE>' './<FILE>'
```

## Test the restore, not just the backup

The Production Hardening Guide states this plainly: "A backup you haven't restored isn't
a backup" — and recommends a periodic restore drill as the evidence that actually matters,
not the backup schedule itself. This applies to all three backup types above, and a drill of an
encrypted backup should use the key you saved, not the one in the panel. The rest of that
guide's 25-control checklist is in `hardening-dokploy`.
