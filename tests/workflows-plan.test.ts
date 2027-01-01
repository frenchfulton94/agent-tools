import { cpSync, mkdirSync as mk, mkdtempSync as mkd, rmSync, writeFileSync as wf } from 'node:fs';
import { tmpdir as tmp } from 'node:os';
import { join as j } from 'node:path';
import { describe, expect, test } from 'bun:test';
// @ts-expect-error untyped .mjs module
import { buildPlan, planSkills } from '../plugins/workflows/scripts/plan.mjs';
// @ts-expect-error untyped .mjs module
import { detect } from '../plugins/workflows/scripts/detect.mjs';
// @ts-expect-error untyped .mjs module
import { recordRun } from '../plugins/workflows/scripts/record.mjs';

/** Minimal valid detection; override per test. Workflows include new/continue so no profile warning noise. */
export function makeDetection(overrides: Record<string, unknown> = {}) {
	return {
		repoRoot: '/tmp/fake',
		openspec: { present: true, hasSpecs: false, hasChanges: false, schemas: [], schemaHashes: {}, configPath: null },
		agents: { files: [], hashes: {} },
		settings: { present: false, status: 'absent', decided: [] },
		runtime: { node: 'v0.0.0', bun: null },
		openspecCli: { version: null, profile: 'custom', workflows: ['propose', 'explore', 'apply', 'update', 'sync', 'archive', 'new', 'continue'] },
		humanArtifacts: { issueTracker: true, product: true },
		priorRun: false,
		prior: null,
		...overrides,
	};
}

const PAYLOAD = j(import.meta.dir, '..', 'plugins', 'workflows', 'payload');

describe('the one workflow', () => {
	test('a fresh repo copies the seven flows and the design agent', () => {
		const plan = buildPlan(makeDetection());
		expect(plan.level).toBe('minimal');
		expect(plan.schemas.copy).toEqual([
			'bugfix-flow', 'feature-flow', 'rapid-flow', 'refactor-flow', 'setup-flow', 'spike-flow', 'upgrade-flow',
		]);
		expect(plan.agents.copy).toEqual(['flow-design.md']);
	});

	test('installs exactly the plugins the flows call, and only their marketplaces', () => {
		const plan = buildPlan(makeDetection());
		expect(plan.plugins.install).toEqual([
			'agent-skills@addy-agent-skills',
			'impeccable@impeccable',
			'mattpocock-skills@claude-plugins-official',
		]);
		expect(plan.plugins.marketplaces.map((m: { name: string }) => m.name).sort()).toEqual(['addy-agent-skills', 'impeccable']);
	});

	test('plans the Layers and Frost skills as two installs, one per repository', () => {
		const plan = buildPlan(makeDetection());
		expect(plan.skills.install).toEqual([
			{
				repo: 'jamiemill/layers-skills',
				skills: [
					'layers-intro', 'layers-conceptual-model', 'layers-interaction-flow',
					'layers-orient', 'layers-observed-behaviour', 'layers-user-needs', 'layers-product-strategy',
				],
			},
			{ repo: 'bradfrost/skills', skills: ['ds-adoption-plan', 'ds-ai-rails', 'ds-inspection', 'ds-token-architecture'] },
		]);
		expect(plan.skills.skip).toEqual([]);
	});

	test('a skill the repository already has is skipped, never installed over', () => {
		const plan = buildPlan(makeDetection({ skills: { present: ['layers-intro', 'ds-ai-rails', 'my-own-skill'] } }));
		expect(plan.skills.install.flatMap((s: { skills: string[] }) => s.skills)).not.toContain('layers-intro');
		expect(plan.skills.install.flatMap((s: { skills: string[] }) => s.skills)).not.toContain('ds-ai-rails');
		expect(plan.skills.skip).toEqual([
			{ name: 'layers-intro', reason: 'already in this repository' },
			{ name: 'ds-ai-rails', reason: 'already in this repository' },
		]);
	});

	test('a source with every skill present drops out, and a missing manifest plans nothing', () => {
		const manifest = { sources: [{ repo: 'a/b', called: ['x'], routed: ['y'] }] };
		expect(planSkills(manifest, ['x', 'y'])).toEqual({
			install: [],
			skip: [
				{ name: 'x', reason: 'already in this repository' },
				{ name: 'y', reason: 'already in this repository' },
			],
		});
		expect(planSkills({}, [])).toEqual({ install: [], skip: [] });
	});

	test('a decided plugin is skipped, never overridden (I3)', () => {
		const plan = buildPlan(makeDetection({ settings: { present: true, status: 'ok', decided: ['impeccable@impeccable'] } }));
		expect(plan.plugins.install).not.toContain('impeccable@impeccable');
		expect(plan.plugins.skip.map((s: { id: string }) => s.id)).toEqual(['impeccable@impeccable']);
		expect(plan.plugins.marketplaces.map((m: { name: string }) => m.name)).toEqual(['addy-agent-skills']);
	});

	test('a detection carrying fields from an older build (web, apple) is ignored, not a crash', () => {
		const plan = buildPlan(makeDetection({ web: true, apple: { app: true, swift: true } }));
		expect(plan).not.toHaveProperty('web');
		expect(plan).not.toHaveProperty('apple');
		expect(plan.plugins.install).toHaveLength(3);
	});

	test('a payload with no schemas throws instead of building an empty plan', () => {
		const empty = mkd(j(tmp(), 'wf-payload-'));
		expect(() => buildPlan(makeDetection(), { payloadRoot: empty })).toThrow(/openspec\/schemas/);
	});

	test('a payload missing its agents still plans the schemas', () => {
		const stripped = mkd(j(tmp(), 'wf-payload-'));
		cpSync(PAYLOAD, stripped, { recursive: true });
		rmSync(j(stripped, 'agents'), { recursive: true });
		expect(buildPlan(makeDetection(), { payloadRoot: stripped }).agents.copy).toEqual([]);
	});
});

