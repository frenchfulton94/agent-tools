// tests/workflows-minimal-flows.test.ts
import { describe, expect, test } from 'bun:test';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

/**
 * The minimal level is pinned to one release of mattpocock-skills. The two lists are the
 * upstream plugin manifest's skills split by each SKILL.md's `disable-model-invocation`, at
 * the version below. Re-checking the level against a new release means updating this
 * object and every schema's "Written against" stamp together.
 */
const ROSTER = {
	version: '1.3.2',
	modelInvoked: [
		'tdd', 'diagnosing-bugs', 'domain-modeling', 'codebase-design', 'code-review', 'prototype',
		'research', 'pr', 'wizard', 'grilling', 'writing-for-agents',
	],
	userInvoked: [
		'ask-matt', 'grill-with-docs', 'grill-me', 'implement', 'implement-spec',
		'improve-codebase-architecture', 'retro', 'setup-matt-pocock-skills', 'to-spec', 'to-tickets',
		'triage', 'wayfinder', 'handoff', 'to-questionnaire', 'teach', 'wait-what',
	],
};

/**
 * The agent-skills the level calls, each at one fixed point, for jobs mattpocock-skills has
 * no skill for. The list is deliberately short: agent-skills also ships interview, planning,
 * TDD, and debugging skills, and calling one beside its Pocock counterpart puts two skills
 * in competition at the same step. Adding a name here is a design decision, not a fix.
 */
const AGENT_SKILLS = {
	version: '0.6.17',
	called: [
		'security-and-hardening', 'doubt-driven-development', 'code-review-and-quality',
		'performance-optimization', 'source-driven-development', 'constraint-driven-development',
	],
};
/** Impeccable is one model-invocable skill; its commands travel as arguments. All surface work goes through it. */
const IMPECCABLE = { version: '4.10.0', skill: 'impeccable' };

/**
 * Skills from two repositories that are not plugins, so setup installs them with the `skills`
 * CLI and `payload/skills.json` is the manifest. Neither publishes a version: `readAt` is the
 * commit each was read at. `called` is what a flow may call through the Skill tool, and only
 * feature-flow's grill does. `routed` is what ROUTING.md sends work to and no flow calls.
 * Everything else the two repositories ship is left out on purpose: see payload/openspec/README.md.
 */
const LAYERS = {
	repo: 'jamiemill/layers-skills',
	readAt: 'a201dc8c2011940b9d93934abb0f40c3b226c7ca',
	called: ['layers-intro', 'layers-conceptual-model', 'layers-interaction-flow'],
	routed: ['layers-orient', 'layers-observed-behaviour', 'layers-user-needs', 'layers-product-strategy'],
};
const FROST = {
	repo: 'bradfrost/skills',
	readAt: '1b757ff0ac1f5f34530702ddc73c059f7f329524',
	called: [] as string[],
	routed: ['ds-adoption-plan', 'ds-ai-rails', 'ds-inspection', 'ds-token-architecture'],
};
/** Every skill a person can be pointed at by slash command: all of Layers, and Frost's four. */
const ROUTED_COMMANDS = new Set([...LAYERS.called, ...LAYERS.routed, ...FROST.routed]);
/** Skills the two sources ship that would be a second tool at a step, or would edit a surface. */
const LEFT_OUT = [
	'layers-domain', 'layers-surface', 'ds-ascii', 'product-inspection', 'vibe-killer',
	'product-to-storybook', 'storybook-to-product', 'setup-brad-frost-skills',
	'limits-setup', 'limits-sessions', 'limits-quiet-hours', 'limits-endings', 'limits-energy',
];

/**
 * Claude Code ships a built-in skill also named code-review, so the bare name can reach the
 * wrong one. Flows call Pocock's by its full name, and the bare name is not callable.
 */
