import { readJson, type Tree, updateJson, writeJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { prompt } from 'enquirer';
import {
	hasAppliedMigration,
	hasConfigSettings,
	migrationsOfNewWorkspace,
	recordAppliedMigration,
} from './applied-migrations';
import { backfillStyleInComponentsJson, getImportAlias, loadOrInitConfig } from './config';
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
			[
				'2.0 installed',
				'^2.0.0',
				'1.11.2',
				['accordion-arrow-keys', 'resizable-sizes', 'sheet-side', 'tabs-activation'],
			],
			[
				'a 2.0 prerelease installed',
				'2.0.0-next.3',
				'1.11.2',
				['accordion-arrow-keys', 'resizable-sizes', 'sheet-side', 'tabs-activation'],
			],
			['1.x installed, whatever the CLI is', '^1.11.0', '2.0.0', []],
			[
				'nothing installed yet and a 2.0 CLI',
				null,
				'2.1.0',
				['accordion-arrow-keys', 'resizable-sizes', 'sheet-side', 'tabs-activation'],
			],
			['nothing installed yet and a 1.x CLI', null, '1.11.2', []],
		])('%s', (_, brain, cli, expected) => {
			if (brain !== null) setBrainVersion(brain);
			vi.mocked(getCliPackageVersion).mockReturnValue(cli);
			expect(migrationsOfNewWorkspace(tree)).toEqual(expected);
		});
	});

	describe('loadOrInitConfig, creating components.json', () => {
		it('marks a workspace that starts on 2.0 as having nothing to migrate', async () => {
			setBrainVersion('^2.0.0');

			const config = await loadOrInitConfig(tree, { angularCli: false });

			expect(config).toEqual(ANSWERS);
			expect(readJson(tree, 'components.json')).toEqual({
				...ANSWERS,
				appliedMigrations: ['accordion-arrow-keys', 'resizable-sizes', 'sheet-side', 'tabs-activation'],
			});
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

		it('does not ask again, or add the record, for a workspace that is configured', async () => {
			setBrainVersion('^2.0.0');
			writeJson(tree, 'components.json', { componentsPath: 'libs/x' });

			await loadOrInitConfig(tree, { angularCli: false });

			expect(prompt).not.toHaveBeenCalled();
			expect(readJson(tree, 'components.json')).toEqual({ componentsPath: 'libs/x' });
		});
	});
});