describe('human steps', () => {
	const steps = (o: Record<string, unknown>) => buildPlan(makeDetection(o)).humanSteps.join('\n');

	test('a repo with the tracker doc and PRODUCT.md gets only the reload', () => {
		expect(buildPlan(makeDetection()).humanSteps).toHaveLength(1);
		expect(steps({})).toContain('/reload-plugins');
	});

	test('a missing tracker doc asks for the Pocock setup interview', () => {
		expect(steps({ humanArtifacts: { issueTracker: false, product: true } })).toContain('setup-matt-pocock-skills');
	});

	test('a missing PRODUCT.md offers impeccable init, for projects with a user interface', () => {
		expect(steps({ humanArtifacts: { issueTracker: true, product: false } })).toContain('/impeccable init');
	});
});

describe('a repository set up at a removed level', () => {
	const at = (level: string | null) =>
		buildPlan(makeDetection({ priorRun: true, prior: { level, schemas: {}, agents: {} } })).warnings.join('\n');

	test.each(['standard', 'advanced'])('%s is named in a warning', (level) => {
		expect(at(level)).toContain(`set up at the \`${level}\` level`);
	});

	test('minimal, and a record with no level, warn about nothing', () => {
		expect(at('minimal')).toBe('');
		expect(at(null)).toBe('');
	});

	test("an advanced schema this plugin installed and nobody edited is offered for retirement, with its agents", () => {
		const plan = buildPlan(
			makeDetection({
				openspec: {
					present: true, hasSpecs: false, hasChanges: false, configPath: null, changeSchemas: {},
					schemas: ['feature', 'hotfix'],
					schemaHashes: { feature: 'f1', hotfix: 'edited' },
				},
				agents: { files: ['design-gate.md'], hashes: { 'design-gate.md': 'g1' } },
				priorRun: true,
				prior: { level: 'advanced', schemas: { feature: 'f1', hotfix: 'h1' }, agents: { 'design-gate.md': 'g1' } },
			}),
		);
		expect(plan.retire.schemas.retire).toEqual(['feature']);
		expect(plan.retire.schemas.keep).toEqual([{ name: 'hotfix', reason: 'edited since this plugin installed it' }]);
		expect(plan.retire.agents.keep).toEqual([{ name: 'design-gate.md', reason: 'a retired schema it serves is being kept' }]);
	});

	test("a user's own schema that shares a removed name is kept", () => {
		const plan = buildPlan(
			makeDetection({
				openspec: { present: true, hasSpecs: false, hasChanges: false, configPath: null, changeSchemas: {}, schemas: ['feature'], schemaHashes: { feature: 'x' } },
			}),
		);
		expect(plan.retire.schemas).toEqual({ retire: [], keep: [{ name: 'feature', reason: 'not installed by this plugin' }] });
	});
});

