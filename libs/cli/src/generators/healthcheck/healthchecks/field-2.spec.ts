import { readJson, type Tree, updateJson, writeJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { HealthcheckSeverity, HealthcheckStatus } from '../healthchecks';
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
		])('with %s left, whatever the order of the imports', async (name, field, code) => {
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
				const left = ((await run()).issues ?? []).filter((issue) => issue.details.includes(`keeps the 1.x ${name},`));
				expect(left.map((issue) => issue.details)).toEqual([
					expect.stringMatching(/import from '@spartan-ng\/brain\/input': Left .*\[input-1x:entry-points\]$/i),
					expect.stringMatching(/import from '@spartan-ng\/helm\/textarea': Left .*\[textarea-1x:entry-points\]$/i),
				]);
				expect(await fix()).toBe(text);
				expect(applied()).toBeUndefined();
			}
		});
	});

	describe('native-element: brnTextarea and hlmTextarea need a textarea', () => {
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
