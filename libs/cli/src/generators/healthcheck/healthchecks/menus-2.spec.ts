import { type Tree, updateJson, workspaceRoot } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { HealthcheckStatus } from '../healthchecks';
import contextMenuMap from '../migrations/context-menu-1x.json';
import dropdownMenuMap from '../migrations/dropdown-menu-1x.json';
import menubarMap from '../migrations/menubar-1x.json';
import { runHealthcheck } from '../utils/runner';
import { findMenuMigrations, MENU_ROWS_COVERED, menus2Healthcheck } from './menus-2';

const FILE = 'libs/my-lib/src/example.component.ts';
const MENUS = [
	{ component: 'context-menu', name: 'ContextMenu', map: contextMenuMap },
	{ component: 'dropdown-menu', name: 'DropdownMenu', map: dropdownMenuMap },
	{ component: 'menubar', name: 'Menubar', map: menubarMap },
] as const;
/** The parts with the same name in a 2.0 dropdown menu. The other two menus give them their own name. */
const KEPT_BY_DROPDOWN_MENU = ['part-item', 'part-group', 'part-label', 'part-separator', 'part-shortcut'];
const example = (component: string, which: 'before' | 'after') =>
	join(workspaceRoot, `apps/app/src/migration-examples/${component}/template-to-parts.${which}.ts`);