describe('retirement', () => {
	const RETIRED_AGENTS = ['bridge-design-gate.md', 'code-review-spec.md', 'code-review-standards.md'];
	const ourAgents = Object.fromEntries(RETIRED_AGENTS.map((a) => [a, 'a1']));
	const onDisk = (o: { schemaHash?: string; recorded?: boolean; changes?: Record<string, string | null> | null } = {}) =>
		makeDetection({
			openspec: {
				present: true,
				hasSpecs: false,
				hasChanges: false,
				schemas: ['mattpocock-bridge'],
				schemaHashes: { 'mattpocock-bridge': o.schemaHash ?? 'h1' },
				configPath: null,
				...(o.changes === null ? {} : { changeSchemas: o.changes ?? {} }),
			},
			agents: { files: RETIRED_AGENTS, hashes: ourAgents },
			priorRun: true,
			prior: o.recorded === false ? { schemas: {}, agents: {} } : { schemas: { 'mattpocock-bridge': 'h1' }, agents: ourAgents },
		});
	const keptFor = (reason: string) => RETIRED_AGENTS.map((name) => ({ name, reason }));

	test('recorded, untouched, and unused: the schema and its agents retire', () => {
		const plan = buildPlan(onDisk());
		expect(plan.retire.schemas).toEqual({ retire: ['mattpocock-bridge'], keep: [] });
		expect(plan.retire.agents).toEqual({ retire: RETIRED_AGENTS, keep: [] });
	});

	test('edited since install: kept, and its agents with it', () => {
		const plan = buildPlan(onDisk({ schemaHash: 'h2' }));
		expect(plan.retire.schemas).toEqual({
			retire: [],
			keep: [{ name: 'mattpocock-bridge', reason: 'edited since this plugin installed it' }],
		});
		expect(plan.retire.agents).toEqual({ retire: [], keep: keptFor('a retired schema it serves is being kept') });
	});

	test("never recorded: kept as the user's own", () => {
		const plan = buildPlan(onDisk({ recorded: false }));
		expect(plan.retire.schemas.keep).toEqual([{ name: 'mattpocock-bridge', reason: 'not installed by this plugin' }]);
		expect(plan.retire.agents.keep).toEqual(keptFor('not installed by this plugin'));
	});

	test('an open change uses it: kept', () => {
		const plan = buildPlan(onDisk({ changes: { 'add-x': 'mattpocock-bridge' } }));
		expect(plan.retire.schemas.keep).toEqual([{ name: 'mattpocock-bridge', reason: 'an open change uses it' }]);
	});

	test('an open change naming no schema keeps it', () => {
		const plan = buildPlan(onDisk({ changes: { 'add-x': null } }));
		expect(plan.retire.schemas.keep).toEqual([
			{ name: 'mattpocock-bridge', reason: 'an open change names no schema, so it may use this one' },
		]);
	});

	test('a detection without changeSchemas keeps retired schemas', () => {
		const plan = buildPlan(onDisk({ changes: null }));
		expect(plan.retire.schemas.keep).toEqual([
			{ name: 'mattpocock-bridge', reason: 'open changes were not checked, so one may use it' },
		]);
	});

	test('an open change on another schema does not block', () => {
		const plan = buildPlan(onDisk({ changes: { 'add-x': 'feature-flow' } }));
		expect(plan.retire.schemas.retire).toEqual(['mattpocock-bridge']);
	});

	test('a retired name not on disk is not mentioned', () => {
		const plan = buildPlan(makeDetection());
		expect(plan.retire).toEqual({ schemas: { retire: [], keep: [] }, agents: { retire: [], keep: [] } });
	});

	test('integration: a recorded retired schema an open change uses is kept', () => {
		const root = mkd(j(tmp(), 'wf-retire-'));
		mk(j(root, 'openspec', 'schemas', 'mattpocock-bridge'), { recursive: true });
		wf(j(root, 'openspec', 'schemas', 'mattpocock-bridge', 'schema.yaml'), 'name: mattpocock-bridge\n');
		recordRun(root, { level: 'minimal', schemas: ['mattpocock-bridge'], date: '2026-10-06T00:00:00.000Z' });
		mk(j(root, 'openspec', 'changes', 'add-x'), { recursive: true });
		wf(j(root, 'openspec', 'changes', 'add-x', '.openspec.yaml'), 'schema: mattpocock-bridge\n');
		const plan = buildPlan(detect(root, { run: () => null }));
		expect(plan.retire.schemas).toEqual({ retire: [], keep: [{ name: 'mattpocock-bridge', reason: 'an open change uses it' }] });
	});
});

