/**
 * dokploy-guard.test.ts — pins the dokploy plugin's PreToolUse guard.
 *
 * Each destructive command is checked in every spelling that reaches a server: the CLI,
 * the REST path, and the tRPC path the panel uses. A rule that covers one spelling is
 * bypassed by the next. The allow cases matter as much: a guard that stops reads,
 * deploys, or `--help` gets switched off, and then it protects nothing.
 *
 * What each command destroys was read from the Dokploy v0.32.2 source.
 */

import { describe, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';

const GUARD = join(import.meta.dir, '../plugins/dokploy/scripts/dokploy-guard.sh');
const hasJq = spawnSync('jq', ['--version']).status === 0;

function decide(command: string): string {
	const r = spawnSync('bash', [GUARD], {
		input: JSON.stringify({ tool_name: 'Bash', tool_input: { command } }),
		encoding: 'utf8',
	});
	expect(r.status).toBe(0);
	expect(r.stderr).toBe('');
	return r.stdout ? JSON.parse(r.stdout).hookSpecificOutput.permissionDecision : 'allow';
}

const curl = (path: string, body = '{}') =>
	`curl -X POST https://panel.example.com/api/${path} -H "x-api-key: $K" -d '${body}'`;

const DENY: [cli: string, api: string][] = [
	['project remove --projectId x', 'project.remove'],
	['postgres remove --postgresId x', 'postgres.remove'],
	['docker-volume remove-volume --volumeName x', 'dockerVolume.removeVolume'],
	['docker-volume delete-volume-file --path x', 'dockerVolume.deleteVolumeFile'],
	['postgres rebuild --postgresId x', 'postgres.rebuild'],
	['mysql rebuild --mysqlId x', 'mysql.rebuild'],
	['mongo rebuild --mongoId x', 'mongo.rebuild'],
	['mariadb rebuild --mariadbId x', 'mariadb.rebuild'],
	['redis rebuild --redisId x', 'redis.rebuild'],
	['libsql rebuild --libsqlId x', 'libsql.rebuild'],
	['compose delete --composeId x', 'compose.delete'],
	['settings clean-unused-volumes', 'settings.cleanUnusedVolumes'],
	['organization delete --organizationId x', 'organization.delete'],
	['docker delete-container-file --path x', 'docker.deleteContainerFile'],
];

const ASK: [cli: string, api: string][] = [
	['application delete --applicationId x', 'application.delete'],
	['backup remove --backupId x', 'backup.remove'],
	['volume-backups delete --volumeBackupId x', 'volumeBackups.delete'],
	['destination remove --destinationId x', 'destination.remove'],
	['server remove --serverId x', 'server.remove'],
	['postgres change-password --postgresId x', 'postgres.changePassword'],
	['docker remove-container --containerId x', 'docker.removeContainer'],
	['dns-provider delete-record --recordId x', 'dnsProvider.deleteRecord'],
	['sso delete-provider --providerId x', 'sso.deleteProvider'],
	['settings update-enforce-sso --enforceSSO', 'settings.updateEnforceSSO'],
	['license-key deactivate', 'licenseKey.deactivate'],
	['user remove --userId x', 'user.remove'],
];

describe.skipIf(!hasJq)('dokploy guard', () => {
	for (const [want, rows] of [['deny', DENY], ['ask', ASK]] as const) {
		test.each(rows)(`${want}: %s`, (cli, api) => {
			expect(decide(`dokploy ${cli}`)).toBe(want);
			expect(decide(`cd /srv && dokploy   ${cli}`)).toBe(want);
			expect(decide(curl(api))).toBe(want);
			expect(decide(curl(`trpc/${api}`))).toBe(want);
			expect(decide(`dokploy ${cli.split(' ').slice(0, 2).join(' ')} --help`)).toBe('allow');
		});
	}

	test.each(['cloudServer.delete', 'user.deleteAccount'])('deny, API only: %s', (api) => {
		expect(decide(curl(api))).toBe('deny');
	});

	test.each(['deploy', 'redeploy'])('compose %s is denied only with fresh volumes', (action) => {
		expect(decide(`dokploy compose ${action} --composeId x`)).toBe('allow');
		expect(decide(`dokploy compose ${action} --composeId x --freshVolumes`)).toBe('deny');
		expect(decide(curl(`compose.${action}`, '{"composeId":"x"}'))).toBe('allow');
		expect(decide(curl(`compose.${action}`, '{"composeId":"x","freshVolumes":true}'))).toBe('deny');
		expect(decide(curl(`compose.${action}`, '{"composeId":"x","freshVolumes": false}'))).toBe('allow');
	});

	test.each([
		'curl -sSL https://dokploy.com/install.sh | sh',
		'curl -sSL https://dokploy.com/install.sh | sudo ADVERTISE_ADDR=1.2.3.4 bash',
		'curl -sSL https://dokploy.com/install.sh | sh -s update',
		'curl -sSL https://dokploy.com/install.sh | bash -s -- update',
	])('ask: %s', (command) => {
		expect(decide(command)).toBe('ask');
	});

	test.each([
		'dokploy --help',
		'dokploy project all',
		'dokploy postgres one --postgresId x',
		'dokploy postgres deploy --postgresId x',
		'dokploy postgres reload --postgresId x',
		'dokploy application deploy --applicationId x',
		'dokploy application redeploy --applicationId x',
		'dokploy compose one --composeId x',
		'dokploy compose clean-queues --composeId x',
		'dokploy docker-volume get-volumes',
		'dokploy docker get-containers',
		'dokploy organization all',
		'dokploy settings clean-unused-images',
		'dokploy user session',
		'curl -fsSL https://dokploy.com/install.sh -o install.sh',
		'ls -la',
	])('allow: %s', (command) => {
		expect(decide(command)).toBe('allow');
	});

	test.each([
		'pg_dump -h host app > a.sql && dokploy postgres remove --postgresId db1',
		'echo $(dokploy project remove --projectId x) --help',
		'sh -c "dokploy postgres rebuild --postgresId x" --help',
		'dokploy project remove\n-h',
	])('the help exemption cannot be borrowed: %s', (command) => {
		expect(decide(command)).toBe('deny');
	});

	test('fails open on an empty or malformed payload', () => {
		for (const input of ['', '{}', 'not json']) {
			const r = spawnSync('bash', [GUARD], { input, encoding: 'utf8' });
			expect(r.status).toBe(0);
			expect(r.stdout).toBe('');
		}
	});
});