const POCOCK_CODE_REVIEW = 'mattpocock-skills:code-review';
const CALLABLE = [
	...ROSTER.modelInvoked.map((s) => (s === 'code-review' ? POCOCK_CODE_REVIEW : s)),
	...AGENT_SKILLS.called,
	IMPECCABLE.skill,
	...LAYERS.called,
];
const STAMP = `Written against mattpocock-skills ${ROSTER.version}, agent-skills ${AGENT_SKILLS.version}, and impeccable ${IMPECCABLE.version}.`;

/** Harness built-ins a flow may offer the human; every other command is a Pocock skill, OpenSpec, impeccable, or a routed skill. */
const HARNESS_COMMANDS = new Set(['clear', 'compact', 'model', 'effort', 'add-dir']);
/** Names upstream renamed or this level retired. Their presence means an instruction rotted. */
const RETIRED_TERMS = ['CONTEXT.md', 'CONTEXT-MAP.md', 'to-prd', 'to-issues', '/diagnose', 'mattpocock-bridge'];

/** The payload is the one workflow: it was the `minimal` level until 0.10.0 removed the other two. */
const MINIMAL = join(import.meta.dir, '..', 'plugins', 'workflows', 'payload');
const SCHEMAS = join(MINIMAL, 'openspec', 'schemas');
const AGENTS = join(MINIMAL, 'agents');

const subdirs = (d: string): string[] =>
	existsSync(d) ? readdirSync(d).filter((n) => statSync(join(d, n)).isDirectory()).sort() : [];
const filesUnder = (d: string): string[] =>
	readdirSync(d).flatMap((n) => {
		const p = join(d, n);
		return statSync(p).isDirectory() ? filesUnder(p) : [p];
	});

interface Artifact {
	id: string;
	generates: string;
	template: string;
	instruction: string;
	requires?: string[];
}
interface Schema {
	name: string;
	version: number;
	description: string;
	artifacts: Artifact[];
	apply: { requires: string[]; tracks: string; instruction: string };
}

const readSchema = (name: string): Schema =>
	Bun.YAML.parse(readFileSync(join(SCHEMAS, name, 'schema.yaml'), 'utf8')) as Schema;
const textOf = (paths: string[]): string => paths.map((p) => readFileSync(p, 'utf8')).join('\n');
const schemaText = (name: string): string => textOf(filesUnder(join(SCHEMAS, name)));

const SKILL_NAME = `"(?:${POCOCK_CODE_REVIEW}|[a-z0-9-]+)"`;
/**
 * The one phrase a minimal schema may use to call a skill. Every other mention of the Skill
 * tool is a defect: a call this phrase does not match would drop out of the roster check
 * unseen, so skillCalls and nonCanonicalSkillCalls both read this single pattern.
 */
const CALL_PHRASE = new RegExp(
	`[Cc]all the Skill tool (?:with|twice, for|three times, for) (${SKILL_NAME}(?:(?:,| and|, and) ${SKILL_NAME})*)`,
	'g',
);
const flatten = (text: string): string => text.replace(/\s+/g, ' ');

/** Every skill a text calls through the canonical phrase. */
function skillCalls(text: string): string[] {
	return [...flatten(text).matchAll(CALL_PHRASE)].flatMap((m) =>
		[...m[1].matchAll(/"([a-z0-9:-]+)"/g)].map((n) => n[1]),
	);
}

/** A snippet for every mention of the Skill tool that no canonical call phrase covers. */
function nonCanonicalSkillCalls(text: string): string[] {
	const flat = flatten(text);
	const covered = [...flat.matchAll(CALL_PHRASE)].map((m) => [m.index ?? 0, (m.index ?? 0) + m[0].length]);
	const stray: string[] = [];
	for (const m of flat.matchAll(/Skill tool/g)) {
		const at = m.index ?? 0;
		if (!covered.some(([from, to]) => at >= from && at < to)) stray.push(flat.slice(Math.max(0, at - 9), at + 60).trim());
	}
	return stray;
}

/**
 * Every slash command a text offers. The lookbehind rejects path separators (`docs/adr`,
 * `<change>/research`, `https://`) so only a command a person would type is returned.
 */
