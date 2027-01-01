import { describe, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
// @ts-expect-error untyped .mjs module
import { detect } from '../plugins/workflows/scripts/detect.mjs';

/** Never spawn during tests: openspec/bun version probes return "absent". */
const stubRun = () => null;

function repo(build: (root: string) => void = () => {}): string {
	const root = mkdtempSync(join(tmpdir(), 'wf-detect-'));
	build(root);
	return root;
}

describe('what detection no longer reports', () => {
	test('no web or apple fields, whatever the repository holds', () => {
		const root = repo((r) => {
			mkdirSync(join(r, 'App.xcodeproj'));
			writeFileSync(join(r, 'package.json'), JSON.stringify({ dependencies: { react: '19.0.0' } }));
		});
		const d = detect(root, { run: stubRun });
		expect(d).not.toHaveProperty('web');
		expect(d).not.toHaveProperty('apple');
	});

	test('human artifacts are the tracker doc and PRODUCT.md', () => {
		const root = repo((r) => writeFileSync(join(r, 'PRODUCT.md'), '# Product'));
		expect(detect(root, { run: stubRun }).humanArtifacts).toEqual({ issueTracker: false, product: true });
	});
});

describe('open change schemas', () => {
	const changeSchemas = (root: string) => detect(root, { run: stubRun }).openspec.changeSchemas;
	const change = (root: string, name: string, body?: string) => {
		mkdirSync(join(root, 'openspec', 'changes', name), { recursive: true });
		if (body !== undefined) writeFileSync(join(root, 'openspec', 'changes', name, '.openspec.yaml'), body);
	};

	test('no changes directory means no entries', () => {
		expect(changeSchemas(repo())).toEqual({});
	});

	test("reads each open change's schema, quoted or not", () => {
		const root = repo((r) => {
			change(r, 'add-a', 'schema: feature-flow\ncreated: 2026-10-06\n');
			change(r, 'fix-b', "schema: 'bugfix-flow' # chosen by the router\n");
			change(r, 'old-c', 'created: 2026-09-01\nschema: "mattpocock-bridge"\n');
		});
		expect(changeSchemas(root)).toEqual({ 'add-a': 'feature-flow', 'fix-b': 'bugfix-flow', 'old-c': 'mattpocock-bridge' });
	});

	test('a change with no .openspec.yaml, or no schema line, names null', () => {
		const root = repo((r) => {
			change(r, 'bare');
			change(r, 'no-line', 'created: 2026-10-06\n');
		});
		expect(changeSchemas(root)).toEqual({ bare: null, 'no-line': null });
	});

	test('a valueless schema: line names null', () => {
		const root = repo((r) => {
			change(r, 'schema-newline', 'schema:\ncreated: 2026-10-06\n');
			change(r, 'schema-tilde', 'schema: ~\n');
			change(r, 'schema-null', 'schema: null\n');
		});
		expect(changeSchemas(root)).toEqual({ 'schema-newline': null, 'schema-tilde': null, 'schema-null': null });
	});

	test('archived changes are not open', () => {
		const root = repo((r) => {
			change(r, join('archive', '2026-01-01-old'), 'schema: mattpocock-bridge\n');
			change(r, 'add-a', 'schema: feature-flow\n');
		});
		expect(changeSchemas(root)).toEqual({ 'add-a': 'feature-flow' });
	});
});

describe('where planning lives', () => {
	const CONFIG = (r: string, body: string) => {
		mkdirSync(join(r, 'openspec'), { recursive: true });
		writeFileSync(join(r, 'openspec', 'config.yaml'), body);
	};
	const never = () => {
		throw new Error('the CLI must not be asked');
	};
	const answers = (payload: unknown, status = 0) => () => ({ status, stdout: JSON.stringify(payload), stderr: '' });

	test('a repository with no store: line is its own root, and the CLI is never asked', () => {
		const root = repo((r) => CONFIG(r, 'schema: feature-flow\ncontext: |\n  store: not a key, this is prose\n'));
		const d = detect(root, { run: stubRun, inspect: never });
		expect(d.planning).toMatchObject({ kind: 'repo', storeId: null, pointerIgnored: false });
		expect(d.openspec.configKeys).toEqual(['schema', 'context']);
	});

	test('a config-only repository with a store: line reports the root the CLI resolves', () => {
		const store = repo((r) => mkdirSync(join(r, 'openspec', 'schemas', 'feature-flow'), { recursive: true }));
		const root = repo((r) => CONFIG(r, 'store: team-plans\n'));
		const inspect = answers({ root: { path: store, source: 'declared', store_id: 'team-plans' }, members: [], status: [] });
		expect(detect(root, { run: stubRun, inspect }).planning).toMatchObject({
			kind: 'store', storeId: 'team-plans', root: store, schemas: ['feature-flow'], error: null,
		});
	});

	test('a store the CLI cannot resolve is unresolved, and carries its fix', () => {
		const root = repo((r) => CONFIG(r, 'store:\n  id: team-plans\n  checkout: dedicated\n'));
		const status = [{ severity: 'error', code: 'store_checkout_unbound', message: 'needs its own checkout', fix: 'openspec store bind <path>' }];
		expect(detect(root, { run: stubRun, inspect: answers({ root: null, members: [], status }, 1) }).planning).toMatchObject({
			kind: 'unresolved',
			error: { code: 'store_checkout_unbound', message: 'needs its own checkout', fix: 'openspec store bind <path>' },
		});
	});

	test('a CLI that answers nothing usable is unresolved, never assumed to be this repository', () => {
		const root = repo((r) => CONFIG(r, 'store: team-plans\n'));
		const inspect = () => ({ status: 1, stdout: '', stderr: 'spawn openspec ENOENT' });
		expect(detect(root, { run: stubRun, inspect }).planning).toMatchObject({ kind: 'unresolved', error: { message: 'spawn openspec ENOENT' } });
	});

	test.each(['specs', 'changes'])('a local %s/ folder makes OpenSpec ignore the store: line', (dir) => {
		const root = repo((r) => {
			CONFIG(r, 'store: team-plans\n');
			mkdirSync(join(r, 'openspec', dir));
		});
		expect(detect(root, { run: stubRun, inspect: never }).planning).toMatchObject({ kind: 'repo', pointerIgnored: true });
	});

	test('a store checkout knows it is one', () => {
		const root = repo((r) => {
			mkdirSync(join(r, 'openspec', 'specs'), { recursive: true });
			mkdirSync(join(r, '.openspec-store'));
			writeFileSync(join(r, '.openspec-store', 'store.yaml'), 'version: 1\nid: team-plans\n');
		});
		expect(detect(root, { run: stubRun, inspect: never }).planning).toMatchObject({ kind: 'repo', isStore: true, storeId: 'team-plans' });
	});
});

describe('skills already in the repository', () => {
	const skill = (root: string, dir: string, name: string, file = 'SKILL.md') => {
		mkdirSync(join(root, dir, 'skills', name), { recursive: true });
		writeFileSync(join(root, dir, 'skills', name, file), '---\nname: x\n---\n');
	};

	test('none when neither skills folder exists', () => {
		expect(detect(repo(), { run: stubRun }).skills).toEqual({ present: [] });
	});

	test('reads both folders, once per name, and ignores a folder with no SKILL.md', () => {
		const root = repo((r) => {
			skill(r, '.claude', 'layers-intro');
			skill(r, '.agents', 'layers-intro');
			skill(r, '.agents', 'ds-ai-rails');
			skill(r, '.claude', 'half-made', 'notes.md');
		});
		expect(detect(root, { run: stubRun }).skills).toEqual({ present: ['ds-ai-rails', 'layers-intro'] });
	});
});
