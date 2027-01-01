import { describe, expect, test } from 'bun:test';
// @ts-expect-error untyped .mjs module
import { installSkills, SKILLS_CLI } from '../plugins/workflows/scripts/install-skills.mjs';

type Call = { cmd: string; args: string[]; cwd?: string };

/** A runner that records every call and answers from `reply`, so no test reaches `npx`. */
function recorder(reply: (call: Call) => { status: number; stdout?: string; stderr?: string }) {
	const calls: Call[] = [];
	const run = (cmd: string, args: string[], cwd?: string) => {
		const call = { cmd, args, cwd };
		calls.push(call);
		return { stdout: '', stderr: '', ...reply(call) };
	};
	return { calls, run };
}

const plan = {
	skills: {
		install: [
			{ repo: 'jamiemill/layers-skills', skills: ['layers-intro', 'layers-orient'] },
			{ repo: 'bradfrost/skills', skills: ['ds-ai-rails'] },
		],
		skip: [{ name: 'ds-inspection', reason: 'already in this repository' }],
	},
};

describe('installSkills', () => {
	test('runs one pinned skills add per repository, in the repository, naming each skill', () => {
		const { calls, run } = recorder(() => ({ status: 0 }));
		const result = installSkills(plan, '/repo', { run });
		expect(calls).toEqual([
			{
				cmd: 'npx',
				args: [
					'--yes', SKILLS_CLI, 'add', 'jamiemill/layers-skills',
					'--skill', 'layers-intro', '--skill', 'layers-orient',
					'--agent', 'claude-code', '--yes', '--no-telemetry',
				],
				cwd: '/repo',
			},
			{
				cmd: 'npx',
				args: ['--yes', SKILLS_CLI, 'add', 'bradfrost/skills', '--skill', 'ds-ai-rails', '--agent', 'claude-code', '--yes', '--no-telemetry'],
				cwd: '/repo',
			},
		]);
		expect(result).toEqual({
			installed: ['layers-intro', 'layers-orient', 'ds-ai-rails'],
			blocked: [],
			skipped: [{ name: 'ds-inspection', reason: 'already in this repository' }],
		});
	});

	test('pins the CLI to an exact release', () => {
		expect(SKILLS_CLI).toMatch(/^skills@\d+\.\d+\.\d+$/);
	});

	test('never installs machine-wide and never installs every skill a repository ships', () => {
		const { calls, run } = recorder(() => ({ status: 0 }));
		installSkills(plan, '/repo', { run });
		const flags = calls.flatMap((c) => c.args);
		for (const banned of ['-g', '--global', '--all', '*']) expect(flags).not.toContain(banned);
	});

	test('a repository that fails is blocked with the CLI\u2019s last line, and the next one still runs', () => {
		const { calls, run } = recorder((call) =>
			call.args.includes('jamiemill/layers-skills') ? { status: 1, stderr: 'Cloning repository\nfatal: could not resolve host\n' } : { status: 0 },
		);
		const result = installSkills(plan, '/repo', { run });
		expect(calls).toHaveLength(2);
		expect(result.installed).toEqual(['ds-ai-rails']);
		expect(result.blocked).toEqual([
			{ repo: 'jamiemill/layers-skills', skills: ['layers-intro', 'layers-orient'], reason: 'fatal: could not resolve host' },
		]);
	});

	test('a plan from before skills existed installs nothing', () => {
		const { calls, run } = recorder(() => ({ status: 0 }));
		expect(installSkills({}, '/repo', { run })).toEqual({ installed: [], blocked: [], skipped: [] });
		expect(calls).toEqual([]);
	});
});
