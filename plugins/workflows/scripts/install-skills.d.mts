// Hand-written ambient declarations for install-skills.mjs, kept in sync manually.

export interface RunResult {
	status: number;
	stdout: string;
	stderr: string;
}

export type InstallSkillsRunner = (cmd: string, args: string[], cwd?: string) => RunResult;

export interface InstallSkillsPlan {
	skills?: {
		install: Array<{ repo: string; skills: string[] }>;
		skip: Array<{ name: string; reason: string }>;
	};
}

export interface InstallSkillsResult {
	installed: string[];
	blocked: Array<{ repo: string; skills: string[]; reason: string }>;
	skipped: Array<{ name: string; reason: string }>;
}

/** The pinned `skills` CLI release, as `npx` takes it. */
export const SKILLS_CLI: string;

export function defaultRun(cmd: string, args: string[], cwd?: string): RunResult;

/**
 * Installs the plan's skills into `repoRoot` at project scope, one `skills add` per source.
 * A failing source is recorded in `blocked` and the run continues.
 */
export function installSkills(plan: InstallSkillsPlan, repoRoot: string, options?: { run?: InstallSkillsRunner }): InstallSkillsResult;
