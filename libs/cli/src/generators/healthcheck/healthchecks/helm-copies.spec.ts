import { readJson, type Tree, updateJson, writeJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { prompt } from 'enquirer';
import { loadOrInitConfig } from '../../../utils/config';
import { helmDigest } from '../../../utils/helm-files';
import { HealthcheckStatus } from '../healthchecks';
import { runHealthcheck } from '../utils/runner';
import { hasHelmOfEarlierRelease, helmCopiesHealthcheck } from './helm-copies';
import { paginationPageHealthcheck } from './pagination-page';

vi.mock('enquirer', () => ({ prompt: vi.fn() }));

/** The accordion helm of an earlier release, and the one this CLI generates, from their `src` folder. */
const OLD = vi.hoisted(() => ({
	'index.ts': "export * from './lib/hlm-accordion';\nexport * from './lib/hlm-accordion-icon';\n",
	'lib/hlm-accordion.ts': [
		"import { Directive } from '@angular/core';",
		"import { BrnAccordion } from '@spartan-ng/brain/accordion';",
		"import { classes } from '@spartan-ng/helm/utils';",
		'',
		"@Directive({ selector: 'hlm-accordion', hostDirectives: [{ directive: BrnAccordion, inputs: ['type'] }] })",
		'export class HlmAccordion {',
		"\tconstructor() { classes(() => 'flex w-full flex-col'); }",
		'}',
		'',
	].join('\n'),
	'lib/hlm-accordion-icon.ts': "export const HLM_ACCORDION_ICON = 'chevron';\n",
}));
const NEW = vi.hoisted(() => ({
	'index.ts': "export * from './lib/hlm-accordion';\nexport * from './lib/hlm-accordion-item';\n",
	'lib/hlm-accordion.ts': OLD['lib/hlm-accordion.ts'].replace(
		"inputs: ['type']",
		"inputs: ['type', 'arrowKeyNavigation']",
	),
	'lib/hlm-accordion-item.ts': 'export class HlmAccordionItem {}\n',
}));

/** Pagination: the new hlm-pagination-next imports a token file that the earlier release did not have. */
const OLD_PAGINATION = vi.hoisted(() => ({
	'index.ts': "export * from './lib/hlm-pagination-next';\n",
	'lib/hlm-pagination-next.ts': "export class HlmPaginationNext { readonly label = 'Next'; }\n",
}));
const NEW_PAGINATION = vi.hoisted(() => ({
	'index.ts': "export * from './lib/hlm-pagination-next';\nexport * from './lib/hlm-pagination.token';\n",
	'lib/hlm-pagination-next.ts':
		"import { injectHlmPaginationConfig } from './hlm-pagination.token';\n" +
		'export class HlmPaginationNext { readonly label = injectHlmPaginationConfig().next; }\n',
	'lib/hlm-pagination.token.ts':
		"import { HLM_PAGINATION_DEFAULTS } from './hlm-pagination.defaults';\n" +
		'export const injectHlmPaginationConfig = () => HLM_PAGINATION_DEFAULTS;\n',
	'lib/hlm-pagination.defaults.ts': "export const HLM_PAGINATION_DEFAULTS = { next: 'Next' };\n",
	'lib/hlm-numbered-pagination.ts': 'export class HlmNumberedPagination { page = 1; }\n',
	'lib/hlm-pagination-unrelated.ts': 'export const UNRELATED = 1;\n',
}));

vi.mock('../../base/lib/render-helm', () => ({
	unstyledHelmLibrary: vi.fn(async () => ({})),
	helmLibraryNames: vi.fn(async () => ['accordion', 'pagination', 'tabs']),
	loadStyleMap: vi.fn(async () => ({})),
	renderHelmLibrary: vi.fn(async (name: string, alias: string) =>
		name === 'accordion' || name === 'pagination'
			? Object.fromEntries(
					Object.entries(name === 'accordion' ? NEW : NEW_PAGINATION).map(([file, text]) => [
						file,
						text.replaceAll('@spartan-ng/helm', alias),
					]),
				)
			: { 'index.ts': '' },
	),
}));
vi.mock('../helm/released-helm-files.json', async () => {
	const { helmDigest: digest, HELM_DIGEST_FORMAT } =
		await vi.importActual<typeof import('../../../utils/helm-files')>('../../../utils/helm-files');
	const entries = (name: string, files: Record<string, string>) =>
		Object.entries(files).map(([file, text]) => [`${name}/${file}`, { [digest(text, '@spartan-ng/helm')]: ['vega'] }]);
	const files = Object.fromEntries([
		...entries('accordion', OLD),
		...entries('accordion', { 'lib/hlm-accordion-base.ts': '', 'lib/hlm-accordion-user.ts': '' }),
		...entries('pagination', OLD_PAGINATION),
	]);
	return { default: { format: HELM_DIGEST_FORMAT, files } };
});

const SRC = 'libs/ui/accordion/src';
const at = (file: string) => `${SRC}/${file}`;

describe('Helm copies', () => {
	let tree: Tree;
	const alias = () => readJson(tree, 'components.json').importAlias as string;
	const run = () => runHealthcheck(tree, helmCopiesHealthcheck, alias());
	const fix = async () => {
		if (!('fix' in helmCopiesHealthcheck)) throw new Error('not fixable');
		await helmCopiesHealthcheck.fix(tree, { importAlias: alias() });
	};
	const write = (files: Record<string, string>, transform = (text: string) => text) => {
		for (const [file, text] of Object.entries(files)) tree.write(at(file), transform(text));
	};
	const details = async () => ((await run()).issues ?? []).map((issue) => issue.details);

	beforeEach(() => {
		tree = createTreeWithEmptyWorkspace();
		updateJson(tree, 'package.json', (json) => ({ ...json, dependencies: { '@spartan-ng/brain': '^2.0.0' } }));
		updateJson(tree, 'tsconfig.base.json', (json) => ({
			...json,
			compilerOptions: { ...json.compilerOptions, paths: { '@spartan-ng/helm/accordion': [`./${SRC}/index.ts`] } },
		}));
		writeJson(tree, 'components.json', { componentsPath: 'libs/ui', importAlias: '@spartan-ng/helm', style: 'vega' });
	});

	it('replaces an unchanged copy of an earlier release, adds and removes files, and records what it wrote', async () => {
		write(OLD);

		const report = await run();
		expect(report.status).toBe(HealthcheckStatus.Failure);
		expect(report.fixable).toBe(true);
		expect(report.issues?.map((issue) => issue.details)).toEqual([
			`${SRC}: the accordion helm is a copy of an earlier release that you did not change. The fix replaces ` +
				'index.ts, lib/hlm-accordion.ts, adds lib/hlm-accordion-item.ts, removes lib/hlm-accordion-icon.ts, ' +
				'which it no longer generates with the helm of this CLI. [helm-unchanged]',
		]);

		await fix();

		for (const [file, text] of Object.entries(NEW)) expect(tree.read(at(file), 'utf-8')).toBe(text);
		expect(tree.exists(at('lib/hlm-accordion-icon.ts'))).toBe(false);
		expect(readJson(tree, 'components.json').helmFiles).toEqual(
			Object.fromEntries(Object.entries(NEW).map(([file, text]) => [at(file), helmDigest(text, '@spartan-ng/helm')])),
		);
		expect((await run()).status).toBe(HealthcheckStatus.Success);
	});

	it('works on the tree of an Angular CLI workspace, which throws for a file that is not there', async () => {
		write(OLD);
		const read = tree.read.bind(tree);
		vi.spyOn(tree, 'read').mockImplementation((path: string, encoding?: BufferEncoding) => {
			if (!tree.exists(path)) throw new TypeError("Cannot read properties of null (reading 'toString')");
			return encoding ? read(path, encoding) : read(path);
		});

		expect((await run()).fixable).toBe(true);
		await fix();

		expect(tree.exists(at('lib/hlm-accordion-item.ts'))).toBe(true);
		expect(await hasHelmOfEarlierRelease(tree, alias())).toBe(false);
	});

	it('takes a copy that only a formatter changed as unchanged', async () => {
		write(OLD, (text) => text.replaceAll("'", '"').replaceAll(';', '').replaceAll('\t', '    ').replace('{ ', '{\n  '));

		await fix();

		expect(tree.read(at('lib/hlm-accordion.ts'), 'utf-8')).toBe(NEW['lib/hlm-accordion.ts']);
	});

	it('recognises an unchanged copy generated with another import alias, and writes that alias', async () => {
		updateJson(tree, 'components.json', (json) => ({ ...json, importAlias: '@acme/ui' }));
		updateJson(tree, 'tsconfig.base.json', (json) => ({
			...json,
			compilerOptions: { ...json.compilerOptions, paths: { '@acme/ui/accordion': [`./${SRC}/index.ts`] } },
		}));
		write(OLD, (text) => text.replaceAll('@spartan-ng/helm/', '@acme/ui/'));

		await fix();

		expect(tree.read(at('lib/hlm-accordion.ts'), 'utf-8')).toContain("from '@acme/ui/utils'");
		expect(tree.read(at('lib/hlm-accordion.ts'), 'utf-8')).toContain('arrowKeyNavigation');
	});

	it('keeps a copy the user changed since it was generated, and gives the step to merge the new helm', async () => {
		write(OLD);
		const generated = helmDigest(OLD['lib/hlm-accordion.ts'], '@spartan-ng/helm');
		updateJson(tree, 'components.json', (json) => ({
			...json,
			helmFiles: { [at('lib/hlm-accordion.ts')]: generated },
		}));
		const changed = OLD['lib/hlm-accordion.ts'].replace('flex-col', 'flex-col gap-4');
		tree.write(at('lib/hlm-accordion.ts'), changed);

		const issues = await details();
		const customised = issues.find((issue) => issue.includes('[helm-customised]'));
		expect(customised).toContain(`${at('lib/hlm-accordion.ts')}: changed since the CLI generated it`);
		expect(customised).toContain(
			'Step: merge into it node_modules/@spartan-ng/cli/src/generators/ui/libs/accordion/files/lib/hlm-accordion.ts.template',
		);
		expect(customised).toContain('hlm-accordion passes arrowKeyNavigation to the brain accordion');
		expect(customised).toContain(
			`After merging, set "${at('lib/hlm-accordion.ts')}": "custom" under "helmFiles" in components.json, so this report stops`,
		);

		await fix();

		expect(tree.read(at('lib/hlm-accordion.ts'), 'utf-8')).toBe(changed);
		expect(tree.read(at('index.ts'), 'utf-8')).toBe(NEW['index.ts']);
		expect(readJson(tree, 'components.json').helmFiles[at('lib/hlm-accordion.ts')]).toBe(generated);
	});

	it('names the new model of a changed numbered pagination, whose usages the pagination rewrite changes', async () => {
		const path = 'libs/ui/pagination/src/lib/hlm-numbered-pagination.ts';
		const page = 'apps/app/src/app/list.component.html';
		const changed = NEW_PAGINATION['lib/hlm-numbered-pagination.ts'].replace('page =', 'own = 1; currentPage =');
		updateJson(tree, 'tsconfig.base.json', (json) => ({
			...json,
			compilerOptions: { paths: { '@spartan-ng/helm/pagination': ['./libs/ui/pagination/src/index.ts'] } },
		}));
		updateJson(tree, 'components.json', (json) => ({ ...json, helmFiles: { [path]: helmDigest('', alias()) } }));
		tree.write('libs/ui/pagination/src/index.ts', "export * from './lib/hlm-numbered-pagination';\n");
		tree.write(path, changed);
		tree.write(page, '<hlm-numbered-pagination [(currentPage)]="page" />');

		const kept = (await details()).find((issue) => issue.startsWith(`${path}: changed since the CLI generated it`));
		expect(kept).toContain('the numbered paginations have the model page in place of currentPage');

		await fix();
		if (!('fix' in paginationPageHealthcheck)) throw new Error('not fixable');
		await paginationPageHealthcheck.fix(tree, { importAlias: alias() });
		expect(tree.read(page, 'utf-8')).toBe('<hlm-numbered-pagination [(page)]="page" />');
		expect(tree.read(path, 'utf-8')).toBe(changed);
	});

	it('does not overwrite a copy whose original it cannot know, and asks for a review', async () => {
		write(OLD);
		const unknown = OLD['lib/hlm-accordion.ts'].replace("inputs: ['type']", "inputs: ['type', 'orientation']");
		tree.write(at('lib/hlm-accordion.ts'), unknown);

		const issues = await details();
		const review = issues.find((issue) => issue.includes('[helm-unknown-original]'));
		expect(review).toContain(`${at('lib/hlm-accordion.ts')}: no helm file of a spartan release this CLI knows`);
		expect(review).toContain('If you never changed it, replace it with that file.');

		await fix();

		expect(tree.read(at('lib/hlm-accordion.ts'), 'utf-8')).toBe(unknown);
	});

	it('leaves the files the user added to a library alone', async () => {
		write(OLD);
		const own = 'export const MINE = 1;\n';
		tree.write(at('lib/my-accordion-extra.ts'), own);

		expect((await details()).join('\n')).not.toContain('my-accordion-extra');
		await fix();

		expect(tree.read(at('lib/my-accordion-extra.ts'), 'utf-8')).toBe(own);
	});

	it('adds no file and removes none while the index is kept, and says what is missing', async () => {
		write(OLD);
		const index = `${OLD['index.ts']}export * from './lib/my-accordion-extra';\n`;
		tree.write(at('index.ts'), index);

		const issues = await details();
		expect(issues.some((issue) => issue.includes(`${at('lib/hlm-accordion-item.ts')}: the helm of this CLI`))).toBe(
			true,
		);
		await fix();

		expect(tree.read(at('index.ts'), 'utf-8')).toBe(index);
		expect(tree.exists(at('lib/hlm-accordion-item.ts'))).toBe(false);
		expect(tree.exists(at('lib/hlm-accordion-icon.ts'))).toBe(true);
		expect(tree.read(at('lib/hlm-accordion.ts'), 'utf-8')).toBe(NEW['lib/hlm-accordion.ts']);
	});

	it('has nothing to do in a workspace that started on 2.0 with current copies', async () => {
		updateJson(tree, 'components.json', (json) => ({
			...json,
			startedOn: '2',
			helmFiles: Object.fromEntries(
				Object.entries(NEW).map(([file, text]) => [at(file), helmDigest(text, '@spartan-ng/helm')]),
			),
		}));
		write(NEW);
		const before = readJson(tree, 'components.json');

		expect((await run()).status).toBe(HealthcheckStatus.Success);
		await fix();
		expect(readJson(tree, 'components.json')).toEqual(before);
	});

	it('updates a copy the CLI recorded and the user did not change, as from one 2.x release to the next', async () => {
		const previous = {
			...NEW,
			'lib/hlm-accordion.ts': NEW['lib/hlm-accordion.ts'].replace('flex-col', 'flex-col gap-1'),
		};
		write(previous);
		updateJson(tree, 'components.json', (json) => ({
			...json,
			helmFiles: Object.fromEntries(
				Object.entries(previous).map(([file, text]) => [at(file), helmDigest(text, '@spartan-ng/helm')]),
			),
		}));

		await fix();

		expect(tree.read(at('lib/hlm-accordion.ts'), 'utf-8')).toBe(NEW['lib/hlm-accordion.ts']);
	});

	it('leaves a file the user marked as their own alone', async () => {
		write(OLD);
		tree.write(at('lib/hlm-accordion.ts'), 'export class HlmAccordion {}\n');
		updateJson(tree, 'components.json', (json) => ({ ...json, helmFiles: { [at('lib/hlm-accordion.ts')]: 'custom' } }));

		expect((await details()).join('\n')).not.toContain('lib/hlm-accordion.ts:');
		await fix();
		expect(tree.read(at('lib/hlm-accordion.ts'), 'utf-8')).toBe('export class HlmAccordion {}\n');
	});

	describe('pagination, whose new files import a file the earlier release did not have', () => {
		const PAGES = 'libs/ui/pagination/src';
		const page = (file: string) => `${PAGES}/${file}`;
		beforeEach(() => {
			updateJson(tree, 'tsconfig.base.json', (json) => ({
				...json,
				compilerOptions: { ...json.compilerOptions, paths: { '@spartan-ng/helm/pagination': [`./${PAGES}/index.ts`] } },
			}));
			for (const [file, text] of Object.entries(OLD_PAGINATION)) tree.write(page(file), text);
		});

		it('adds what a replaced file imports, transitively, also while the index is kept', async () => {
			const index = `${OLD_PAGINATION['index.ts']}export const MINE = 1;\n`;
			tree.write(page('index.ts'), index);

			const report = await run();
			expect(report.issues?.[0].details).toContain(
				'replaces lib/hlm-pagination-next.ts, adds lib/hlm-pagination.defaults.ts, lib/hlm-pagination.token.ts',
			);
			await fix();

			expect(tree.read(page('index.ts'), 'utf-8')).toBe(index);
			for (const file of [
				'lib/hlm-pagination-next.ts',
				'lib/hlm-pagination.token.ts',
				'lib/hlm-pagination.defaults.ts',
			]) {
				expect(tree.read(page(file), 'utf-8')).toBe(NEW_PAGINATION[file as keyof typeof NEW_PAGINATION]);
			}
			expect(tree.exists(page('lib/hlm-pagination-unrelated.ts'))).toBe(false);
			const missing = ((await run()).issues ?? []).map((issue) => issue.details);
			expect(missing.some((issue) => issue.includes(`${page('index.ts')}: no helm file`))).toBe(true);
			expect(missing).toContainEqual(
				`${page('lib/hlm-pagination-unrelated.ts')}: the helm of this CLI has this file and the project does not; ` +
					"it is not added while the library's index.ts is kept. [helm-missing-file] Step: add " +
					'node_modules/@spartan-ng/cli/src/generators/ui/libs/pagination/files/lib/hlm-pagination-unrelated.ts.template ' +
					'if your index.ts should export it.',
			);
		});
	});

	it('keeps an obsolete file that a file which stays still imports', async () => {
		write(OLD);
		tree.write(at('lib/my-accordion-extra.ts'), "export * from './hlm-accordion-icon';\n");

		await fix();

		expect(tree.exists(at('lib/hlm-accordion-icon.ts'))).toBe(true);
		expect(tree.read(at('index.ts'), 'utf-8')).toBe(NEW['index.ts']);
	});

	it('removes an obsolete file with the obsolete file that imports it, in one run', async () => {
		write(OLD);
		const base = 'export const BASE = 1;\n';
		const user = "import { BASE } from './hlm-accordion-base';\nexport const USER = BASE;\n";
		tree.write(at('lib/hlm-accordion-base.ts'), base);
		tree.write(at('lib/hlm-accordion-user.ts'), user);
		updateJson(tree, 'components.json', (json) => ({
			...json,
			helmFiles: {
				[at('lib/hlm-accordion-base.ts')]: helmDigest(base, '@spartan-ng/helm'),
				[at('lib/hlm-accordion-user.ts')]: helmDigest(user, '@spartan-ng/helm'),
			},
		}));

		await fix();

		expect(tree.exists(at('lib/hlm-accordion-user.ts'))).toBe(false);
		expect(tree.exists(at('lib/hlm-accordion-base.ts'))).toBe(false);
	});

	it('takes a record of an earlier digest format as unknown, and never overwrites the file', async () => {
		write(OLD);
		updateJson(tree, 'components.json', (json) => ({
			...json,
			helmFiles: { [at('lib/hlm-accordion.ts')]: '0123456789abcdef' },
		}));

		expect((await details()).some((issue) => issue.includes(`${at('lib/hlm-accordion.ts')}: no helm file`))).toBe(true);
		await fix();
		expect(tree.read(at('lib/hlm-accordion.ts'), 'utf-8')).toBe(OLD['lib/hlm-accordion.ts']);
	});

	describe('creating components.json in a project on brain 2.0', () => {
		const ANSWERS = { componentsPath: 'libs/ui', importAlias: '@spartan-ng/helm', style: 'vega' };
		beforeEach(() => {
			tree.delete('components.json');
			vi.mocked(prompt).mockResolvedValue(ANSWERS);
		});

		it('writes no startedOn when the project holds a helm copy of a 1.x release', async () => {
			write(OLD);
			await loadOrInitConfig(tree, { angularCli: true });
			expect(readJson(tree, 'components.json').startedOn).toBeUndefined();
		});

		it('writes startedOn when the helm copies are the current ones', async () => {
			write(NEW);
			await loadOrInitConfig(tree, { angularCli: true });
			expect(readJson(tree, 'components.json').startedOn).toBe('2');
		});
	});

	it('does not run before @spartan-ng/brain 2.0', async () => {
		updateJson(tree, 'package.json', (json) => ({ ...json, dependencies: { '@spartan-ng/brain': '^1.11.0' } }));
		write(OLD);

		expect((await run()).status).toBe(HealthcheckStatus.Skipped);
	});
});
