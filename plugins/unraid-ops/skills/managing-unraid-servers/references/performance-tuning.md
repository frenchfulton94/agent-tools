# Performance Tuning

Contents:
- [Measure before tuning](#measure-before-tuning)
- [Expected numbers](#expected-numbers)
- [Array write performance](#array-write-performance)
- [Keeping hot data off the array](#keeping-hot-data-off-the-array)
- [Read performance](#read-performance)
- [Share settings that affect speed](#share-settings-that-affect-speed)
- [Pool and filesystem choices](#pool-and-filesystem-choices)
- [Network protocol choice](#network-protocol-choice)
- [Docker performance](#docker-performance)
- [VM performance](#vm-performance)
- [Power saving vs. speed](#power-saving-vs-speed)
- [Things that cost performance for no gain](#things-that-cost-performance-for-no-gain)
- [Docs links](#docs-links)

Unraid has no single performance settings page, and the official docs cover this across many pages rather than one. Treat the numbers below as the documented shape of the system, not a benchmark promise — hardware dominates.

## Measure before tuning

Most "Unraid is slow" reports are a parity write penalty, a share pointed at the array instead of a pool, or a 1 Gb network link — not a tunable. Establish where the ceiling is first:

- **Network link speed:** `ethtool eth0` (look at Speed), plus `ethtool -S eth0` for errors. A 1 Gb link caps at roughly 110 MB/s, so any array write above ~40 MB/s is already network-bound.
- **Raw disk reads:** `hdparm -tT /dev/sdX`, run several times. Use the physical device, not `/dev/md1` — the md device includes parity work and will read low for reasons that have nothing to do with the drive.
- **All drives at once, with position detail:** the **DiskSpeed** container from Community Applications tests every drive at multiple offsets and draws heat maps, which is how you spot bad zones and SMR drives that collapse under sustained write.
- **What is actually busy:** `top` or `htop`, `free -h`, and `ps aux --sort=-%cpu | head -20`.

Compare the result against the table below before changing settings. If every figure is typical, say that the server is working as designed, and that going faster means changing the write mode or moving the work to a pool.

## Expected numbers

| Path | Typical | Why |
|---|---|---|
| Array write, Read/Modify/Write | 20–40 MB/s | Four I/O operations per write: read data, read parity, write data, write parity |
| Array write, Reconstruct Write | 40–120 MB/s | Reads all other disks instead, writes data and parity once |
| Array write, no parity | Disk speed | No parity work at all |
| SSD pool write | 50–110 MB/s | Usually network-bound on 1 Gb |
| NVMe pool write | 250–900 MB/s | Needs 2.5 Gb+ networking to show |
| Array read | One disk's speed | Files are whole on one disk; nothing is striped |

## Array write performance

***Settings → Disk Settings → Tunable (md_write_method)***:

| Mode | Spins up | Trade-off |
|---|---|---|
| Read/Modify/Write (default) | Parity + target disk only | Lowest power draw and wear; best for small or occasional writes |
| Reconstruct Write ("Turbo Write") | Every array disk | Best for bulk transfers, rebuilds, and parity checks; requires every drive healthy and spinning |

Reconstruct Write is the single largest array write lever. It is not free: it spins every disk for every write, so it raises power draw, heat, and wear, and it is a bad default on an array with a marginal drive — the mode reads all other disks, so a weak one is now in the path of every write.

A common pattern is leaving RMW as the default and enabling Reconstruct Write temporarily for a large ingest, a rebuild, or the zeroing step when removing a disk.

## Keeping hot data off the array

The array is for capacity; pools are for speed. Most real gains come from routing work to a pool rather than tuning the array.

- Give any write-heavy share a pool as **Primary storage** with the array as Secondary, so writes land at pool speed and Mover relocates them later. See `references/shares-and-mover.md`.
- Keep `appdata`, `system` (which holds `docker.img` and `libvirt.img`), and `domains` on a pool. Containers and VMs doing metadata-heavy work on parity-protected array disks is the most common self-inflicted slowdown.
- Never leave an active VM vdisk on a share whose Mover action would push it to the array — performance collapses when Mover relocates a running VM's disk.
- **Exclusive shares** (6.12+) remove the FUSE layer entirely: with `Permit exclusive shares` enabled, a share whose primary storage is a pool with no secondary gets a direct symlink into the pool directory. This matters on fast ZFS pools and fast networks, where FUSE itself becomes the bottleneck. Cost: both share and pool minimum-free-space settings are ignored for new files.
- Schedule Mover for off-hours (***Settings → Scheduler***) so the array write penalty lands when nobody is using the server.

## Read performance

Array reads come from one disk, at that disk's speed. There is no striping to aggregate, so no setting will make a single-file read faster than the drive holding it.

To go faster on reads, the file has to live somewhere else: a pool, or a share pinned to a pool.

## Share settings that affect speed

- **Allocation method.** High-Water (default) keeps related files together and minimises spin-ups. Most-Free balances best but causes the most drive thrashing and spin-ups — it suits sustained high-throughput work like video editing and is a poor fit for a media library. Fill-Up suits static archives.
- **Split level** keeps a directory tree on one disk, which means sequential playback or a build reads from one spinning disk instead of waking several.
- **Mover logging** adds overhead. Leave it off outside troubleshooting.

Read `references/shares-and-mover.md` before changing any of these; split level in particular can produce "out of space" while other disks sit empty.

## Pool and filesystem choices

- **ZFS** suits VM and Docker storage: checksums, snapshots, compression, send/receive. Enable compression when creating the pool. Unraid caps ARC at roughly 1/8 of system RAM, so the old "1 GB of RAM per TB" rule does not apply.
- **RAIDZ width** affects both efficiency and speed. `references/pools-and-filesystems.md` → *ZFS pools* has the recommended widths and the device counts that align stripes.
- **BTRFS** needs 10–15% free space to behave. Run a **balance** when writes fail with "no space left on device" despite free space showing.
- Redundancy in ZFS is **per vdev** — one failed vdev loses the whole pool, so widening a pool with an unprotected stripe vdev trades away everything.

## Network protocol choice

- **SMB** is the default and right for Windows and macOS, but slows down noticeably with many small files.
- **NFS** performs better on small-file workloads for Linux clients. If it throws "stale file handle" errors, the `fuse_remember` tunable addresses it.
- **macOS clients:** enable ***Settings → SMB → Enhanced macOS interoperability***. AFP was removed in 6.9.
- On a 1 Gb link, protocol tuning is mostly irrelevant for large sequential files — the link is the ceiling.

## Docker performance

Storage comes first: `appdata` and `docker.img` belong on a pool, as above. Then:

- **Bridge** networking is the safe default; **host** removes the port-mapping layer where a container needs it.
- Map only the paths a container needs — broad read/write mappings across the whole array invite unnecessary disk activity.

## VM performance

Work down this list; `references/docker-and-vms.md` has the setting, its limits, and VM sizing for each:

- vDisks on a pool, in RAW format unless the VM needs snapshots.
- **VirtIO** disk and network drivers installed in the guest.
- **CPU mode** set to Host passthrough.
- **CPU pinning**, with isolation if Unraid must stay off those cores.
- **Hyper-V extensions** on for Windows guests.
- The newest **machine type** revision of the same prefix, if performance regressed after an upgrade.
- A passed-through GPU for anything graphics-dependent. If only VNC is slow, set its video driver to QXL.

## Power saving vs. speed

These pull against each other, and the right answer depends on the workload:

- **Spin-down delay** (***Settings → Disk Settings***, per-disk overrides on the Main tab) saves power and wear but adds a spin-up delay of several seconds to the first access.
- **Write mode** and **allocation method** (both above) decide how many disks wake for a write.
- **Dynamix S3 Sleep** with Wake-on-LAN suits a server that is genuinely idle for long stretches, at the cost of wake latency and some hardware unreliability.

A media server streaming one file at a time benefits from aggressive spin-down and High-Water. A server with continuous container activity will never spin down anyway, so the setting only adds latency.

## Things that cost performance for no gain

- **SSDs in the parity array.** They degrade without TRIM. SSDs belong in pools.
- **BTRFS RAID 5/6.** Experimental. The docs say to avoid it for anything you care about.
- **A ZFS dedup vdev.** Enormous RAM cost, almost never worth it.
- **XMP / AMD AMP memory profiles.** These are overclocks, and RAM is the most common cause of corruption and failed parity checks. Run at SPD speeds on a server.
- **Mixing `/mnt/user` and `/mnt/diskX` in one command** to "skip the FUSE layer." This is a documented data-corruption path, not an optimisation.
- **Encryption enabled without a confidentiality requirement.** It adds CPU cost and complicates every recovery procedure.

## Docs links

- https://docs.unraid.net/unraid-os/using-unraid-to/manage-storage/array/overview/
- https://docs.unraid.net/unraid-os/using-unraid-to/manage-storage/shares/
- https://docs.unraid.net/unraid-os/advanced-configurations/optimize-storage/zfs-storage/
- https://docs.unraid.net/unraid-os/troubleshooting/common-issues/system-crashes-and-stability/
- https://docs.unraid.net/unraid-os/system-administration/advanced-tools/command-line-interface/
