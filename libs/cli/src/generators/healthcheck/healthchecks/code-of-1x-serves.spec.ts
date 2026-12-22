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
