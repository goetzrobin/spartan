import { type Tree, writeJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import type ts from 'typescript';
import type { Healthcheck } from '../healthchecks';
import { runHealthcheck } from '../utils/runner';
import { brainCollapsibleHealthcheck } from './brn-collapsible';
import { brnSelectHealthcheck } from './brn-select';
import { brainToggleHealthcheck } from './brn-toggle';
import { fixable } from './fixable.test';

const parses = vi.hoisted(() => ({ count: 0 }));

vi.mock('typescript', async (importOriginal) => {
	const original = await importOriginal<{ default: typeof ts }>();
	const createSourceFile: typeof ts.createSourceFile = (...args) => {
		parses.count++;
		return original.default.createSourceFile(...args);
	};
	return { ...original, default: { ...original.default, createSourceFile } };
});

const ALIAS = '@spartan-ng/helm';
const FILE = 'app/part.ts';
const TOGGLES =
	"import { BrnToggle } from '@spartan-ng/brain/toggle';\nimport { HlmToggle } from '@spartan-ng/helm/toggle';\n";
const SELECT = "import { BrnSelectImports } from '@spartan-ng/brain/select';\n";
const COLLAPSIBLE = "import { BrnCollapsibleImports } from '@spartan-ng/brain/collapsible';\n";

describe('the 1.x fixes, on a file that serves templates which are not in a component', () => {
	let tree: Tree;
	const run = async (healthcheck: Healthcheck) => {
		const report = await runHealthcheck(tree, healthcheck, ALIAS);
		await fixable(healthcheck).fix(tree, { importAlias: ALIAS });
		return report;
	};

	beforeEach(() => {
		tree = createTreeWithEmptyWorkspace();
		writeJson(tree, 'package.json', { dependencies: { '@spartan-ng/brain': '^1.11.3' } });
	});

	const FORMS: [string, (names: string, template: string) => string][] = [
		[
			'a story',
			(names, template) =>
				`export default { decorators: [moduleMetadata({ imports: [${names}] })], render: () => ({ template: \`${template}\` }) };\n`,
		],
		[
			'a constant template',
			(names, template) =>
				`const VIEW = \`${template}\`;\n@Component({ imports: [${names}], template: VIEW })\nexport class A {}\n`,
		],
		['a test', (names, template) => `it('x', () => render(\`${template}\`, { imports: [${names}] }));\n`],
		[
			'a constant config',
			(names, template) =>
				`const config = { imports: [${names}], template: \`${template}\` };\n@Component(config)\nexport class A {}\n`,
		],
	];
	const PARTS: [string, Healthcheck, string, string, string][] = [
		[
			'toggle',
			brainToggleHealthcheck,
			TOGGLES,
			'BrnToggle, HlmToggle',
			'<button brnToggle>x</button><button hlmToggle>y</button>',
		],
		['toggle with hlm', brainToggleHealthcheck, TOGGLES, 'BrnToggle, HlmToggle', '<button brnToggle hlm>x</button>'],
		['select', brnSelectHealthcheck, SELECT, 'BrnSelectImports', '<div brnSelect></div>'],
		[
			'collapsible',
			brainCollapsibleHealthcheck,
			COLLAPSIBLE,
			'BrnCollapsibleImports',
			'<div brnCollapsible><button brnCollapsibleTrigger></button></div>',
		],
	];

	it.each(FORMS.flatMap(([form, write]) => PARTS.map(([part, ...rest]) => [form, part, write, ...rest] as const)))(
		'leave %s with a %s',
		async (_, __, write, healthcheck, imports, names, template) => {
			const code = `${imports}${write(names, template)}`;
			tree.write(FILE, code);

			const report = await run(healthcheck);

			expect(tree.read(FILE, 'utf-8')).toBe(code);
			expect(report.issues).toHaveLength(1);
			expect(report.fixable).toBe(false);
		},
	);

	it.each<[string, Healthcheck, string, string, string]>([
		['toggle', brainToggleHealthcheck, TOGGLES, 'BrnToggle, HlmToggle', '<button brnToggle></button>'],
		['select', brnSelectHealthcheck, SELECT, 'BrnSelectImports', '<div brnSelect></div>'],
	])(
		'leave a module that shares its file with a component and declares another: %s',
		async (_, healthcheck, imports, names, template) => {
			const code = `${imports}@Component({ template: '' })\nexport class Shell {}\n@NgModule({ imports: [${names}], declarations: [Shell, B] })\nexport class M {}\n`;
			tree.write(FILE, code);
			tree.write('app/b.html', template);

			await run(healthcheck);

			expect(tree.read(FILE, 'utf-8')).toBe(code);
		},
	);

	it('leave a template whose module keeps the brain collapsible', async () => {
		const module = `${COLLAPSIBLE}@NgModule({ imports: [BrnCollapsibleImports], declarations: [A, B] })\nexport class M {}\n`;
		const a = "@Component({ template: '<brn-collapsible></brn-collapsible>' })\nexport class A {}\n";
		tree.write(FILE, module);
		tree.write('app/a.ts', a);
		tree.write('app/b.ts', "@Component({ template: '<div brnCollapsible></div>' })\nexport class B {}\n");

		const report = await run(brainCollapsibleHealthcheck);

		expect([tree.read(FILE, 'utf-8'), tree.read('app/a.ts', 'utf-8')]).toEqual([module, a]);
		expect(report.fixable).toBe(false);
	});

	it('change the import of a collapsible in a file without semicolons', async () => {
		tree.write(
			FILE,
			`${COLLAPSIBLE.replace(';', '')}@Component({ imports: [BrnCollapsibleImports], template: '<brn-collapsible></brn-collapsible>' })\nexport class A {}\n`,
		);

		await run(brainCollapsibleHealthcheck);

		expect(tree.read(FILE, 'utf-8')).toMatch(
			/@spartan-ng\/helm\/collapsible[\s\S]*imports: \[HlmCollapsibleImports\][\s\S]*<hlm-collapsible>/,
		);
	});

	describe('with the helm select of 1.x in the workspace, which has brnSelect parts itself', () => {
		const HELM = "@Component({ template: '<button brnSelectTrigger></button>' })\nexport class HlmSelectTrigger {}\n";
		beforeEach(() => tree.write('libs/ui/select/src/lib/hlm-select-trigger.ts', HELM));

		it('change a component and its template file, whatever the file is named', async () => {
			tree.write(
				'app/page.component.ts',
				`${SELECT}@Component({ imports: [BrnSelectImports, HlmSelectImports], templateUrl: './page.html' })\nexport class A {}\n`,
			);
			tree.write('app/page.html', '<brn-select></brn-select>');

			expect((await run(brnSelectHealthcheck)).fixable).toBe(true);

			expect(tree.read('app/page.component.ts', 'utf-8')).not.toContain('BrnSelectImports');
			expect(tree.read('app/page.html', 'utf-8')).toBe('<hlm-select></hlm-select>');
		});

		it('change a module and the template of its component', async () => {
			tree.write(FILE, `${SELECT}@NgModule({ imports: [BrnSelectImports], declarations: [A] })\nexport class M {}\n`);
			tree.write('app/a.ts', "@Component({ template: '<brn-select></brn-select>' })\nexport class A {}\n");

			expect((await run(brnSelectHealthcheck)).fixable).toBe(true);

			expect(tree.read(FILE, 'utf-8')).not.toContain('BrnSelectImports');
			expect(tree.read('app/a.ts', 'utf-8')).toContain('<hlm-select></hlm-select>');
			expect(tree.read('libs/ui/select/src/lib/hlm-select-trigger.ts', 'utf-8')).toBe(HELM);
		});
	});

	const QUOTED: [string, Healthcheck, string, string, string][] = [
		[
			'collapsible',
			brainCollapsibleHealthcheck,
			COLLAPSIBLE,
			'BrnCollapsibleImports',
			'<brn-collapsible></brn-collapsible>',
		],
		['select', brnSelectHealthcheck, SELECT, 'BrnSelectImports', '<brn-select></brn-select>'],
	];
	it.each(QUOTED)(
		'change the import of a %s in double quotes, and settle',
		async (_, healthcheck, imports, name, template) => {
			tree.write(
				FILE,
				`${imports.replaceAll("'", '"')}@Component({ imports: [${name}], template: '${template}' })\nexport class A {}\n`,
			);

			expect((await run(healthcheck)).fixable).toBe(true);

			expect(tree.read(FILE, 'utf-8')).not.toMatch(/@spartan-ng\/brain|<brn-/);
			expect((await run(healthcheck)).issues).toBeUndefined();
		},
	);

	it('settle on a select import without a semicolon', async () => {
		tree.write(
			FILE,
			`${SELECT.replace(';', '')}@Component({ imports: [BrnSelectImports], template: '<brn-select></brn-select>' })\nexport class A {}\n`,
		);

		await run(brnSelectHealthcheck);

		expect(tree.read(FILE, 'utf-8')).not.toContain('@spartan-ng/brain');
	});

	describe.each([
		['an array', 'export const SHARED = [NAME];\n'],
		['a module', '@NgModule({ imports: [NAME], exports: [NAME] })\nexport class SHARED {}\n'],
	])('%s that components share', (_, shared) => {
		const component = (name: string, template: string) =>
			`import { SHARED } from './part';\n@Component({ imports: [SHARED], template: '${template}' })\nexport class ${name} {}\n`;
		const KINDS: [string, Healthcheck, string, string, string, string, string][] = [
			[
				'collapsible',
				brainCollapsibleHealthcheck,
				COLLAPSIBLE,
				'BrnCollapsibleImports',
				'<brn-collapsible></brn-collapsible>',
				'<div brnCollapsible></div>',
				'<hlm-collapsible>',
			],
			[
				'select',
				brnSelectHealthcheck,
				SELECT,
				'BrnSelectImports',
				'<brn-select></brn-select>',
				'<div brnSelect></div>',
				'<hlm-select>',
			],
		];

		it.each(KINDS)(
			'stays whole while one of them needs the brain %s',
			async (_, healthcheck, imports, name, element, attribute) => {
				const files = {
					[FILE]: `${imports}${shared.replaceAll('NAME', name)}`,
					'app/a.ts': component('A', element),
					'app/b.ts': component('B', attribute),
				};
				for (const [file, text] of Object.entries(files)) tree.write(file, text);
				// this one makes the health check fixable
				tree.write(
					'app/own.ts',
					`${imports}@Component({ imports: [${name}], template: '${element}' })\nexport class Own {}\n`,
				);

				const report = await run(healthcheck);

				for (const [file, text] of Object.entries(files)) expect(tree.read(file, 'utf-8')).toBe(text);
				expect(tree.read('app/own.ts', 'utf-8')).not.toContain(name);
				expect(report.issues?.some(({ details }) => details?.includes(FILE) && details.includes('by hand'))).toBe(true);
			},
		);

		it.each(KINDS)(
			'changes with its components when none needs the brain %s',
			async (_, healthcheck, imports, name, element, __, helm) => {
				tree.write(FILE, `${imports}${shared.replaceAll('NAME', name)}`);
				tree.write('app/a.ts', component('A', element));

				await run(healthcheck);

				expect(tree.read(FILE, 'utf-8')).not.toContain(name);
				expect(tree.read('app/a.ts', 'utf-8')).toContain(helm);
			},
		);
	});

	it('leave a template that a second component serves with the brain parts of a module', async () => {
		const own = `${COLLAPSIBLE}@Component({ imports: [BrnCollapsibleImports], templateUrl: './view.html' })\nexport class A {}\n`;
		tree.write(FILE, own);
		tree.write('app/second.ts', "@Component({ templateUrl: './view.html' })\nexport class B {}\n");
		tree.write('app/view.html', '<brn-collapsible></brn-collapsible>');
		tree.write('app/c.ts', "@Component({ template: '<div brnCollapsible></div>' })\nexport class C {}\n");

		await run(brainCollapsibleHealthcheck);

		expect(tree.read(FILE, 'utf-8')).toBe(own);
		expect(tree.read('app/view.html', 'utf-8')).toBe('<brn-collapsible></brn-collapsible>');
	});

	it('leave the element of a select in a file that keeps its import', async () => {
		const code = `${SELECT}@Component({ imports: [BrnSelectImports], template: '<brn-select></brn-select><div brnSelect></div>' })\nexport class A {}\n`;
		tree.write(FILE, code);

		await run(brnSelectHealthcheck);

		expect(tree.read(FILE, 'utf-8')).toBe(code);
	});

	it('tell two components with one name apart by the import of the module', async () => {
		const list = (template: string) => `@Component({ template: '${template}' })\nexport class List {}\n`;
		const module = (part: string) =>
			`import { List } from './list';\n@NgModule({ imports: [${part}], declarations: [List] })\nexport class M {}\n`;
		tree.write('a/list.ts', list('<button brnToggle hlm></button>'));
		tree.write('a/module.ts', `${TOGGLES}${module('BrnToggle')}`);
		tree.write('b/list.ts', list('<button brnToggle hlm></button>'));
		tree.write('b/module.ts', `${TOGGLES}${module('HlmToggle')}`);

		await run(brainToggleHealthcheck);

		expect(tree.read('a/list.ts', 'utf-8')).toContain('brnToggle hlm');
		expect(tree.read('b/list.ts', 'utf-8')).toContain('<button hlmToggle>');
	});

	it('take the class out of the exports of a module too', async () => {
		tree.write(
			FILE,
			`${TOGGLES}@NgModule({ imports: [BrnToggle, HlmToggle], exports: [BrnToggle, HlmToggle] })\nexport class M {}\n`,
		);

		await run(brainToggleHealthcheck);

		expect(tree.read(FILE, 'utf-8')).not.toContain('BrnToggle');
	});

	it('report the element of a file they cannot convert beside the one they can', async () => {
		tree.write(
			FILE,
			`${TOGGLES}@Component({ imports: [BrnToggle, HlmToggle], template: '<b brnToggle hlm></b><b #t="brnToggle" brnToggle hlm></b>' })\nexport class A {}\n`,
		);

		expect((await runHealthcheck(tree, brainToggleHealthcheck, ALIAS)).issues).toHaveLength(2);
	});

	it.each([brainToggleHealthcheck, brainCollapsibleHealthcheck, brnSelectHealthcheck])(
		'read a large workspace in the time of a few passes: $name',
		async (healthcheck) => {
			const body = Array.from({ length: 80 }, (_, line) => `\tpublic value${line} = ${line};`).join('\n');
			for (let index = 0; index < 600; index++) {
				tree.write(
					`app/c${index}.ts`,
					`@Component({ imports: [Other], template: '<p>${index}</p>' })\nexport class C${index} {\n${body}\n}\n`,
				);
			}
			for (let index = 0; index < 8; index++) {
				tree.write(
					`app/m${index}.ts`,
					`${TOGGLES}${SELECT}${COLLAPSIBLE}@NgModule({ imports: [BrnToggle, BrnSelectImports, BrnCollapsibleImports] })\nexport class M {}\n`,
				);
			}
			parses.count = 0;
			const read = vi.spyOn(tree, 'read');

			await runHealthcheck(tree, healthcheck, ALIAS);

			// 608 files, 8 of them with a module: once per module would be some 4,900 of each
			expect(parses.count).toBeLessThan(50);
			expect(read.mock.calls.length).toBeLessThan(608 * 5);
		},
	);
});
