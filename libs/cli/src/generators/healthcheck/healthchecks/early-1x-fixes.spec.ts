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