function slashCommands(text: string): string[] {
	return [...text.matchAll(/(?<![\w/.:<>\]-])\/([a-z][a-z0-9-]*(?::[a-z0-9-]+)?)/g)].map((m) => m[1]);
}

/** The skills OpenSpec 2.x installs (`openspec update` lists these names); the `/opsx:*` commands are gone. */
const OPENSPEC_SKILLS = new Set([
	'openspec-propose',
	'openspec-explore',
	'openspec-apply-change',
	'openspec-update-change',
	'openspec-sync-specs',
	'openspec-archive-change',
	'openspec-new-change',
	'openspec-continue-change',
	'openspec-ff-change',
	'openspec-verify-change',
	'openspec-bulk-archive-change',
	'openspec-onboard',
	// The router OpenSpec 2.2 added: every profile installs it.
	'openspec',
]);

function isAllowedCommand(cmd: string): boolean {
	const bare = cmd.replace(/^mattpocock-skills:/, '');
	return (
		ROSTER.userInvoked.includes(bare) ||
		OPENSPEC_SKILLS.has(cmd) ||
		HARNESS_COMMANDS.has(cmd) ||
		cmd === 'impeccable' ||
		ROUTED_COMMANDS.has(cmd)
	);
}

const flows = subdirs(SCHEMAS).filter((n) => n.endsWith('-flow'));

describe('the scanners themselves', () => {
	test('skillCalls reads one and two-skill calls, across line breaks', () => {
		expect(skillCalls('Call the Skill tool twice, for "grilling" and\n      "domain-modeling". Then call the Skill tool with "tdd".')).toEqual([
			'grilling',
			'domain-modeling',
			'tdd',
		]);
	});

	test('nonCanonicalSkillCalls flags every phrasing skillCalls would drop', () => {
		const probes = [
			'Call the Skill tool with `grill-with-docs`.',
			"Call the Skill tool with 'tdd'.",
			'Call the Skill tool with tdd.',
			'Call the Skill tool with "mattpocock-skills:retro".',
			'Call the Skill tool four times, for "tdd" and "pr".',
		];
		for (const probe of probes) expect(nonCanonicalSkillCalls(probe)).toHaveLength(1);
	});

	test('nonCanonicalSkillCalls passes the canonical forms, across line breaks', () => {
		const canonical = [
			'Call the Skill tool with "tdd".',
			'call the Skill tool with\n      "tdd".',
			'Call the Skill tool twice, for "grilling" and\n      "domain-modeling".',
			'Call the Skill tool three times, for "tdd", "pr", and\n"wizard".',
		];
		for (const text of canonical) expect(nonCanonicalSkillCalls(text)).toEqual([]);
		expect(skillCalls(canonical[3])).toEqual(['tdd', 'pr', 'wizard']);
	});

	test('slashCommands finds commands and ignores paths and URLs', () => {
		expect(
			slashCommands('Offer `/retro`, then /openspec-apply-change <change>. Not docs/adr/, <change>/research/, or https://x.dev/a.'),
		).toEqual(['retro', 'openspec-apply-change']);
	});

	test('isAllowedCommand accepts the installed Layers and Frost skills and none that were left out', () => {
		expect(isAllowedCommand('layers-orient')).toBe(true);
		expect(isAllowedCommand('ds-adoption-plan')).toBe(true);
		expect(LEFT_OUT.filter(isAllowedCommand)).toEqual([]);
	});

	test('isAllowedCommand accepts only the exact OpenSpec 2.0 skill names', () => {
		expect(isAllowedCommand('openspec-apply-change')).toBe(true);
		expect(isAllowedCommand('openspec-apply')).toBe(false);
		expect(isAllowedCommand('opsx:apply')).toBe(false);
	});
});