describe('a repository that plans in a store', () => {
	const FLOWS = ['bugfix-flow', 'feature-flow', 'rapid-flow', 'refactor-flow', 'setup-flow', 'spike-flow', 'upgrade-flow'];
	const inStore = (planning: Record<string, unknown> = {}, openspec: Record<string, unknown> = {}, rest: Record<string, unknown> = {}) =>
		makeDetection({
			openspec: {
				present: true, hasSpecs: false, hasChanges: false, schemas: [], schemaHashes: {}, changeSchemas: {},
				configPath: '/tmp/fake/openspec/config.yaml', configKeys: ['store'], ...openspec,
			},
			planning: {
				kind: 'store', isStore: false, storeId: 'team-plans', root: '/stores/team-plans', schemas: FLOWS, schemaHashes: {},
				pointerIgnored: false, error: null, ...planning,
			},
			...rest,
		});
	const text = (p: { warnings: string[]; humanSteps: string[] }) => [...p.warnings, ...p.humanSteps].join('\n');

	test('plans no schema and no config rewrite, and still plans the agent and plugins', () => {
		const plan = buildPlan(inStore());
		expect(plan.schemas).toEqual({ copy: [], update: [], collide: [] });
		expect(plan.config).toEqual({ action: 'keep', backupTo: null });
		expect(plan.openspecInit).toBe(false);
		expect(plan.agents.copy).toEqual(['flow-design.md']);
		expect(plan.plugins.install).toHaveLength(3);
		expect(plan.store).toMatchObject({ id: 'team-plans', root: '/stores/team-plans', missing: [] });
	});

	test('a store without the flows sends the user to run setup there', () => {
		const plan = buildPlan(inStore({ schemas: ['feature-flow'] }));
		expect(plan.store.missing).toEqual(FLOWS.filter((f) => f !== 'feature-flow'));
		expect(plan.humanSteps.join('\n')).toContain('/stores/team-plans');
	});

	test('config keys OpenSpec reads only from the store are named; the ones it reads here are not', () => {
		const warnings = buildPlan(inStore({}, { configKeys: ['store', 'skillsScope', 'context', 'lifecycle'] })).warnings.join('\n');
		expect(warnings).toContain('`context`, `lifecycle`');
		expect(warnings).not.toContain('skillsScope');
		expect(warnings).not.toContain('urgent');
		expect(buildPlan(inStore({}, { configKeys: ['store', 'presets'] })).warnings.join('\n')).toContain('urgent');
	});

	test('flows an earlier run copied here are dead, and offered for deletion only when ours and unedited', () => {
		const plan = buildPlan(
			inStore(
				{},
				{ schemas: ['feature-flow', 'rapid-flow', 'mine'], schemaHashes: { 'feature-flow': 'a', 'rapid-flow': 'edited', mine: 'm' } },
				{ priorRun: true, prior: { level: 'minimal', schemas: { 'feature-flow': 'a', 'rapid-flow': 'b' }, agents: {} } },
			),
		);
		expect(plan.retire.schemas).toEqual({
			retire: ['feature-flow'],
			keep: [{ name: 'rapid-flow', reason: 'edited since this plugin installed it' }],
		});
	});

	test('a retired agent stays while the store still ships a retired schema', () => {
		const agents = { files: ['design-gate.md'], hashes: { 'design-gate.md': 'g' } };
		const prior = { level: 'advanced', schemas: {}, agents: { 'design-gate.md': 'g' } };
		expect(buildPlan(inStore({ schemas: [...FLOWS, 'feature'] }, {}, { agents, priorRun: true, prior })).retire.agents.retire).toEqual([]);
		expect(buildPlan(inStore({}, {}, { agents, priorRun: true, prior })).retire.agents.retire).toEqual(['design-gate.md']);
	});

	test('an unresolved store leads the warnings with the CLI fix, and never plans a local setup', () => {
		const plan = buildPlan(inStore({ kind: 'unresolved', root: null, schemas: [], error: { code: 'unknown_store', message: 'Unknown store', fix: 'openspec store register <path>' } }));
		expect(plan.warnings[0]).toContain('openspec store register <path>');
		expect(plan.schemas.copy).toEqual([]);
		expect(plan.config.action).toBe('keep');
	});

	test('a store checkout plans like any repository, and says what comes next', () => {
		const plan = buildPlan(inStore({ kind: 'repo', isStore: true, root: null }, { hasSpecs: true }));
		expect(plan.schemas.copy).toEqual(FLOWS);
		expect(plan.config.action).toBe('replace');
		expect(plan.store).toBeNull();
		expect(plan.humanSteps.join('\n')).toContain('push');
	});

	test('an ignored store: line, a linked preset, and a machine default store each warn', () => {
		expect(text(buildPlan(inStore({ kind: 'repo', storeId: null, pointerIgnored: true })))).toContain('`store:` line');
		expect(text(buildPlan(inStore({ kind: 'repo', storeId: null }, { configKeys: ['schema', 'presets'] })))).toContain('preset');
		const fresh = makeDetection({
			openspec: { present: false, hasSpecs: false, hasChanges: false, schemas: [], schemaHashes: {}, configPath: null },
			openspecCli: { version: '2.5.0', profile: 'custom', workflows: ['new', 'continue'], defaultStore: 'team-plans' },
		});
		expect(text(buildPlan(fresh))).toContain('store: team-plans');
	});
});
