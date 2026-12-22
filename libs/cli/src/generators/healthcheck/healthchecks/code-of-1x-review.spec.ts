import { type Tree, writeJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import type { Healthcheck } from '../healthchecks';
import { runHealthcheck } from '../utils/runner';
import { brainCollapsibleHealthcheck } from './brn-collapsible';
import { brnSelectHealthcheck } from './brn-select';
import { brainToggleHealthcheck } from './brn-toggle';
import { brainToggleGroup2Healthcheck } from './brn-toggle-group-2';
import { fixable } from './fixable.test';
import { helmMenuHealthcheck } from './hlm-menu';

const ALIAS = '@spartan-ng/helm';
const FILE = 'app/part.ts';
const component = (imports: string, used: string, template: string) =>
	`${imports}\n@Component({\n\timports: [${used}],\n\ttemplate: \`${template}\`,\n})\nexport class Part {}\n`;
const from = (names: string, entry: string) => `import { ${names} } from '@spartan-ng/${entry}';`;

describe('the fixes of names that 1.x renamed, on code that must stay as it is', () => {
	let tree: Tree;
	const setBrain = (version: string) =>
		writeJson(tree, 'package.json', { dependencies: { '@spartan-ng/brain': version } });
	const run = async (healthcheck: Healthcheck, code: string) => {
		tree.write(FILE, code);
		const report = await runHealthcheck(tree, healthcheck, ALIAS);
		await fixable(healthcheck).fix(tree, { importAlias: ALIAS });
		return { report, after: tree.read(FILE, 'utf-8') };
	};

	beforeEach(() => {
		tree = createTreeWithEmptyWorkspace();
	});

	const SELECT_2 = component(
		from('BrnSelectImports', 'brain/select'),
		'BrnSelectImports',
		'<brn-select><hlm-select-content *hlmSelectPortal><hlm-select-scroll-up-button /></hlm-select-content></brn-select>',
	);
	const VALID_2: [string, Healthcheck, string][] = [
		['a select with the scroll buttons of 2.0', brnSelectHealthcheck, SELECT_2],
		[
			'a brain toggle group',
			brainToggleGroup2Healthcheck,
			component(from('BrnToggleGroup', 'brain/toggle-group'), 'BrnToggleGroup', '<div brnToggleGroup></div>'),
		],
		[
			'a brain collapsible',
			brainCollapsibleHealthcheck,
			component(
				from('BrnCollapsibleImports', 'brain/collapsible'),
				'BrnCollapsibleImports',
				'<brn-collapsible-panel></brn-collapsible-panel>',
			),
		],
		[
			'a brain menu',
			helmMenuHealthcheck,
			component(from('BrnMenuImports', 'brain/menu'), 'BrnMenuImports', '<button brnMenuItem></button>'),
		],
	];

	it.each(
		['^2.0.0', 'catalog:', 'workspace:*', 'latest'].flatMap((brain) =>
			VALID_2.map((entry) => [brain, ...entry] as const),
		),
	)('on brain %s leaves %s', async (brain, _, healthcheck, code) => {
		setBrain(brain);

		const { report, after } = await run(healthcheck, code);

		expect(after).toBe(code);
		expect(report.issues).toBeUndefined();
	});

	it('reads the installed version where the range says nothing', async () => {
		setBrain('catalog:');
		writeJson(tree, 'node_modules/@spartan-ng/brain/package.json', { version: '1.11.3' });

		expect((await run(helmMenuHealthcheck, VALID_2[3][2])).report.fixable).toBe(true);
	});

	it.each(['^1.11.3', '^2.0.0'])(
		'on brain %s reports a toggle without the helm toggle, and leaves it',
		async (brain) => {
			setBrain(brain);
			const code = component(from('BrnToggle', 'brain/toggle'), 'BrnToggle', '<button brnToggle hlm></button>');

			const { report, after } = await run(brainToggleHealthcheck, code);

			expect(after).toBe(code);
			expect(report.issues).toHaveLength(1);
			expect(report.fixable).toBe(false);
		},
	);

	it('converts a toggle whose module has the helm toggle', async () => {
		setBrain('^1.11.3');
		tree.write(
			'app/module.ts',
			`${from('HlmToggle', 'helm/toggle')}\n@NgModule({ declarations: [A], imports: [HlmToggle] })\nexport class M {}\n`,
		);

		const { after } = await run(
			brainToggleHealthcheck,
			'@Component({ template: `<button brnToggle hlm></button>` })\nexport class A {}\n',
		);

		expect(after).toContain('<button hlmToggle></button>');
	});

	it.each([
		['<button #t="brnToggle" brnToggle hlm></button>', '<button #t="brnToggle" brnToggle hlm></button>'],
		['<button brnToggle class="x hlm y"></button>', '<button brnToggle class="x hlm y"></button>'],
	])('reads the attributes of %s, not its values', async (before, expected) => {
		setBrain('^1.11.3');
		const code = (template: string) =>
			component(
				`${from('BrnToggle', 'brain/toggle')}\n${from('HlmToggle', 'helm/toggle')}`,
				'BrnToggle, HlmToggle',
				template,
			);

		expect((await run(brainToggleHealthcheck, code(before))).after).toBe(code(expected));
	});

	it('does not offer a fix for a renamed import', async () => {
		setBrain('^1.11.3');
		const code = component(
			`${from('BrnToggle as T', 'brain/toggle')}\n${from('HlmToggle', 'helm/toggle')}`,
			'T, HlmToggle',
			'',
		);

		const { report, after } = await run(brainToggleHealthcheck, code);

		expect(after).toBe(code);
		expect(report.fixable).toBe(false);
	});

	describe('of the toggle group', () => {
		const IMPORTS = `${from('BrnToggleGroupImports', 'brain/toggle-group')}\n${from('HlmToggleGroupImports', 'helm/toggle-group')}`;
		const both = 'BrnToggleGroupImports, HlmToggleGroupImports';

		it.each(['^1.11.3', '^2.0.0'])('on brain %s keeps a group without hlm, its tags and its class', async (brain) => {
			setBrain(brain);
			const plain = '<brn-toggle-group type="multiple">b</brn-toggle-group>';

			const { after } = await run(
				brainToggleGroup2Healthcheck,
				component(IMPORTS, both, `<brn-toggle-group [disabled]="a > b" hlm>a</brn-toggle-group>${plain}`),
			);

			expect(after).toBe(component(IMPORTS, both, `<hlm-toggle-group [disabled]="a > b">a</hlm-toggle-group>${plain}`));
		});

		it('takes out the whole name of the class', async () => {
			setBrain('^1.11.3');

			const { after } = await run(
				brainToggleGroup2Healthcheck,
				component(IMPORTS, both, '<brn-toggle-group hlm></brn-toggle-group>'),
			);

			expect(after).toBe(
				component(
					from('HlmToggleGroupImports', 'helm/toggle-group'),
					'HlmToggleGroupImports',
					'<hlm-toggle-group></hlm-toggle-group>',
				),
			);
		});

		it('keeps multiple on brain 2.0, which has no type', async () => {
			setBrain('^2.0.0');

			const { after } = await run(
				brainToggleGroup2Healthcheck,
				component(IMPORTS, both, '<brn-toggle-group hlm multiple="true"></brn-toggle-group>'),
			);

			expect(after).toContain('<hlm-toggle-group multiple="true"></hlm-toggle-group>');
		});

		it('leaves a brain group whose items stay brain', async () => {
			setBrain('^1.11.3');
			const template = '<brn-toggle-group><button brnToggleGroupItem></button></brn-toggle-group>';
			const code = component(from('BrnToggleGroupImports', 'brain/toggle-group'), 'BrnToggleGroupImports', template);

			expect((await run(brainToggleGroup2Healthcheck, code)).after).toBe(code);
		});
	});

	it.each<[string, Healthcheck, string]>([
		[
			'select',
			brnSelectHealthcheck,
			component(from('BrnSelectImports', 'brain/select'), 'BrnSelectImports', '<div brnSelect></div>'),
		],
		[
			'collapsible',
			brainCollapsibleHealthcheck,
			component(
				from('BrnCollapsibleImports', 'brain/collapsible'),
				'BrnCollapsibleImports',
				'<div brnCollapsible><div brnCollapsibleContent></div></div>',
			),
		],
	])('on brain 1.x leaves the attributes of the brain %s with their imports', async (_, healthcheck, code) => {
		setBrain('^1.11.3');

		const { report, after } = await run(healthcheck, code);

		expect(after).toBe(code);
		expect(report.fixable).toBe(false);
	});

	describe('found in the second review', () => {
		const brain = (name: string, entry: string) => `import { ${name} } from '@spartan-ng/brain/${entry}'`;

		it.each(['^1.11.3', '^2.0.0'])('on brain %s keeps a used class in a file without semicolons', async (version) => {
			setBrain(version);
			const code = [
				brain('BrnToggle', 'toggle'),
				"import { HlmToggle } from '@spartan-ng/helm/toggle'",
				'@Component({',
				'	imports: [BrnToggle, HlmToggle],',
				"	template: '<button brnToggle></button><button brnToggle hlm></button>',",
				"	styles: ':host { display: block; }',",
				'})',
				'export class A {}',
			].join('\n');

			expect((await run(brainToggleHealthcheck, code)).after).toBe(code.replace('brnToggle hlm', 'hlmToggle'));
		});

		it.each<[string, Healthcheck, string, string]>([
			[
				'a module with the select',
				brnSelectHealthcheck,
				`${brain('BrnSelectImports', 'select')};\n@NgModule({ imports: [BrnSelectImports], declarations: [A] })\nexport class M {}\n`,
				'<div brnSelect></div>',
			],
			[
				'a shared array with the select',
				brnSelectHealthcheck,
				`${brain('BrnSelectImports', 'select')};\nexport const UI = [BrnSelectImports, CommonModule];\n`,
				'<div brnSelect></div>',
			],
			[
				'a module with the collapsible',
				brainCollapsibleHealthcheck,
				`${brain('BrnCollapsibleImports', 'collapsible')};\n@NgModule({ imports: [BrnCollapsibleImports] })\nexport class M {}\n`,
				'<div brnCollapsible></div>',
			],
		])('on brain 1.x keeps the import of %s, which another template needs', async (_, healthcheck, code, template) => {
			setBrain('^1.11.3');
			tree.write('app/a.html', template);

			const { report, after } = await run(healthcheck, code);

			expect(after).toBe(code);
			expect(report.fixable).toBe(false);
		});

		it('does not take an unrelated module for the one of the component', async () => {
			setBrain('^1.11.3');
			tree.write('app/other.ts', '@NgModule({ declarations: [Other], imports: [HlmToggle] })\nexport class M {}\n');
			const code = '@Component({ template: `<button brnToggle hlm></button>` })\nexport class A {}\n';

			const { report, after } = await run(brainToggleHealthcheck, code);

			expect(after).toBe(code);
			expect(report.fixable).toBe(false);
		});

		it('reads the imports of each component of a file', async () => {
			setBrain('^1.11.3');
			const parts = (used: string, template: string, name: string) =>
				`@Component({ imports: [${used}], template: \`${template}\` })\nexport class ${name} {}\n`;
			const code = (second: string) =>
				`${brain('BrnToggle', 'toggle')};\n${parts('HlmToggle', second, 'A')}${parts('BrnToggle', '<button brnToggle hlm></button>', 'B')}`;

			expect((await run(brainToggleHealthcheck, code('<button brnToggle hlm></button>'))).after).toBe(
				code('<button hlmToggle></button>'),
			);
		});

		it.each([
			['<brn-toggle-group hlm multiple></brn-toggle-group>', '<hlm-toggle-group type="multiple"></hlm-toggle-group>'],
			['<brn-toggle-group hlm [multiple]="on"></brn-toggle-group>', null],
			['<brn-toggle-group hlm (change)="x()"></brn-toggle-group>', null],
		])('on brain 1.x reads the inputs of %s', async (before, expected) => {
			setBrain('^1.11.3');
			const code = (template: string) =>
				component(from('HlmToggleGroupImports', 'helm/toggle-group'), 'HlmToggleGroupImports', template);

			const { report, after } = await run(brainToggleGroup2Healthcheck, code(before));

			expect(after).toBe(code(expected ?? before));
			expect(report.issues).toHaveLength(1);
			expect(report.fixable).toBe(expected !== null);
		});

		it('on brain 2.0 reports a toggle with hlm that it cannot convert', async () => {
			setBrain('^2.0.0');
			const template = '<button #t="brnToggle" brnToggle hlm></button>';

			const { report } = await run(
				brainToggleHealthcheck,
				component(from('HlmToggle', 'helm/toggle'), 'HlmToggle', template),
			);

			expect(report.issues).toHaveLength(1);
			expect(report.fixable).toBe(false);
		});
	});
});