describe('shipped names stay disjoint from retired ones', () => {
	test('no schema or agent the payload ships is also listed as retired', () => {
		const retired = JSON.parse(readFileSync(join(MINIMAL, 'retired.json'), 'utf8'));
		const gone = new Set<string>([...retired.schemas, ...retired.agents]);
		const mine = [...subdirs(SCHEMAS), ...readdirSync(AGENTS)];
		expect(mine.filter((n) => gone.has(n))).toEqual([]);
	});
});

test('bugfix-flow keeps its name and its diagnose artifact, so in-flight changes resolve', () => {
	expect(flows).toContain('bugfix-flow');
	expect(readSchema('bugfix-flow').artifacts[0].id).toBe('diagnose');
});

describe.each(flows)('%s', (name) => {
	const schema = readSchema(name);
	const ids = schema.artifacts.map((a) => a.id);

	test('name matches its directory', () => {
		expect(schema.name).toBe(name);
	});

	test('description stamps the three upstream versions', () => {
		expect(schema.description).toContain(STAMP);
	});

	test('artifact ids are unique', () => {
		expect(new Set(ids).size).toBe(ids.length);
	});

	test('each artifact requires only artifacts declared before it, so the graph is acyclic', () => {
		const seen = new Set<string>();
		for (const a of schema.artifacts) {
			expect((a.requires ?? []).filter((r) => !seen.has(r))).toEqual([]);
			seen.add(a.id);
		}
	});

	test('every referenced template exists', () => {
		const missing = schema.artifacts.filter((a) => !existsSync(join(SCHEMAS, name, 'templates', a.template)));
		expect(missing.map((a) => a.template)).toEqual([]);
	});

	test('apply requires declared artifacts and tracks a generated file', () => {
		expect(schema.apply.requires.filter((r) => !ids.includes(r))).toEqual([]);
		expect(schema.artifacts.map((a) => a.generates)).toContain(schema.apply.tracks);
	});

	test('a specs artifact, when present, generates under specs/', () => {
		const specs = schema.artifacts.find((a) => a.id === 'specs');
		if (specs) expect(specs.generates).toBe('specs/**/*.md');
	});

	test('every checkbox in a template uses the exact "- [ ] " form', () => {
		const bad: string[] = [];
		for (const p of filesUnder(join(SCHEMAS, name, 'templates'))) {
			for (const line of readFileSync(p, 'utf8').split('\n')) {
				if (/^\s*[-*]\s*\[/.test(line) && !/^- \[ \] /.test(line)) bad.push(`${relative(SCHEMAS, p)}: ${line}`);
			}
		}
		expect(bad).toEqual([]);
	});

	test('calls only pinned skills, in the canonical phrasing', () => {
		const text = schemaText(name);
		expect(nonCanonicalSkillCalls(text)).toEqual([]);
		expect(skillCalls(text).filter((s) => !CALLABLE.includes(s))).toEqual([]);
		expect(text.match(/\binvoke\b/gi) ?? []).toEqual([]);
	});

	test("calls Pocock's code-review by its full name, never the built-in's bare one", () => {
		expect(skillCalls(schemaText(name))).not.toContain('code-review');
	});

	test('every impeccable call says what to pass', () => {
		const flat = flatten(schemaText(name));
		const bare = [...flat.matchAll(/Skill tool with "impeccable"(.{0,24})/g)].filter((m) => !/^,? passing/.test(m[1]));
		expect(bare.map((m) => m[0])).toEqual([]);
	});

	test('calls Layers only from the feature grill, and never a skill that was left out', () => {
		const schemaCalls = skillCalls(schemaText(name));
		expect(schemaCalls.filter((s) => LEFT_OUT.includes(s))).toEqual([]);
		for (const a of schema.artifacts) {
			const layers = skillCalls(a.instruction).filter((s) => LAYERS.called.includes(s));
			expect(layers).toEqual(name === 'feature-flow' && a.id === 'grill' ? LAYERS.called : []);
		}
		expect(skillCalls(schema.apply.instruction).filter((s) => LAYERS.called.includes(s))).toEqual([]);
	});

	test('hands no surface work to a human', () => {
		expect(schemaText(name).match(/hand-off/gi) ?? []).toEqual([]);
	});

	test('offers only Pocock user-invoked commands, OpenSpec, harness built-ins, impeccable, or a routed skill', () => {
		expect(slashCommands(schemaText(name)).filter((c) => !isAllowedCommand(c))).toEqual([]);
	});

	test('names no retired term', () => {
		const text = schemaText(name);
		expect(RETIRED_TERMS.filter((t) => text.includes(t))).toEqual([]);
	});
});

describe('planning may live in a store, outside the code repository', () => {
	/**
	 * In a repository whose config names a store, creating openspec/changes/ or openspec/specs/
	 * makes OpenSpec drop the store: line and plan locally from then on, with no error. So no
	 * flow may spell a write target as a repository-relative path.
	 */
	test('no flow or agent spells a repository-relative change path', () => {
		const hits = [...filesUnder(SCHEMAS), ...filesUnder(AGENTS)].filter((p) => readFileSync(p, 'utf8').includes('openspec/changes/'));
		expect(hits.map((p) => relative(MINIMAL, p))).toEqual([]);
	});

	test('the design agent takes its template from a command that follows the store', () => {
		const text = textOf(filesUnder(AGENTS));
		expect(text).not.toContain('openspec templates');
		expect(flatten(text)).toContain('openspec instructions design --change');
	});

	test('the config context forbids creating the two folders beside a store: line', () => {
		const cfg = Bun.YAML.parse(readFileSync(join(MINIMAL, 'openspec', 'config.yaml.example'), 'utf8')) as { context: string };
		expect(flatten(cfg.context)).toContain('never create openspec/specs/ or openspec/changes/');
	});
});

describe('flow-design agent', () => {
	const path = join(AGENTS, 'flow-design.md');

	test('exists', () => {
		expect(existsSync(path)).toBe(true);
	});

	test('frontmatter pins the top model and names its tools', () => {
		const raw = readFileSync(path, 'utf8');
		const fm = Bun.YAML.parse(raw.split(/^---$/m)[1]) as Record<string, string>;
		expect(fm.name).toBe('flow-design');
		expect(fm.description.length).toBeGreaterThan(0);
		expect(fm.tools).toContain('Read');
		expect(fm.tools).toContain('Skill');
		expect(fm.model).toBe('opus');
		expect(fm.effort).toBe('xhigh');
	});

	/** doubt-driven-development spawns its own reviewer, so it runs in the main session and never here. */
	test('calls only model-invoked Pocock skills and names no retired term', () => {
		const text = readFileSync(path, 'utf8');
		expect(nonCanonicalSkillCalls(text)).toEqual([]);
		expect(skillCalls(text).filter((s) => !ROSTER.modelInvoked.includes(s))).toEqual([]);
		expect(text.match(/\binvoke\b/gi) ?? []).toEqual([]);
		expect(slashCommands(text).filter((c) => !isAllowedCommand(c))).toEqual([]);
		expect(RETIRED_TERMS.filter((t) => text.includes(t))).toEqual([]);
	});
});

describe('minimal level as shipped', () => {
	const EXPECTED = ['bugfix-flow', 'feature-flow', 'rapid-flow', 'refactor-flow', 'setup-flow', 'spike-flow', 'upgrade-flow'];

	test('ships exactly the seven flows', () => {
		expect(subdirs(SCHEMAS)).toEqual(EXPECTED);
	});

	test('every pinned agent-skill is called by some flow, and impeccable by every flow', () => {
		const calls = new Set(flows.flatMap((f) => skillCalls(schemaText(f))));
		expect(AGENT_SKILLS.called.filter((s) => !calls.has(s))).toEqual([]);
		expect(flows.filter((f) => !skillCalls(schemaText(f)).includes(IMPECCABLE.skill))).toEqual([]);
	});

	test('settings enable exactly the three plugins the flows call', () => {
		const settings = JSON.parse(readFileSync(join(MINIMAL, 'settings.json'), 'utf8'));
		expect(Object.keys(settings.enabledPlugins).sort()).toEqual([
			'agent-skills@addy-agent-skills',
			'impeccable@impeccable',
			'mattpocock-skills@claude-plugins-official',
		]);
		expect(Object.keys(settings.extraKnownMarketplaces).sort()).toEqual(['addy-agent-skills', 'impeccable']);
	});

	test('the payload holds nothing but the workflow', () => {
		expect(readdirSync(MINIMAL).filter((n) => !n.startsWith('.')).sort()).toEqual([
			'agents', 'openspec', 'retired.json', 'settings.json', 'skills.json',
		]);
	});

	test('skills.json names exactly the Layers and Frost skills the flows call or the router offers', () => {
		const manifest = JSON.parse(readFileSync(join(MINIMAL, 'skills.json'), 'utf8'));
		expect(manifest).toEqual({ sources: [LAYERS, FROST] });
		const all = manifest.sources.flatMap((s: { called: string[]; routed: string[] }) => [...s.called, ...s.routed]);
		expect(new Set(all).size).toBe(all.length);
		expect(all.filter((s: string) => LEFT_OUT.includes(s))).toEqual([]);
	});

	test('the feature grill settles the model and flow before impeccable shapes the surface', () => {
		const grill = flatten(readSchema('feature-flow').artifacts[0].instruction);
		expect(grill.indexOf('"layers-intro"')).toBeGreaterThan(-1);
		expect(grill.indexOf('"layers-intro"')).toBeLessThan(grill.indexOf('"impeccable"'));
		expect(grill.indexOf('"impeccable"')).toBeLessThan(grill.indexOf('"grilling"'));
		expect(readSchema('feature-flow').description).toContain(`layers-skills commit ${LAYERS.readAt.slice(0, 7)}`);
		const template = (file: string) => readFileSync(join(SCHEMAS, 'feature-flow', 'templates', file), 'utf8');
		expect(template('grill.md')).toContain('## Model and flow');
		expect(grill).toContain('docs/layers/conceptual-model.md');
		expect(grill).toContain('docs/layers/interaction-flow.md');
		expect(template('tasks.md')).toContain("grill.md's breadboard");
		expect(flatten(readFileSync(join(AGENTS, 'flow-design.md'), 'utf8'))).toContain('Model and flow and Surface sections');
	});

	test('the router offers every routed skill, and every Layers route loads layers-intro first', () => {
		const text = readFileSync(join(MINIMAL, 'openspec', 'ROUTING.md'), 'utf8');
		const offered = new Set(slashCommands(text));
		expect([...LAYERS.routed, ...FROST.routed].filter((s) => !offered.has(s))).toEqual([]);
		for (const row of text.split('\n').filter((l) => l.startsWith('|') && l.includes('/layers-orient') && !l.includes('docs/layers/'))) {
			expect(row.indexOf('/layers-intro')).toBeGreaterThan(-1);
			expect(row.indexOf('/layers-intro')).toBeLessThan(row.indexOf('/layers-orient'));
		}
	});

	test('the router gives every Layers skill that produces decisions a file under docs/layers/', () => {
		const text = readFileSync(join(MINIMAL, 'openspec', 'ROUTING.md'), 'utf8');
		const saving = [...LAYERS.called, ...LAYERS.routed].filter((s) => s !== 'layers-intro');
		for (const skill of saving) {
			expect(text).toContain(`| \`/${skill}\` | \`docs/layers/${skill.replace('layers-', '')}.md\``);
		}
	});

	test('no shipped file names a skill that was left out as something to call or run', () => {
		const hits: string[] = [];
		for (const p of [...filesUnder(SCHEMAS), ...filesUnder(AGENTS), join(MINIMAL, 'openspec', 'ROUTING.md')]) {
			const text = readFileSync(p, 'utf8');
			for (const s of LEFT_OUT) if (slashCommands(text).includes(s) || skillCalls(text).includes(s)) hits.push(`${relative(MINIMAL, p)}: ${s}`);
		}
		expect(hits).toEqual([]);
	});

	test('ships exactly the flow-design agent', () => {
		expect(readdirSync(AGENTS).sort()).toEqual(['flow-design.md']);
	});

	test('the config default exists, defines proposal, and carries the one proposal rule', () => {
		const cfg = Bun.YAML.parse(readFileSync(join(MINIMAL, 'openspec', 'config.yaml.example'), 'utf8')) as {
			schema: string;
			rules: Record<string, string[]>;
		};
		expect(cfg.schema).toBe('feature-flow');
		expect(readSchema(cfg.schema).artifacts.map((a) => a.id)).toContain('proposal');
		expect(Object.keys(cfg.rules)).toEqual(['proposal']);
	});

	/**
	 * `config` is the 0.7.0 example's rules and apply guidance, verbatim. Setup drops a user's
	 * entry only on an exact match, so one edited character here silently stops the drop.
	 */
	test('retired.json lists what the level no longer ships', () => {
		const retired = JSON.parse(readFileSync(join(MINIMAL, 'retired.json'), 'utf8'));
		expect(retired).toEqual({
			schemas: [
				'mattpocock-bridge',
				// The `standard` and `advanced` levels, removed in 0.10.0.
				'craft-driven', 'surface-driven',
				'feature', 'bugfix', 'refactor', 'rapid', 'setup', 'spike', 'upgrade', 'hotfix', 'app-release',
			],
			agents: [
				'bridge-design-gate.md', 'code-review-spec.md', 'code-review-standards.md',
				'craft-design-gate.md', 'verification-reviewer.md',
				'design-gate.md', 'review-gate.md', 'taste-preflight.md', 'apple-design-gate.md',
			],
			config: {
				rules: {
					diagnose: ['Confirm the seam for the regression test with the user before marking this artifact done.'],
					surface: ['Name the visitor mode from the surface itself, not from what the product sells.'],
					design: [
						'Confirm the Seams table with the user before marking this artifact done.',
						'Check TOOLS.md for a local wrapper or an already-installed library covering this capability before proposing a new dependency.',
					],
					tasks: [
						'Apply the ready-for-agent label to every published slice.',
						'A slice changing a command, script, dependency, package manager, runtime version, directory convention, or deploy target updates TOOLS.md in the same slice and refreshes its Last verified date. Documentation deferred to a later slice is documentation that does not land.',
					],
				},
				guidance: {
					apply: [
						'Take commands from TOOLS.md rather than from habit; the package manager it records is the one the lockfile resolved.',
						'Run the affected test files as you go; run the full suite once the slice is done.',
						'Where the slice changed TOOLS.md facts, run the mapping-project-tooling drift check before committing.',
						'On a UI slice, run the impeccable detector before review and fix what it reports.',
					],
				},
			},
		});
		expect(retired.schemas.filter((s: string) => subdirs(SCHEMAS).includes(s))).toEqual([]);
	});

	test('no file outside retired.json names a retired term', () => {
		const hits: string[] = [];
		for (const p of filesUnder(MINIMAL)) {
			if (p.endsWith('retired.json')) continue;
			const text = readFileSync(p, 'utf8');
			for (const t of RETIRED_TERMS) if (text.includes(t)) hits.push(`${relative(MINIMAL, p)}: ${t}`);
		}
		expect(hits).toEqual([]);
	});

	test('the router offers only allowed commands and names every shipped flow and no other', () => {
		const text = readFileSync(join(MINIMAL, 'openspec', 'ROUTING.md'), 'utf8');
		expect(slashCommands(text).filter((c) => !isAllowedCommand(c))).toEqual([]);
		const named = [...text.matchAll(/`([a-z]+-flow)`/g)].map((m) => m[1]);
		expect([...new Set(named)].sort()).toEqual(EXPECTED);
	});
});