describe.each(MENUS)('$component 2.0 healthcheck', ({ component, name, map }) => {
	let tree: Tree;

	const setBrainVersion = (version: string) =>
		updateJson(tree, 'package.json', (json) => ({ ...json, dependencies: { '@spartan-ng/brain': version } }));
	const run = () => runHealthcheck(tree, menus2Healthcheck, '@spartan-ng/helm');
	const rowsFound = (text: string) => findMenuMigrations(component, text).map((finding) => finding.row);
	const menu = (content: string, trigger = '') =>
		`<button [hlm${name}Trigger]="menu" ${trigger}></button><ng-template #menu>${content}</ng-template>`;
	/** The rows without those of the parts that keep their name in this menu. */
	const changed = (rows: string[]) =>
		rows.filter((row) => component !== 'dropdown-menu' || !KEPT_BY_DROPDOWN_MENU.includes(row));
	const rowsIn = (content: string) => rowsFound(menu(content)).filter((row) => row !== 'trigger-template');

	beforeEach(() => {
		tree = createTreeWithEmptyWorkspace();
		setBrainVersion('^2.0.0');
	});

	it('looks for every row of the map that is not "nothing"', () => {
		const toMigrate = map.rows.filter((row) => row.by !== 'nothing' && row.by !== 'notice').map((row) => row.id);
		expect(toMigrate.filter((row) => !MENU_ROWS_COVERED.includes(row))).toEqual([]);
	});

	it('is skipped before 2.0, where the new menu does not exist', async () => {
		setBrainVersion('^1.4.0');
		tree.write(FILE, menu(''));
		expect((await run()).status).toBe(HealthcheckStatus.Skipped);
	});

	it('reports the 1.x example, offers no script, and has nothing to say about the 2.0 one', async () => {
		tree.write(FILE, readFileSync(example(component, 'before'), 'utf-8'));
		const before = await run();
		expect(before.status).toBe(HealthcheckStatus.Failure);
		expect(before.fixable).toBe(false);
		tree.write(FILE, readFileSync(example(component, 'after'), 'utf-8'));
		expect((await run()).status).toBe(HealthcheckStatus.Success);
	});

	it('the 2.0 example compiles with strict templates', async () => {
		const { performCompilation, readConfiguration } = await import('@angular/compiler-cli');
		const { options } = readConfiguration(join(workspaceRoot, 'apps/app/tsconfig.json'));
		const { diagnostics } = performCompilation({
			rootNames: [example(component, 'after'), example(component, 'before')],
			options: { ...options, noEmit: true, composite: false, strictTemplates: true },
		});
		expect(diagnostics.map(({ messageText }) => messageText)).toEqual([]);
	});

	it.each([
		['trigger-data', `[hlm${name}TriggerData]="data"`],
		['trigger-side', 'side="right"'],
		['trigger-align', '[align]="align()"'],
		['root-opened', component !== 'context-menu' ? '(hlmDropdownMenuOpened)="a()"' : '(hlmContextMenuOpened)="a()"'],
		['root-closed', component !== 'context-menu' ? '(hlmDropdownMenuClosed)="a()"' : '(hlmContextMenuClosed)="a()"'],
	])('reports %s on the trigger', (row, trigger) => {
		expect(rowsFound(menu('', trigger)).sort()).toEqual([row, 'trigger-template'].sort());
	});

	it.each([
		['part-content', '<div hlmDropdownMenu></div>'],
		['part-sub-content', '<hlm-dropdown-menu-sub />'],
		['part-item', '<button hlmDropdownMenuItem></button>'],
		['part-checkbox', '<button hlmDropdownMenuCheckbox></button>'],
		['part-checkbox-indicator', '<hlm-dropdown-menu-checkbox-indicator />'],
		['part-radio', '<button hlmDropdownMenuRadio></button>'],
		['part-radio-indicator', '<hlm-dropdown-menu-radio-indicator />'],
		['part-sub-indicator', '<hlm-dropdown-menu-item-sub-indicator />'],
		['part-group', '<hlm-dropdown-menu-group />'],
		['part-label', '<hlm-dropdown-menu-label />'],
		['part-separator', '<hlm-dropdown-menu-separator />'],
		['part-shortcut', '<hlm-dropdown-menu-shortcut />'],
	])('reports %s in the template of the menu if its name changes, and not in another template', (row, content) => {
		expect(rowsIn(content)).toEqual(changed([row]));
		expect(rowsFound(`<ng-template #other>${content}</ng-template>`)).toEqual([]);
	});

	it('follows a submenu trigger to the template of the submenu', () => {
		const text = `${menu('<button hlmDropdownMenuItem [hlmDropdownMenuSubTrigger]="more" side="left"></button>')}
			<ng-template #more><hlm-dropdown-menu-sub class="data-[state=open]:a" /></ng-template>`;
		const rows = [
			'trigger-template',
			'part-item',
			'part-sub-trigger',
			'submenu-position',
			'part-sub-content',
			'attr-data-state',
		];
		expect(rowsFound(text).sort()).toEqual(changed(rows).sort());
	});

	it('reports the offset of the content and the state in its classes', () => {
		const content = '<hlm-dropdown-menu sideOffset="2" class="data-[state=closed]:a" />';
		expect(rowsIn(content).sort()).toEqual(['attr-data-state', 'content-side-offset', 'part-content']);
	});

	it('reports a part one time for each template, with the number of uses', () => {
		const findings = findMenuMigrations(component, menu('<a hlmDropdownMenuRadio></a>'.repeat(3)));
		expect(findings.filter(({ row }) => row === 'part-radio').map(({ found }) => found)).toEqual([
			'hlmDropdownMenuRadio (3 times)',
		]);
	});

	it('reports data-slot rules only in a file that uses the menu', () => {
		const css = `const css = '[data-slot="dropdown-menu"] {}';`;
		expect(rowsFound(css)).toEqual([]);
		expect(rowsFound(`<button hlm${name}Trigger></button>${css}`)).toEqual(['attr-data-slot']);
	});

	it('reports the data-slot of an item only where it changes', () => {
		const css = `<button hlm${name}Trigger></button>[data-slot=dropdown-menu-item]`;
		expect(rowsFound(css)).toEqual(component === 'dropdown-menu' ? [] : ['attr-data-slot']);
	});

	it.each([
		['item-triggered', '<a hlmDropdownMenuItem (triggered)="a()"></a>', 'part-item'],
		['item-triggered', '<a hlmDropdownMenuRadio (triggered)="a()"></a>', 'part-radio'],
		['check-checked', '<a hlmDropdownMenuCheckbox [checked]="a()"></a>', 'part-checkbox'],
		['check-keep-open', '<a hlmDropdownMenuCheckbox [keepOpen]="false"></a>', 'part-checkbox'],
		[
			'sub-trigger-data',
			'<a [hlmDropdownMenuSubTrigger]="s" [hlmDropdownMenuTriggerData]="d"></a>',
			'part-sub-trigger',
		],
		['sub-opened', '<a [hlmDropdownMenuSubTrigger]="s" (hlmDropdownMenuSubOpened)="a()"></a>', 'part-sub-trigger'],
		['sub-closed', '<a [hlmDropdownMenuSubTrigger]="s" (hlmDropdownMenuSubClosed)="a()"></a>', 'part-sub-trigger'],
	])('reports %s on its part', (row, content, part) => {
		expect(rowsIn(content).sort()).toEqual([row, ...changed([part])].sort());
	});

	it('reports a menu in a form', () => {
		expect(rowsFound(`<form>${menu('')}</form>`).sort()).toEqual(['form-isolation', 'trigger-template']);
	});

	it('reports the config function that is gone', () => {
		expect(rowsFound(`const c = injectHlm${name}Config();`)).toEqual(['sym-inject-config']);
	});

	it('reports the config type where the file reads a key that can be undefined now', () => {
		const declared = `const c: Hlm${name}Config = { align: 'end' };`;
		expect(rowsFound(declared)).toEqual([]);
		expect(rowsFound(`${declared}\nuse(c.align);`)).toEqual(['sym-config-type']);
		expect(rowsFound(`${declared}\nuse(c.align ?? 'start');`)).toEqual([]);
	});

	it('names the file, the line and the step', async () => {
		tree.write(FILE, `\n${menu('')}`);
		const report = await run();
		expect(report.issues?.map((issue) => issue.details)).toEqual([
			expect.stringMatching(
				/example\.component\.ts:2 \[hlm\w+Trigger\].*\[trigger-template\]\.\n(?:.*\n)*.*<ng-container hlm\w+>/,
			),
		]);
	});
});

