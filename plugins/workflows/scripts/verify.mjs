import { existsSync, readdirSync, readFileSync, realpathSync, rmSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isMain } from './lib/cli.mjs';
import { runCommand } from './lib/run.mjs';
import { hashTree } from './lib/tree.mjs';

const PROBE = 'zz-workflows-setup-probe';
const SHIPPED_SCHEMAS = join(dirname(fileURLToPath(import.meta.url)), '..', 'payload', 'openspec', 'schemas');

/**
 * The real subprocess runner: `runCommand` (lib/run.mjs) with this module's `cwd`
 * argument, which every call here needs — an `openspec` command's answer depends on the
 * project it runs in. Everything else this module used to spell out for itself (never
 * throwing, surfacing `spawnSync`'s `error`, the telemetry opt-outs on every spawn, and
 * resolving `openspec` through `WORKFLOWS_OPENSPEC` so a fixture suite can pin a version)
 * is the shared runner's contract now — see lib/run.mjs for why each part is there.
 */
export function defaultRun(cmd, args, cwd) {
	return runCommand(cmd, args, { cwd });
}

/**
 * Never lets `run` — the injected one from a test, or `defaultRun` itself — throw out
 * of `verify()`. A throw here is a genuine defect in the runner, not evidence about the
 * consumer's repo, but if it escaped uncaught it would discard every check already
 * computed (including I1, which runs first) along with whatever check the throw
 * interrupted. Converting it to a normal failing result keeps that from happening: the
 * error message survives as the check's `detail` instead of being lost.
 */
function safeRun(run, cmd, args, cwd) {
	try {
		return run(cmd, args, cwd);
	} catch (err) {
		return { status: 1, stdout: '', stderr: err instanceof Error ? err.message : String(err) };
	}
}

/** First non-empty line of `stderr`, falling back to `stdout`, for a short failure message. */
function firstLine(result) {
	const text = (result.stderr || result.stdout || '').trim();
	return text.split('\n')[0] || 'no output';
}

/** Parsed stdout, or `null`: a `--json` failure still prints one document, and a crash prints none. */
function parsed(result) {
	try {
		return JSON.parse(result.stdout);
	} catch {
		return null;
	}
}

/** The CLI's own diagnostic from a `--json` failure, with its fix, or the first line of output. */
function failure(result) {
	const status = parsed(result)?.status?.[0];
	if (!status?.message) return firstLine(result);
	return status.fix ? `${status.message} Fix: ${status.fix}` : status.message;
}

/**
 * The root OpenSpec resolves from `repoRoot` when it is some other directory: a store. `null`
 * means this repository, or no usable answer, and both take the ordinary probe, which
 * reports an unreachable root in the CLI's own words.
 */
function storeRoot(run, repoRoot) {
	const root = parsed(safeRun(run, 'openspec', ['context', '--json'], repoRoot))?.root;
	return typeof root?.path === 'string' && real(root.path) !== real(repoRoot) ? root.path : null;
}

/**
 * `openspec archive` prefixes the destination folder with the archive date
 * (`YYYY-MM-DD-<name>`), so a probe that ended up archived — by a stale build of this
 * module, or by hand mid-verification — is found by suffix match, not exact name.
 */
function archivedProbePaths(repoRoot) {
	const archiveDir = join(repoRoot, 'openspec', 'changes', 'archive');
	if (!existsSync(archiveDir)) return [];
	try {
		return readdirSync(archiveDir)
			.filter((name) => name.endsWith(PROBE))
			.map((name) => join(archiveDir, name));
	} catch {
		return [];
	}
}

/**
 * Post-apply assertions. Everything here checks behaviour or evidence, never mere
 * file presence — the failures this plugin can cause do not raise errors. A written
 * config proves nothing: OpenSpec `safeParse`s each field, silently drops what fails
 * validation while keeping the rest, and warns only to stderr, which an agent reading
 * piped output never sees. The only way to see what the model actually receives is to
 * ask OpenSpec itself, via a throwaway probe change and `openspec instructions --json`.
 */
/** `realpathSync`, or the path itself when it cannot be resolved: `/tmp` and `/private/tmp` are one directory on macOS. */
function real(path) {
	try {
		return realpathSync(path);
	} catch {
		return path;
	}
}

/**
 * Whether one `claude plugin list --json` entry means "enabled in this repository".
 *
 * The listing is machine-wide: one entry per plugin per installation, shaped
 * `{ id, enabled, scope, projectPath, … }` (checked against Claude Code 2.1.311). A
 * project- or local-scope entry belongs to the repository at its `projectPath`, so an
 * entry for some other repository must not satisfy this one — the same plugin installed
 * next door proves nothing here. An entry at any other scope applies everywhere.
 *
 * This once read `p.installed` and `p.name`, fields the listing does not have, so the
 * check failed for every plugin on every run.
 */
