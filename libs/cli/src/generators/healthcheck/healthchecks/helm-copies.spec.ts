import { readJson, type Tree, updateJson, writeJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { helmDigest } from '../../../utils/helm-files';
import { HealthcheckStatus } from '../healthchecks';
import { runHealthcheck } from '../utils/runner';
import { helmCopiesHealthcheck } from './helm-copies';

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

vi.mock('../../base/lib/render-helm', () => ({
	helmLibraryNames: vi.fn(async () => ['accordion', 'tabs']),
	loadStyleMap: vi.fn(async () => ({})),
	renderHelmLibrary: vi.fn(async (name: string, alias: string) =>
		name === 'accordion'
			? Object.fromEntries(
					Object.entries(NEW).map(([file, text]) => [file, text.replaceAll('@spartan-ng/helm', alias)]),
				)
			: { 'index.ts': '' },
	),
}));
vi.mock('../helm/released-helm-files.json', async () => {
	const { helmDigest: digest } =
		await vi.importActual<typeof import('../../../utils/helm-files')>('../../../utils/helm-files');
	const files = Object.fromEntries(
		Object.entries(OLD).map(([file, text]) => [`accordion/${file}`, { [digest(text, '@spartan-ng/helm')]: ['vega'] }]),
	);
	return { default: { files } };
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

	it('does not run before @spartan-ng/brain 2.0', async () => {
		updateJson(tree, 'package.json', (json) => ({ ...json, dependencies: { '@spartan-ng/brain': '^1.11.0' } }));
		write(OLD);

		expect((await run()).status).toBe(HealthcheckStatus.Skipped);
	});
});
