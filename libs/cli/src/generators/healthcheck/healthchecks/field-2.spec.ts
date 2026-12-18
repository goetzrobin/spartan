import { readJson, type Tree, updateJson, writeJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { HealthcheckSeverity, HealthcheckStatus } from '../healthchecks';
import fieldExamples from '../migrations/examples/field-1x.json';
import fieldMap from '../migrations/field-1x.json';
import formsMap from '../migrations/forms-1x.json';
import inputMap from '../migrations/input-1x.json';
import labelMap from '../migrations/label-1x.json';
import textareaMap from '../migrations/textarea-1x.json';
import { runHealthcheck } from '../utils/runner';
import { analyzeFieldFile, field2Healthcheck, FIELD_SCRIPT_ROWS, fieldRow, type FieldRowRef } from './field-2';

const COMPONENT = 'libs/my-lib/src/example.component.ts';
const TEMPLATE = 'libs/my-lib/src/example.component.html';
const APP_CONFIG = 'apps/app/src/app/app.config.ts';
const MAIN = 'apps/app/src/main.ts';
const FIELD_IMPORT = `import { BrnField } from '@spartan-ng/brain/field';`;

const component = (imports: string[], body = 'export class Example {}') => [...imports, '', body, ''].join('\n');
const appConfig = (providers: string[], imports: string[] = []) =>
	[
		`import { ApplicationConfig } from '@angular/core';`,
		`import { provideRouter } from '@angular/router';`,
		...imports,
		``,
		`export const appConfig: ApplicationConfig = {`,
		`	providers: [`,
		...providers.map((provider) => `		${provider},`),
		`	],`,
		`};`,
		``,
	].join('\n');

describe('field, forms, label, input and textarea healthcheck', () => {
	let tree: Tree;

	const setBrainVersion = (version: string) =>
		updateJson(tree, 'package.json', (json) => ({ ...json, dependencies: { '@spartan-ng/brain': version } }));
	const run = () => runHealthcheck(tree, field2Healthcheck, '@spartan-ng/helm');
	const fix = async (file = COMPONENT) => {
		if (!('fix' in field2Healthcheck)) throw new Error('Expected the field healthcheck to be fixable.');
		await field2Healthcheck.fix(tree, { importAlias: '@spartan-ng/helm' });
		return tree.read(file, 'utf-8') ?? '';
	};
	const rewrite = (text: string, file = COMPONENT) => {
		tree.write(file, text);
		return fix(file);
	};
	const applied = () =>
		tree.exists('components.json') ? readJson(tree, 'components.json').appliedMigrations : undefined;

	beforeEach(() => {
		tree = createTreeWithEmptyWorkspace();
		setBrainVersion('^2.0.0');
	});

	describe('reads its rows from the migration maps', () => {
		const maps = {
			'field-1x': fieldMap,
			'forms-1x': formsMap,
			'label-1x': labelMap,
			'input-1x': inputMap,
			'textarea-1x': textareaMap,
		};

		it('has a detection for every script row of the five maps, and only for those', () => {
			const scripts = Object.entries(maps).flatMap(([name, map]) =>
				map.rows.filter((row) => row.by === 'script').map((row) => `${name}:${row.id}`),
			);
			expect([...FIELD_SCRIPT_ROWS].sort()).toEqual(scripts.sort());
		});

		it.each(FIELD_SCRIPT_ROWS.map((row) => [row]))('%s is a script row', (ref) => {
			expect(fieldRow(ref as FieldRowRef)?.by).toBe('script');
		});
	});

	describe('entry-points: the 1.x imports move to the -next entry points', () => {
		it.each([
			[
				'brain field',
				`import { BrnField, BrnFieldImports } from '@spartan-ng/brain/field';`,
				`import { BrnField, BrnFieldImports } from '@spartan-ng/brain/field-next';`,
			],
			[
				'helm field',
				`import { HlmFieldImports, HlmFieldError } from "@spartan-ng/helm/field";`,
				`import { HlmFieldImports, HlmFieldError } from "@spartan-ng/helm/field-next";`,
			],
			[
				'helm label',
				`import { HlmLabelImports } from '@spartan-ng/helm/label';`,
				`import { HlmLabelImports } from '@spartan-ng/helm/label-next';`,
			],
			[
				'brain input',
				`import { BrnInput } from '@spartan-ng/brain/input';`,
				`import { BrnInput } from '@spartan-ng/brain/input-next';`,
			],
			[
				'helm input',
				`import { HlmInput, HlmInputImports } from '@spartan-ng/helm/input';`,
				`import { HlmInput, HlmInputImports } from '@spartan-ng/helm/input-next';`,
			],
			[
				'brain textarea',
				`import { BrnTextarea } from '@spartan-ng/brain/textarea';`,
				`import { BrnTextarea } from '@spartan-ng/brain/textarea-next';`,
			],
			[
				'helm textarea',
				`import { HlmTextarea, HlmTextareaImports } from '@spartan-ng/helm/textarea';`,
				`import { HlmTextarea, HlmTextareaImports } from '@spartan-ng/helm/textarea-next';`,
			],
			[
				'brain textarea imports',
				`import { BrnTextareaImports } from '@spartan-ng/brain/textarea';`,
				`import { BrnTextareaImports } from '@spartan-ng/brain/textarea-next';`,
			],
		])('%s', async (_, before, after) => {
			expect(await rewrite(component([before]))).toBe(component([after]));
		});

		it('BrnLabel becomes BrnFieldLabel from field-next, where it is imported and where it is used', async () => {
			const fixed = await rewrite(
				component(
					[`import { Component } from '@angular/core';`, `import { BrnLabel } from '@spartan-ng/brain/label';`],
					`@Component({ imports: [BrnLabel], template: '<label brnLabel for="a">A</label>' })\nexport class Example {}`,
				),
			);
			expect(fixed).toBe(
				component(
					[
						`import { Component } from '@angular/core';`,
						`import { BrnFieldLabel } from '@spartan-ng/brain/field-next';`,
					],
					`@Component({ imports: [BrnFieldLabel], template: '<label brnFieldLabel for="a">A</label>' })\nexport class Example {}`,
				),
			);
		});

		it('joins the names of several 1.x imports into the import of field-next the file has', async () => {
			const fixed = await rewrite(
				component(
					[
						`import { BrnForm } from '@spartan-ng/brain/field-next';`,
						`import { BrnField } from '@spartan-ng/brain/field';`,
						`import { BrnLabel as Label } from '@spartan-ng/brain/label';`,
					],
					`export const parts = [BrnForm, BrnField, Label];`,
				),
			);
			expect(fixed).toBe(
				component(
					[`import { BrnForm, BrnField, BrnFieldLabel as Label } from '@spartan-ng/brain/field-next';`],
					`export const parts = [BrnForm, BrnField, Label];`,
				),
			);
		});

		it('writes one import of field-next for several 1.x imports', async () => {
			const fixed = await rewrite(
				component(
					[FIELD_IMPORT, `import { BrnLabelImports } from '@spartan-ng/brain/label';`],
					`export const parts = [BrnField, BrnLabelImports];`,
				),
			);
			expect(fixed).toBe(
				component(
					[`import { BrnField, BrnFieldLabel } from '@spartan-ng/brain/field-next';`],
					`export const parts = [BrnField, BrnFieldLabel];`,
				),
			);
		});

		it('keeps an import whose names are not all in the -next entry point, and reports each with its step', async () => {
			const text = component(
				[`import { BrnField, BrnFieldControl, BrnFieldControlDescribedBy } from '@spartan-ng/brain/field';`],
				`@Directive({ hostDirectives: [BrnFieldControl, BrnFieldControlDescribedBy] })\nexport class Example {}`,
			);
			tree.write(COMPONENT, text);

			const report = await run();

			expect(report.status).toBe(HealthcheckStatus.Failure);
			const details = report.issues?.map((issue) => issue.details) ?? [];
			expect(details).toContainEqual(expect.stringContaining('BrnFieldControl: Replace hostDirectives'));
			expect(details).toContainEqual(expect.stringContaining('[field-1x:brn-field-control]'));
			expect(details).toContainEqual(
				expect.stringMatching(/import from '@spartan-ng\/brain\/field': Left as it is .*\[field-1x:entry-points\]$/),
			);
			expect(details).toContainEqual(
				expect.stringMatching(/BrnFieldControlDescribedBy: Left while .*\[field-1x:brn-field-control-described-by\]$/),
			);
			expect(details.every((detail) => !detail.includes('The health check can make this change'))).toBe(true);
			expect(await fix()).toBe(text);
			expect(applied()).toBeUndefined();
		});

		it('keeps a spread BrnLabelImports and the brnLabel of its template', async () => {
			const text = component(
				[`import { BrnLabelImports } from '@spartan-ng/brain/label';`],
				`@Component({ imports: [...BrnLabelImports], templateUrl: './example.component.html' })\nexport class Example {}`,
			);
			tree.write(COMPONENT, text);
			tree.write(TEMPLATE, '<label brnLabel>A</label>');

			const details = (await run()).issues?.map((issue) => issue.details) ?? [];

			expect(details).toContainEqual(expect.stringContaining('...BrnLabelImports is spread'));
			expect(details).toContainEqual(expect.stringContaining(`${TEMPLATE}:1 <label brnLabel: Left while`));
			expect(await fix()).toBe(text);
			expect(tree.read(TEMPLATE, 'utf-8')).toBe('<label brnLabel>A</label>');
		});

		it('uses the import alias of the workspace for helm', async () => {
			tree.write(COMPONENT, component([`import { HlmField } from '@org/ui/field';`]));
			if (!('fix' in field2Healthcheck)) throw new Error('Expected the field healthcheck to be fixable.');
			await field2Healthcheck.fix(tree, { importAlias: '@org/ui' });
			expect(tree.read(COMPONENT, 'utf-8')).toBe(component([`import { HlmField } from '@org/ui/field-next';`]));
		});
	});

	describe('host-directive-inputs: an entry that lists inputs of the control stays 1.x', () => {
		const details = async () => (await run()).issues?.map((issue) => issue.details) ?? [];

		it.each([
			['BrnTextarea', 'textarea', `inputs: ['id', 'forceInvalid', 'aria-invalid']`],
			['BrnInput', 'input', `inputs: ['id', 'forceInvalid', 'aria-invalid']`],
			['BrnTextarea', 'textarea', `inputs: ['id: textareaId']`],
			['BrnTextarea', 'textarea', `inputs: SHARED_INPUTS`],
		])('keeps the import of %s from %s with %s, and reports the line', async (name, lib, inputs) => {
			const text = component(
				[`import { ${name} } from '@spartan-ng/brain/${lib}';`],
				`@Directive({\n\thostDirectives: [{ directive: ${name}, ${inputs} }],\n})\nexport class Example {}`,
			);
			tree.write(COMPONENT, text);

			const found = await details();
			expect(found).toContainEqual(
				expect.stringMatching(
					new RegExp(
						`^${COMPONENT}:4 hostDirectives entry of ${name}: Host ${name} with no inputs .*\\[${lib}-1x:host-directive-inputs\\]$`,
					),
				),
			);
			expect(found).toContainEqual(
				expect.stringMatching(
					new RegExp(`:1 import from '@spartan-ng/brain/${lib}': Left as it is\\. .*entry-points\\]$`),
				),
			);
			expect(await fix()).toBe(text);
			expect(applied()).toBeUndefined();
		});

		it.each([
			['BrnTextarea', 'textarea'],
			['BrnInput', 'input'],
		])('finds %s through forwardRef, and moves it there without inputs', async (name, lib) => {
			const code = (inputs: string) =>
				`@Directive({ hostDirectives: [{ directive: forwardRef(() => ${name})${inputs} }] })\nexport class Example {}`;
			const before = [`import { ${name} } from '@spartan-ng/brain/${lib}';`];
			const text = component(before, code(`, inputs: ['id']`));
			expect(await rewrite(text)).toBe(text);
			expect(await details()).toContainEqual(expect.stringContaining(`[${lib}-1x:host-directive-inputs]`));
			expect(await rewrite(component(before, code('')))).toBe(
				component([`import { ${name} } from '@spartan-ng/brain/${lib}-next';`], code('')),
			);
		});

		it('finds it under an alias', async () => {
			const text = component(
				[`import { BrnTextarea as Area } from '@spartan-ng/brain/textarea';`],
				`@Directive({ hostDirectives: [{ directive: Area, inputs: ['id'] }] })\nexport class Example {}`,
			);
			expect(await rewrite(text)).toBe(text);
		});

		it.each([`BrnTextarea`, `{ directive: BrnTextarea }`, `{ directive: BrnTextarea, inputs: [] }`])(
			'moves the import with the entry %s',
			async (entry) => {
				const code = `@Directive({ hostDirectives: [${entry}] })\nexport class Example {}`;
				expect(await rewrite(component([`import { BrnTextarea } from '@spartan-ng/brain/textarea';`], code))).toBe(
					component([`import { BrnTextarea } from '@spartan-ng/brain/textarea-next';`], code),
				);
				expect(applied()).toEqual(['field-forms']);
			},
		);
	});

	describe('a file that keeps its 1.x field keeps its 1.x input and textarea', () => {
		it.each([
			[
				'BrnField',
				`import { BrnField, BrnFieldA11yService } from '@spartan-ng/brain/field';`,
				`export const a = [BrnField, BrnFieldA11yService, BrnInput, HlmTextarea];`,
			],
			[
				'HlmField',
				`import { HlmField, MyOwnPart } from '@spartan-ng/helm/field';`,
				`export const a = [HlmField, MyOwnPart, BrnInput, HlmTextarea];`,
			],
			[
				'@spartan-ng/helm/field',
				`import * as field from '@spartan-ng/helm/field';`,
				`export const a = [field.HlmField, BrnInput, HlmTextarea];`,
			],
		])('with %s left, whatever the order of the imports', async (_, field, code) => {
			const controls = [
				`import { BrnInput } from '@spartan-ng/brain/input';`,
				`import { HlmTextarea } from '@spartan-ng/helm/textarea';`,
			];
			for (const imports of [
				[field, ...controls],
				[...controls, field],
			]) {
				const text = component(imports, code);
				tree.write(COMPONENT, text);
				const at = text.split('\n').indexOf(field) + 1;
				const module = /'(.*)'/.exec(field)?.[1];
				const left = ((await run()).issues ?? []).filter((issue) =>
					issue.details.includes(`this file keeps the import from '${module}' on line ${at}: change that first.`),
				);
				expect(left.map((issue) => issue.details)).toEqual([
					expect.stringMatching(/import from '@spartan-ng\/brain\/input': Left .*\[input-1x:entry-points\]$/i),
					expect.stringMatching(/import from '@spartan-ng\/helm\/textarea': Left .*\[textarea-1x:entry-points\]$/i),
				]);
				expect(await fix()).toBe(text);
				expect(applied()).toBeUndefined();
			}
		});
	});

	describe('the connected 1.x parts of a file move together or stay together', () => {
		const A11Y = `import { BrnField, BrnFieldA11yService } from '@spartan-ng/brain/field';`;
		const HELM_FIELD = `import { HlmFieldImports } from '@spartan-ng/helm/field';`;

		/** Every named 1.x import stays, names each holding import with its line, and nothing is recorded. */
		const expectHeld = async (text: string, holders: Record<string, number>) => {
			tree.write(COMPONENT, text);
			const { findings } = analyzeFieldFile(COMPONENT, text);
			const imports = findings.filter((finding) => finding.found.startsWith('import from'));
			expect(imports).toHaveLength(text.match(/^import .*spartan-ng/gm)?.length ?? 0);
			expect(findings.filter((finding) => finding.fixable)).toEqual([]);
			for (const finding of imports)
				for (const [module, line] of Object.entries(holders)) {
					if (finding.line === line) expect(finding.text).toContain('in one file only');
					else expect(finding.text).toContain(`the import from '${module}' on line ${line}`);
				}
			expect(await fix()).toBe(text);
			expect(applied()).toBeUndefined();
		};

		it.each([
			['BrnTextarea', 'textarea'],
			['BrnInput', 'input'],
		])(
			'keeps BrnFieldControlDescribedBy next to a mapped %s, and moves both after the entry changed',
			async (name, lib) => {
				const imports = [
					`import { BrnFieldControlDescribedBy } from '@spartan-ng/brain/field';`,
					`import { ${name} } from '@spartan-ng/brain/${lib}';`,
				];
				const code = (entry: string) =>
					`@Directive({ hostDirectives: [${entry}, { directive: BrnFieldControlDescribedBy, inputs: ['aria-describedby'] }] })\nexport class Example {}`;
				const text = component(imports, code(`{ directive: ${name}, inputs: ['id', 'forceInvalid', 'aria-invalid'] }`));
				await expectHeld(text, { [`@spartan-ng/brain/${lib}`]: 2 });
				expect(analyzeFieldFile(COMPONENT, text).findings).toContainEqual(
					expect.objectContaining({
						found: 'BrnFieldControlDescribedBy',
						text: expect.stringContaining(
							`Left while this file keeps the import from '@spartan-ng/brain/${lib}' on line 2.`,
						),
					}),
				);

				expect(await rewrite(component(imports, code(name)))).toBe(
					component(
						[`import { ${name} } from '@spartan-ng/brain/${lib}-next';`],
						`@Directive({ hostDirectives: [${name}] })\nexport class Example {}`,
					),
				);
				expect(applied()).toEqual(['field-forms']);
			},
		);

		it('keeps the helm field and input while the brain field stays, and moves all three after it changed', async () => {
			const rest = [HELM_FIELD, `import { HlmInput } from '@spartan-ng/helm/input';`];
			await expectHeld(
				component([A11Y, ...rest], `export const a = [BrnField, BrnFieldA11yService, HlmFieldImports, HlmInput];`),
				{ '@spartan-ng/brain/field': 1 },
			);

			const code = `export const a = [BrnField, HlmFieldImports, HlmInput];`;
			expect(await rewrite(component([FIELD_IMPORT, ...rest], code))).toBe(
				component(
					[
						`import { BrnField } from '@spartan-ng/brain/field-next';`,
						`import { HlmFieldImports } from '@spartan-ng/helm/field-next';`,
						`import { HlmInput } from '@spartan-ng/helm/input-next';`,
					],
					code,
				),
			);
			expect(applied()).toEqual(['field-forms']);
		});

		it('keeps the brain and helm label and brnLabel, inline and external, while the brain field stays', async () => {
			const html = '<label brnLabel>A</label>';
			tree.write(TEMPLATE, html);
			await expectHeld(
				component(
					[
						`import { BrnLabel } from '@spartan-ng/brain/label';`,
						`import { HlmLabel } from '@spartan-ng/helm/label';`,
						A11Y,
					],
					`@Component({ imports: [BrnLabel, HlmLabel, BrnField], template: '<label brnLabel>A</label>' })\nexport class Example { a = inject(BrnFieldA11yService); }`,
				),
				{ '@spartan-ng/brain/field': 3 },
			);
			expect(tree.read(TEMPLATE, 'utf-8')).toBe(html);
			const details = (await run()).issues?.map((issue) => issue.details) ?? [];
			expect(details).toContainEqual(
				`${TEMPLATE}:1 <label brnLabel: Left while ${COMPONENT} keeps the import from '@spartan-ng/brain/field' on line 3. [label-1x:selector]`,
			);
		});

		it.each([
			['BrnTextarea', 'textarea'],
			['BrnInput', 'input'],
		])('keeps the helm field while a mapped %s stays', async (name, lib) => {
			await expectHeld(
				component(
					[HELM_FIELD, `import { ${name} } from '@spartan-ng/brain/${lib}';`],
					`@Directive({ hostDirectives: [{ directive: ${name}, inputs: ['id'] }] })\nclass Control {}\nexport const a = [HlmFieldImports, Control];`,
				),
				{ [`@spartan-ng/brain/${lib}`]: 2 },
			);
		});

		it('names every holding import', async () => {
			await expectHeld(
				component(
					[A11Y, HELM_FIELD, `import { BrnInput } from '@spartan-ng/brain/input';`],
					`@Directive({ hostDirectives: [{ directive: BrnInput, inputs: ['id'] }] })\nclass Control { a = [BrnField, BrnFieldA11yService, HlmFieldImports]; }`,
				),
				{ '@spartan-ng/brain/field': 1, '@spartan-ng/brain/input': 3 },
			);
		});

		it('keeps the show-on-dirty matcher the 1.x parts read, and still moves the form control types', async () => {
			const code = `export const a = [BrnField, BrnFieldA11yService, provideErrorStateMatcher(ShowOnDirtyErrorStateMatcher)];`;
			const fixed = await rewrite(
				component(
					[
						A11Y,
						`import { ChangeFn, provideErrorStateMatcher, ShowOnDirtyErrorStateMatcher } from '@spartan-ng/brain/forms';`,
					],
					`${code}\nexport let c: ChangeFn<string>;`,
				),
			);
			expect(fixed).toBe(
				component(
					[
						A11Y,
						`import { provideErrorStateMatcher, ShowOnDirtyErrorStateMatcher } from '@spartan-ng/brain/forms';`,
						`import { BrnFormControlChangeFn } from '@spartan-ng/brain/form-control-next';`,
					],
					`${code}\nexport let c: BrnFormControlChangeFn<string>;`,
				),
			);
			expect(await fix()).toBe(fixed);
			expect(applied()).toBeUndefined();
		});

		it('keeps the matcher of the application while a file is held, names the file, and rewrites it on the next run', async () => {
			const held = [`import { HlmInput } from '@spartan-ng/helm/input';`];
			const moved = 'libs/my-lib/src/moved.component.ts';
			const config = appConfig(
				['provideErrorStateMatcher(ShowOnDirtyErrorStateMatcher)'],
				[`import { provideErrorStateMatcher, ShowOnDirtyErrorStateMatcher } from '@spartan-ng/brain/forms';`],
			);
			const heldFile = component([...held, A11Y], `export const a = [HlmInput, BrnField, BrnFieldA11yService];`);
			tree.write(APP_CONFIG, config);
			tree.write(COMPONENT, heldFile);
			tree.write(moved, component([FIELD_IMPORT]));

			const details = (await run()).issues?.map((issue) => issue.details) ?? [];
			expect(details).toContainEqual(
				`${APP_CONFIG}:7 provideErrorStateMatcher(ShowOnDirtyErrorStateMatcher): Left while ${COMPONENT} keeps the import from '@spartan-ng/brain/field' on line 2: the 1.x parts there read the matcher. [field-1x:show-on-dirty][forms-1x:show-on-dirty]`,
			);
			expect(await fix(APP_CONFIG)).toBe(config);
			expect(tree.read(COMPONENT, 'utf-8')).toBe(heldFile);
			expect(tree.read(moved, 'utf-8')).toBe(component([`import { BrnField } from '@spartan-ng/brain/field-next';`]));
			expect(applied()).toBeUndefined();

			tree.write(COMPONENT, component([...held, FIELD_IMPORT], `export const a = [HlmInput, BrnField];`));
			expect(await fix(APP_CONFIG)).toBe(
				appConfig(
					[`provideBrnFieldConfig({ validationMode: 'onChange' })`],
					[`import { provideBrnFieldConfig } from '@spartan-ng/brain/field-next';`],
				),
			);
			expect(tree.read(COMPONENT, 'utf-8')).toContain(`'@spartan-ng/helm/input-next'`);
			expect(applied()).toEqual(['field-forms']);
		});

		it.each([
			[`export { HlmFieldImports } from '@spartan-ng/helm/field';`, '@spartan-ng/helm/field', 'field-1x'],
			[`export * from '@spartan-ng/brain/field';`, '@spartan-ng/brain/field', 'field-1x'],
			[`export * as label from '@spartan-ng/helm/label';`, '@spartan-ng/helm/label', 'label-1x'],
			[`export { BrnInput as Input } from '@spartan-ng/brain/input';`, '@spartan-ng/brain/input', 'input-1x'],
			[`export { HlmTextarea } from '@spartan-ng/helm/textarea';`, '@spartan-ng/helm/textarea', 'textarea-1x'],
		])('reports the re-export %s, leaves it and records nothing', async (statement, module, map) => {
			const text = `export const a = 1;\n${statement}\n`;
			tree.write(COMPONENT, text);
			const details = ((await run()).issues ?? [])
				.map((issue) => issue.details)
				.filter((detail) => detail.startsWith(COMPONENT));
			expect(details).toEqual([
				expect.stringMatching(
					new RegExp(
						`^${COMPONENT}:2 re-export from '${module}': Left as it is.*Re-export the names from .*-next by hand.*\\[${map}:entry-points\\]$`,
					),
				),
			]);
			expect(await fix()).toBe(text);
			expect(applied()).toBeUndefined();
		});

		it('is held by a re-export in the file, and by none of a -next entry point', async () => {
			const input = `import { HlmInput } from '@spartan-ng/helm/input';`;
			const text = component([input, `export { HlmField } from '@spartan-ng/helm/field';`]);
			expect(await rewrite(text)).toBe(text);
			expect(analyzeFieldFile(COMPONENT, text).findings[0].text).toContain(
				`this file keeps the re-export from '@spartan-ng/helm/field' on line 2`,
			);

			const next = `export { HlmField } from '@spartan-ng/helm/field-next';`;
			expect(await rewrite(component([input, next]))).toBe(
				component([`import { HlmInput } from '@spartan-ng/helm/input-next';`, next]),
			);
			expect(applied()).toEqual(['field-forms']);
		});

		it('is not held by a forms import that stays', async () => {
			const code = `export const a = [BrnField, createStateTracker];`;
			const forms = `import { createStateTracker } from '@spartan-ng/brain/forms';`;
			expect(await rewrite(component([FIELD_IMPORT, forms], code))).toBe(
				component([`import { BrnField } from '@spartan-ng/brain/field-next';`, forms], code),
			);
		});
	});

	describe('BrnFieldA11yService and BrnLabelable: the recipe follows from the members that are used', () => {
		const A11Y = `import { BrnFieldA11yService } from '@spartan-ng/brain/field';`;
		const recipes = (imports: string, body: string) =>
			analyzeFieldFile(COMPONENT, component([imports], body)).findings.filter(
				({ found, rows }) => !found.startsWith('import from') && !rows.includes('field-1x:brn-field-a11y-service'),
			);
		const rowsOf = (imports: string, body: string) => recipes(imports, body).map(({ rows, line }) => [...rows, line]);
		const part = (decorator: string, use: string) =>
			`@${decorator}({ selector: 'x' })\nexport class Part {\n\tprivate readonly _a11y = inject(BrnFieldA11yService, { optional: true });\n\trun() { ${use}; }\n}`;

		it.each([
			['Directive', `this._a11y?.registerDescription('a')`, [['field-1x:register-description', 6]]],
			['Component', `this._a11y!.unregisterDescription('a')`, [['field-1x:register-description', 6]]],
			['Component', `const a11y = this._a11y; if (a11y) a11y.registerError('a')`, [['field-1x:own-message', 6]]],
			['Directive', `this._a11y?.registerError('a')`, [['field-1x:own-message', 6]]],
			[
				'Component',
				`this._a11y?.registerError('a'); this._a11y?.registerDescription('a')`,
				[['field-1x:own-message', 6]],
			],
			['Component', `this._a11y?.describedBy()`, [['field-1x:described-by', 6]]],
			[
				'Component',
				`this._a11y?.registerDescription('a'); this._a11y?.describedBy()`,
				[
					['field-1x:register-description', 6],
					['field-1x:described-by', 6],
				],
			],
		])('in a @%s, %s', (decorator, use, expected) => {
			expect(rowsOf(A11Y, part(decorator, use))).toEqual(expected);
		});

		it('through a constructor parameter, and not through a member of something else', () => {
			expect(
				rowsOf(
					A11Y,
					`@Component({})\nexport class Part {\n\tconstructor(private readonly a11y: BrnFieldA11yService) {}\n\trun() { this.other.registerError('a'); this.a11y.describedBy(); }\n}`,
				),
			).toEqual([['field-1x:described-by', 6]]);
		});

		const ALL = [
			'field-1x:register-description',
			'field-1x:register-error',
			'field-1x:own-message',
			'field-1x:described-by',
			'field-1x:field-service',
			'field-1x:custom-field',
			'field-1x:message-box',
		];
		const BOTH = `import { BrnField, BrnFieldA11yService } from '@spartan-ng/brain/field';`;

		it.each([
			['in the class', '', `if (this._field.controlState()?.invalid || this.message()) `],
			['only in its template', `, template: '{{ _field.errors() }}'`, ''],
		])(
			'prints register-error and own-message for a component that reads the 1.x field %s',
			(_, template, condition) => {
				const body = `@Component({ selector: 'x'${template} })
export class Part {
	protected readonly _field = inject(BrnField);
	private readonly _a11y = inject(BrnFieldA11yService);
	run() { ${condition}this._a11y.registerError('a'); }
}`;
				const found = recipes(BOTH, body);
				expect(found.map(({ rows, line }) => [rows, line])).toEqual([
					[['field-1x:register-error', 'field-1x:own-message'], 7],
				]);
				expect(found[0].text).toContain('errors() becomes snapshot().errors');
			},
		);

		it.each([
			['a function', `export function describe(id: string) { inject(BrnFieldA11yService).registerDescription(id); }`],
			[
				'an @Injectable',
				`@Injectable()\nexport class S { private readonly a11y = inject(BrnFieldA11yService); f() { this.a11y.describedBy(); } }`,
			],
		])('names field-service for %s', (_, body) => {
			expect(recipes(A11Y, body).map(({ rows }) => rows)).toEqual([['field-1x:field-service']]);
		});

		it('names field-service for a test', () => {
			const { findings } = analyzeFieldFile(
				'src/a.spec.ts',
				component([A11Y], `it('a', () => { TestBed.inject(BrnFieldA11yService).registerError('a'); });`),
			);
			expect(findings.map(({ rows }) => rows)).toContainEqual(['field-1x:field-service']);
		});

		it('names custom-field for a class that provides the service only if it also hosts the 1.x field', () => {
			const box = (more: string) => `@Directive({ providers: [BrnFieldA11yService]${more} })\nexport class Box {}`;
			const rows = (body: string) => recipes(BOTH, body).map((finding) => finding.rows);
			const both = [['field-1x:custom-field', 'field-1x:message-box']];
			expect(rows(box(''))).toEqual(both);
			expect(rows(box(', imports: [BrnField]'))).toEqual(both);
			expect(rows(box(', hostDirectives: [BrnField]'))).toEqual([['field-1x:custom-field']]);
			expect(rows(box(', hostDirectives: [{ directive: BrnField }]'))).toEqual([['field-1x:custom-field']]);
		});

		const holder = `private readonly _a11y = inject(BrnFieldA11yService);`;
		const registers = `run() { this._a11y.registerDescription('a'); }`;
		it.each([
			[
				'a template reads it',
				`@Component({ template: '{{ _a11y.describedBy() }}' })`,
				`export class P { ${holder} ${registers} }`,
			],
			[
				'it is destructured',
				`@Directive({})`,
				`export class P { ${holder} ${registers} f() { const { describedBy } = this._a11y; } }`,
			],
			['it is passed on', `@Directive({})`, `export class P { ${holder} ${registers} f() { help(this._a11y); } }`],
			['it is returned', `@Directive({})`, `export class P { ${holder} ${registers} f() { return this._a11y; } }`],
			['the class has a base class', `@Directive({})`, `export class P extends Base { ${holder} ${registers} }`],
			[
				'other code can reach it',
				`@Directive({})`,
				`export class P { readonly _a11y = inject(BrnFieldA11yService); ${registers} }`,
			],
			[
				'a method is not called',
				`@Directive({})`,
				`export class P { ${holder} ${registers} f = this._a11y.registerError; }`,
			],
			[
				'it also comes from an injector',
				`@Directive({})`,
				`export class P { ${holder} ${registers} f() { this.injector.get(BrnFieldA11yService); } }`,
			],
			[
				'the class also provides it',
				`@Directive({ providers: [BrnFieldA11yService] })`,
				`export class P { ${holder} ${registers} }`,
			],
			['it is in a list', ``, `export const providers = [BrnFieldA11yService];`],
		])('prints every recipe with the code each is for when %s', (_, decorator, body) => {
			const found = recipes(A11Y, `${decorator}\n${body}`);
			expect(found.map(({ rows }) => rows)).toEqual([ALL]);
			for (const row of ALL) expect(found[0].text).toContain(`, if ${fieldRow(row as FieldRowRef)?.from}: `);
		});

		it('reports each use of the labelable names on its own line, and tells the control from a part in it', () => {
			const { findings } = analyzeFieldFile(
				COMPONENT,
				component(
					[`import { BrnLabelable, injectBrnLabelable, provideBrnLabelable } from '@spartan-ng/brain/field';`],
					`@Component({\n\tproviders: [provideBrnLabelable(Control)],\n})\nexport class Control implements BrnLabelable {}\n@Directive({})\nexport class Inner {\n\tid = injectBrnLabelable();\n}`,
				),
			);
			const uses = findings.filter(({ isRecipeUse }) => isRecipeUse);
			expect(uses.map(({ rows, line }) => [...rows, line])).toEqual([
				['field-1x:brn-labelable', 4],
				['field-1x:brn-labelable', 6],
				['field-1x:read-labelable-id', 9],
			]);
			expect(uses[1].text).toBe('The same as for line 4.');
			expect(uses[2].text).toContain('inject(MyControl, { optional: true })?.labelableId()');
		});

		it('prints the step, the import line and the published code, points at it from the import, and changes nothing', async () => {
			const text = component([A11Y], part('Directive', `this._a11y?.registerDescription('a')`));
			tree.write(COMPONENT, text);
			const details = (await run()).issues?.map((issue) => issue.details) ?? [];
			const { before, after } = fieldExamples['register-description'];

			expect(details).toContainEqual(
				expect.stringContaining('It is gone in 2.0. Follow the recipe reported for line 6, then remove the import.'),
			);
			const recipe = details.find((detail) => detail.includes('[field-1x:register-description]'));
			expect(recipe).toMatch(new RegExp(`^${COMPONENT}:6 registerDescription in Part: BrnFieldDescription belongs on`));
			expect(recipe).toContain(
				`Example of register-description. Import in 2.0: import { BrnFieldDescription } from '@spartan-ng/brain/field-next';\n\n1.x:\n\n${before}\nThe same part in 2.0:\n\n${after}`,
			);
			expect(await fix()).toBe(text);
			expect(applied()).toBeUndefined();
		});

		it('prints an example once for a run, and says where it is in the other reports', async () => {
			const text = component([A11Y], part('Directive', `this._a11y?.registerDescription('a')`));
			tree.write('src/a.ts', text);
			tree.write('src/b.ts', text);
			const details = ((await run()).issues ?? [])
				.map((issue) => issue.details)
				.filter((detail) => detail.includes('[field-1x:register-description]'));
			expect(details).toHaveLength(2);
			expect(details.filter((detail) => detail.includes(fieldExamples['register-description'].after))).toHaveLength(1);
			expect(details[1]).toContain(
				'The code of register-description is in the report of src/a.ts:6, under "register-description" in node_modules/@spartan-ng/cli/src/generators/healthcheck/migrations/examples/field-1x.json, and on https://www.spartan.ng/documentation/migrating-to-2#field-register-description.',
			);
		});

		it('only advises on a helm copy in the components path: it changes nothing and holds nothing', async () => {
			writeJson(tree, 'components.json', { componentsPath: 'libs/ui' });
			const helm = 'libs/ui/field/src/lib/hlm-field-description.ts';
			const copy = component([A11Y], part('Directive', `this._a11y?.registerDescription('a')`));
			tree.write(helm, copy);
			tree.write(
				COMPONENT,
				component([`import { BrnInput } from '@spartan-ng/brain/input';`], `export const a = BrnInput;`),
			);

			const issues = (await run()).issues ?? [];
			const about = issues.filter(({ details }) => details.startsWith(helm));
			expect(about).toHaveLength(1);
			expect(about[0].severity).toBe(HealthcheckSeverity.Warning);
			expect(about[0].details).toContain(
				`${helm}:6 registerDescription in Part: If this is a copy of generated helm code, replace it with the 2.x version. If it is your own file or you changed it, use this recipe. Do it in this run: once the rewrite of the field is recorded, this warning does not come back.`,
			);
			expect(applied()).toBeUndefined();

			expect(await fix()).toContain(`from '@spartan-ng/brain/input-next'`);
			expect(tree.read(helm, 'utf-8')).toBe(copy);
			expect(applied()).toEqual(['field-forms']);
		});

		it('asks to remove an import that is not used', () => {
			const { findings } = analyzeFieldFile(COMPONENT, component([A11Y]));
			expect(findings.map(({ text }) => text)).toContainEqual(expect.stringContaining('remove the import'));
		});
	});

	describe('native-element: the control attributes need a native element', () => {
		it('reports both on other elements, in external and inline templates', async () => {
			tree.write(TEMPLATE, '<textarea hlmTextarea></textarea>\n<div hlmTextarea contenteditable></div>');
			const text = component(
				[],
				'@Component({ template: `<app-editor brnTextarea /><textarea brnTextarea></textarea>` })',
			);
			tree.write(COMPONENT, text);

			const details = (await run()).issues?.map((issue) => issue.details) ?? [];
			expect(details).toHaveLength(2);
			expect(details).toContainEqual(
				expect.stringMatching(
					new RegExp(`^${TEMPLATE}:2 <div hlmTextarea: Put the attribute .*\\[textarea-1x:native-element\\]$`),
				),
			);
			expect(details).toContainEqual(expect.stringContaining('<app-editor brnTextarea: Put the attribute'));
			expect(await fix()).toBe(text);
			expect(applied()).toBeUndefined();
		});

		it('takes hlmInput on a select, and reports brnInput there', async () => {
			tree.write(TEMPLATE, '<select hlmInput></select>');
			expect((await run()).issues ?? []).toEqual([]);
			expect(applied()).toEqual(['field-forms']);

			expect(analyzeFieldFile(TEMPLATE, '<select hlmInput></select>\n<select brnInput></select>').findings).toEqual([
				expect.objectContaining({
					line: 2,
					found: '<select brnInput',
					rows: ['input-1x:native-element'],
					fixable: false,
				}),
			]);
		});

		it('reports brnInput and hlmInput on other elements than input and textarea', async () => {
			tree.write(TEMPLATE, '<input hlmInput /><textarea brnInput></textarea>\n<div hlmInput></div><app-x brnInput />');
			const details = (await run()).issues?.map((issue) => issue.details) ?? [];
			expect(details).toEqual([
				expect.stringMatching(
					new RegExp(`^${TEMPLATE}:2 <div hlmInput: Put the attribute .*\\[input-1x:native-element\\]$`),
				),
				expect.stringMatching(
					new RegExp(`^${TEMPLATE}:2 <app-x brnInput: Put the attribute .*\\[input-1x:native-element\\]$`),
				),
			]);
			expect(applied()).toBeUndefined();
		});

		it.each([
			['a comment', COMPONENT, `/** never write <div hlmTextarea> or <div hlmInput> */\nexport const a = 1;`],
			['a string', COMPONENT, `export const doc = '<app-x hlmTextarea></app-x><app-x hlmInput></app-x>';`],
			[
				'a template property outside @Component',
				COMPONENT,
				`export const a = { template: '<div hlmTextarea></div>' };`,
			],
			[
				'an HTML comment',
				TEMPLATE,
				`<!-- <div hlmTextarea></div>\n<div hlmInput></div> -->\n<textarea hlmTextarea></textarea>`,
			],
			[
				'an HTML comment of an inline template',
				COMPONENT,
				'@Component({ template: `<!-- <div hlmTextarea></div> --><textarea hlmTextarea></textarea>` })\nexport class Example {}',
			],
		])('does not read %s, and records the rewrite', async (_, file, text) => {
			tree.write(file, text);
			expect((await run()).issues ?? []).toEqual([]);
			expect(applied()).toEqual(['field-forms']);
		});

		it('keeps the line after a comment, and reads a template with an expression in it', () => {
			const lines = (file: string, text: string) =>
				analyzeFieldFile(file, text).findings.map(({ line, found }) => [line, found]);
			expect(lines(TEMPLATE, '<!-- <div hlmTextarea>\n -->\n<div hlmTextarea></div>')).toEqual([
				[3, '<div hlmTextarea'],
			]);
			expect(
				lines(
					COMPONENT,
					'/** <div hlmInput> */\n@Component({\n\ttemplate: `${before}\n<div hlmInput></div>`,\n})\nclass A {}',
				),
			).toEqual([[4, '<div hlmInput']]);
		});
	});

	it('joins the 1.x textarea names into the import of textarea-next the file has, also before 2.0', async () => {
		setBrainVersion('^1.11.0');
		expect(
			await rewrite(
				component([
					`import { BrnTextarea } from '@spartan-ng/brain/textarea-next';`,
					`import { BrnTextareaImports } from '@spartan-ng/brain/textarea';`,
				]),
			),
		).toBe(component([`import { BrnTextarea, BrnTextareaImports } from '@spartan-ng/brain/textarea-next';`]));
		expect(applied()).toBeUndefined();
	});

	describe('label selector: brnLabel becomes brnFieldLabel', () => {
		it('in an external template, with its value and over lines', async () => {
			tree.write(COMPONENT, component([`import { BrnLabel } from '@spartan-ng/brain/label';`]));
			const fixed = await rewrite(
				'<label brnLabel for="name">Name</label>\n<label\n\tclass="x"\n\tbrnLabel\n>B</label>\n<div brnLabelable></div>',
				TEMPLATE,
			);
			expect(fixed).toBe(
				'<label brnFieldLabel for="name">Name</label>\n<label\n\tclass="x"\n\tbrnFieldLabel\n>B</label>\n<div brnLabelable></div>',
			);
		});

		it('reports it with the file, the line and the row', async () => {
			tree.write(TEMPLATE, '<div>\n  <label brnLabel>A</label>\n</div>');
			const report = await run();
			expect(report.issues?.[0].details).toBe(
				`${TEMPLATE}:2 <label brnLabel: Becomes brnFieldLabel. The health check can make this change. [label-1x:selector]`,
			);
			expect(report.fixable).toBe(true);
		});
	});

	describe('show-on-dirty: provideErrorStateMatcher(ShowOnDirtyErrorStateMatcher) becomes the onChange mode', () => {
		it('in the providers of a component, removing the imports that are no longer used', async () => {
			const fixed = await rewrite(
				component(
					[
						`import { Component } from '@angular/core';`,
						`import { provideErrorStateMatcher, ShowOnDirtyErrorStateMatcher } from '@spartan-ng/brain/forms';`,
					],
					`@Component({ providers: [provideErrorStateMatcher(ShowOnDirtyErrorStateMatcher)] })\nexport class Example {}`,
				),
			);
			expect(fixed).toBe(
				component(
					[
						`import { Component } from '@angular/core';`,
						`import { provideBrnFieldConfig } from '@spartan-ng/brain/field-next';`,
					],
					`@Component({ providers: [provideBrnFieldConfig({ validationMode: 'onChange' })] })\nexport class Example {}`,
				),
			);
		});

		it('reports both rows that describe it', async () => {
			tree.write(
				COMPONENT,
				component(
					[`import { provideErrorStateMatcher, ShowOnDirtyErrorStateMatcher } from '@spartan-ng/brain/forms';`],
					`export const providers = [provideErrorStateMatcher(ShowOnDirtyErrorStateMatcher)];`,
				),
			);
			const details = (await run()).issues?.map((issue) => issue.details) ?? [];
			expect(details).toContainEqual(
				`${COMPONENT}:3 provideErrorStateMatcher(ShowOnDirtyErrorStateMatcher): Becomes provideBrnFieldConfig({ validationMode: 'onChange' }) from @spartan-ng/brain/field-next. The health check can make this change. [field-1x:show-on-dirty][forms-1x:show-on-dirty]`,
			);
		});

		it('keeps provideErrorStateMatcher and ErrorStateMatcher while a custom matcher uses them, as a warning', async () => {
			tree.write(
				COMPONENT,
				component(
					[
						`import { ErrorStateMatcher, provideErrorStateMatcher, ShowOnDirtyErrorStateMatcher } from '@spartan-ng/brain/forms';`,
					],
					[
						`class Mine extends ErrorStateMatcher {}`,
						`export const a = [provideErrorStateMatcher(ShowOnDirtyErrorStateMatcher)];`,
						`export const b = [provideErrorStateMatcher(Mine)];`,
					].join('\n'),
				),
			);

			const report = await run();
			const warnings =
				report.issues?.filter(
					(issue) => issue.severity === HealthcheckSeverity.Warning && issue.details.startsWith(COMPONENT),
				) ?? [];
			expect(warnings.map((issue) => issue.details)).toEqual([
				expect.stringContaining('[forms-1x:entry-point]'),
				expect.stringContaining('ErrorStateMatcher: Rewrite isInvalid'),
				expect.stringContaining('provideErrorStateMatcher: A custom matcher keeps working'),
			]);
			expect(applied()).toBeUndefined();

			expect(await fix()).toBe(
				component(
					[
						`import { ErrorStateMatcher, provideErrorStateMatcher } from '@spartan-ng/brain/forms';`,
						`import { provideBrnFieldConfig } from '@spartan-ng/brain/field-next';`,
					],
					[
						`class Mine extends ErrorStateMatcher {}`,
						`export const a = [provideBrnFieldConfig({ validationMode: 'onChange' })];`,
						`export const b = [provideErrorStateMatcher(Mine)];`,
					].join('\n'),
				),
			);
			// A custom matcher keeps working on 2.0: it does not keep the rewrite from being recorded.
			expect(applied()).toEqual(['field-forms']);
		});

		it('reports ShowOnDirtyErrorStateMatcher used another way, and leaves it', async () => {
			const text = component(
				[`import { ErrorStateMatcher, ShowOnDirtyErrorStateMatcher } from '@spartan-ng/brain/forms';`],
				`export const p = { provide: ErrorStateMatcher, useClass: ShowOnDirtyErrorStateMatcher };`,
			);
			tree.write(COMPONENT, text);
			const report = await run();
			expect(report.issues?.map((issue) => issue.details)).toContainEqual(
				expect.stringMatching(
					/ShowOnDirtyErrorStateMatcher: ShowOnDirtyErrorStateMatcher is used other .*\[forms-1x:show-on-dirty\]$/,
				),
			);
			expect(await fix()).toBe(text);
		});
	});

	describe('value-accessor-types and the forms entry point', () => {
		it('ChangeFn and TouchFn become the form-control-next types, renamed where used', async () => {
			const fixed = await rewrite(
				component(
					[`import { ChangeFn, type TouchFn } from '@spartan-ng/brain/forms';`],
					`export class Example {\n\tprotected _onChange?: ChangeFn<string>;\n\tprotected _onTouched?: TouchFn;\n}`,
				),
			);
			expect(fixed).toBe(
				component(
					[`import { BrnFormControlChangeFn, type BrnFormControlTouchFn } from '@spartan-ng/brain/form-control-next';`],
					`export class Example {\n\tprotected _onChange?: BrnFormControlChangeFn<string>;\n\tprotected _onTouched?: BrnFormControlTouchFn;\n}`,
				),
			);
		});

		it('keeps a type-only import type-only, and an alias', async () => {
			expect(
				await rewrite(
					component(
						[`import type { ChangeFn as Change } from '@spartan-ng/brain/forms';`],
						`export let x: Change<number>;`,
					),
				),
			).toBe(
				component(
					[`import { type BrnFormControlChangeFn as Change } from '@spartan-ng/brain/form-control-next';`],
					`export let x: Change<number>;`,
				),
			);
		});

		it('keeps the names that have an agent row in the forms import, reports them, and moves the rest', async () => {
			const fixed = await rewrite(
				component(
					[`import { ChangeFn, createStateTracker } from '@spartan-ng/brain/forms';`],
					`export const t = createStateTracker;\nexport let c: ChangeFn<number>;`,
				),
			);
			expect(fixed).toBe(
				component(
					[
						`import { createStateTracker } from '@spartan-ng/brain/forms';`,
						`import { BrnFormControlChangeFn } from '@spartan-ng/brain/form-control-next';`,
					],
					`export const t = createStateTracker;\nexport let c: BrnFormControlChangeFn<number>;`,
				),
			);
			const details = (await run()).issues?.map((issue) => issue.details) ?? [];
			expect(details.filter((detail) => detail.startsWith(COMPONENT))).toEqual([
				expect.stringMatching(
					/:1 import from '@spartan-ng\/brain\/forms': Keeps createStateTracker.*\[forms-1x:entry-point\]$/,
				),
				expect.stringMatching(/:1 createStateTracker: Add BrnFieldBinding .*\[forms-1x:state-trackers\]$/),
			]);
		});
	});

	describe('brn-field-control-described-by: the directive is removed', () => {
		it('from hostDirectives and imports, with the import that held only it', async () => {
			const fixed = await rewrite(
				component(
					[
						`import { Directive } from '@angular/core';`,
						`import { BrnFieldControlDescribedBy } from '@spartan-ng/brain/field';`,
						`import { BrnInput } from '@spartan-ng/brain/input';`,
					],
					[
						`@Directive({ hostDirectives: [BrnInput, BrnFieldControlDescribedBy] })`,
						`export class Example {}`,
						`@Directive({ hostDirectives: [{ directive: BrnFieldControlDescribedBy }], imports: [BrnFieldControlDescribedBy] })`,
						`export class Other {}`,
					].join('\n'),
				),
			);
			expect(fixed).toBe(
				component(
					[`import { Directive } from '@angular/core';`, `import { BrnInput } from '@spartan-ng/brain/input-next';`],
					[
						`@Directive({ hostDirectives: [BrnInput] })`,
						`export class Example {}`,
						`@Directive({ hostDirectives: [], imports: [] })`,
						`export class Other {}`,
					].join('\n'),
				),
			);
		});

		it('reports it with its row', () => {
			const { findings } = analyzeFieldFile(
				COMPONENT,
				component(
					[`import { BrnFieldControlDescribedBy } from '@spartan-ng/brain/field';`],
					`@Directive({ hostDirectives: [BrnFieldControlDescribedBy] })\nexport class Example {}`,
				),
			);
			expect(findings.map((finding) => [finding.rows, finding.fixable])).toEqual([
				[['field-1x:entry-points'], true],
				[['field-1x:brn-field-control-described-by'], true],
			]);
		});

		it('leaves it where it is used another way', async () => {
			const text = component(
				[`import { BrnFieldControlDescribedBy } from '@spartan-ng/brain/field';`],
				`export const d = inject(BrnFieldControlDescribedBy);`,
			);
			expect(await rewrite(text)).toBe(text);
		});
	});

	describe('error-timing: the application keeps the 1.x error timing', () => {
		it('adds the onBlur mode to the ApplicationConfig of a workspace that uses the 1.x field', async () => {
			tree.write(COMPONENT, component([FIELD_IMPORT]));
			tree.write(APP_CONFIG, appConfig(['provideRouter([])']));

			const report = await run();
			expect(report.issues?.map((issue) => issue.details)).toContainEqual(
				expect.stringMatching(
					new RegExp(`^${APP_CONFIG}:5 providers: The codemod adds .*\\[field-1x:error-timing\\]$`),
				),
			);

			expect(await fix(APP_CONFIG)).toBe(
				appConfig(
					['provideRouter([])', `provideBrnFieldConfig({ validationMode: 'onBlur' })`],
					[`import { provideBrnFieldConfig } from '@spartan-ng/brain/field-next';`],
				),
			);
		});

		it('adds it to the providers of bootstrapApplication, on one line', async () => {
			tree.write(COMPONENT, component([`import { HlmFieldImports } from '@spartan-ng/helm/field';`]));
			tree.write(
				MAIN,
				`import { bootstrapApplication } from '@angular/platform-browser';\nimport { App } from './app/app';\n\nbootstrapApplication(App, { providers: [provideHttpClient()] });\n`,
			);
			expect(await fix(MAIN)).toBe(
				`import { bootstrapApplication } from '@angular/platform-browser';\nimport { App } from './app/app';\nimport { provideBrnFieldConfig } from '@spartan-ng/brain/field-next';\n\nbootstrapApplication(App, { providers: [provideHttpClient(), provideBrnFieldConfig({ validationMode: 'onBlur' })] });\n`,
			);
		});

		it('adds it once, also when the forms import is the only 1.x usage', async () => {
			tree.write(COMPONENT, component([`import { ErrorStateMatcher } from '@spartan-ng/brain/forms';`]));
			tree.write(APP_CONFIG, appConfig([]));
			const once = await fix(APP_CONFIG);
			expect(once.match(/provideBrnFieldConfig\(/g)).toHaveLength(1);
			expect(await fix(APP_CONFIG)).toBe(once);
		});

		it('turns a ShowOnDirtyErrorStateMatcher of the application into the onChange mode, without adding onBlur', async () => {
			tree.write(
				APP_CONFIG,
				appConfig(
					['provideRouter([])', 'provideErrorStateMatcher(ShowOnDirtyErrorStateMatcher)'],
					[`import { provideErrorStateMatcher, ShowOnDirtyErrorStateMatcher } from '@spartan-ng/brain/forms';`],
				),
			);
			const report = await run();
			expect(report.issues?.some((issue) => issue.details.includes('[field-1x:error-timing]'))).toBe(false);
			expect(await fix(APP_CONFIG)).toBe(
				appConfig(
					['provideRouter([])', `provideBrnFieldConfig({ validationMode: 'onChange' })`],
					[`import { provideBrnFieldConfig } from '@spartan-ng/brain/field-next';`],
				),
			);
		});

		it('leaves a config that provides a field config already, and the server config', async () => {
			tree.write(COMPONENT, component([FIELD_IMPORT]));
			const own = appConfig([`provideBrnFieldConfig({ validationMode: 'onSubmit' })`]);
			tree.write(APP_CONFIG, own);
			const server = 'apps/app/src/app/app.config.server.ts';
			const serverConfig = `import { ApplicationConfig } from '@angular/core';\nconst serverConfig: ApplicationConfig = { providers: [provideServerRendering()] };\n`;
			tree.write(server, serverConfig);

			expect(await fix(APP_CONFIG)).toBe(own);
			expect(tree.read(server, 'utf-8')).toBe(serverConfig);
		});

		it('reports providers it cannot add to', async () => {
			tree.write(COMPONENT, component([FIELD_IMPORT]));
			const text = `import { ApplicationConfig } from '@angular/core';\nexport const appConfig: ApplicationConfig = { providers: shared };\n`;
			tree.write(APP_CONFIG, text);
			const report = await run();
			expect(report.issues?.map((issue) => issue.details)).toContainEqual(
				`${APP_CONFIG}:2 providers: shared: Add provideBrnFieldConfig({ validationMode: 'onBlur' }) from @spartan-ng/brain/field-next to its providers by hand to keep the 1.x error timing. [field-1x:error-timing]`,
			);
			expect(await fix(APP_CONFIG)).toBe(text);
			expect(applied()).toBeUndefined();
		});

		it('warns when there is no application config', async () => {
			tree.write(COMPONENT, component([FIELD_IMPORT]));
			const report = await run();
			const warning = report.issues?.find((issue) => issue.severity === HealthcheckSeverity.Warning);
			expect(warning?.details).toMatch(/^No application config was found.*\[field-1x:error-timing\]$/);
		});

		it('adds nothing to a workspace that does not use the 1.x field or forms', async () => {
			tree.write(COMPONENT, component([`import { BrnInput } from '@spartan-ng/brain/input';`]));
			const config = appConfig(['provideRouter([])']);
			tree.write(APP_CONFIG, config);
			await fix();
			expect(tree.read(APP_CONFIG, 'utf-8')).toBe(config);
		});
	});

	it('leaves the helm libraries in the components path alone', async () => {
		writeJson(tree, 'components.json', { componentsPath: 'libs/ui' });
		const helm = 'libs/ui/combobox/src/lib/hlm-combobox-trigger.ts';
		const text = component(
			[`import { BrnFieldControlDescribedBy } from '@spartan-ng/brain/field';`],
			`@Component({ hostDirectives: [BrnFieldControlDescribedBy] })\nexport class HlmComboboxTrigger {}`,
		);
		tree.write(helm, text);

		expect((await run()).status).toBe(HealthcheckStatus.Success);
		expect(await fix(helm)).toBe(text);
	});

	it('changes nothing in a project without 1.x field, forms, label or input code, and records it', async () => {
		const text = component(
			[`import { BrnFieldImports } from '@spartan-ng/brain/field-next';`],
			`@Component({ template: '<input [formField]="f" /><label brnFieldLabel>Label</label>' })\nexport class Example {}`,
		);
		tree.write(COMPONENT, text);
		tree.write(APP_CONFIG, appConfig(['provideRouter([])']));

		expect((await run()).status).toBe(HealthcheckStatus.Success);
		expect(applied()).toEqual(['field-forms']);
		expect(await fix()).toBe(text);
		expect(tree.read(APP_CONFIG, 'utf-8')).toBe(appConfig(['provideRouter([])']));
	});

	describe('runs once, for a workspace that comes from 1.x', () => {
		const ONE_X = component(
			[
				`import { Component } from '@angular/core';`,
				`import { BrnLabel } from '@spartan-ng/brain/label';`,
				`import { HlmFieldImports } from '@spartan-ng/helm/field';`,
				`import { HlmInput } from '@spartan-ng/helm/input';`,
			],
			`@Component({ imports: [BrnLabel, HlmFieldImports, HlmInput], templateUrl: './example.component.html' })\nexport class Example {}`,
		);

		it('flags and fixes an upgrading workspace, records it, and is clean on the second run', async () => {
			writeJson(tree, 'components.json', { componentsPath: 'libs/ui' });
			tree.write(COMPONENT, ONE_X);
			tree.write(TEMPLATE, '<label brnLabel>A</label><input hlmInput />');
			tree.write(APP_CONFIG, appConfig(['provideRouter([])']));

			const first = await run();
			expect(first.status).toBe(HealthcheckStatus.Failure);
			expect(first.fixable).toBe(true);
			expect(applied()).toBeUndefined();

			const fixed = await fix();
			expect(fixed).toBe(
				component(
					[
						`import { Component } from '@angular/core';`,
						`import { BrnFieldLabel } from '@spartan-ng/brain/field-next';`,
						`import { HlmFieldImports } from '@spartan-ng/helm/field-next';`,
						`import { HlmInput } from '@spartan-ng/helm/input-next';`,
					],
					`@Component({ imports: [BrnFieldLabel, HlmFieldImports, HlmInput], templateUrl: './example.component.html' })\nexport class Example {}`,
				),
			);
			expect(tree.read(TEMPLATE, 'utf-8')).toBe('<label brnFieldLabel>A</label><input hlmInput />');
			expect(tree.read(APP_CONFIG, 'utf-8')).toContain(`provideBrnFieldConfig({ validationMode: 'onBlur' })`);
			expect(applied()).toEqual(['field-forms']);
			expect(readJson(tree, 'components.json').componentsPath).toBe('libs/ui');

			const second = await run();
			expect(second.status).toBe(HealthcheckStatus.Skipped);
			expect(second.reason).toContain('records this rewrite as applied');
		});

		it('is idempotent: a second fix changes nothing, even before the rewrite is recorded', async () => {
			tree.write(
				COMPONENT,
				component(
					[FIELD_IMPORT, `import { ControlState, ChangeFn } from '@spartan-ng/brain/forms';`],
					`export let s: ControlState;\nexport let c: ChangeFn<string>;`,
				),
			);
			tree.write(APP_CONFIG, appConfig(['provideRouter([])']));

			const once = await fix();
			const config = tree.read(APP_CONFIG, 'utf-8');
			expect(applied()).toBeUndefined();
			expect(await fix()).toBe(once);
			expect(tree.read(APP_CONFIG, 'utf-8')).toBe(config);
		});

		it('does not flag or rewrite a workspace that started on 2.0', async () => {
			writeJson(tree, 'components.json', {
				componentsPath: 'libs/ui',
				appliedMigrations: ['field-forms', 'resizable-sizes', 'tabs-activation'],
			});
			tree.write(COMPONENT, ONE_X);
			tree.write(APP_CONFIG, appConfig(['provideRouter([])']));

			const report = await run();

			expect(report.status).toBe(HealthcheckStatus.Skipped);
			expect(report.issues).toBeUndefined();
			expect(await fix()).toBe(ONE_X);
			expect(tree.read(APP_CONFIG, 'utf-8')).toBe(appConfig(['provideRouter([])']));
		});

		it('does not flag or rewrite a workspace marked as started on 2.0 (startedOn)', async () => {
			writeJson(tree, 'components.json', {
				componentsPath: 'libs/ui',
				startedOn: '2',
			});
			tree.write(COMPONENT, ONE_X);
			tree.write(APP_CONFIG, appConfig(['provideRouter([])']));

			const report = await run();

			expect(report.status).toBe(HealthcheckStatus.Skipped);
			expect(report.issues).toBeUndefined();
			expect(await fix()).toBe(ONE_X);
			expect(tree.read(APP_CONFIG, 'utf-8')).toBe(appConfig(['provideRouter([])']));
		});

		it('is skipped on 1.x for a project that does not use a -next entry point, and changes nothing', async () => {
			setBrainVersion('^1.11.0');
			tree.write(COMPONENT, ONE_X);

			const report = await run();

			expect(report.status).toBe(HealthcheckStatus.Skipped);
			expect(report.reason).toContain('field-next');
			expect(await fix()).toBe(ONE_X);
		});

		it('on 1.x, rewrites only a file that imports a -next entry point, adds no config and records nothing', async () => {
			setBrainVersion('^1.11.0');
			const other = 'libs/my-lib/src/other.component.ts';
			tree.write(
				COMPONENT,
				component([
					`import { BrnForm } from '@spartan-ng/brain/field-next';`,
					`import { BrnInput } from '@spartan-ng/brain/input';`,
				]),
			);
			tree.write(other, component([FIELD_IMPORT]));
			tree.write(APP_CONFIG, appConfig(['provideRouter([])']));

			expect((await run()).status).toBe(HealthcheckStatus.Failure);
			expect(await fix()).toBe(
				component([
					`import { BrnForm } from '@spartan-ng/brain/field-next';`,
					`import { BrnInput } from '@spartan-ng/brain/input-next';`,
				]),
			);
			expect(tree.read(other, 'utf-8')).toBe(component([FIELD_IMPORT]));
			expect(tree.read(APP_CONFIG, 'utf-8')).toBe(appConfig(['provideRouter([])']));
			expect(applied()).toBeUndefined();
		});
	});
});
