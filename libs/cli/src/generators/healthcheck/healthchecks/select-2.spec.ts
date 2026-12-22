import { type Tree, workspaceRoot, writeJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { HealthcheckSeverity, HealthcheckStatus } from '../healthchecks';
import map from '../migrations/select-1x.json';
import { runHealthcheck } from '../utils/runner';
import { brainParts2Healthcheck } from './brain-parts-2';
import { fixable } from './fixable.test';
import { popover2Healthcheck } from './popover-2';
import { findSelectMigrations, select2Healthcheck, SELECT_ROWS_COVERED } from './select-2';

const rowsOf = (text: string, file?: string) => findSelectMigrations(text, file).map(({ row }) => row);
const imports = (names: string) => `import { ${names} } from '@spartan-ng/brain/select';`;

const TEMPLATES: [string, string][] = [
	['<hlm-select [itemToString]="label"></hlm-select>', 'item-to-string'],
	['<div brnSelect [isSingleValuePresent]="has"></div>', 'is-single-value-present'],
	['<brn-select offsetX="4"></brn-select>', 'offset-x'],
	['<hlm-select state="open"></hlm-select>', 'state'],
	['<div hlmSelect (stateChanged)="go($event)"></div>', 'state-changed'],
	['<hlm-select-multiple (closed)="go()"></hlm-select-multiple>', 'closed'],
	['<div hlmSelectMultiple closeOnOutsidePointerEvents="false"></div>', 'close-on-outside'],
	['<hlm-select [scrollStrategy]="s"></hlm-select>', 'scroll-strategy'],
	['<div brnPopover brnSelect></div>', 'brain-popover-attribute'],
	['<hlm-select-trigger forceInvalid></hlm-select-trigger>', 'trigger-force-invalid'],
	['<button brnSelectTrigger [forceInvalid]="on"></button>', 'trigger-force-invalid'],
	['<hlm-select-content showScroll></hlm-select-content>', 'helm-show-scroll'],
	['<ng-template hlmSelectPortal [context]="c"></ng-template>', 'portal-context'],
	['<ng-template hlmSelectPortal class="a"></ng-template>', 'portal-class'],
	['<div brnSelectContent *brnPopoverContent></div>', 'content-element'],
	['<div brnSelectScrollUp></div>', 'scroll-up'],
	['<div brnSelectScrollDown></div>', 'scroll-down'],
	['<span brnSelectPlaceholder>Pick</span>', 'placeholder'],
	['<span hlmSelectPlaceholder>Pick</span>', 'placeholder'],
	['<hlm-select-placeholder>Pick</hlm-select-placeholder>', 'placeholder'],
	['<ng-template hlmSelectValueTemplate let-v></ng-template>', 'value-template'],
	['<b *brnSelectValueTemplate="let v"></b>', 'value-template'],
	['<ng-template brnSelectValues let-v></ng-template>', 'values-template'],
	['<ng-template hlmSelectValues let-v></ng-template>', 'values-template'],
	['<div hlmSelectValuesContent></div>', 'helm-values-content'],
	['<hlm-select-values-content></hlm-select-values-content>', 'helm-values-content'],
	['<span hlmSelectValue></span>', 'helm-value-attribute'],
	['<button hlmSelectTrigger forceInvalid></button>', 'trigger-force-invalid'],
	['<ng-template brnSelectPortal [context]="c"></ng-template>', 'portal-context'],
	['<div brnPopover brnSelectMultiple></div>', 'brain-popover-attribute'],
	['<div brnSelectGroup><p><b brnSelectLabel>L</b></p></div>', 'group-label'],
	['<hlm-select-group><b brnSelectLabel>L</b></hlm-select-group>', 'group-label'],
	['<hlm-select-scroll-up class="dark:data-hidden:a" />', 'attr-data-hidden'],
	['<hlm-select-scroll-down class="data-[hidden=true]:a" />', 'attr-data-hidden'],
	['<hlm-select-value class="a data-hidden:hidden" />', 'attr-data-hidden'],
	[`<b brnSelectValue [class]="'data-[hidden]:hidden'"></b>`, 'attr-data-hidden'],
	['<div class="w-(--brn-select-width)"></div>', 'var-select-width'],
];
const SYMBOLS: [string, string][] = [
	['BrnSelectMultiple', 'multiple-root'],
	['BrnSelectContent', 'content-element'],
	['BrnSelectScrollUp', 'scroll-up'],
	['BrnSelectScrollDown', 'scroll-down'],
	['BrnSelectPlaceholder', 'placeholder'],
	['BrnSelectValueTemplate', 'value-template'],
	['BrnSelectValues', 'values-template'],
	['BrnSelectBase', 'base-token'],
	['BrnSelectBaseToken', 'base-token'],
	['provideBrnSelectBase', 'base-token'],
	['injectBrnSelectBase', 'base-token'],
	['BrnSelectItemToken', 'item-token'],
	['provideBrnSelectItem', 'item-token'],
	['type SelectItemEqualToValue', 'types'],
	['SelectItemToString as Text', 'types'],
	['BRN_SELECT_VALUE_ACCESSOR', 'value-accessors'],
	['BRN_SELECT_MULTIPLE_VALUE_ACCESSOR', 'value-accessors'],
];

const HELM_SYMBOLS: [string, string][] = [
	['HlmSelectMultiple', 'multiple-root'],
	['HlmSelectPlaceholder', 'placeholder'],
	['HlmSelectValueTemplate', 'value-template'],
	['HlmSelectValues', 'values-template'],
	['HlmSelectValuesContent', 'helm-values-content'],
	['HlmSelectScrollUp', 'helm-scroll-up'],
	['HlmSelectScrollDown', 'helm-scroll-down'],
];

describe('Select 2.0', () => {
	it.each(TEMPLATES)('reports %s', (template, row) => {
		expect(rowsOf(template)).toEqual([row]);
	});

	it.each(SYMBOLS)('reports the import of %s', (name, row) => {
		expect(rowsOf(imports(`BrnSelect, ${name}`), 'page.ts')).toEqual([row]);
	});

	it.each(HELM_SYMBOLS)('reports the import of %s from a helm library', (name, row) => {
		expect(rowsOf(`import { HlmSelect, ${name} } from '@my/ui/select';`, 'page.ts')).toEqual([row]);
	});

	it.each([
		`import type { SelectItemToString } from '@spartan-ng/brain/select';`,
		`export { type SelectItemToString } from '@spartan-ng/brain/select';`,
		`import {\n\t// the text\n\tSelectItemToString,\n} from "@spartan-ng/brain/select";`,
	])('reads %s', (code) => {
		expect(rowsOf(code, 'page.ts')).toEqual(['types']);
	});

	it.each([
		`const T = '<hlm-select state="open"></hlm-select>'; @Component({ template: T }) class A {}`,
		`await render('<hlm-select state="open"></hlm-select>');`,
		'export const Default = { render: () => ({ template: `<hlm-select state="open">${x}</hlm-select>` }) };',
		`@Component({ template: '<hlm-select ' + 'state="open"></hlm-select>' }) class A {}`,
	])('reads the template in %s', (code) => {
		expect(rowsOf(code, 'page.ts')).toEqual(['state']);
	});

	it.each(['isItemEqualToValue', 'isSingleValuePresent', 'itemToString'])('reports the provider with %s', (option) => {
		expect(rowsOf(`provideBrnSelectConfig({ itemsMounted: 'always', ${option}: f })`, 'page.ts')).toEqual([
			'config-provider',
		]);
	});

	it('has a case for each row it looks for, and looks for no row the map lacks', () => {
		const ids = map.rows.map(({ id }) => id);
		const cases = new Set([...TEMPLATES, ...SYMBOLS, ...HELM_SYMBOLS].map(([, row]) => row).concat('config-provider'));

		expect([...new Set<string>(SELECT_ROWS_COVERED)].sort()).toEqual([...cases].sort());
		expect(SELECT_ROWS_COVERED.filter((id) => !ids.includes(id))).toEqual([]);
	});

	it.each([
		'hlmSelectPlaceholder',
		'brnSelectPlaceholder',
		'brnSelectScrollUp',
		'brnSelectScrollDown',
		'hlmSelectValue',
	])('reports data-hidden on %s, beside the part itself', (part) => {
		expect(rowsOf(`<b ${part} class="data-hidden:a"></b>`)).toContain('attr-data-hidden');
	});

	it('names the line and what it found', () => {
		const text = '<hlm-select\n\t[itemToString]="label"\n\t(closed)="go()">\n<hlm-select-placeholder />\n</hlm-select>';

		expect(findSelectMigrations(text).map(({ line, found }) => [line, found])).toEqual([
			[2, '[itemToString]'],
			[3, '(closed)'],
			[4, '<hlm-select-placeholder>'],
		]);
	});

	it('sorts by line, also across lines of one import or class', () => {
		const code =
			'provideBrnSelectConfig({ itemToString: f });\nimport {\n\tBrnSelect,\n\tBrnSelectValues,\n} from "@spartan-ng/brain/select";\nconst T = `<hlm-select-value\n\tclass="a\n\t\tdata-hidden:b" />`;';

		expect(findSelectMigrations(code, 'page.ts').map(({ line, found }) => [line, found])).toEqual([
			[1, 'provideBrnSelectConfig({ itemToString })'],
			[4, 'BrnSelectValues'],
			[8, 'data-hidden:'],
		]);
	});

	it.each([
		[
			'a select of 2.0',
			'<hlm-select multiple [(value)]="v" [itemToStringLabel]="l" alignOffset="2" [(open)]="on" forceInvalid><button hlmSelectTrigger class="data-placeholder:a"><hlm-select-value #selected="hlmSelectValue" placeholder="Pick">{{ selected.value() }}</hlm-select-value><hlm-select-trigger-icon /></button><hlm-select-content *hlmSelectPortal="let c; context: x" class="w-(--anchor-width)"></hlm-select-content></hlm-select>',
		],
		[
			'the brain parts of 2.0',
			'<div brnSelect><button brnSelectTrigger><span brnSelectValue></span></button><div brnSelectPopup *brnSelectPortal class="a"><div brnSelectScrollUpArrow></div><div brnSelectScrollDownArrow></div></div></div>',
		],
		['a portal with its context of 2.0', '<ng-template hlmSelectPortal [hlmSelectPortalContext]="x"></ng-template>'],
		['the same names on other elements', '<app-x state="a" (closed)="go()" offsetX="1" showScroll forceInvalid />'],
		[
			'data-hidden on another part',
			'<hlm-combobox-value class="data-hidden:hidden" /><hlm-select-item class="data-hidden:a" />',
		],
		['the state of another element', '<hlm-select-value class="group-data-hidden:hidden not-data-hidden:flex" />'],
		['a label of the select', '<b brnSelectLabel>L</b><div brnSelectGroup><b brnSelectGroupLabel>L</b></div>'],
		['a helm label in its group', '<hlm-select-group><hlm-select-label>L</hlm-select-label></hlm-select-group>'],
		['a star with the name of an input', '<hlm-select *state="x"></hlm-select>'],
		['a reference with the name of a part', '<b #hlmSelectValues></b><hlm-select #state #closed></hlm-select>'],
		['names of every object', '<constructor toString valueOf="a" __proto__></constructor>'],
		['a comment', '<!-- <hlm-select state="open"></hlm-select> -->'],
		['a longer variable', '<b class="w-(--brn-select-width-max)"></b>'],
	])('finds nothing in %s', (_, template) => {
		expect(rowsOf(template)).toEqual([]);
	});

	it('finds nothing in the code of 2.0', () => {
		const code = [
			imports(
				'BrnSelect, BrnSelectItem, BrnSelectImports, BrnSelectPopup, injectBrnSelectConfig, A as BrnSelectValues',
			),
			"import { SelectItemToString, BrnSelectBase } from './own';",
			"import { HlmSelectValues } from './lib/hlm-select-values'; export { HlmSelectMultiple } from '../select';",
			"provideBrnSelectConfig({ itemsMounted: 'always' }); provideBrnSelectConfig(options); provideBrnSelectConfig({ ...options });",
			"// import { BrnSelectValues } from '@spartan-ng/brain/select';",
			'/* <hlm-select state="open"> w-(--brn-select-width) */',
			"import * as select from '@spartan-ng/brain/select'; import '@spartan-ng/brain/select'; export { BrnSelectValues };",
		].join('\n');

		expect(rowsOf(code, 'page.ts')).toEqual([]);
	});

	describe('in a workspace', () => {
		let tree: Tree;
		const useBrain = (version: string) =>
			writeJson(tree, 'package.json', { dependencies: { '@spartan-ng/brain': version } });
		const run = () => runHealthcheck(tree, select2Healthcheck, '@spartan-ng/helm');

		beforeEach(() => {
			tree = createTreeWithEmptyWorkspace();
			useBrain('^2.0.0');
			tree.write(
				'app/page.ts',
				'@Component({ template: `<hlm-select state="open"></hlm-select>` })\nexport class Page {}\n',
			);
		});

		it('reports the file, the line and the row, for a person', async () => {
			tree.write('libs/ui/select/src/lib/hlm-select.ts', imports('BrnSelectValues'));
			tree.write('app/type.ts', imports('SelectItemToString'));

			const { issues, fixable, status } = await run();

			expect(status).toBe(HealthcheckStatus.Failure);
			expect(fixable).toBe(false);
			expect(issues?.map(({ severity }) => severity)).toEqual([HealthcheckSeverity.Error, HealthcheckSeverity.Error]);
			expect(issues?.map(({ details }) => details?.split(' ')[0]).sort()).toEqual(['app/page.ts:1', 'app/type.ts:1']);
			expect(issues?.find(({ details }) => details?.startsWith('app/page.ts'))?.details).toMatch(
				/^app\/page\.ts:1 state [\s\S]* Fix: [\s\S]*\[state\]\.[\s\S]*defaultOpen/,
			);
		});

		it('says nothing about the index of a helm copy', async () => {
			tree.write('app/page.ts', '');
			tree.write(
				'libs/ui/select/src/index.ts',
				readFileSync(join(workspaceRoot, 'libs/cli/src/generators/ui/libs/select/files/index.ts.template'), 'utf-8'),
			);

			expect((await run()).issues).toBeUndefined();
		});

		it('is the only check that says what the content of a brain select becomes', async () => {
			const page = `import { BrnPopoverContent } from '@spartan-ng/brain/popover';\n@Component({ imports: [BrnPopoverContent], template: '<div brnSelectContent *brnPopoverContent></div>' })\nexport class Page {}\n`;
			tree.write('app/page.ts', page);

			const parts = await runHealthcheck(tree, brainParts2Healthcheck, '@spartan-ng/helm');
			await fixable(brainParts2Healthcheck).fix(tree, { importAlias: '@spartan-ng/helm' });
			await fixable(popover2Healthcheck).fix(tree, { importAlias: '@spartan-ng/helm' });

			expect(tree.read('app/page.ts', 'utf-8')).toBe(page);
			expect(parts.fixable).toBe(false);
			expect(parts.issues?.map(({ details }) => details)).toEqual([
				'app/page.ts:1 BrnPopoverContent is the template of brnSelectContent. That content has a portal and a popup of its own in 2.0. Fix: `write *brnSelectPortal and brnSelectPopup in the template, and import their classes in place of BrnPopoverContent`.',
			]);
			expect((await run()).issues?.map(({ details }) => details?.split(' ')[1])).toEqual(['brnSelectContent']);
		});

		it.each([
			'<ng-template brnPopoverContent><div brnSelectContent></div></ng-template>',
			'<div *brnPopoverContent><div brnSelectContent></div></div>',
			'<div brnPopover brnSelect><ng-container *brnPopoverContent><b brnSelectContent></b></ng-container></div>',
		])('is the only one for %s, too', async (template) => {
			const page = `import { BrnPopoverImports } from '@spartan-ng/brain/popover';\n@Component({ imports: [BrnPopoverImports], template: '${template}' })\nexport class Page {}\n`;
			tree.write('app/page.ts', page);

			const others = [
				await runHealthcheck(tree, brainParts2Healthcheck, '@spartan-ng/helm'),
				await runHealthcheck(tree, popover2Healthcheck, '@spartan-ng/helm'),
			];
			await fixable(brainParts2Healthcheck).fix(tree, { importAlias: '@spartan-ng/helm' });
			await fixable(popover2Healthcheck).fix(tree, { importAlias: '@spartan-ng/helm' });

			expect(others.flatMap(({ issues }) => issues ?? [])).toEqual([]);
			expect(tree.read('app/page.ts', 'utf-8')).toBe(page);
			expect((await run()).issues?.some(({ details }) => details?.includes(' brnSelectContent '))).toBe(true);
		});

		it.each([
			[
				'a popover around a whole select',
				'<div *brnPopoverContent><hlm-select><b brnSelectContent></b></hlm-select></div>',
				'<div brnPopoverPopup *brnPopoverPortal><hlm-select>',
			],
			[
				'a select on the popover template, which is for a person',
				'<hlm-select *brnPopoverContent></hlm-select>',
				'<hlm-select *brnPopoverContent>',
			],
		])('knows %s', async (_, template, expected) => {
			tree.write(
				'app/page.ts',
				`import { BrnPopoverContent } from '@spartan-ng/brain/popover';\n@Component({ imports: [BrnPopoverContent], template: '${template}' })\nexport class Page {}\n`,
			);

			await fixable(brainParts2Healthcheck).fix(tree, { importAlias: '@spartan-ng/helm' });

			expect(tree.read('app/page.ts', 'utf-8')).toContain(expected);
		});

		it('leaves the select content also beside a popover, which gets its own parts', async () => {
			tree.write(
				'app/page.ts',
				`import { BrnPopoverContent } from '@spartan-ng/brain/popover';\n@Component({ imports: [BrnPopoverContent], template: '<b brnSelectContent *brnPopoverContent></b><i *brnPopoverContent></i>' })\nexport class Page {}\n`,
			);

			await fixable(brainParts2Healthcheck).fix(tree, { importAlias: '@spartan-ng/helm' });

			expect(tree.read('app/page.ts', 'utf-8')).toMatch(
				/imports: \[BrnPopoverPopup, BrnPopoverPortal\], template: '<b brnSelectContent \*brnPopoverContent><\/b><i brnPopoverPopup \*brnPopoverPortal><\/i>'/,
			);
		});

		it('is skipped before 2.0', async () => {
			useBrain('^1.11.3');

			expect((await run()).status).toBe(HealthcheckStatus.Skipped);
		});
	});
});
