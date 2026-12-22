import { type Tree, writeJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { hasAppliedMigration } from '../../../utils/applied-migrations';
import { runHealthcheck } from '../utils/runner';
import { fixable } from './fixable.test';
import { tabs2Healthcheck } from './tabs-2';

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
});
