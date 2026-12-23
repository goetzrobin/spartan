import { type Tree, workspaceRoot, writeJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import importMap from '../../migrate-module-imports/import-map';
import { NAMES_IN_2 } from '../../migrate-module-imports/names-in-2';
import type { Healthcheck } from '../healthchecks';
import { runHealthcheck } from '../utils/runner';
import { brainRadioHealthcheck } from './brn-radio';
import { brainSeparatorHealthcheck } from './brn-separator';
import { fixable } from './fixable.test';
import { datePickerMinMaxHealthcheck } from './hlm-date-picker-min-max';
import { hlmInputIdHealthcheck } from './hlm-input-id';
import { inputOtpHealthcheck } from './hlm-input-otp';
import { scrollAreaHealthcheck } from './hlm-scroll-area';
import { moduleImportsHealthcheck } from './module-imports';

// the fix of the date picker generates the helm library again, which has its own tests
vi.mock('../../migrate-helm-libraries/generator');

const ALIAS = '@spartan-ng/helm';

interface Code {
	check: Healthcheck;
	/** The names the component imports, by entry point. */
	imports: Record<string, string>;
	template: string;
}

/** Correct 2.0 code with names that an early 1.x release had too, with another meaning or for something it dropped. */
const CODE_OF_2: Record<string, Code> = {
	'ids of helm controls': {
		check: hlmInputIdHealthcheck,
		imports: {
			'helm/checkbox': 'HlmCheckboxImports',
			'helm/switch': 'HlmSwitchImports',
			'helm/radio-group': 'HlmRadioGroupImports',
		},
		template:
			'<hlm-checkbox id="a" /><hlm-switch [id]="name" /><hlm-radio-group><hlm-radio id="c" value="c" /></hlm-radio-group>',
	},
	'the range of a date picker': {
		check: datePickerMinMaxHealthcheck,
		imports: { 'helm/date-picker': 'HlmDatePickerImports' },
		template: '<hlm-date-picker [min]="day" [max]="day"><button hlmDatePickerTrigger>Pick</button></hlm-date-picker>',
	},
	'a brain radio': {
		check: brainRadioHealthcheck,
		imports: { 'brain/radio-group': 'BrnRadioGroupImports' },
		template: '<div brnRadioGroup><brn-radio value="a">A</brn-radio></div>',
	},
	'a brain separator': {
		check: brainSeparatorHealthcheck,
		imports: { 'brain/separator': 'BrnSeparator' },
		template: '<brn-separator></brn-separator><div brnSeparator></div>',
	},
	'a helm scroll area': {
		check: scrollAreaHealthcheck,
		imports: { 'helm/scroll-area': 'HlmScrollAreaImports' },
		template: '<hlm-scroll-area class="h-10">Long</hlm-scroll-area>',
	},
	'the imports of the brain context menu': {
		check: moduleImportsHealthcheck,
		imports: { 'brain/context-menu': 'BrnContextMenuImports' },
		template: '<div brnContextMenu><div brnContextMenuTrigger>File</div></div>',
	},
	'the input mode of a brain one-time code': {
		check: inputOtpHealthcheck,
		imports: { 'brain/input-otp': 'BrnInputOtpImports' },
		template:
			'<brn-input-otp length="2" inputMode="text"><input brnInputOtpInput /><input brnInputOtpInput /></brn-input-otp>',
	},
};
const cases = Object.entries(CODE_OF_2).map(([name, code]) => ({ name, ...code }));

const component = ({ imports, template }: Code, isNext: boolean, name = 'page') =>
	[
		"import { Component } from '@angular/core';",
		...Object.entries(imports).map(
			([entry, names]) => `import { ${names} } from '@spartan-ng/${entry}${isNext ? '-next' : ''}';`,
		),
		'',
		`@Component({ selector: 'app-${name}', imports: [${Object.values(imports).join(', ')}], template: \`${template}\` })`,
		"export class Page { protected readonly name = 'b'; protected readonly day = new Date(); }",
		'',
	].join('\n');

describe('the fixes of early 1.x releases', () => {
	let tree: Tree;

	const leaves = async (check: Healthcheck, files: Record<string, string>) => {
		for (const [file, content] of Object.entries(files)) tree.write(file, content);

		expect((await runHealthcheck(tree, check, ALIAS)).issues ?? []).toEqual([]);
		await fixable(check).fix(tree, { importAlias: ALIAS });

		for (const [file, content] of Object.entries(files)) expect(tree.read(file, 'utf-8')).toBe(content);
	};
	const withBrain = (version: string) =>
		writeJson(tree, 'package.json', { dependencies: { '@spartan-ng/brain': version } });

	beforeEach(() => {
		tree = createTreeWithEmptyWorkspace();
	});

	describe.each(cases)('leave $name alone', (code) => {
		it.each(['^2.0.0', 'workspace:*'])('with brain %s', async (version) => {
			withBrain(version);
			await leaves(code.check, { 'app/page.ts': component(code, false) });
		});

		it('in a template file', async () => {
			withBrain('^2.0.0');
			await leaves(code.check, {
				'app/page.html': code.template,
				'app/page.ts': component(code, false).replace(/template: `.*`/, "templateUrl: './page.html'"),
			});
		});

		it('on brain 1.x, in a component that imports the 2.0 library from its -next entry point', async () => {
			withBrain('^1.11.3');
			await leaves(code.check, { 'app/page.ts': component(code, true) });
		});
	});

	const fixed = async (check: Healthcheck, content: string, file = 'app/page.ts') => {
		tree.write(file, content);
		expect((await runHealthcheck(tree, check, ALIAS)).fixable).toBe(true);
		await fixable(check).fix(tree, { importAlias: ALIAS });
		expect((await runHealthcheck(tree, check, ALIAS)).issues ?? []).toEqual([]);
		return tree.read(file, 'utf-8');
	};

	describe.each(['^1.11.3', '^2.0.0'])('on brain %s', (version) => {
		beforeEach(() => withBrain(version));

		it('rename a styled brain radio with its own closing tag, and no other', async () => {
			expect(
				await fixed(
					brainRadioHealthcheck,
					'<brn-radio value="a">A</brn-radio><brn-radio hlm value="b">B</brn-radio><brn-radio class="a hlm b" value="c">C</brn-radio>',
					'app/page.html',
				),
			).toBe(
				'<brn-radio value="a">A</brn-radio><hlm-radio value="b">B</hlm-radio><brn-radio class="a hlm b" value="c">C</brn-radio>',
			);
		});

		it('rename a styled brain separator with its own closing tag, and no other', async () => {
			expect(
				await fixed(
					brainSeparatorHealthcheck,
					'<brn-separator></brn-separator><brn-separator hlmSeparator class="a"></brn-separator><brn-separator hlmSeparator/>',
					'app/page.html',
				),
			).toBe('<brn-separator></brn-separator><hlm-separator class="a"></hlm-separator><hlm-separator/>');
		});

		it.each([
			[brainRadioHealthcheck, '<brn-radio value="a">A</hlm-radio>'],
			[brainSeparatorHealthcheck, '<brn-separator></hlm-separator>'],
		])('do not touch a template that an earlier run left half renamed', async (check, template) => {
			await leaves(check, { 'app/page.html': template });
		});

		it.each([
			['its template', "template: '<brn-separator hlmSeparator /><brn-separator />' })"],
			['its host directives', "template: '<brn-separator hlmSeparator />', hostDirectives: [BrnSeparator] })"],
		])('keep the import of a brain separator that is still in %s', async (_, config) => {
			const code = `import { BrnSeparator } from '@spartan-ng/brain/separator';\n@Component({ imports: [BrnSeparator, HlmSeparator], ${config} class A {}\n`;

			expect(await fixed(brainSeparatorHealthcheck, code)).toBe(
				code.replace('<brn-separator hlmSeparator />', '<hlm-separator />'),
			);
		});

		it('remove the import of a brain separator with its last element', async () => {
			const code =
				"import { BrnSeparator } from '@spartan-ng/brain/separator';\n@Component({ imports: [BrnSeparator, HlmSeparator], template: '<brn-separator hlmSeparator />' }) class A {}\n";

			expect(await fixed(brainSeparatorHealthcheck, code)).not.toContain('BrnSeparator');
		});

		it('rename the id of a command input, which 2.0 calls inputId too', async () => {
			expect(await fixed(hlmInputIdHealthcheck, '<hlm-command-input id="a" />', 'app/page.html')).toBe(
				'<hlm-command-input inputId="a" />',
			);
		});

		it('rename the imports of a context menu that come from the menu', async () => {
			const code =
				"import { BrnContextMenuImports } from '@spartan-ng/brain/menu';\n@Component({ imports: [BrnContextMenuImports] }) class A {}\n";

			expect(await fixed(moduleImportsHealthcheck, code)).not.toContain('BrnContextMenuImports');
		});

		it('rename the input of a one-time code that has the helm attribute', async () => {
			expect(
				await fixed(inputOtpHealthcheck, '<brn-input-otp hlmInputOtp length="4"></brn-input-otp>', 'app/page.html'),
			).toBe('<hlm-input-otp length="4"></hlm-input-otp>');
		});
	});

	describe('on brain ^1.11.3, leave the 2.0 code alone', () => {
		beforeEach(() => withBrain('^1.11.3'));

		it.each(cases)('of a template with another name than its component: $name', async (code) => {
			await leaves(code.check, {
				'app/view.html': code.template,
				'app/page.component.ts': component(code, true).replace(/template: `.*`/, "templateUrl: './view.html'"),
			});
		});

		it.each(cases)('of a component whose module imports the 2.0 library: $name', async (code) => {
			await leaves(code.check, {
				'app/page.ts': `@Component({ standalone: false, template: \`${code.template}\` })\nexport class Page {}\n`,
				'app/page.module.ts': `${Object.entries(code.imports)
					.map(([entry, names]) => `import { ${names} } from '@spartan-ng/${entry}-next';\n`)
					.join(
						'',
					)}@NgModule({ declarations: [Page], imports: [${Object.values(code.imports).join(', ')}] })\nclass M {}\n`,
			});
		});

		it('but not of a component with the same name in another app', async () => {
			const declare = (path: string, code: string) =>
				tree.write(`apps/${path}`, `${code}@NgModule({ declarations: [AppComponent] })\nclass M {}\n`);
			declare('two/m.ts', "import { HlmCheckboxImports } from '@spartan-ng/helm/checkbox-next';\n");
			declare('one/m.ts', "import { HlmCheckboxImports } from '@spartan-ng/helm/checkbox';\n");
			const code = '@Component({ template: `<hlm-checkbox id="a" />` }) class AppComponent {}\n';

			expect(await fixed(hlmInputIdHealthcheck, code, 'apps/one/app.ts')).toContain('inputId="a"');
			await leaves(hlmInputIdHealthcheck, { 'apps/two/app.ts': code });
		});

		it('but not where only a comment names the 2.0 library', async () => {
			const code =
				"// later: import { X } from '@spartan-ng/helm/checkbox-next';\n@Component({ template: '<hlm-checkbox id=\"a\" />' }) class A {}\n";

			expect(await fixed(hlmInputIdHealthcheck, code)).toContain('inputId="a"');
		});
	});

	describe('when the range of brain allows 1.x and 2.0', () => {
		const template = '<hlm-checkbox id="a" />';

		it.each(['*', '>=1.0.0', '^1.11.3 || ^2.0.0'])('leave %s alone when nothing is installed', async (range) => {
			withBrain(range);
			await leaves(hlmInputIdHealthcheck, { 'app/page.html': template });
		});

		it.each([
			['1.11.3', '<hlm-checkbox inputId="a" />'],
			['2.0.0', template],
		])('go by the installed version %s', async (version, expected) => {
			withBrain('*');
			writeJson(tree, 'node_modules/@spartan-ng/brain/package.json', { version });
			tree.write('app/page.html', template);
			await fixable(hlmInputIdHealthcheck).fix(tree, { importAlias: ALIAS });

			expect(tree.read('app/page.html', 'utf-8')).toBe(expected);
		});
	});

	it.each(['hlm-date-picker-multi', 'hlm-date-range-picker', 'hlm-month-year-picker'])(
		'rename the range of %s on brain 2.0, which has no such picker',
		async (picker) => {
			withBrain('^2.0.0');
			writeJson(tree, 'components.json', {
				componentsPath: 'libs/ui',
				importAlias: ALIAS,
				generateAs: 'library',
				buildable: true,
				style: 'vega',
			});

			expect(await fixed(datePickerMinMaxHealthcheck, `<${picker} [min]="a" max="b" />`, 'app/page.html')).toBe(
				`<${picker} [minDate]="a" maxDate="b" />`,
			);
		},
	);

	it.each([
		[
			'the inputClass input, which 2.0 does not have',
			'<brn-input-otp length="6" inputClass="x"><input brnInputOtpInput /></brn-input-otp>',
		],
		[
			'a <brn-input-otp-slot>, which 2.0 does not have',
			'<brn-input-otp length="6"><brn-input-otp-slot index="0" /></brn-input-otp>',
		],
		[
			'no input inside, and 2.0 needs one for each character',
			'<brn-input-otp length="6" inputMode="text"></brn-input-otp>',
		],
		['no input inside, and 2.0 needs one for each character', '<brn-input-otp length="6" />'],
	])('report a one-time code with %s on brain 2.0, and do not change it', async (found, template) => {
		withBrain('^2.0.0');
		tree.write('app/page.html', template);
		const { issues, fixable: canFix } = await runHealthcheck(tree, inputOtpHealthcheck, ALIAS);

		expect(canFix).toBe(false);
		expect(issues).toHaveLength(1);
		expect(JSON.stringify(issues)).toContain(found);
		await fixable(inputOtpHealthcheck).fix(tree, { importAlias: ALIAS });
		expect(tree.read('app/page.html', 'utf-8')).toBe(template);
	});

	describe('the import of a brain radio', () => {
		const radio = (template: string) =>
			`import { BrnRadioComponent, BrnRadioGroupDirective } from '@spartan-ng/brain/radio-group';\n@Component({ imports: [BrnRadioComponent, BrnRadioGroupDirective], template: '${template}' }) class A {}\n`;

		beforeEach(() => withBrain('^1.11.3'));

		it('stays with a radio that stays, in the same file and in another', async () => {
			const other = radio('<brn-radio value="b">B</brn-radio>');
			tree.write('app/other.ts', other);

			expect(
				await fixed(
					brainRadioHealthcheck,
					radio('<brn-radio hlm value="a">A</brn-radio><brn-radio value="b">B</brn-radio>'),
				),
			).toBe(radio('<hlm-radio value="a">A</hlm-radio><brn-radio value="b">B</brn-radio>'));
			expect(tree.read('app/other.ts', 'utf-8')).toBe(other);
		});

		it('goes with the last radio', async () => {
			expect(await fixed(brainRadioHealthcheck, radio('<brn-radio hlm value="a">A</brn-radio>'))).toBe(
				"import { BrnRadioGroupDirective } from '@spartan-ng/brain/radio-group';\n@Component({ imports: [BrnRadioGroupDirective], template: '<hlm-radio value=\"a\">A</hlm-radio>' }) class A {}\n",
			);
		});
	});

	describe('the import of a brain separator', () => {
		const styled = '<brn-separator hlmSeparator />';
		const separator = (importedNames: string, listed: string, quote = "'") =>
			`import { ${importedNames} } from ${quote}@spartan-ng/brain/separator${quote};\n@Component({ imports: [${listed}], template: '${styled}' }) class A {}\n`;

		beforeEach(() => withBrain('^1.11.3'));

		it.each([
			['another name', separator('BrnSeparator as Line', 'HlmSeparator, Line')],
			['double quotes', separator('BrnSeparator', 'BrnSeparator, HlmSeparator', '"')],
			[
				'two components',
				`${separator('BrnSeparator', 'BrnSeparator, HlmSeparator')}@Component({ imports: [HlmSeparator, BrnSeparator], template: '${styled}' }) class B {}\n`,
			],
		])('goes everywhere, with %s', async (_, code) => {
			const result = await fixed(brainSeparatorHealthcheck, code);

			expect(result).not.toMatch(/BrnSeparator|Line|import \{/);
			expect(result).toContain('imports: [HlmSeparator]');
		});

		it('stays when it is the array of all parts', async () => {
			const code = separator('BrnSeparatorImports', 'BrnSeparatorImports, HlmSeparator');

			expect(await fixed(brainSeparatorHealthcheck, code)).toBe(code.replace(styled, '<hlm-separator />'));
		});

		it.each([
			['BrnSeparator,', ''],
			['HlmSeparator, BrnSeparator,', 'HlmSeparator,'],
			['BrnSeparator, // eslint\n// keep\nHlmSeparator', '// eslint\n// keep\nHlmSeparator'],
			['HlmSeparator, // keep\nBrnSeparator', 'HlmSeparator, // keep\n'],
			['HlmSeparator, // keep\nBrnSeparator,', 'HlmSeparator, // keep\n'],
		])('leaves no hole in the list, and keeps its comments: %j', async (listed, left) => {
			expect(await fixed(brainSeparatorHealthcheck, separator('BrnSeparator', listed))).toContain(`imports: [${left}]`);
		});

		it('stays when the template is a constant of another file, and goes when it is one of this file', async () => {
			const code = separator('BrnSeparator', 'BrnSeparator, HlmSeparator').replace(`'${styled}'`, 'TEMPLATE');
			const constant = `const TEMPLATE = '${styled}';\n`;
			tree.write('app/other.ts', code);

			expect(await fixed(brainSeparatorHealthcheck, code + constant)).not.toContain('BrnSeparator');
			expect(tree.read('app/other.ts', 'utf-8')).toBe(code);
		});

		it('stays when the template of another file has the name of the property', async () => {
			const code = `import { template } from './template';\n${separator('BrnSeparator', 'BrnSeparator')}`.replace(
				`template: '${styled}'`,
				'template',
			);
			tree.write('app/other.ts', code);
			await fixed(brainSeparatorHealthcheck, styled, 'app/page.html');

			expect(tree.read('app/other.ts', 'utf-8')).toBe(code);
		});

		it('stays in a module while a template of the workspace uses the brain separator', async () => {
			const module =
				"import { BrnSeparator } from '@spartan-ng/brain/separator';\n@NgModule({ imports: [BrnSeparator] }) class M {}\n";
			tree.write('app/a.module.ts', module);
			tree.write('app/a.html', '<brn-separator />');
			await fixed(brainSeparatorHealthcheck, styled, 'app/b.html');

			expect(tree.read('app/a.module.ts', 'utf-8')).toBe(module);
		});
	});

	it.each([
		[
			'a slash in the name of a binding',
			'<brn-radio hlm [class.w-1/2]="x">C</brn-radio>',
			'<hlm-radio [class.w-1/2]="x">C</hlm-radio>',
		],
		[
			'the attribute in a class too',
			'<brn-radio class="a hlm b" hlm>C</brn-radio>',
			'<hlm-radio class="a hlm b">C</hlm-radio>',
		],
		[
			'a > in a value',
			'<brn-radio hlm [disabled]="a  > b">C</brn-radio>',
			'<hlm-radio [disabled]="a  > b">C</hlm-radio>',
		],
		[
			'the element in a comment',
			'<brn-radio hlm><!-- a <brn-radio> here -->C</brn-radio>',
			'<hlm-radio><!-- a <brn-radio> here -->C</hlm-radio>',
		],
		['escaped quotes', '"<brn-radio hlm value=\\"a\\">C</brn-radio>"', '"<hlm-radio value=\\"a\\">C</hlm-radio>"'],
	])('rename a styled brain radio with %s', async (_, template, expected) => {
		withBrain('^1.11.3');

		expect(await fixed(brainRadioHealthcheck, template, 'app/page.html')).toBe(expected);
	});

	it('rename a styled brain radio between two strings that hold the marks of a comment', async () => {
		withBrain('^1.11.3');
		const code =
			"const open = '<!--';\n@Component({ template: '<brn-radio hlm>A</brn-radio>' }) class A {}\nconst close = '-->';\n";

		expect(await fixed(brainRadioHealthcheck, code)).toContain('<hlm-radio>A</hlm-radio>');
	});

	it('leave the id of a radio group and of an indicator alone', async () => {
		withBrain('^1.11.3');
		await leaves(hlmInputIdHealthcheck, {
			'app/page.html': '<hlm-radio-group id="g"><hlm-radio-indicator id="i" /></hlm-radio-group>',
		});
	});

	describe('BrnContextMenuImports', () => {
		const user =
			"import { BrnContextMenuImports } from './ui';\n@Component({ imports: [BrnContextMenuImports] }) class A {}\n";
		const passedOn = (entry: string) => `export { BrnContextMenuImports } from '@spartan-ng/brain/${entry}';\n`;

		it.each([
			['a file that passes it on', { 'app/ui.ts': passedOn('context-menu'), 'app/a.ts': user }],
			[
				'a file that passes on everything',
				{ 'app/ui.ts': "export * from '@spartan-ng/brain/context-menu';\n", 'app/a.ts': user },
			],
			[
				'a namespace',
				{
					'app/a.ts':
						"import * as menu from '@spartan-ng/brain/context-menu';\nconst all = menu.BrnContextMenuImports;\n",
				},
			],
			[
				'a dynamic import',
				{ 'app/a.ts': "const { BrnContextMenuImports } = await import('@spartan-ng/brain/context-menu');\n" },
			],
			['a text', { 'README.md': 'Use BrnContextMenuImports.\n' }],
		])('of 2.0 stays in %s', async (_, files) => {
			withBrain('^2.0.0');
			await leaves(moduleImportsHealthcheck, files);
		});

		const importing =
			"import { BrnContextMenuImports } from '@spartan-ng/brain/menu';\nexport { BrnContextMenuImports };\n";
		it.each([
			['a file that passes it on', { 'app/ui.ts': passedOn('menu'), 'app/a.ts': user }],
			['a file that imports and exports it', { 'app/ui.ts': importing, 'app/a.ts': user }],
			[
				'two files that pass it on',
				{
					'app/index.ts': "export { BrnContextMenuImports } from './menu';\n",
					'app/menu.ts': passedOn('menu'),
					'app/a.ts': user,
				},
			],
			[
				'a namespace',
				{ 'app/a.ts': "import * as menu from '@spartan-ng/brain/menu';\nconst all = menu.BrnContextMenuImports;\n" },
			],
		])('of 1.x is renamed in every file, with %s', async (_, files) => {
			withBrain('^1.11.3');
			for (const [file, content] of Object.entries(files)) tree.write(file, content);
			await fixable(moduleImportsHealthcheck).fix(tree, { importAlias: ALIAS });

			for (const [file, content] of Object.entries(files)) {
				expect(tree.read(file, 'utf-8')?.replace(/\n+/g, '\n').trim()).toBe(
					content.replaceAll('BrnContextMenuImports', 'HlmDropdownMenuImports').trim(),
				);
			}
		});

		it('of 2.0 stays where a file passes on everything, beside another that passes on the one of 1.x', async () => {
			withBrain('^1.11.3');
			tree.write('app/old.ts', passedOn('menu'));
			tree.write('app/ui.ts', "export * from '@spartan-ng/brain/context-menu-next';\n");
			tree.write('app/a.ts', user);
			await fixable(moduleImportsHealthcheck).fix(tree, { importAlias: ALIAS });

			expect(tree.read('app/a.ts', 'utf-8')).toBe(user);
		});

		it('of 1.x is renamed beside a file that gives everything of 2.0 a name of its own', async () => {
			withBrain('^1.11.3');
			tree.write('app/ns.ts', "export * as menu from '@spartan-ng/brain/context-menu-next';\n");
			tree.write('app/ui.ts', passedOn('menu'));
			tree.write('app/a.ts', user);
			await fixable(moduleImportsHealthcheck).fix(tree, { importAlias: ALIAS });

			expect(tree.read('app/a.ts', 'utf-8')).not.toContain('BrnContextMenuImports');
		});

		it('of 1.x is renamed beside a file that has the one of 2.0', async () => {
			withBrain('^1.11.3');
			const of2 = "import { BrnContextMenuImports } from '@spartan-ng/brain/context-menu-next';\n";
			for (const [file, content] of [
				['app/ui.ts', importing],
				['app/a.ts', user],
				['app/b.ts', of2],
			])
				tree.write(file, content);
			await fixable(moduleImportsHealthcheck).fix(tree, { importAlias: ALIAS });

			for (const file of ['app/ui.ts', 'app/a.ts'])
				expect(tree.read(file, 'utf-8')).not.toContain('BrnContextMenuImports');
			expect(tree.read('app/b.ts', 'utf-8')).toBe(of2);
		});
	});

	it('still replace the helm scroll area of an early release on brain 1.x', async () => {
		withBrain('^1.11.3');

		expect(await fixed(scrollAreaHealthcheck, '<hlm-scroll-area class="a">A</hlm-scroll-area>', 'app/page.html')).toBe(
			'<ng-scrollbar hlm class="a">A</ng-scrollbar>',
		);
	});

	it('know each name of the import map that 2.0 exports', () => {
		const exported = ['brain', 'helm'].flatMap((kind) =>
			readdirSync(join(workspaceRoot, 'libs', kind))
				.filter((entry) => entry.endsWith('-next'))
				.map((entry) => {
					const index = readFileSync(join(workspaceRoot, 'libs', kind, entry, 'src/index.ts'), 'utf-8');
					return { entry: `@spartan-ng/${kind}/${entry.replace(/-next$/, '')}`, index };
				}),
		);
		const clashes = Object.keys(importMap).flatMap((name) =>
			exported.filter(({ index }) => new RegExp(`\\b${name}\\b`).test(index)).map(({ entry }) => [name, entry]),
		);

		expect(Object.fromEntries(clashes)).toEqual(NAMES_IN_2);
	});

	it('are tested here with code that compiles with strict templates against 2.0', async () => {
		const { performCompilation, readConfiguration } = await import('@angular/compiler-cli');
		mkdirSync(join(workspaceRoot, 'tmp'), { recursive: true });
		const dir = mkdtempSync(join(workspaceRoot, 'tmp', 'early-'));
		try {
			const files = cases.map((code, index) => {
				const file = join(dir, `page-${index}.ts`);
				writeFileSync(file, component(code, true, `page-${index}`));
				return file;
			});
			const { options } = readConfiguration(join(workspaceRoot, 'apps/app/tsconfig.json'));
			const { diagnostics } = performCompilation({
				rootNames: files,
				options: { ...options, noEmit: true, composite: false, strictTemplates: true },
			});

			expect(
				diagnostics.map(({ messageText }) => (typeof messageText === 'string' ? messageText : messageText.messageText)),
			).toEqual([]);
		} finally {
			rmSync(dir, { recursive: true, force: true });
		}
	}, 60_000);
});
