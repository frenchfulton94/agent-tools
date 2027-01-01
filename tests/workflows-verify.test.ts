import { describe, expect, test } from 'bun:test';
import { existsSync, mkdirSync, mkdtempSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
// @ts-expect-error untyped .mjs module
import { verify } from '../plugins/workflows/scripts/verify.mjs';
// @ts-expect-error untyped .mjs module
import { hashTree } from '../plugins/workflows/scripts/lib/tree.mjs';

type Run = (cmd: string, args: string[], cwd?: string) => { status: number; stdout: string; stderr: string };
type Check = { name: string; ok: boolean; detail: string };

const ok = (stdout = '') => ({ status: 0, stdout, stderr: '' });
const PLUGIN = 'impeccable@impeccable';

/** A runner that answers the two openspec probe calls and returns `listing` for `claude plugin list --json`. */
const runner = (listing: unknown): Run => (cmd, args) => {
	if (cmd === 'claude') return ok(JSON.stringify(listing));
	if (args[0] === 'instructions') return ok(JSON.stringify({ context: 'ctx', rules: [] }));
	return ok();
};

const repo = () => mkdtempSync(join(tmpdir(), 'wf-verify-'));
const check = (r: { checks: Check[] }, name: string) => r.checks.find((c) => c.name.startsWith(name)) as Check;

/** The shape `claude plugin list --json` prints on Claude Code 2.1.311: machine-wide, one entry per installation. */
const entry = (o: Record<string, unknown>) => ({ id: PLUGIN, version: '4.10.0', scope: 'project', enabled: true, ...o });

describe('plugins installed (I5)', () => {
	const plugins = (root: string, listing: unknown) =>
		check(verify(root, { before: { specs: '', changes: '' }, expectPlugins: [PLUGIN], run: runner(listing) }), 'plugins installed');

	test('a project-scope entry for this repository passes', () => {
		const root = repo();
		expect(plugins(root, [entry({ projectPath: root })]).ok).toBe(true);
	});

	test("the same plugin installed in another repository does not satisfy this one", () => {
		const root = repo();
		const r = plugins(root, [entry({ projectPath: repo() })]);
		expect(r).toMatchObject({ ok: false, detail: `not installed: ${PLUGIN}` });
	});

	test('a symlinked spelling of the repository path still matches', () => {
		const root = repo();
		expect(plugins(root, [entry({ projectPath: realpathSync(root) })]).ok).toBe(true);
	});

	test('a user-scope entry applies everywhere', () => {
		expect(plugins(repo(), [entry({ scope: 'user' })]).ok).toBe(true);
	});

	test('a disabled entry is not installed', () => {
		const root = repo();
		expect(plugins(root, [entry({ projectPath: root, enabled: false })]).ok).toBe(false);
	});

	test('a listing that is not an array of entries fails rather than passing empty-handed', () => {
		expect(plugins(repo(), { plugins: [] }).ok).toBe(false);
	});
});

describe('openspec trees unchanged (I1)', () => {
	const trees = (root: string, before: { specs: string; changes: string }) =>
		verify(root, { before, run: runner([]) }).checks.filter((c: Check) => c.name.includes('(I1)'));

	test('a tree that did not exist before the run passes, and says init created it', () => {
		const root = repo();
		mkdirSync(join(root, 'openspec', 'specs'), { recursive: true });
		writeFileSync(join(root, 'openspec', 'specs', '.gitkeep'), '');
		const [specs, changes] = trees(root, { specs: '', changes: '' });
		expect(specs).toMatchObject({ ok: true, detail: 'did not exist before this run; created by openspec init' });
		expect(changes).toMatchObject({ ok: true, detail: '' });
	});

	test('a tree that existed and was modified fails', () => {
		const root = repo();
		mkdirSync(join(root, 'openspec', 'specs', 'auth'), { recursive: true });
		writeFileSync(join(root, 'openspec', 'specs', 'auth', 'spec.md'), 'before');
		const before = { specs: hashTree(join(root, 'openspec', 'specs')), changes: '' };
		writeFileSync(join(root, 'openspec', 'specs', 'auth', 'spec.md'), 'after');
		expect(trees(root, before)[0].ok).toBe(false);
	});

	test('a tree that existed and was left alone passes', () => {
		const root = repo();
		mkdirSync(join(root, 'openspec', 'specs', 'auth'), { recursive: true });
		writeFileSync(join(root, 'openspec', 'specs', 'auth', 'spec.md'), 'same');
		const before = { specs: hashTree(join(root, 'openspec', 'specs')), changes: '' };
		expect(trees(root, before)[0]).toMatchObject({ ok: true, detail: '' });
	});
});

describe('a repository that plans in a store', () => {
	const FLOWS = ['bugfix-flow', 'feature-flow', 'rapid-flow', 'refactor-flow', 'setup-flow', 'spike-flow', 'upgrade-flow'];
	const before = { specs: '', changes: '' };
	const cli = (store: string, flows: string[], calls: string[] = []): Run => (cmd, args) => {
		calls.push([cmd, ...args].join(' '));
		if (cmd === 'claude') return ok('[]');
		if (args[0] === 'context') return ok(JSON.stringify({ root: { path: store, source: 'declared', store_id: 'team-plans' }, status: [] }));
		if (args[0] === 'schemas') return ok(JSON.stringify(flows.map((name) => ({ name, artifacts: [] }))));
		return ok();
	};

	test('checks the store without writing a probe into it', () => {
		const calls: string[] = [];
		const r = verify(repo(), { before, run: cli(repo(), FLOWS, calls) });
		expect(calls.filter((c) => c.includes('new change'))).toEqual([]);
		expect(check(r, 'flows resolve from the store').ok).toBe(true);
		expect(check(r, 'no local planning folders').ok).toBe(true);
	});

	test('a store missing flows fails, naming them and the store', () => {
		const store = repo();
		const r = verify(repo(), { before, run: cli(store, ['feature-flow']) });
		expect(check(r, 'flows resolve from the store')).toMatchObject({ ok: false });
		expect(check(r, 'flows resolve from the store').detail).toContain('rapid-flow');
		expect(check(r, 'flows resolve from the store').detail).toContain(store);
	});

	test('a planning folder created beside the store: line fails, because it silently moves planning here', () => {
		const root = repo();
		mkdirSync(join(root, 'openspec', 'changes'), { recursive: true });
		writeFileSync(join(root, 'openspec', 'config.yaml'), 'store: team-plans\n');
		expect(check(verify(root, { before, run: runner([]) }), 'no local planning folders').ok).toBe(false);
	});
});

describe('the probe change', () => {
	const PROBE = 'zz-workflows-setup-probe';
	const before = { specs: '', changes: '' };

	/** The CLI decides where a change lands, so cleanup must follow the path it reports. */
	const creatingAt = (dir: string, reported = dir): Run => (cmd, args) => {
		if (cmd === 'claude') return ok('[]');
		if (args[0] === 'new') {
			mkdirSync(dir, { recursive: true });
			return ok(JSON.stringify({ change: { id: PROBE, path: reported } }));
		}
		return ok(JSON.stringify({ context: 'ctx', rules: [] }));
	};

	test('is removed from wherever the CLI created it', () => {
		const dir = join(repo(), 'openspec', 'changes', PROBE);
		expect(check(verify(repo(), { before, run: creatingAt(dir) }), 'probe change removed').ok).toBe(true);
		expect(existsSync(dir)).toBe(false);
	});

	test('a probe that was created and never found is a failure, not a clean removal', () => {
		const dir = join(repo(), 'elsewhere', PROBE);
		expect(check(verify(repo(), { before, run: creatingAt(dir, '') }), 'probe change removed').ok).toBe(false);
	});

	test('a reported path that is not the probe is never deleted', () => {
		const root = repo();
		const precious = join(root, 'openspec', 'changes', 'real-work');
		verify(root, { before, run: creatingAt(precious) });
		expect(existsSync(precious)).toBe(true);
	});
});

describe('skills installed', () => {
	const run = runner([]);
	const skill = (root: string, dir: string, name: string) => {
		mkdirSync(join(root, dir, 'skills', name), { recursive: true });
		writeFileSync(join(root, dir, 'skills', name, 'SKILL.md'), '---\nname: x\n---\n');
	};

	test('no check when the plan installed none', () => {
		const r = verify(repo(), { before: { specs: '', changes: '' }, run });
		expect(r.checks.map((c: Check) => c.name)).not.toContain('skills installed');
	});

	test('passes when every planned skill has its SKILL.md, in either folder', () => {
		const root = repo();
		skill(root, '.claude', 'layers-intro');
		skill(root, '.agents', 'ds-ai-rails');
		const r = verify(root, { before: { specs: '', changes: '' }, expectSkills: ['layers-intro', 'ds-ai-rails'], run });
		expect(check(r, 'skills installed')).toEqual({ name: 'skills installed', ok: true, detail: '' });
	});

	test('names each planned skill that did not land', () => {
		const root = repo();
		skill(root, '.claude', 'layers-intro');
		const r = verify(root, { before: { specs: '', changes: '' }, expectSkills: ['layers-intro', 'layers-orient', 'ds-ai-rails'], run });
		expect(check(r, 'skills installed')).toEqual({ name: 'skills installed', ok: false, detail: 'not installed: layers-orient, ds-ai-rails' });
		expect(r.ok).toBe(false);
	});
});
