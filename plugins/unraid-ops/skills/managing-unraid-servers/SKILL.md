---
name: managing-unraid-servers
description: Administers and troubleshoots Unraid servers — storage, shares, containers, VMs, boot and licensing, remote access, performance, and disk failure recovery. Use when the user mentions Unraid, a tower or its WebGUI, a parity array, /mnt/user or /mnt/diskX paths, appdata, or Community Applications. Also use for symptoms that point at Unraid without naming it — a disk that is "unmountable", shows a red X, or is being emulated, parity sync errors, Mover not moving files, array writes stuck around 20 MB/s, a full docker.img, or a server that will not boot from its USB flash drive. Not for mdadm, TrueNAS, or Synology storage.
license: MIT
---

# Managing Unraid Servers

Unraid is a USB- or internal-boot NAS OS built around three separate storage concepts that behave very differently: a **parity array** of independent disks, one or more **pools** (real BTRFS/ZFS RAID), and a FUSE layer called **user shares** that presents both as merged folders. Most bad Unraid advice comes from treating the array as ordinary RAID or from acting on the WebGUI's most visible button. The corrections below exist because they are the mistakes that destroy data.

Scope: this covers Unraid specifically. Generic Linux storage questions (`mdadm`, LVM, a Synology or TrueNAS box) are a different system — the parity model, device paths, and repair procedures here do not transfer.

## Confirm the version before giving a procedure

Several procedures changed between releases, and most forum answers describe the older ones. Ask for the version, or check ***Tools → Registration*** / the WebGUI footer, whenever the answer would differ:

| Since | What changed |
|---|---|
| 6.12 | Array partition path is `/dev/mdXp1`; before that, `/dev/mdX` |
| 6.12 | Share storage is set by **Primary/Secondary storage + Mover action**, replacing *Use cache: Yes/No/Only/Prefer* |
| 6.12 | ZFS available for pools and for individual array disks; exclusive shares introduced |
| 7.0 | XFS repair automated in the WebGUI (**CHECK** → **FIX** → **ZERO LOG**), no options to type |
| 7.2 | Unraid API built into the OS (no plugin); RAIDZ expansion in the WebGUI; EXT4/NTFS/exFAT usable on array disks |
| 7.3 | Internal boot from SSD/NVMe/eMMC, optionally mirrored; TPM-based licensing replaces the USB GUID as the licence anchor; the WebGUI says **Boot device** where older releases said **Flash** |

When this plugin's `unraid` MCP tools are connected, read the state of the array, disks, and containers from them instead of asking the user.

## Before any operation that can lose data

These are gates, not suggestions. Each one is a documented path to permanent loss.

- **Never format an unmountable disk** unless it is brand new. Formatting erases it *and* updates parity, so the data can no longer be reconstructed. An existing disk that turned unmountable has a filesystem problem — check and repair the filesystem instead. This includes the Format prompt Unraid itself shows during a rebuild.
- **Repair the emulated disk before rebuilding.** If a disk is disabled (red X), Unraid emulates it from parity. Rebuilding copies the emulated content onto the new drive, corruption included. If the emulated disk is unmountable, the rebuilt disk will be too.
- **Repair through the Unraid device, not the raw one.** For array disks use `/dev/mdXp1` (6.12+) or `/dev/mdX` (≤6.11) with the array in **Maintenance Mode**. Running a repair tool on `/dev/sdX1` bypasses the parity layer and invalidates parity. Never target a whole disk (`/dev/sdb`), and never target a parity disk — it has no filesystem.
- **Never mix `/mnt/user/<share>` and `/mnt/diskX/<share>` in one command.** They are two views of the same files, `cp` and `rsync` cannot tell them apart, and the result is corruption or deletion. Stay entirely within one view.
- **`New Config` is not a repair tool.** It clears the array history a rebuild depends on; afterwards Unraid will not offer to rebuild the disk. Use it to change assignments, not to fix a failed drive.
- **Leave "Parity is Already Valid" unchecked** unless the assignments are certainly identical to before and nothing was written since. Checking it wrongly leaves an array that reports protection it does not have.
- **Check drive health before a rebuild.** A rebuild reads every other disk at full speed and is when second failures surface. Run a SMART extended test (`smartctl -t long /dev/sdX`) on the drives involved first.
- **Capture diagnostics before rebooting a server with a problem.** `/var/log` is a RAM disk, so the syslog is gone after a reboot unless syslog mirroring or a syslog server was configured first. ***Tools → Diagnostics*** (or the `diagnostics` command, which writes to `/boot/logs`) is the only record afterwards.
- **Confirm the target device by serial number** before any destructive command on a live server. Unraid identifies disks by serial, not by SATA port, so drives can be moved between ports and controllers freely, but `sdX` letters are reassigned across reboots. The docs attach a serial-number check to every format, rebuild, and swap.

