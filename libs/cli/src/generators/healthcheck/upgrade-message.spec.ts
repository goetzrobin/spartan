import { logger, readJson, type Tree, writeJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { prompt } from 'enquirer';
import { healthcheckGenerator } from './generator';

vi.mock('enquirer', () => ({ prompt: vi.fn() }));

const MESSAGE =
	'This run raised @spartan-ng/brain to 2.0, and the migration of your code to 2.0 did not run. The health check ' +
	'looked at your code while the workspace was on 1.x. Fix: run `nx g @spartan-ng/cli:healthcheck` again.';

describe('healthcheck generator, when it raises brain to 2.0', () => {
	let warnings: string[];
	let infos: string[];

	beforeEach(() => {
		warnings = [];
		infos = [];
		vi.spyOn(logger, 'warn').mockImplementation((message) => void warnings.push(String(message)));
		vi.spyOn(logger, 'info').mockImplementation((message) => void infos.push(String(message)));
		vi.spyOn(logger, 'log').mockImplementation(() => undefined);
		vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ version: '2.0.0' }) }));
	});

	afterEach(() => {
		vi.unstubAllGlobals();
		vi.restoreAllMocks();
	});

	function workspace(brain: string): Tree {
		const tree = createTreeWithEmptyWorkspace();
		writeJson(tree, 'components.json', { componentsPath: 'libs/ui', importAlias: '@spartan-ng/helm' });
		writeJson(tree, 'package.json', {
			dependencies: { '@spartan-ng/brain': brain },
			devDependencies: { '@spartan-ng/cli': '^2.0.0' },
		});
		return tree;
	}

	it('says that the 2.0 migration did not run and which command runs it', async () => {
		const tree = workspace('^1.11.3');

		await healthcheckGenerator(tree, { skipFormat: true, autoFix: true });

		expect(readJson(tree, 'package.json').dependencies['@spartan-ng/brain']).toBe('^2.0.0');
		expect(warnings).toEqual([MESSAGE]);
	});

	it('names the command of the Angular CLI in an Angular CLI workspace', async () => {
		await healthcheckGenerator(workspace('^1.11.3'), { skipFormat: true, autoFix: true, angularCli: true });

		expect(warnings).toEqual([MESSAGE.replace('nx g', 'ng generate')]);
	});

	it('says it in the JSON report, as the reason of the dependency check', async () => {
		await healthcheckGenerator(workspace('^1.11.3'), { skipFormat: true, autoFix: true, json: true });

		const [dependencies] = JSON.parse(infos.at(-1) ?? '[]') as { name: string; reason?: string }[];
		expect(dependencies).toMatchObject({ name: 'Spartan - Dependency Check', fixed: true, reason: MESSAGE });
	});

	it('says nothing when brain was on 2.0 before the run', async () => {
		await healthcheckGenerator(workspace('^2.0.0'), { skipFormat: true, autoFix: true });

		expect(warnings).toEqual([]);
	});

	it('says nothing when the user declines the update', async () => {
		vi.mocked(prompt).mockResolvedValue({ confirmed: false });

		await healthcheckGenerator(workspace('^1.11.3'), { skipFormat: true });

		expect(warnings).toEqual([]);
	});
});
