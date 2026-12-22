import { logger, type Tree, writeJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { prompt } from 'enquirer';
import { hasAppliedMigration } from '../../../utils/applied-migrations';
import { helmDigest, recordHelmFiles } from '../../../utils/helm-files';
import { healthcheckGenerator } from '../generator';
import { runHealthcheck } from '../utils/runner';
import { fixable } from './fixable.test';
import { tabs2Healthcheck } from './tabs-2';

vi.mock('enquirer', () => ({ prompt: vi.fn() }));

const list = vi.hoisted(
	() => (inputs: string) =>
		"import { Directive } from '@angular/core';\n" +
		"import { BrnTabsList } from '@spartan-ng/brain/tabs';\n" +
		`@Directive({ selector: '[hlmTabsList],hlm-tabs-list', hostDirectives: [${inputs}] })\n` +
		'export class HlmTabsList {}\n',
);
const OLD = vi.hoisted(() => ({
	'index.ts': "export * from './lib/hlm-tabs-list';\n",
	'lib/hlm-tabs-list.ts': list('BrnTabsList'),
}));

vi.mock('../../base/lib/render-helm', () => ({
	unstyledHelmLibrary: vi.fn(async () => ({})),
	helmLibraryNames: vi.fn(async () => ['tabs']),
	loadStyleMap: vi.fn(async () => ({})),
	renderHelmLibrary: vi.fn(async () => ({
		...OLD,
		'lib/hlm-tabs-list.ts': list("{ directive: BrnTabsList, inputs: ['activateOnFocus'] }"),
	})),
}));
vi.mock('../helm/released-helm-files.json', async () => {
	const { helmDigest, HELM_DIGEST_FORMAT } =
		await vi.importActual<typeof import('../../../utils/helm-files')>('../../../utils/helm-files');
	const files = Object.fromEntries(
		Object.entries(OLD).map(([file, text]) => [`tabs/${file}`, { [helmDigest(text, '@spartan-ng/helm')]: ['vega'] }]),
	);
	return { default: { format: HELM_DIGEST_FORMAT, files } };
});

const PAGE = 'app/page.html';
const context = { importAlias: '@spartan-ng/helm' };

describe('Tabs activation mode, with 1.x helm copies', () => {
	let tree: Tree;

	beforeEach(() => {
		tree = createTreeWithEmptyWorkspace();
		writeJson(tree, 'package.json', { dependencies: { '@spartan-ng/brain': '^2.0.0' } });
		writeJson(tree, 'tsconfig.base.json', {
			compilerOptions: { paths: { '@spartan-ng/helm/tabs': ['./libs/ui/tabs/src/index.ts'] } },
		});
		for (const [file, text] of Object.entries(OLD)) tree.write(`libs/ui/tabs/src/${file}`, text);
		tree.write(PAGE, '<hlm-tabs tab="a"><hlm-tabs-list></hlm-tabs-list></hlm-tabs>');
	});

	it('takes a copy the Helm copies check replaces as the 2.0 copy, so one run is enough', async () => {
		const report = await runHealthcheck(tree, tabs2Healthcheck, context.importAlias);
		expect(report.fixable).toBe(true);
		expect(report.issues).toHaveLength(1);

		await fixable(tabs2Healthcheck).fix(tree, context);

		expect(tree.read(PAGE, 'utf-8')).toBe(
			'<hlm-tabs tab="a"><hlm-tabs-list activateOnFocus></hlm-tabs-list></hlm-tabs>',
		);
		expect(hasAppliedMigration(tree, 'tabs-activation')).toBe(true);
	});

	it('still reports a copy the user changed, and records nothing', async () => {
		tree.write('libs/ui/tabs/src/lib/hlm-tabs-list.ts', `${OLD['lib/hlm-tabs-list.ts']}export const OWN = 1;\n`);

		const report = await runHealthcheck(tree, tabs2Healthcheck, context.importAlias);
		await fixable(tabs2Healthcheck).fix(tree, context);

		expect(report.issues?.map(({ details }) => details).join()).toContain('HlmTabsList hosts BrnTabsList');
		expect(hasAppliedMigration(tree, 'tabs-activation')).toBe(false);
	});

	it('reports a recorded copy that no tsconfig path leads to, and changes nothing', async () => {
		writeJson(tree, 'tsconfig.base.json', {
			compilerOptions: { paths: { '@spartan-ng/helm/*': ['./libs/ui/*/src'] } },
		});
		const copy = 'libs/ui/tabs/src/lib/hlm-tabs-list.ts';
		recordHelmFiles(tree, { [copy]: helmDigest(OLD['lib/hlm-tabs-list.ts'], context.importAlias) });
		const page = tree.read(PAGE, 'utf-8');

		const report = await runHealthcheck(tree, tabs2Healthcheck, context.importAlias);
		await fixable(tabs2Healthcheck).fix(tree, context);

		expect(report.fixable).toBe(false);
		expect(report.issues?.map(({ details }) => details).join()).toContain(copy);
		expect(tree.read(PAGE, 'utf-8')).toBe(page);
		expect(hasAppliedMigration(tree, 'tabs-activation')).toBe(false);
	});

	it('records nothing while a 1.x copy is left, also when every list is migrated', async () => {
		tree.write(PAGE, '<hlm-tabs tab="a"><hlm-tabs-list activateOnFocus></hlm-tabs-list></hlm-tabs>');

		await runHealthcheck(tree, tabs2Healthcheck, context.importAlias);

		expect(hasAppliedMigration(tree, 'tabs-activation')).toBe(false);
	});

	describe('in a run where the user answers each question', () => {
		const COPY = 'libs/ui/tabs/src/lib/hlm-tabs-list.ts';
		let asked: string[];

		const answer = async (accepts: (message: string) => boolean) => {
			asked = [];
			vi.mocked(prompt).mockImplementation(async (question) => {
				const { message } = question as { message: string };
				asked.push(message);
				return { confirmed: accepts(message) };
			});
			await healthcheckGenerator(tree, { skipFormat: true });
		};
		const isTabs = (message: string) => message.includes('activateOnFocus');

		beforeEach(() => {
			writeJson(tree, 'components.json', {
				componentsPath: 'libs/ui',
				importAlias: context.importAlias,
				style: 'vega',
			});
			vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ version: '2.0.0' }) }));
			vi.spyOn(logger, 'info').mockImplementation(() => undefined);
			vi.spyOn(logger, 'log').mockImplementation(() => undefined);
		});

		afterEach(() => {
			vi.unstubAllGlobals();
			vi.restoreAllMocks();
		});

		it('replaces the tabs copy with the tabs fix, also when the user declines Helm copies', async () => {
			await answer(isTabs);

			expect(asked.find(isTabs)).toContain('replaces the tabs helm files you did not change');
			expect(tree.read(PAGE, 'utf-8')).toContain('<hlm-tabs-list activateOnFocus>');
			expect(tree.read(COPY, 'utf-8')).toContain("inputs: ['activateOnFocus']");
		});

		it('leaves the lists and the copy when the user declines the tabs fix and Helm copies', async () => {
			const page = tree.read(PAGE, 'utf-8');

			await answer(() => false);

			expect(tree.read(PAGE, 'utf-8')).toBe(page);
			expect(tree.read(COPY, 'utf-8')).toBe(OLD['lib/hlm-tabs-list.ts']);
			expect(hasAppliedMigration(tree, 'tabs-activation')).toBe(false);
		});

		it('still reports the lists in the next run when only Helm copies was accepted', async () => {
			await answer((message) => !isTabs(message));

			expect(tree.read(COPY, 'utf-8')).toContain("inputs: ['activateOnFocus']");
			const report = await runHealthcheck(tree, tabs2Healthcheck, context.importAlias);
			expect(report.fixable).toBe(true);
		});
	});
});
