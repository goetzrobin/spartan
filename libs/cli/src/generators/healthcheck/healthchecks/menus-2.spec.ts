import { type Tree, updateJson, workspaceRoot } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { HealthcheckStatus } from '../healthchecks';
import contextMenuMap from '../migrations/context-menu-1x.json';
import menubarMap from '../migrations/menubar-1x.json';
import { runHealthcheck } from '../utils/runner';
import { findMenuMigrations, MENU_ROWS_COVERED, menus2Healthcheck } from './menus-2';

const FILE = 'libs/my-lib/src/example.component.ts';
const MENUS = [
	{ component: 'context-menu', name: 'ContextMenu', map: contextMenuMap },
	{ component: 'menubar', name: 'Menubar', map: menubarMap },
] as const;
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
	const rowsIn = (content: string) => rowsFound(menu(content)).filter((row) => row !== 'trigger-template');

	beforeEach(() => {
		tree = createTreeWithEmptyWorkspace();
		setBrainVersion('^2.0.0');
	});

	it('looks for every row of the map that is not "nothing", and for no row the map lacks', () => {
		const toMigrate = map.rows.filter((row) => row.by !== 'nothing' && row.by !== 'notice').map((row) => row.id);
		expect([...MENU_ROWS_COVERED].sort()).toEqual(toMigrate.sort());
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
		['root-opened', component === 'menubar' ? '(hlmDropdownMenuOpened)="a()"' : '(hlmContextMenuOpened)="a()"'],
		['root-closed', component === 'menubar' ? '(hlmDropdownMenuClosed)="a()"' : '(hlmContextMenuClosed)="a()"'],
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
	])('reports %s in the template of the menu, and not in another template', (row, content) => {
		expect(rowsIn(content)).toEqual([row]);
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
		expect(rowsFound(text).sort()).toEqual(rows.sort());
	});

	it('reports the offset of the content and the state in its classes', () => {
		const content = '<hlm-dropdown-menu sideOffset="2" class="data-[state=closed]:a" />';
		expect(rowsIn(content).sort()).toEqual(['attr-data-state', 'content-side-offset', 'part-content']);
	});

	it('reports a part one time for each template, with the number of uses', () => {
		const findings = findMenuMigrations(component, menu('<a hlmDropdownMenuItem></a>'.repeat(3)));
		expect(findings.filter(({ row }) => row === 'part-item').map(({ found }) => found)).toEqual([
			'hlmDropdownMenuItem (3 times)',
		]);
	});

	it('reports data-slot rules only in a file that uses the menu', () => {
		const css = `const css = '[data-slot="dropdown-menu-item"] {}';`;
		expect(rowsFound(css)).toEqual([]);
		expect(rowsFound(`<button hlm${name}Trigger></button>${css}`)).toEqual(['attr-data-slot']);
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
			expect.stringMatching(/example\.component\.ts:2 \[hlm\w+Trigger\].*<ng-container hlm\w+>.*\[trigger-template\]/),
		]);
	});
});

it('leaves the trigger and the parts of a dropdown menu alone', () => {
	const text =
		'<button [hlmDropdownMenuTrigger]="m" side="top" (hlmDropdownMenuOpened)="a()"></button><ng-template #m><hlm-dropdown-menu /></ng-template>';
	for (const { component } of MENUS) expect(findMenuMigrations(component, text)).toEqual([]);
});