function installedHere(p, repoRoot) {
	if (!p || typeof p.id !== 'string' || p.enabled === false) return false;
	if (p.scope === 'project' || p.scope === 'local') {
		return typeof p.projectPath === 'string' && real(p.projectPath) === real(repoRoot);
	}
	return true;
}

export function verify(repoRoot, { before, expectRules = [], expectPlugins = [], expectSkills = [], run = defaultRun } = {}) {
	const checks = [];
	const add = (name, ok, detail = '') => checks.push({ name, ok, detail });

	// I1 — the two trees setup must never touch. Hashed before the probe below ever
	// touches disk, so the probe's own create/remove cycle can never register here even
	// if its cleanup were imperfect — this check is about what *apply* did, not verify.
	//
	// An empty `before` hash means the tree did not exist when setup started: a fresh
	// repository, where `openspec init` creates both directories and their `.gitkeep`
	// files. There was nothing of the user's to protect, so that is a pass, said plainly —
	// reporting it as a changed hash failed this check on every first run.
	for (const [label, dir] of [['specs', 'specs'], ['changes', 'changes']]) {
		const after = hashTree(join(repoRoot, 'openspec', dir));
		if (!before[label]) {
			add(`openspec/${label} unchanged (I1)`, true, after ? 'did not exist before this run; created by openspec init' : '');
			continue;
		}
		add(`openspec/${label} unchanged (I1)`, after === before[label],
			after === before[label] ? '' : `hash changed: ${before[label]} -> ${after}`);
	}

	// A repository that plans in a store. The store is shared, and a probe there could be
	// committed by whoever runs `git add` next, so these checks only read. Whether the store's
	// config reaches the model was proven by the setup run in the store, which does probe.
	const store = storeRoot(run, repoRoot);
	const hasPointer = ['config.yaml', 'config.yml'].some((name) => {
		const path = join(repoRoot, 'openspec', name);
		return existsSync(path) && /^store[ \t]*:/m.test(readFileSync(path, 'utf8'));
	});
	if (store || hasPointer) {
		// Either folder makes OpenSpec drop the `store:` line and plan here from then on, with a
		// warning on stderr and no error. One that existed before the run is the user's own
		// arrangement, which the plan already warned about.
		const stray = ['specs', 'changes'].filter((dir) => !before[dir] && existsSync(join(repoRoot, 'openspec', dir)));
		add('no local planning folders beside the store: line', stray.length === 0,
			stray.length === 0 ? '' : `${stray.map((dir) => `openspec/${dir}/`).join(' and ')} now makes OpenSpec ignore the store: line — remove it`);
	}
	if (store) {
		const listed = safeRun(run, 'openspec', ['schemas', '--json'], repoRoot);
		const names = parsed(listed);
		if (listed.status !== 0 || !Array.isArray(names)) {
			add('flows resolve from the store', false, `openspec schemas failed: ${failure(listed)}`);
		} else {
			const found = new Set(names.map((s) => s?.name));
			const missing = readdirSync(SHIPPED_SCHEMAS).filter((name) => name.endsWith('-flow') && !found.has(name)).sort();
			add('flows resolve from the store', missing.length === 0,
				missing.length === 0 ? store : `missing ${missing.join(', ')} — run /workflows:setup in ${store}`);
		}
		addPlugins();
		addSkills();
		return { checks, ok: checks.every((c) => c.ok) };
	}

	// The decisive check: does the config actually reach the model?
	let probeCreated = false;
	let probePath = null;
	try {
		const created = safeRun(run, 'openspec', ['new', 'change', PROBE, '--json'], repoRoot);
		probeCreated = created.status === 0;
		probePath = parsed(created)?.change?.path ?? null;
		if (created.status !== 0) {
			// Reported here rather than falling through to the `instructions` call, whose
			// failure would then be blamed on the config: with no probe change to read, that
			// call cannot succeed, and its message describes the missing change rather than
			// the real cause. The previous version recorded this status in a variable nothing
			// read, and reported the generic `"instructions failed"` instead.
			add('config reaches the model', false, `openspec new change failed: ${failure(created)}`);
		} else {
			const out = safeRun(run, 'openspec', ['instructions', 'proposal', '--change', PROBE, '--json'], repoRoot);
			if (out.status !== 0) {
				add('config reaches the model', false, failure(out));
			} else {
				let payload = {};
				try {
					payload = JSON.parse(out.stdout);
				} catch {
					payload = {};
				}
				const hasContext = typeof payload.context === 'string' && payload.context.length > 0;
				const injected = JSON.stringify(payload.rules ?? []);
				const missing = expectRules.filter((r) => !injected.includes(r));
				add('config reaches the model', hasContext && missing.length === 0,
					!hasContext ? 'context absent from the instructions payload — OpenSpec dropped it'
						: missing.length ? `rules not injected: ${missing.join('; ')}` : '');
			}
		}
	} finally {
		// The probe must never be cleaned up with `openspec archive`: archive validates
		// and merges active delta specs into openspec/specs/ before moving the change
		// folder — exactly the mutation I1 exists to forbid, done by the module whose job
		// is to police I1. Deleting a directory this module created itself is not an
		// OpenSpec operation and touches nothing else, so that is all cleanup ever does —
		// at the probe's active path, and at any archived path a suffix match finds,
		// in case one is left over from a stale build or a hand-run archive.
		//
		// The probe must never outlive verification, however verification ended: this
		// runs in `finally` and, unlike the try block above, its own failure is always
		// captured as a check rather than allowed to throw — an exception here would
		// mask the error handled above and discard every check already computed.
		//
		// OpenSpec decides where a change lands, so the path it reported is cleaned up too, and
		// only when it names the probe: this deletes recursively. A probe that was created and
		// is at none of these places fails the check — "nothing found" once passed as
		// "removed" while the probe sat in a shared store.
		let removed = true;
		let found = false;
		let detail = '';
		const reported = typeof probePath === 'string' && basename(probePath) === PROBE ? [probePath] : [];
		for (const dir of new Set([join(repoRoot, 'openspec', 'changes', PROBE), ...reported, ...archivedProbePaths(repoRoot)])) {
			if (!existsSync(dir)) continue;
			found = true;
			try {
				rmSync(dir, { recursive: true, force: true });
			} catch (err) {
				removed = false;
				detail = `LEFT BEHIND at ${dir} — remove it by hand (${err instanceof Error ? err.message : String(err)})`;
				continue;
			}
			if (existsSync(dir)) {
				removed = false;
				detail = detail || `LEFT BEHIND at ${dir} — remove it by hand`;
			}
		}
		if (probeCreated && !found) {
			removed = false;
			detail = `created, but not found here${probePath ? ` or at ${probePath}` : ''} — find ${PROBE} and remove it by hand`;
		}
		add('probe change removed', removed, detail);
	}
	addPlugins();
	addSkills();

	return { checks, ok: checks.every((c) => c.ok) };

	// I5 — everything the plan enables is actually installed. `expectPlugins` must be the
	// **planned** set (`plan.plugins.install`), never the set the install step reported as
	// installed: a plugin a managed marketplace blocked never enters that second list, so
	// feeding it here would reduce this to "what install said it installed is installed" —
	// a check that cannot fail for the one case it exists to catch. Exiting 0 only proves
	// the CLI ran, so this checks each expected id shows up installed in the parsed listing
	// and names the gaps. A blocked plugin failing here is the correct, reportable outcome.
	// Every skill the plan set out to install has its SKILL.md in the repository. The planned
	// names again, for the same reason as the plugins: an install that failed never reports
	// itself as installed. Nothing planned means nothing to check.
	function addSkills() {
		if (expectSkills.length === 0) return;
		const missing = expectSkills.filter(
			(name) => !['.claude', '.agents'].some((dir) => existsSync(join(repoRoot, dir, 'skills', name, 'SKILL.md'))),
		);
		add('skills installed', missing.length === 0, missing.length === 0 ? '' : `not installed: ${missing.join(', ')}`);
	}

	function addPlugins() {
		const listed = safeRun(run, 'claude', ['plugin', 'list', '--json'], repoRoot);
		if (listed.status !== 0) {
			add('plugins installed (I5)', false, 'could not read `claude plugin list --json`');
		} else {
			let entries = [];
			try {
				const parsed = JSON.parse(listed.stdout);
				entries = Array.isArray(parsed) ? parsed : [];
			} catch {
				entries = [];
			}
			const installed = new Set(entries.filter((p) => installedHere(p, repoRoot)).map((p) => p.id));
			const missing = expectPlugins.filter((id) => !installed.has(id));
			add('plugins installed (I5)', missing.length === 0,
				missing.length === 0 ? '' : `not installed: ${missing.join(', ')}`);
		}
	}
}

if (isMain(import.meta.url)) {
	const repoRoot = process.argv[2] ?? process.cwd();
	const result = verify(repoRoot, { before: { specs: '', changes: '' } });
	console.log(JSON.stringify(result, null, 2));
	process.exit(result.ok ? 0 : 1);
}
