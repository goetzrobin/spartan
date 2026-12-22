import { parseTemplate } from '@angular/compiler';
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
		['an array', 'export const SHARED = [NAME] as const;\n'],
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

	describe('never change a part of what belongs together', () => {
		const CLOSED = '<brn-collapsible></brn-collapsible>';
		const NEEDS_BRAIN = "@Component({ template: '<div brnCollapsible></div>' })\nexport class B {}\n";
		const module = `${COLLAPSIBLE}@NgModule({ imports: [BrnCollapsibleImports], declarations: [A, B] })\nexport class M {}\n`;
		const own = (code: string) => `import { BrnCollapsible } from '@spartan-ng/brain/collapsible';\n${code}`;
		const component = (body: string, config = `template: '${CLOSED}'`) =>
			`@Component({ ${config} })\nexport class A { ${body} }\n`;

		const CASES: [string, Record<string, string>][] = [
			[
				'host directives',
				{ 'a.ts': own("@Directive({ selector: '[appC]', hostDirectives: [BrnCollapsible] })\nexport class C {}\n") },
			],
			[
				'the host directives of a component',
				{ 'a.ts': own(component('', `hostDirectives: [BrnCollapsible], template: '${CLOSED}'`)) },
			],
			[
				'a list that is the host directives',
				{
					'a.ts': own(
						"const DIRS = [BrnCollapsible];\n@Directive({ selector: '[appC]', hostDirectives: DIRS })\nexport class C {}\n",
					),
				},
			],
			['a list with a cast', { 'a.ts': own('export const LIST = [BrnCollapsible] as Type<unknown>[];\n') }],
			[
				'a component whose template file is not there',
				{
					'a.ts': `${COLLAPSIBLE}${component('', "imports: [BrnCollapsibleImports], templateUrl: './gone.html'")}`,
					'b.ts': NEEDS_BRAIN,
				},
			],
			[
				'a component with a computed key',
				{
					'a.ts': `${COLLAPSIBLE}${component('', "imports: [BrnCollapsibleImports], ['template']: VIEW")}`,
					'b.ts': NEEDS_BRAIN,
				},
			],
			['a list with a type', { 'a.ts': own('export const LIST: Type<unknown>[] = [BrnCollapsible];\n') }],
			[
				'an import with a type among its names',
				{ 'a.ts': "import { type BrnCollapsible } from '@spartan-ng/brain/collapsible';\n" },
			],
			[
				'a component beside one whose template file gets the parts from a module',
				{
					'a.ts': `${COLLAPSIBLE}${component('', `imports: [BrnCollapsibleImports], template: '${CLOSED}'`)}@Component({ templateUrl: './a2.html' })\nexport class A2 {}\n`,
					'a2.html': CLOSED,
					'b.ts': NEEDS_BRAIN,
				},
			],
			...[
				'template: `<p>${FIELD}</p>`',
				"template: '<p></p>' + FIELD",
				'template',
				'templateUrl: url',
				"...FIELD, template: '<p></p>'",
			].map((config): [string, Record<string, string>] => [
				`a component with ${config}`,
				{
					'a.ts': `${COLLAPSIBLE}${component('', `imports: [BrnCollapsibleImports], ${config}`)}`,
					'b.ts': NEEDS_BRAIN,
				},
			]),
			[
				'a file that imports only a type',
				{ 'a.ts': "import type { BrnCollapsible } from '@spartan-ng/brain/collapsible';\n" },
			],
			[
				'an array of a component that lists the parts itself as well',
				{
					'a.ts': `${COLLAPSIBLE}export const SHARED = [BrnCollapsibleImports];\n${component('', `imports: [BrnCollapsibleImports], template: '${CLOSED}'`)}`,
					'b.ts':
						"import { SHARED } from './a';\n@Component({ imports: [SHARED], template: '<div brnCollapsible></div>' })\nexport class B {}\n",
				},
			],
			[
				'a file with a second component that gets the parts from a module',
				{
					'a.ts': `${COLLAPSIBLE}${component('', `imports: [BrnCollapsibleImports], template: '${CLOSED}'`)}@Component({ template: '${CLOSED}' })\nexport class A2 {}\n`,
					'b.ts': NEEDS_BRAIN,
				},
			],
			[
				'a file with a template that is not of its component',
				{
					'a.ts': `${COLLAPSIBLE}${component('', `imports: [BrnCollapsibleImports], template: '${CLOSED}'`)}export const VIEW = '${CLOSED}';\n`,
					'b.ts': NEEDS_BRAIN,
				},
			],
			[
				'a component of a module that queries a brain class',
				{ 'm.ts': module, 'a.ts': own(component('c = viewChild(BrnCollapsible);')), 'b.ts': NEEDS_BRAIN },
			],
			[
				'the same with a type import and a template in another folder',
				{
					'm.ts': module,
					'a.ts': own(component('c?: BrnCollapsible;', "templateUrl: './views/a.html'")).replace(
						'import {',
						'import type {',
					),
					'views/a.html': CLOSED,
					'b.ts': NEEDS_BRAIN,
				},
			],
			[
				'a standalone component that queries a class it lists',
				{
					'a.ts': own(
						component(
							't = viewChild(BrnCollapsible); u?: BrnCollapsible;',
							`imports: [BrnCollapsible], template: '${CLOSED}'`,
						),
					),
				},
			],
			[
				'a component with its template in a constant of another file',
				{
					'a.ts': `${COLLAPSIBLE}import { VIEW } from './view';\n${component('', 'imports: [BrnCollapsibleImports], template: VIEW')}`,
					'view.ts': "export const VIEW = '<div brnCollapsible></div>';\n",
				},
			],
			[
				'an alias of the import',
				{
					'a.ts': `import { BrnCollapsibleImports as BC } from '@spartan-ng/brain/collapsible';\n${component('', `imports: [BC], template: '${CLOSED}'`)}`,
				},
			],
			[
				'a barrel that names the parts, and who uses it',
				{
					'index.ts': "export { BrnCollapsibleImports } from '@spartan-ng/brain/collapsible';\n",
					'a.ts': `import { BrnCollapsibleImports } from './index';\n${component('', `imports: [BrnCollapsibleImports], template: '${CLOSED}'`)}`,
				},
			],
			[
				'a barrel of everything, and who uses it',
				{
					'index.ts': "export * from '@spartan-ng/brain/collapsible';\n",
					'a.ts': `import { BrnCollapsibleImports } from './index';\n${component('', `imports: [BrnCollapsibleImports], template: '${CLOSED}'`)}`,
				},
			],
			[
				'an array that a component exports',
				{
					'a.ts': `${COLLAPSIBLE}export const SHARED = [BrnCollapsibleImports];\n${component('', `imports: [SHARED], template: '${CLOSED}'`)}`,
					'b.ts':
						"import { SHARED } from './a';\n@Component({ imports: [SHARED], template: '<div brnCollapsible></div>' })\nexport class B {}\n",
				},
			],
			[
				'a trigger without its root',
				{
					'a.ts':
						"import { BrnCollapsibleTrigger } from '@spartan-ng/brain/collapsible';\n@Component({ imports: [BrnCollapsibleTrigger], template: '<b brnCollapsibleTrigger></b>' })\nexport class A {}\n",
				},
			],
			[
				'a component whose second template belongs to a component that needs brain',
				{
					'a.ts': `${COLLAPSIBLE}@Component({ imports: [BrnCollapsibleImports], templateUrl: './t1.html' })\nexport class A {}\n@Component({ imports: [BrnCollapsibleImports], templateUrl: './t2.html' })\nexport class A2 {}\n`,
					't1.html': '<div brnCollapsible></div>',
					't2.html': CLOSED,
					'c.ts': `${COLLAPSIBLE}@Component({ imports: [BrnCollapsibleImports], templateUrl: './t2.html' })\nexport class C {}\n`,
				},
			],
		];

		it.each(CASES)('%s', async (_, files) => {
			for (const [file, text] of Object.entries(files)) tree.write(`app/${file}`, text);
			// this one makes the health check fixable
			tree.write(
				'app/own.ts',
				`${COLLAPSIBLE}@Component({ imports: [BrnCollapsibleImports], template: '${CLOSED}' })\nexport class Own {}\n`,
			);

			await run(brainCollapsibleHealthcheck);

			for (const [file, text] of Object.entries(files)) expect(tree.read(`app/${file}`, 'utf-8')).toBe(text);
			expect(tree.read('app/own.ts', 'utf-8')).toMatch(/imports: \[HlmCollapsibleImports\].*<hlm-collapsible>/);
			const after = await runHealthcheck(tree, brainCollapsibleHealthcheck, ALIAS);
			expect(after.fixable).toBe(false);
			expect(after.issues?.every(({ details }) => details?.includes('by hand'))).toBe(true);
		});

		const SELECTS: [string, Record<string, string>][] = [
			[
				'an alias',
				{
					'a.ts':
						'import { BrnSelectImports as BS } from "@spartan-ng/brain/select";\n@Component({ imports: [BS], template: \'<brn-select></brn-select>\' })\nexport class A {}\n',
				},
			],
			[
				'a class that is not the array',
				{
					'a.ts':
						"import { BrnSelect } from '@spartan-ng/brain/select';\n@Component({ imports: [BrnSelect], template: '<brn-select></brn-select>' })\nexport class A {}\n",
				},
			],
			[
				'a barrel',
				{
					'index.ts': "export { BrnSelectImports } from '@spartan-ng/brain/select';\n",
					'a.ts':
						"import { BrnSelectImports } from './index';\n@Component({ imports: [BrnSelectImports], template: '<brn-select></brn-select>' })\nexport class A {}\n",
				},
			],
		];
		it.each(SELECTS)('a select with %s', async (_, files) => {
			for (const [file, text] of Object.entries(files)) tree.write(`app/${file}`, text);
			tree.write(
				'app/own.ts',
				`${SELECT}@Component({ imports: [BrnSelectImports], template: '<brn-select></brn-select>' })\nexport class Own {}\n`,
			);

			await run(brnSelectHealthcheck);

			for (const [file, text] of Object.entries(files)) expect(tree.read(`app/${file}`, 'utf-8')).toBe(text);
			expect(tree.read('app/own.ts', 'utf-8')).toContain('<hlm-select>');
			const after = await runHealthcheck(tree, brnSelectHealthcheck, ALIAS);
			expect(after.fixable).toBe(false);
			expect(after.issues?.some(({ details }) => details?.startsWith('app/a.ts'))).toBe(true);
		});

		it('but a component with its own import and a template file of another name, beside one that needs brain', async () => {
			tree.write('app/b.ts', NEEDS_BRAIN);
			tree.write('app/x.html', CLOSED);
			tree.write(
				FILE,
				`import {\r\n\tBrnCollapsibleImports,\r\n} from "@spartan-ng/brain/collapsible";\r\n${component('', "imports: [...BrnCollapsibleImports], templateUrl: 'x.html'")}`,
			);

			await run(brainCollapsibleHealthcheck);

			expect(tree.read(FILE, 'utf-8')).toMatch(
				/helm\/collapsible';\r\n[\s\S]*imports: \[\.\.\.HlmCollapsibleImports\]/,
			);
			expect(tree.read('app/x.html', 'utf-8')).toBe('<hlm-collapsible></hlm-collapsible>');
		});

		it('nor the files of the helm collapsible', async () => {
			const helm = "@Component({ template: '<b brnCollapsibleTrigger></b>' })\nexport class HlmCollapsibleTrigger {}\n";
			tree.write('libs/ui/hlm-collapsible-trigger.ts', helm);

			await run(brainCollapsibleHealthcheck);

			expect(tree.read('libs/ui/hlm-collapsible-trigger.ts', 'utf-8')).toBe(helm);
		});

		it('but every class in the imports and exports of a module', async () => {
			const names = 'BrnCollapsible, BrnCollapsibleTrigger, BrnCollapsibleContent';
			tree.write(
				FILE,
				`import { ${names} } from '@spartan-ng/brain/collapsible';\n@NgModule({ imports: [${names}], exports: [${names}] })\nexport class M {}\n`,
			);

			await run(brainCollapsibleHealthcheck);

			expect(tree.read(FILE, 'utf-8')).toContain('imports: [HlmCollapsibleImports], exports: [HlmCollapsibleImports]');
		});

		it('but a spread select with its dots', async () => {
			tree.write(
				FILE,
				`${SELECT}@Component({ imports: [...BrnSelectImports, HlmSelectImports], template: '<brn-select></brn-select>' })\nexport class A {}\n`,
			);

			await run(brnSelectHealthcheck);

			expect(tree.read(FILE, 'utf-8')).toContain('imports: [HlmSelectImports]');
		});

		it('but a template that a quoted key names, beside a file that needs brain', async () => {
			tree.write('app/b.ts', NEEDS_BRAIN);
			tree.write('app/v.html', CLOSED);
			tree.write(FILE, `${COLLAPSIBLE}${component('', "imports: [BrnCollapsibleImports], 'templateUrl': './v.html'")}`);

			await run(brainCollapsibleHealthcheck);

			expect(tree.read('app/v.html', 'utf-8')).toBe('<hlm-collapsible></hlm-collapsible>');
		});

		it('but what an earlier fix left in a component that has the helm part', async () => {
			tree.write('app/b.ts', NEEDS_BRAIN);
			tree.write(FILE, component('', `imports: [HlmCollapsibleImports], template: '${CLOSED}'`));

			await run(brainCollapsibleHealthcheck);

			expect(tree.read(FILE, 'utf-8')).toContain('<hlm-collapsible>');
		});

		it('but one import of the helm part, where a file has both', async () => {
			tree.write(
				FILE,
				`${COLLAPSIBLE}import { HlmCollapsibleImports } from '@spartan-ng/helm/collapsible';\n${component('', `imports: [BrnCollapsibleImports, HlmCollapsibleImports], template: '${CLOSED}'`)}`,
			);

			await run(brainCollapsibleHealthcheck);

			expect(tree.read(FILE, 'utf-8')?.match(/import \{/g)).toHaveLength(1);
		});
	});

	describe('the select conversion', () => {
		const select = (template: string) =>
			`${SELECT}@Component({ imports: [BrnSelectImports, HlmSelectImports], template: \`${template}\` })\nexport class A {}\n`;
		const again = () => runHealthcheck(tree, brnSelectHealthcheck, ALIAS);

		it.each([
			['a brain value', '<brn-select><hlm-select-trigger><brn-select-value /></hlm-select-trigger></brn-select>'],
			['a brain content', '<brn-select><brn-select-content></brn-select-content></brn-select>'],
			['a root without content', '<brn-select />'],
		])('leaves %s to a person, whole', async (_, template) => {
			tree.write(FILE, select(template));

			expect((await run(brnSelectHealthcheck)).fixable).toBe(false);

			expect(tree.read(FILE, 'utf-8')).toBe(select(template));
			expect((await again()).issues).toHaveLength(1);
		});

		it.each(['brn-select', 'hlm-select'])('converts the options of <%s>, once', async (root) => {
			tree.write(
				FILE,
				select(
					`<${root} placeholder="Pick"><hlm-select-value /><hlm-select-content class="c"><hlm-option>a</hlm-option></hlm-select-content></${root}>`,
				),
			);

			await run(brnSelectHealthcheck);

			expect(tree.read(FILE, 'utf-8')?.replace(/\n/g, '')).toContain(
				'imports: [HlmSelectImports], template: `<hlm-select><hlm-select-value placeholder="Pick" /><hlm-select-content *hlmSelectPortal class="c"><hlm-select-group><hlm-select-item>a</hlm-select-item></hlm-select-group></hlm-select-content></hlm-select>`',
			);
			expect((await again()).issues).toBeUndefined();
		});

		it('adds no second portal to a content that has one', async () => {
			tree.write(FILE, select('<brn-select><hlm-select-content *hlmSelectPortal></hlm-select-content></brn-select>'));

			await run(brnSelectHealthcheck);

			expect(tree.read(FILE, 'utf-8')?.match(/\*hlmSelectPortal/g)).toHaveLength(1);
		});

		const isValid = (template: string) => parseTemplate(template, 'a.html').errors === null;
		const VALUE = '<hlm-select-value />';
		const CONTENT = '<hlm-select-content><hlm-option [value]="1">a</hlm-option></hlm-select-content>';
		const DONE =
			'<hlm-select-content *hlmSelectPortal><hlm-select-group><hlm-select-item [value]="1">a</hlm-select-item></hlm-select-group></hlm-select-content>';

		it.each([
			[
				'closing tags on two lines',
				`<brn-select>${CONTENT.replace(/(<\/[\w-]+)>/g, '$1\n>')}</brn-select\n>`,
				`<hlm-select>${DONE.replace(/(<\/hlm-select-(?:item|content))>/g, '$1\n>')}</hlm-select\n>`,
			],
			[
				'a comment with the same names',
				`<!-- <hlm-select-content> <brn-select> --><brn-select>${CONTENT}</brn-select>`,
				`<!-- <hlm-select-content> <brn-select> --><hlm-select>${DONE}</hlm-select>`,
			],
			[
				'a > in an attribute',
				`<brn-select [disabled]="n > 3">${CONTENT.replace('content>', 'content [class.big]="n > 5">')}</brn-select>`,
				`<hlm-select [disabled]="n > 3">${DONE.replace('Portal>', 'Portal [class.big]="n > 5">')}</hlm-select>`,
			],
			[
				'a portal after a > in an attribute',
				'<brn-select><hlm-select-content [class.big]="n > 5" *hlmSelectPortal></hlm-select-content></brn-select>',
				'<hlm-select><hlm-select-content [class.big]="n > 5" *hlmSelectPortal></hlm-select-content></hlm-select>',
			],
			[
				'a portal around the content',
				'<brn-select><ng-template hlmSelectPortal><hlm-select-content></hlm-select-content></ng-template></brn-select>',
				'<hlm-select><ng-template hlmSelectPortal><hlm-select-content></hlm-select-content></ng-template></hlm-select>',
			],
			[
				'a placeholder for a value with attributes',
				`<brn-select placeholder='Pick $$ a' i18n-placeholder="@@pick"><hlm-select-value class="x" /></brn-select>`,
				`<hlm-select><hlm-select-value placeholder='Pick $$ a' i18n-placeholder="@@pick" class="x" /></hlm-select>`,
			],
			[
				'a bound placeholder',
				`<brn-select [disabled]="n > 3" [placeholder]="text()">${VALUE}</brn-select>`,
				'<hlm-select [disabled]="n > 3"><hlm-select-value [placeholder]="text()" /></hlm-select>',
			],
			[
				'a group that is there',
				`<brn-select>${CONTENT.replace('content>', 'content><hlm-select-group>').replace('</hlm-select-content', '</hlm-select-group></hlm-select-content')}</brn-select>`,
				`<hlm-select>${DONE}</hlm-select>`,
			],
			[
				'scroll parts in every form',
				'<brn-select><hlm-select-content *hlmSelectPortal><hlm-select-scroll-up/><hlm-select-scroll-down class="x"></hlm-select-scroll-down><hlm-select-scroll-up /></hlm-select-content></brn-select>',
				'<hlm-select><hlm-select-content showScroll *hlmSelectPortal></hlm-select-content></hlm-select>',
			],
			[
				'two selects, one with a portal and a group',
				`<brn-select><ng-container *hlmSelectPortal><hlm-select-content><hlm-select-group></hlm-select-group></hlm-select-content></ng-container></brn-select><brn-select>${CONTENT}</brn-select>`,
				`<hlm-select><ng-container *hlmSelectPortal><hlm-select-content><hlm-select-group></hlm-select-group></hlm-select-content></ng-container></hlm-select><hlm-select>${DONE}</hlm-select>`,
			],
			[
				'a value with a reference named placeholder',
				'<brn-select placeholder="Pick"><hlm-select-value #placeholder /></brn-select>',
				'<hlm-select><hlm-select-value placeholder="Pick" #placeholder /></hlm-select>',
			],
			[
				'a template it does not need to read',
				'<ng-template let-x="x"let-y="y"></ng-template><brn-select></brn-select>',
				'<ng-template let-x="x"let-y="y"></ng-template><hlm-select></hlm-select>',
			],
			[
				'two selects',
				`<brn-select>${VALUE}</brn-select><hlm-select>${CONTENT}</hlm-select>`,
				`<hlm-select>${VALUE}</hlm-select><hlm-select>${DONE}</hlm-select>`,
			],
		])('converts %s', async (_, template, converted) => {
			tree.write(
				FILE,
				`${SELECT}@Component({ imports: [BrnSelectImports, HlmSelectImports], templateUrl: './part.html' })\nexport class A {}\n`,
			);
			tree.write('app/part.html', template);
			expect([isValid(template), isValid(converted)]).toEqual([true, true]);

			await run(brnSelectHealthcheck);

			expect(tree.read('app/part.html', 'utf-8')).toBe(converted);
			expect(tree.read(FILE, 'utf-8')).not.toContain('Brn');
		});

		it.each([
			['a select in a select', `<hlm-select><brn-select>${VALUE}</brn-select></hlm-select>`],
			['a placeholder without a value', '<brn-select placeholder="Pick"></brn-select>'],
			['two placeholders', '<brn-select placeholder="Pick"><hlm-select-value placeholder="Mine" /></brn-select>'],
			['a condition on the content', '<brn-select><hlm-select-content *ngIf="open"></hlm-select-content></brn-select>'],
			['a select that ends in another block', '<brn-select>'],
			['a tag the scanner cannot read', `<brn-select><hlm-option value="1"class="b">a</hlm-option></brn-select>`],
		])('leaves %s to a person', async (_, template) => {
			const component = `${SELECT}@Component({ imports: [BrnSelectImports, HlmSelectImports], templateUrl: './part.html' })\nexport class A {}\n`;
			tree.write(FILE, component);
			tree.write('app/part.html', template);

			expect((await run(brnSelectHealthcheck)).fixable).toBe(false);

			expect([tree.read(FILE, 'utf-8'), tree.read('app/part.html', 'utf-8')]).toEqual([component, template]);
		});

		it.each([
			['a multiple select', '<hlm-select multiple><hlm-option></hlm-option></hlm-select>'],
			[
				'an output the root no longer has',
				'<hlm-select (openChange)="f($event)"><hlm-option></hlm-option></hlm-select>',
			],
			['a content that closes itself', '<hlm-select><hlm-select-content /><hlm-option></hlm-option></hlm-select>'],
			['a trigger without a value', '<hlm-select placeholder="Pick"><hlm-option></hlm-option></hlm-select>'],
		])('names a template with %s, where its component has no brain import', async (_, template) => {
			tree.write(FILE, "@Component({ imports: [HlmSelectImports], templateUrl: './part.html' })\nexport class A {}\n");
			tree.write('app/part.html', template);

			const report = await run(brnSelectHealthcheck);

			expect(report.issues?.map(({ details }) => details?.split(':')[0])).toEqual(['app/part.html']);
			expect(report.fixable).toBe(false);
			expect(tree.read('app/part.html', 'utf-8')).toBe(template);
		});

		it('names the one template that keeps a module on brain', async () => {
			tree.write(
				FILE,
				`${SELECT}@NgModule({ imports: [BrnSelectImports], declarations: [A, C] })\nexport class M {}\n`,
			);
			tree.write('app/c.html', '<hlm-select multiple><hlm-option></hlm-option></hlm-select>');

			const { issues } = await run(brnSelectHealthcheck);

			expect(issues?.find(({ details }) => details?.startsWith('app/c.html'))?.details).toContain('no script converts');
		});

		it.each([
			[
				'on the root',
				'<hlm-select placeholder="Pick" ${args(x)}>VALUE<hlm-option></hlm-option></hlm-select>',
				'<hlm-select ${args(x)}><hlm-select-value placeholder="Pick" /><hlm-select-item></hlm-select-item></hlm-select>',
			],
			[
				'in a class of the content',
				'<hlm-select-content class="${c}"><hlm-option></hlm-option></hlm-select-content>',
				'<hlm-select-content *hlmSelectPortal class="${c}"><hlm-select-group><hlm-select-item></hlm-select-item></hlm-select-group></hlm-select-content>',
			],
			[
				'with a string of its own',
				"<brn-select>${ok ? '<hlm-option></hlm-option>' : ''}</brn-select>",
				"<hlm-select>${ok ? '<hlm-select-item></hlm-select-item>' : ''}</hlm-select>",
			],
		])('converts a template literal with an expression %s', async (_, template, converted) => {
			const story = (text: string) => `export const Story = { render: () => ({ template: \`${text}\` }) };\n`;
			tree.write(FILE, story(template.replace('VALUE', VALUE)));

			await run(brnSelectHealthcheck);

			expect(tree.read(FILE, 'utf-8')).toBe(story(converted));
		});

		it.each([
			'placeholder="Pick a ${NAME}"',
			'[placeholder]="${JSON.stringify(p)}"',
			'placeholder="${ args.placeholder }"',
		])('moves %s with its expression', async (placeholder) => {
			tree.write(FILE, `export const VIEW = \`<brn-select class="x" ${placeholder}>${VALUE}</brn-select>\`;\n`);

			await run(brnSelectHealthcheck);

			expect(tree.read(FILE, 'utf-8')).toBe(
				`export const VIEW = \`<hlm-select class="x"><hlm-select-value ${placeholder} /></hlm-select>\`;\n`,
			);
		});

		it('leaves a placeholder with a template in its expression to a person', async () => {
			const code = `export const VIEW = \`<brn-select placeholder="\${f('<hlm-option></hlm-option>')}">${VALUE}</brn-select>\`;\n`;
			tree.write(FILE, code);

			await run(brnSelectHealthcheck);

			expect(tree.read(FILE, 'utf-8')).toBe(code);
		});

		it.each(['open', '[(open)]', '(openedChange)', '[compareWith]', 'closeDelay'])(
			'leaves a root with %s to a person',
			async (name) => {
				tree.write('app/part.html', `<hlm-select ${name}="x"><hlm-option></hlm-option></hlm-select>`);

				expect((await run(brnSelectHealthcheck)).fixable).toBe(false);
			},
		);

		it('converts a root with a reference named open', async () => {
			tree.write('app/part.html', '<brn-select #open></brn-select>');

			await run(brnSelectHealthcheck);

			expect(tree.read('app/part.html', 'utf-8')).toBe('<hlm-select #open></hlm-select>');
		});

		it('gives scroll buttons only to the content that had them, once', async () => {
			const content = (attributes: string, inner = '') =>
				`<hlm-select-content${attributes} *hlmSelectPortal>${inner}</hlm-select-content>`;
			const scroll = '<hlm-select-scroll-up />';
			tree.write('app/part.html', content('') + content('', scroll) + content(' showScroll', scroll));

			await run(brnSelectHealthcheck);

			expect(tree.read('app/part.html', 'utf-8')).toBe(content('') + content(' showScroll') + content(' showScroll'));
		});

		it('keeps multiple on 2.0, where it is an input of the select, and the scroll buttons are always there', async () => {
			writeJson(tree, 'package.json', { dependencies: { '@spartan-ng/brain': '^2.0.0' } });
			tree.write(
				'app/part.html',
				'<hlm-select multiple><hlm-select-content *hlmSelectPortal><hlm-select-scroll-up /><hlm-option></hlm-option></hlm-select-content></hlm-select>',
			);

			await run(brnSelectHealthcheck);

			expect(tree.read('app/part.html', 'utf-8')).toBe(
				'<hlm-select multiple><hlm-select-content *hlmSelectPortal><hlm-select-item></hlm-select-item></hlm-select-content></hlm-select>',
			);
			tree.write('app/open.html', '<hlm-select open><hlm-option></hlm-option></hlm-select>');
			expect((await again()).issues?.[0].details).toContain('`<hlm-select multiple>`');
		});

		it('leaves a template in two strings to a person', async () => {
			const code = "export const VIEW = '<hlm-select-content>' + '<hlm-option></hlm-option></hlm-select-content>';\n";
			tree.write(FILE, code);

			expect((await run(brnSelectHealthcheck)).issues).toHaveLength(1);

			expect(tree.read(FILE, 'utf-8')).toBe(code);
		});

		it.each([
			[
				'the end of a select in a string of its own',
				"const A = '<hlm-option></hlm-option>';\nconst END = '</hlm-select-content>';\n",
			],
			[
				'a portal that cannot be read',
				'const A = \'<ng-template hlmSelectPortal let-x="x"let-y="y"><hlm-option></hlm-option></ng-template>\';\n',
			],
		])('leaves %s to a person', async (_, code) => {
			tree.write(FILE, code);

			expect((await run(brnSelectHealthcheck)).issues).toHaveLength(1);

			expect(tree.read(FILE, 'utf-8')).toBe(code);
		});

		it('leaves a select of today alone, with one of 1.x in a comment', async () => {
			const template = '<!-- <hlm-option> --><hlm-select><hlm-select-content></hlm-select-content></hlm-select>';
			tree.write('app/part.html', template);

			await run(brnSelectHealthcheck);

			expect(tree.read('app/part.html', 'utf-8')).toBe(template);
		});

		it('converts a select without a part of 1.x beside options in the same file', async () => {
			tree.write(
				FILE,
				`const A = '<hlm-option></hlm-option>';\nconst B = '<hlm-select placeholder="Pick">${VALUE}<hlm-select-content></hlm-select-content></hlm-select>';\n`,
			);

			await run(brnSelectHealthcheck);

			expect(tree.read(FILE, 'utf-8')).toContain(
				'<hlm-select><hlm-select-value placeholder="Pick" /><hlm-select-content *hlmSelectPortal><hlm-select-group></hlm-select-group></hlm-select-content></hlm-select>',
			);
		});

		it.each(['spec', 'test', 'cy', 'e2e', 'e2e-spec'])(
			'converts a module while a %s has a piece of a template, and names it',
			async (kind) => {
				tree.write(FILE, `${SELECT}@NgModule({ imports: [BrnSelectImports, HlmSelectImports] })\nexport class M {}\n`);
				tree.write(`app/a.${kind}.ts`, "it('x', () => expect(html).toContain('<brn-select'));\n");

				await run(brnSelectHealthcheck);

				expect(tree.read(FILE, 'utf-8')).toContain('imports: [HlmSelectImports]');
				expect((await again()).issues?.map(({ details }) => details?.split(':')[0])).toEqual([`app/a.${kind}.ts`]);
			},
		);

		it('leaves a test with a part it cannot convert whole, while another file changes', async () => {
			const test = select('<brn-select><hlm-select-trigger><brn-select-value /></hlm-select-trigger></brn-select>');
			tree.write('app/a.spec.ts', test);
			tree.write(FILE, select('<brn-select></brn-select>'));

			await run(brnSelectHealthcheck);

			expect(tree.read('app/a.spec.ts', 'utf-8')).toBe(test);
			expect(tree.read(FILE, 'utf-8')).toContain('<hlm-select></hlm-select>');
		});

		it.each(['a.spec.ts', 'a.ts'])(
			'leaves and names %s with only a brain value, while another file changes',
			async (name) => {
				const code = select('<brn-select-value />');
				tree.write(`app/${name}`, code);
				tree.write(FILE, select('<brn-select></brn-select>'));

				await run(brnSelectHealthcheck);

				expect(tree.read(`app/${name}`, 'utf-8')).toBe(code);
				expect((await again()).issues?.map(({ details }) => details?.split(':')[0])).toEqual([`app/${name}`]);
			},
		);

		it('says nothing about a select in a comment', async () => {
			tree.write('app/part.html', '<!-- <brn-select></brn-select> --><p></p>');

			expect((await again()).issues).toBeUndefined();
		});

		it('says that the trigger shows the value', async () => {
			tree.write(FILE, select('<brn-select></brn-select>'));

			expect((await again()).issues?.[0].details).toContain('`itemToString`');
		});

		it('keeps a quoted template on its line, and the comments of the code', async () => {
			const comment = '/** Shows a `<hlm-select-content>` in a `<brn-select>`. */\n';
			tree.write(
				FILE,
				`${SELECT}${comment}@Component({ imports: [BrnSelectImports, HlmSelectImports], template: '<brn-select>${CONTENT}</brn-select>' })\nexport class A {}\n`,
			);

			await run(brnSelectHealthcheck);

			expect(tree.read(FILE, 'utf-8')).toBe(
				`\n${comment}@Component({ imports: [HlmSelectImports], template: '<hlm-select>${DONE}</hlm-select>' })\nexport class A {}\n`,
			);
		});

		it('converts a select whose only 1.x part is a scroll button', async () => {
			tree.write('app/part.html', '<hlm-select><hlm-select-scroll-up /></hlm-select>');

			expect((await run(brnSelectHealthcheck)).fixable).toBe(true);

			expect(tree.read('app/part.html', 'utf-8')).toBe('<hlm-select></hlm-select>');
		});

		it('says nothing about the files of the helm select', async () => {
			tree.write('libs/ui/hlm-select-content.ts', "const PARENTS = ['<brn-select>', '<hlm-option>'];\n");

			expect((await again()).issues).toBeUndefined();
		});

		it('leaves a quoted template with escaped quotes to a person', async () => {
			const code = `${SELECT}@Component({ imports: [BrnSelectImports, HlmSelectImports], template: "<brn-select class=\\"x\\"></brn-select>" })\nexport class A {}\n`;
			tree.write(FILE, code);

			await run(brnSelectHealthcheck);

			expect(tree.read(FILE, 'utf-8')).toBe(code);
		});

		it('converts the options in a component of their own', async () => {
			tree.write(
				FILE,
				"@Component({ imports: [HlmSelectImports], template: '<hlm-option>a</hlm-option>' })\nexport class Options {}\n",
			);

			expect((await run(brnSelectHealthcheck)).fixable).toBe(true);

			expect(tree.read(FILE, 'utf-8')).toContain('<hlm-select-item>a</hlm-select-item>');
		});

		it('converts every template of a component file on 2.0, when one is of 1.x', async () => {
			writeJson(tree, 'package.json', { dependencies: { '@spartan-ng/brain': '^2.0.0' } });
			tree.write(
				FILE,
				`${SELECT}${['one', 'two'].map((name) => `@Component({ imports: [BrnSelectImports], templateUrl: './${name}.html' })\nexport class ${name} {}\n`).join('')}`,
			);
			tree.write('app/one.html', '<brn-select><hlm-option></hlm-option></brn-select>');
			tree.write('app/two.html', '<brn-select></brn-select>');

			await run(brnSelectHealthcheck);

			expect(tree.read('app/two.html', 'utf-8')).toBe('<hlm-select></hlm-select>');
		});
	});

	it.each([
		['a selector in a test', "it('x', () => find(By.css('brn-collapsible')));\n"],
		['a comment', '// wraps brn-collapsible\n'],
	])('report %s as work by hand, because the fix does not change it', async (_, code) => {
		tree.write(FILE, code);

		const report = await run(brainCollapsibleHealthcheck);

		expect(report.issues).toHaveLength(1);
		expect(report.fixable).toBe(false);
		expect(tree.read(FILE, 'utf-8')).toBe(code);
	});

	it('report a comment that names the brain select as work by hand', async () => {
		const code = "// was in '@spartan-ng/brain/select'\n";
		tree.write(FILE, code);

		const report = await run(brnSelectHealthcheck);

		expect(report.issues).toHaveLength(1);
		expect(report.fixable).toBe(false);
	});

	it('leave a shared array while a test renders a brain part with it', async () => {
		const shared = `${COLLAPSIBLE}export const SHARED = [BrnCollapsibleImports];\n`;
		tree.write(FILE, shared);
		tree.write('app/a.spec.ts', "it('x', () => render('<div brnCollapsible></div>', { imports: [SHARED] }));\n");

		await run(brainCollapsibleHealthcheck);

		expect(tree.read(FILE, 'utf-8')).toBe(shared);
	});

	it('write one import for two of the brain collapsible', async () => {
		tree.write(
			FILE,
			"import { BrnCollapsible } from '@spartan-ng/brain/collapsible';\nimport { BrnCollapsibleTrigger } from '@spartan-ng/brain/collapsible';\n@Component({ imports: [BrnCollapsible, BrnCollapsibleTrigger], template: '<brn-collapsible></brn-collapsible>' })\nexport class A {}\n",
		);

		await run(brainCollapsibleHealthcheck);

		expect(tree.read(FILE, 'utf-8')?.match(/import \{/g)).toHaveLength(1);
	});

	it('change a component beside a component without the parts, while another file needs brain', async () => {
		tree.write('app/b.ts', "@Component({ template: '<div brnCollapsible></div>' })\nexport class B {}\n");
		tree.write('app/dialog.html', '<p></p>');
		tree.write(
			FILE,
			`${COLLAPSIBLE}@Component({ imports: [BrnCollapsibleImports], template: '<brn-collapsible></brn-collapsible>' })\nexport class A {}\n@Component({ templateUrl: './dialog.html' })\nexport class D {}\n`,
		);

		await run(brainCollapsibleHealthcheck);

		expect(tree.read(FILE, 'utf-8')).toContain('<hlm-collapsible>');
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
