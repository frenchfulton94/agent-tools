import { readFileSync } from 'node:fs';
import { isMain } from './lib/cli.mjs';
import { runCommand } from './lib/run.mjs';

/** The release of the `skills` CLI this was checked against. Pinned so a run is repeatable. */
export const SKILLS_CLI = 'skills@1.13.1';

/** Default runner: the shared `runCommand`, in the repository. Injected in tests so none shells out to `npx`. */
export function defaultRun(cmd, args, cwd) {
	return runCommand(cmd, args, { cwd });
}

/**
 * Installs the plan's skills into the repository, one `skills add` per source repository.
 *
 * These sources are plain skill repositories, not plugins, so `claude plugin install` cannot
 * reach them. The `skills` CLI copies each named skill into `.claude/skills/<name>/` and
 * records its source and hash in `skills-lock.json`, both of which the user commits.
 *
 * - No `-g`: a project command writes to the project, never the home directory.
 * - `--skill` per name: a source ships skills the workflow deliberately leaves out.
 * - `--no-telemetry`: the CLI reports installs to its registry otherwise.
 *
 * A source that fails is recorded as blocked with the CLI's own last line, and the run goes
 * on. Whether each skill really landed is verify's to say, from the files.
 */
export function installSkills(plan, repoRoot, { run = defaultRun } = {}) {
	const installed = [];
	const blocked = [];
	for (const source of plan.skills?.install ?? []) {
		const args = ['--yes', SKILLS_CLI, 'add', source.repo];
		for (const name of source.skills) args.push('--skill', name);
		args.push('--agent', 'claude-code', '--yes', '--no-telemetry');
		const r = run('npx', args, repoRoot);
		if (r.status === 0) {
			installed.push(...source.skills);
		} else {
			const lines = (r.stderr || r.stdout || 'skills add failed').trim().split('\n');
			blocked.push({ repo: source.repo, skills: source.skills, reason: lines[lines.length - 1].trim() });
		}
	}
	return { installed, blocked, skipped: plan.skills?.skip ?? [] };
}

if (isMain(import.meta.url)) {
	const plan = JSON.parse(readFileSync(0, 'utf8'));
	console.log(JSON.stringify(installSkills(plan, process.argv[2] ?? process.cwd()), null, 2));
}