## Corrections to carry into every answer

- **The array is not RAID.** Each data disk holds a complete, independently readable filesystem; parity disks are dedicated, not striped. So: read speed is one disk's speed, not aggregated; a data disk can never be larger than the smallest parity disk; disks of mixed sizes are fine and can be added one at a time; only the failed disk is stressed during normal operation; and `mdadm`-style RAID reasoning does not apply.
- **Pools are not covered by parity.** A pool (the default one is named `cache`) is real BTRFS or ZFS RAID living outside the array. A single-device pool has no redundancy at all, and anything on a pool is unprotected until Mover writes it to the array.
- **SSDs do not belong in the array.** Unraid does not pass TRIM/Discard to array devices; SSD support there is experimental and degrades. Put SSDs in a pool or leave them unassigned.

## Where to look

Read at most the files the question actually touches.

- `references/array-and-disks.md` — adding, replacing, upgrading, or removing array disks; parity checks, sync errors, and read checks; rebuilds and emulation; parity swap; New Config; clear vs. preclear; an array that will not start.
- `references/pools-and-filesystems.md` — cache pools, BTRFS and ZFS layout and expansion, choosing or converting a filesystem, encryption, balance and scrub, and any disk or pool showing **unmountable**.
- `references/shares-and-mover.md` — creating or changing a share; where new files land; moving files by any means, including `mv`, `cp`, and Mover; files that did not move, or landed on the wrong disk; "out of space" while disks sit empty; Time Machine; users, passwords, and a client that is refused access over SMB, NFS, or FTP.
- `references/docker-and-vms.md` — any container or VM: templates (Docker Compose is not natively supported), networks, mappings, `docker.img` problems, autostart order; VM creation, GPU and PCI passthrough, snapshots.
- `references/performance-tuning.md` — anything framed as slow, or "how do I make this faster". Start here for a speed complaint rather than tuning blind. Also holds the array write modes and drive speed tests.
- `references/remote-access-and-security.md` — Tailscale, WireGuard, Unraid Connect, SSL certificates and myunraid.net URLs, port-forwarding risk, outgoing proxies and VPN tunnels, and the hardening checklist.
- `references/boot-and-licensing.md` — a server that will not boot; USB and internal boot media, and backing them up or replacing them; first setup; licence tiers, TPM licensing, and the limit on attached devices; OS updates and downgrades; rebuilding a lost disk assignment.
- `references/system-administration.md` — diagnostics and syslog, SMART attributes, CRC errors, crashes, unclean shutdowns, UPS and shutdown timeouts, notifications, scripts and the command line, `unraid-api`, Wake-on-LAN.

## Output contract

When giving a procedure:

1. State the Unraid version the steps apply to whenever the procedure differs across releases.
2. Name the array state each step requires — stopped, started, or Maintenance Mode. Most storage steps are only valid in one state.
3. Call out the irreversible step explicitly and say what it destroys.
4. For a problem the user is currently hitting, put "capture diagnostics before rebooting" first, not last.
5. Link the relevant page on `docs.unraid.net`, and for anything ambiguous or already going wrong, point at the [Unraid forums](https://forums.unraid.net/) with diagnostics attached — that is the documented escalation path.
