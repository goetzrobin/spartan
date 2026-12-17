import { readJson, type Tree, updateJson, writeJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { prompt } from 'enquirer';
import { settleRewrite, visitRewriteFiles } from '../generators/healthcheck/utils/rewrite-files';
import {
	hasAppliedMigration,
	hasConfigSettings,
	isRewriteSettled,
	recordAppliedMigration,
	REWRITE_MIGRATIONS,
	type RewriteMigration,
	startedOnMajor,
	startedOnOfNewWorkspace,
} from './applied-migrations';
import { backfillStyleInComponentsJson, getImportAlias, loadOrInitConfig } from './config';
import { recordHelmFiles } from './helm-files';
import { getCliPackageVersion } from './version-utils';

vi.mock('enquirer', () => ({ prompt: vi.fn() }));
vi.mock('./version-utils', async (importOriginal) => ({
	...(await importOriginal<typeof import('./version-utils')>()),
	getCliPackageVersion: vi.fn(() => '1.11.2'),
}));

const ANSWERS = {
	componentsPath: 'libs/ui',
	buildable: true,
	generateAs: 'library',
	importAlias: '@spartan-ng/helm',
	style: 'vega',
};

describe('the record of applied migrations in components.json', () => {
	let tree: Tree;

	const setBrainVersion = (version: string) =>
		updateJson(tree, 'package.json', (json) => ({ ...json, dependencies: { '@spartan-ng/brain': version } }));

	beforeEach(() => {
		tree = createTreeWithEmptyWorkspace();
		vi.mocked(prompt).mockReset().mockResolvedValue(ANSWERS);
		vi.mocked(getCliPackageVersion).mockReturnValue('1.11.2');
	});

	it('is empty without a components.json, and for one that does not have the key', () => {
		expect(hasAppliedMigration(tree, 'tabs-activation')).toBe(false);
		writeJson(tree, 'components.json', { componentsPath: 'libs/ui' });
		expect(hasAppliedMigration(tree, 'tabs-activation')).toBe(false);
	});

	it('adds a migration once, sorted, and keeps the settings', () => {
		writeJson(tree, 'components.json', { componentsPath: 'libs/x' });
		recordAppliedMigration(tree, 'tabs-activation');
		recordAppliedMigration(tree, 'resizable-sizes');
		recordAppliedMigration(tree, 'tabs-activation');
		recordAppliedMigration(tree, 'accordion-arrow-keys');

		expect(readJson(tree, 'components.json')).toEqual({
			componentsPath: 'libs/x',
			appliedMigrations: ['accordion-arrow-keys', 'resizable-sizes', 'tabs-activation'],
		});
		expect(hasAppliedMigration(tree, 'resizable-sizes')).toBe(true);
	});

	it('creates a components.json that holds only the record, which still counts as not configured', async () => {
		recordAppliedMigration(tree, 'tabs-activation');

		expect(readJson(tree, 'components.json')).toEqual({ appliedMigrations: ['tabs-activation'] });
		expect(hasConfigSettings(tree)).toBe(false);
		await expect(getImportAlias(tree, false)).resolves.toBe('@spartan-ng/helm');
		await backfillStyleInComponentsJson(tree);
		expect(readJson(tree, 'components.json').style).toBeUndefined();
	});

	describe('what a new workspace records', () => {
		it.each([
			['2.0 installed', '^2.0.0', '1.11.2', '2'],
			['a 2.0 prerelease installed', '2.0.0-next.3', '1.11.2', '2'],
			['1.x installed, whatever the CLI is', '^1.11.0', '2.0.0', null],
			['nothing installed yet and a 2.0 CLI', null, '2.1.0', '2'],
			['nothing installed yet and a 1.x CLI', null, '1.11.2', null],
		])('%s', (_, brain, cli, expected) => {
			if (brain !== null) setBrainVersion(brain);
			vi.mocked(getCliPackageVersion).mockReturnValue(cli);
			expect(startedOnOfNewWorkspace(tree)).toBe(expected);
		});
	});

	describe('the version of brain a new workspace is on', () => {
		const install = (version: string) =>
			writeJson(tree, 'node_modules/@spartan-ng/brain/package.json', { name: '@spartan-ng/brain', version });

		it.each(['catalog:', 'workspace:*', 'latest', 'github:spartan-ng/spartan', 'npm:@acme/brain@^2.0.0'])(
			'reads the installed version for %s, and writes no marker without one',
			(spec) => {
				vi.mocked(getCliPackageVersion).mockReturnValue('2.0.0');
				setBrainVersion(spec);
				expect(startedOnOfNewWorkspace(tree)).toBeNull();
				install('2.1.0');
				expect(startedOnOfNewWorkspace(tree)).toBe('2');
				install('1.11.3');
				expect(startedOnOfNewWorkspace(tree)).toBeNull();
			},
		);

		it('writes no marker for brain declared only in a nested package.json, unless it is installed', () => {
			vi.mocked(getCliPackageVersion).mockReturnValue('2.0.0');
			writeJson(tree, 'apps/web/package.json', { dependencies: { '@spartan-ng/brain': '^1.11.0' } });
			expect(startedOnOfNewWorkspace(tree)).toBeNull();
			install('2.0.0');
			expect(startedOnOfNewWorkspace(tree)).toBe('2');
		});

		it('prefers the installed version to the range', () => {
			setBrainVersion('^2.0.0');
			install('1.11.3');
			expect(startedOnOfNewWorkspace(tree)).toBeNull();
		});
	});

	describe('the startedOn marker', () => {
		it('settles every rewrite, and a rewrite added after components.json was created', async () => {
			setBrainVersion('^2.0.0');
			await loadOrInitConfig(tree, { angularCli: false });
			// A release after this workspace was created adds a rewrite the workspace has never heard of.
			const later = 'widget-default' as RewriteMigration;

			expect(startedOnMajor(tree)).toBe(2);
			for (const migration of [...REWRITE_MIGRATIONS, later]) expect(isRewriteSettled(tree, migration)).toBe(true);

			tree.write('libs/app/src/a.component.html', '<hlm-widget></hlm-widget>');
			const visited: string[] = [];
			const visit = visitRewriteFiles(tree, { primitives: ['widget'], migration: later }, (file) => visited.push(file));
			expect(visit).toBe('applied');
			expect(visited).toEqual([]);
			expect(readJson(tree, 'components.json').appliedMigrations).toBeUndefined();
		});

		it('settles nothing without it, or when it names 1.x', () => {
			expect(isRewriteSettled(tree, 'tabs-activation')).toBe(false);
			writeJson(tree, 'components.json', { componentsPath: 'libs/ui', startedOn: '1' });
			expect(startedOnMajor(tree)).toBe(1);
			expect(isRewriteSettled(tree, 'tabs-activation')).toBe(false);
		});

		it('reads the list an earlier prerelease wrote as before: what it names is settled, nothing else', () => {
			writeJson(tree, 'components.json', {
				componentsPath: 'libs/ui',
				appliedMigrations: ['accordion-arrow-keys', 'resizable-sizes', 'tabs-activation'],
			});

			expect(isRewriteSettled(tree, 'tabs-activation')).toBe(true);
			expect(isRewriteSettled(tree, 'sheet-side')).toBe(false);
		});

		it('is not written for an upgraded workspace a health check ran on first: later rewrites still run once', async () => {
			setBrainVersion('^2.0.0');
			tree.write('libs/app/src/a.component.html', '<hlm-tabs tab="a"></hlm-tabs>');
			// The health check ran before there were settings, rewrote the tabs and recorded it.
			recordAppliedMigration(tree, 'tabs-activation');

			await loadOrInitConfig(tree, { angularCli: false });

			expect(readJson(tree, 'components.json')).toEqual({ ...ANSWERS, appliedMigrations: ['tabs-activation'] });
			expect(startedOnMajor(tree)).toBeNull();
			expect(isRewriteSettled(tree, 'tabs-activation')).toBe(true);
			const later = 'widget-default' as RewriteMigration;
			expect(isRewriteSettled(tree, later)).toBe(false);
			tree.write('libs/app/src/b.component.html', '<hlm-widget></hlm-widget>');
			const visited: string[] = [];
			const rewrite = { primitives: ['widget'], migration: later };
			expect(visitRewriteFiles(tree, rewrite, (file) => visited.push(file))).toBe('visited');
			expect(visited).toEqual(['libs/app/src/b.component.html']);
			settleRewrite(tree, rewrite, 0);
			expect(visitRewriteFiles(tree, rewrite, () => undefined)).toBe('applied');
		});

		it('is not written when components.json only records helm files: the helm copies fix ran first', async () => {
			setBrainVersion('^2.0.0');
			// An upgraded project declined the rewrites but let the Helm copies fix replace its helm.
			recordHelmFiles(tree, { 'libs/ui/accordion/src/index.ts': 'v2-0123456789abcdef' });

			await loadOrInitConfig(tree, { angularCli: false });

			expect(readJson(tree, 'components.json').startedOn).toBeUndefined();
			expect(isRewriteSettled(tree, 'tabs-activation')).toBe(false);
		});

		it('is not a setting: a file that holds only records still counts as not configured', () => {
			writeJson(tree, 'components.json', { startedOn: '2', appliedMigrations: ['tabs-activation'] });
			expect(hasConfigSettings(tree)).toBe(false);
		});
	});

	describe('loadOrInitConfig, creating components.json', () => {
		it('marks a workspace that starts on 2.0 with startedOn, and lists no rewrite', async () => {
			setBrainVersion('^2.0.0');

			const config = await loadOrInitConfig(tree, { angularCli: false });

			expect(config).toEqual(ANSWERS);
			expect(readJson(tree, 'components.json')).toEqual({ ...ANSWERS, startedOn: '2' });
		});

		it('records nothing for a workspace on 1.x, which migrates once it upgrades', async () => {
			setBrainVersion('^1.11.0');

			await loadOrInitConfig(tree, { angularCli: false });

			expect(readJson(tree, 'components.json')).toEqual(ANSWERS);
		});

		it('asks for the settings when the file holds only the record, and keeps the record', async () => {
			setBrainVersion('^1.11.0');
			writeJson(tree, 'components.json', { appliedMigrations: ['tabs-activation'] });

			await loadOrInitConfig(tree, { angularCli: false });

			expect(prompt).toHaveBeenCalledTimes(1);
			expect(readJson(tree, 'components.json')).toEqual({ ...ANSWERS, appliedMigrations: ['tabs-activation'] });
		});

		it('does not ask again, or add the marker, for a workspace that is configured', async () => {
			setBrainVersion('^2.0.0');
			writeJson(tree, 'components.json', { componentsPath: 'libs/x' });

			await loadOrInitConfig(tree, { angularCli: false });

			expect(prompt).not.toHaveBeenCalled();
			expect(readJson(tree, 'components.json')).toEqual({ componentsPath: 'libs/x' });
		});
	});
});
