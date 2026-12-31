# System Administration

Contents:
- [Diagnostics and logs](#diagnostics-and-logs)
- [SMART monitoring](#smart-monitoring)
- [UDMA CRC errors](#udma-crc-errors)
- [Unclean shutdowns and timeouts](#unclean-shutdowns-and-timeouts)
- [Notifications](#notifications)
- [Stability](#stability)
- [Command line](#command-line)
- [Unraid API](#unraid-api)
- [Wake-on-LAN](#wake-on-lan)
- [Docs links](#docs-links)

## Diagnostics and logs

***Tools → Diagnostics*** produces an anonymised ZIP: system configuration, kernel and service logs, hardware details, and general Docker/VM configuration (no per-container detail). Attach the single ZIP to forum posts, not the extracted files. Without the WebGUI, run `diagnostics` over SSH or console — it writes to `/boot/logs`.

Capture diagnostics with the array started in normal mode where possible, and always **before rebooting**, because `/var/log` is a RAM disk.

Mover logging adds file paths and names to the syslog, which then reach diagnostics — enable it only while troubleshooting Mover itself.

**Persistent logging** (***Settings → Syslog Server***):

| Method | Pros | Cons | Good for |
|---|---|---|---|
| Mirror syslog to boot drive | Captures boot events and pre-crash entries | Heavy writes wear the boot device | Days, not weeks |
| Remote syslog server | Logs on another machine | Needs an always-on server | Long-term |
| Local syslog server | Logs on the array or a pool, no boot-device wear | Less accessible after a crash | Continuous logging |

Unraid already copies the syslog to the boot device on every graceful shutdown ("Copy syslog to boot drive on shutdown", on by default and safe). Both methods produce `/boot/logs/syslog-previous` after the next boot, readable at ***Tools → Syslog → syslog-previous*** and included anonymised in diagnostics. For the local syslog server, also set **Remote syslog server** to the server's own IP (loopback) or nothing is written to the chosen share. Local and remote syslog files are **not** anonymised — review before posting them.

## SMART monitoring

Available for SATA drives, not SAS. Unraid watches key attributes and shows an orange icon on the Dashboard when one changes; clicking it lets you acknowledge, after which you are only alerted again if it worsens. Acknowledging does not fix anything.

| ID | Attribute | Action |
|---|---|---|
| 5 | Reallocated sectors | Above 0 means the drive is degrading. Growing → back up and replace |
| 187 | Reported uncorrected errors | Above 0 is serious — replace |
| 188 | Command timeout | Occasional is normal; frequent means cables or power |
| 197 | Current/pending sectors | Above 0 means unreadable areas. Not returning to 0 within days → replace |
| 198 | Uncorrectable sectors | Above 0 means data already lost — replace immediately |
| 199 | UDMA CRC errors | Cabling. Reseat SATA cables; fine if it stops climbing |

Commands: `smartctl -a /dev/sdX` (add `-d ata` or `-d nvme` if it errors), `smartctl -t short /dev/sdX`, `smartctl -t long /dev/sdX`, `smartctl -a /dev/sdX > /boot/smart_report.txt`.

## UDMA CRC errors

Attribute 199 counts failed integrity checks on the link between drive and controller — a communication problem, not usually a failing drive. Unraid retries; a successful retry costs only speed, a failed one is treated as a read error, and parity rewrites the sector if it can. If that fails the drive is disabled.

Causes, in likelihood order: loose or poorly seated SATA cables; faulty or cheap cables; power delivery problems (splitters, overloaded PSU); an unseated controller card; cable management issues (over-tight ties — use Velcro; power cables run alongside SATA data cables — cross them at 90° if they must touch; forced 90° bends in SATA cables); and rarely the drive itself.

The count is cumulative and never resets, so judge by **rate of increase**. A handful over months is unremarkable; daily or weekly increments need attention. CRC errors appearing alongside pending sectors (197) is the dangerous combination — back up immediately, run an extended SMART test, and prepare to replace.

## Unclean shutdowns and timeouts

An unclean shutdown triggers an automatic parity check at the next boot, in the mode set at ***Settings → Scheduler → Parity Check*** (non-correcting by default). Unraid tries to save diagnostics to `/log/diagnostics.zip` on the boot device.

Causes: power loss; a boot device that went read-only or missing, so the shutdown status could not be written; and open terminal or SSH sessions that Unraid waits on until the timer expires (the Dynamix Stop Shell plugin closes them automatically — but be careful with running writes).

**UPS:** connect via USB and enable ***Settings → UPS Settings***. Unraid supports apcupsd-compatible units (APC and CyberPower generally work); the NUT plugin covers others. Set the battery runtime or charge thresholds so shutdown starts with enough time to stop the array, and test by simulating an outage.

**Timeouts:**

| Setting | Default | Increase to | Location |
|---|---|---|---|
| VM shutdown | 60s | 300s if not hibernating and VMs crash | ***Settings → VM Manager → VM Shutdown*** (advanced) |
| Docker container stop | 10s | 30s if containers crash on stop | ***Settings → Docker*** (advanced) |
| General shutdown | 90s | 180s, or 300s+ with VMs | ***Settings → Disk Settings → Shutdown time-out*** |

Shutdown order: VMs in three stages, each able to consume the full VM timeout (resume paused → hibernate → shut down remaining), so VM time is timeout × 3; then Docker containers in parallel; then LXC and plugins; then array unmount and sync, 15–30 seconds.

General timeout > (VM timeout × 3) + Docker timeout + other services + 15–30s.

The real fix is **hibernation**: set VMs to Hibernate rather than Shutdown, which requires the QEMU Guest Agent in the guest (from the virtio-win ISO on Windows, `qemu-guest-agent` package on Linux, enabled via systemd). Hibernation is near-instant, preserves state, and sidesteps Windows update and unsaved-document dialogs entirely. Without it there is no genuinely safe Windows timeout: such a dialog can hold a shutdown open indefinitely, and when the timeout expires Unraid force-kills the VM, risking guest corruption. Appliance VMs that cannot install the agent need longer timeouts instead. Verify by stopping a VM with applications open and confirming they are still open on restart.

Whatever you set, the timeout must fit inside the UPS runtime for power-loss shutdowns.

## Notifications

***Settings → User Preferences → Notification Settings***. Configure display style and position, which events notify (system, OS updates, plugin updates, Docker updates, language updates, array status) with per-type frequency, and delivery per severity (Notices, Warnings, Alerts) via Browser, Email, or Agents.

**SMTP:** presets for Gmail and Outlook, or custom. Ports: 465 SSL/TLS, 587 STARTTLS, 25 unencrypted. Gmail requires an app password with 2-Step Verification enabled — generate one in Google Account → Security → App passwords and use it instead of the account password; Gmail defaults are `smtp.gmail.com`, port 465, SSL/TLS yes, STARTTLS no, auth Login. Use the **TEST** button.

**Agents:** Bark, Boxcar, Discord, Gotify, ntfy.sh, Prowl, Pushbits, Pushbullet, Pushover, Pushplus, ServerChan, Slack, Telegram. Set Agent function to Enabled, supply the webhook URL or token, and map title to Subject and message to Description. Every notification goes to every enabled agent.

Enable notifications early — most Unraid data-loss stories start with an unnoticed warning.

## Stability

**RAM** is the most common cause of unexplained crashes, corruption, and failed parity checks. Memtest86+ is on the boot menu and works in both legacy and UEFI mode; run it 2–4 hours minimum, reseat and test sticks individually if it errors. XMP and AMD AMP profiles are overclocks: for a server, run at SPD speeds. Buy RAM from the motherboard's QVL, not the RAM vendor's.

**Power:** the 12 V rail must handle simultaneous spin-up of every drive, not staggered. Avoid splitters. Check cords and circuit loading.

**Thermals:** keep ambient at 18–24 °C, ventilate, clean dust, monitor temperatures.

**Plugins:** prefer containers; use Safe Mode to isolate; remove unused plugins; check compatibility before OS upgrades.

**Firmware:** keep motherboard and controller firmware current, back up configuration first.

## Command line

Open the web terminal from the top-right `>_` menu (a root shell), or connect over SSH. Find each disk's `sdX` or `nvmeX` identifier on the **Main** tab.

Storage: `lsblk`, `df -h`, `fdisk -l /dev/sdX`, `blkid /dev/sdX1` (verify the boot volume label is `UNRAID`), `blockdev --getsz /dev/sdX` (512-byte sectors, for confirming a replacement is large enough), `hdparm -I /dev/sdX`, `ls -l /dev/disk/by-id/ | grep -v part`.

Monitoring: `top` (or `htop`), `free -h`, `ps aux --sort=-%mem | head -20`, `ps aux --sort=-%cpu | head -20`.

Network: `ss -tuln` (listening ports), `ss -tup` (established with processes), `ip -c addr show`, `ip route show`, `ping -c 4 google.com`, `ethtool eth0` (link speed), `ethtool -i eth0` (driver), `ethtool -S eth0` (statistics).

System: `tail -f /var/log/syslog`, `tail -n 50 /var/log/syslog`, `powerdown` (the correct way to shut down — it stops the array properly), `diagnostics`, `use_ssl no|yes`.

CPU features: `lscpu`, and `grep -E 'lm|vmx|svm' /proc/cpuinfo` (`lm` 64-bit, `vmx` Intel VT-x, `svm` AMD-V).

**Scripts on the boot device:** files there cannot hold the execute bit. Invoke a script through its interpreter (prefix the path with `bash`), or copy it to `/usr/local/bin` from `config/go` and set the bit there.

**Transferring from an external SMB share:** `mkdir /work`, then `mount -t cifs //workstation/share /work -o username=youruser,iocharset=utf8` (password prompted interactively) or with `credentials=/root/.cifscredentials` (`chmod 600`) for scripts. Never put a password in the command line — it lands in shell history and process listings. `iocharset=utf8` preserves international filenames. Copy with `cp -r` or `rsync -av --progress`, then `umount /work` and `rmdir /work`. Midnight Commander (`mc`) is built in and gives a two-pane interface over the same mounts. Krusader, Double Commander, and CloudCommander are container alternatives.

Files copied as root may end up with restrictive permissions — fix with ***Tools → New Permissions***, or Docker Safe New Perms for shares involving containers.

## Unraid API

A GraphQL API, built into the OS from 7.2 and available via the Unraid Connect plugin before that. Configure at ***Settings → Management Access → API***. Authentication by API key, session cookie, or SSO/OIDC. You do not need to sign in to Unraid Connect to use the API locally.

`unraid-api` commands: `start`/`stop`/`restart` (with `--log-level trace|debug|info|warn|error|fatal`, or the `LOG_LEVEL` env var), `logs [-l lines]`, `config`, `switch-env -e production|staging`, `developer --sandbox true|false` (Apollo GraphQL sandbox at `/graphql`), `apikey --create --name <n> -r <roles> -p <permissions>`, and `sso add-user` / `sso remove-user`. Keys and OIDC providers can also be managed at ***Settings → Management Access → API Keys*** and **→ OIDC**.

`unraid-api restart` is the standard fix for Unraid Connect connection errors.

## Wake-on-LAN

Requirements: a NIC supporting WoL; WoL enabled in BIOS (look for "Wake on LAN", "PME event wake-up", "Power on by PCI/PCIe devices", and set "ErP ready" to *disabled*); mains power connected; a wired Ethernet connection — Wi-Fi WoL is not supported.

Use the **Dynamix S3 Sleep** plugin (***Settings → Sleep Settings***) for scheduling sleep, wake, and idle behaviour. Manually: find the interface and MAC with `ifconfig`, enable with `ethtool -s eth0 wol g`, sleep with `echo -n mem > /sys/power/state`. Manual settings do not persist — add `/usr/sbin/ethtool -s eth0 wol g` to `/boot/config/go`.

Not all hardware handles S3 sleep or WoL reliably; test before depending on it.

## Docs links

- https://docs.unraid.net/unraid-os/troubleshooting/diagnostics/capture-diagnostics-and-logs/
- https://docs.unraid.net/unraid-os/troubleshooting/common-issues/unclean-shutdowns/
- https://docs.unraid.net/unraid-os/system-administration/advanced-tools/command-line-interface/
- https://docs.unraid.net/API/