it('reports a dropdown menu only as a dropdown menu', () => {
	const text =
		'<button [hlmDropdownMenuTrigger]="m" side="top" (hlmDropdownMenuOpened)="a()"></button><ng-template #m><hlm-dropdown-menu /></ng-template>';
	const reported = MENUS.filter(({ component }) => findMenuMigrations(component, text).length > 0);
	expect(reported.map(({ component }) => component)).toEqual(['dropdown-menu']);
});

it('does not report the parts of a context menu or a menubar as a dropdown menu', () => {
	const text = '<a [hlmContextMenuTrigger]="m"></a><ng-template #m><hlm-dropdown-menu /></ng-template>';
	expect(findMenuMigrations('dropdown-menu', text)).toEqual([]);
});

it.each([
	['sym-checkbox', 'HlmDropdownMenuCheckbox'],
	['sym-checkbox-indicator', 'HlmDropdownMenuCheckboxIndicator'],
	['sym-radio', 'HlmDropdownMenuRadio'],
	['sym-radio-indicator', 'HlmDropdownMenuRadioIndicator'],
	['sym-sub-indicator', 'HlmDropdownMenuItemSubIndicator'],
	['sym-internal', 'HlmDropdownMenuFocusOnHover'],
])('reports %s one time, in the dropdown menu map', (row, name) => {
	const text = `import { ${name}, HlmDropdownMenuItem } from '@spartan-ng/helm/dropdown-menu';`;
	const rows = MENUS.flatMap(({ component }) => findMenuMigrations(component, text).map((finding) => finding.row));
	expect(rows).toEqual([row]);
});

it('looks for no row that all three maps lack', () => {
	const known = new Set(MENUS.flatMap(({ map }) => map.rows.map((row) => row.id)));
	expect(MENU_ROWS_COVERED.filter((row) => !known.has(row))).toEqual([]);
});
