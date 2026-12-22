import { type Tree, workspaceRoot, writeJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { MENU_PARTS } from '../utils/menu-rewrite';
import { applyEdits } from '../utils/overlay-migration';
import { runHealthcheck } from '../utils/runner';
import { fixable } from './fixable.test';
import { findMenuMigrations, menus2Healthcheck, rewritableMenus } from './menus-2';

const ALIAS = '@spartan-ng/helm';
const CODE = "@Component({ imports: [HlmDropdownMenuImports], templateUrl: './page.html' })\nexport class Page {}\n";
const ITEM = '<button hlmDropdownMenuItem (click)="go()">A</button>';
const LIST = `<hlm-dropdown-menu>${ITEM}</hlm-dropdown-menu>`;
const CONTENT = `<hlm-dropdown-menu-content *hlmDropdownMenuPortal>${ITEM}</hlm-dropdown-menu-content>`;
const OPENS = '[hlmDropdownMenuTrigger]="menu"';
const menu = (trigger: string, list = LIST) => `<button ${trigger}>M</button><ng-template #menu>${list}</ng-template>`;
const PLAIN = menu(OPENS);
const LABEL = '<hlm-dropdown-menu-label>L</hlm-dropdown-menu-label>';
const listOf = (content: string) => menu(OPENS, `<hlm-dropdown-menu>${content}</hlm-dropdown-menu>`);
const inGroup = (content: string) => `<hlm-dropdown-menu-group>${content}</hlm-dropdown-menu-group>`;
const contentOf = (content: string) =>
	`<ng-container hlmDropdownMenu><button hlmDropdownMenuTrigger>M</button><hlm-dropdown-menu-content *hlmDropdownMenuPortal>${content}</hlm-dropdown-menu-content></ng-container>`;

const REWRITTEN: [string, string, string][] = [
	[
		'a button and its template',
		PLAIN,
		`<ng-container hlmDropdownMenu><button hlmDropdownMenuTrigger>M</button>${CONTENT}</ng-container>`,
	],
	[
		'the template before the button',
		`<ng-template #menu>${LIST}</ng-template> <button ${OPENS}>M</button>`,
		`<ng-container hlmDropdownMenu>${CONTENT} <button hlmDropdownMenuTrigger>M</button></ng-container>`,
	],
	[
		'the inputs that go to the root',
		menu(
			`hlmBtn ${OPENS} side="right" [align]="align()" class="a" (click)="go()"`,
			`<hlm-dropdown-menu sideOffset="2" class="w-50">${ITEM}</hlm-dropdown-menu>`,
		),
		`<ng-container hlmDropdownMenu side="right" [align]="align()" sideOffset="8"><button hlmBtn hlmDropdownMenuTrigger class="a" (click)="go()">M</button><hlm-dropdown-menu-content *hlmDropdownMenuPortal class="w-50">${ITEM}</hlm-dropdown-menu-content></ng-container>`,
	],
	[
		'the list as an attribute, and the output of an item',
		menu(OPENS, '<div hlmDropdownMenu class="a"><button hlmDropdownMenuItem (triggered)="go()">A</button></div>'),
		'<ng-container hlmDropdownMenu><button hlmDropdownMenuTrigger>M</button><div hlmDropdownMenuContent *hlmDropdownMenuPortal class="a"><button hlmDropdownMenuItem (activateDetails)="go()">A</button></div></ng-container>',
	],
	[
		'an item that is an element, and a label in a group',
		menu(
			OPENS,
			'<hlm-dropdown-menu><hlm-dropdown-menu-group><hlm-dropdown-menu-label>L</hlm-dropdown-menu-label><hlm-dropdown-menu-item (triggered)="go()">A</hlm-dropdown-menu-item></hlm-dropdown-menu-group></hlm-dropdown-menu>',
		),
		'<ng-container hlmDropdownMenu><button hlmDropdownMenuTrigger>M</button><hlm-dropdown-menu-content *hlmDropdownMenuPortal><hlm-dropdown-menu-group><hlm-dropdown-menu-label>L</hlm-dropdown-menu-label><hlm-dropdown-menu-item (activateDetails)="go()">A</hlm-dropdown-menu-item></hlm-dropdown-menu-group></hlm-dropdown-menu-content></ng-container>',
	],
	[
		'a label with its items, to the end of the list',
		listOf(`${ITEM} ${LABEL}${ITEM}@if (on) {${ITEM}} `),
		contentOf(`${ITEM} ${inGroup(`${LABEL}${ITEM}@if (on) {${ITEM}}`)} `),
	],
	[
		'a label with its items, up to a separator, a group or another label',
		listOf(
			`<b hlmDropdownMenuLabel>L</b> ${ITEM} <hlm-dropdown-menu-separator />${LABEL}${ITEM}${LABEL}@for (x of list; track x) {${ITEM}}${inGroup(ITEM)}`,
		),
		contentOf(
			`${inGroup(`<b hlmDropdownMenuLabel>L</b> ${ITEM}`)} <hlm-dropdown-menu-separator />${inGroup(`${LABEL}${ITEM}`)}${inGroup(`${LABEL}@for (x of list; track x) {${ITEM}}`)}${inGroup(ITEM)}`,
		),
	],
	[
		'a label behind a group',
		listOf(`<i hlmDropdownMenuGroup></i>${LABEL}${ITEM}`),
		contentOf(`<i hlmDropdownMenuGroup></i>${inGroup(`${LABEL}${ITEM}`)}`),
	],
	[
		'a template in single quotes',
		menu("[hlmDropdownMenuTrigger]='menu'", LIST.replace('menu>', "menu sideOffset='2'>")),
		`<ng-container hlmDropdownMenu sideOffset='8'><button hlmDropdownMenuTrigger>M</button>${CONTENT}</ng-container>`,
	],
	[
		'a tooltip on the button, which stays a finding of its own',
		menu(`hlmBtn ${OPENS} hlmTooltip="Save" position="left"`),
		`<ng-container hlmDropdownMenu><button hlmBtn hlmDropdownMenuTrigger hlmTooltip="Save" position="left">M</button>${CONTENT}</ng-container>`,
	],
	[
		'an *ngIf on the button',
		menu(`*ngIf="on" ${OPENS}`),
		`<ng-container hlmDropdownMenu *ngIf="on"><button hlmDropdownMenuTrigger>M</button>${CONTENT}</ng-container>`,
	],
	[
		'blocks around and inside, with their variables, line by line',
		[
			'@for (x of list; track x) {',
			`	<button ${OPENS}>M</button>`,
			'	<!-- the menu',
			'	of the row --> <ng-template #menu>',
			'		<hlm-dropdown-menu>',
			'			@if (x) {',
			'				<button hlmDropdownMenuItem>{{ x }}</button>',
			'			}',
			'		</hlm-dropdown-menu> <!-- the end',
			'	of it --></ng-template>',
			'}',
		].join('\n'),
		[
			'@for (x of list; track x) {',
			'	<ng-container hlmDropdownMenu><button hlmDropdownMenuTrigger>M</button>',
			'	<!-- the menu',
			'	of the row --> ',
			'		<hlm-dropdown-menu-content *hlmDropdownMenuPortal>',
			'			@if (x) {',
			'				<button hlmDropdownMenuItem>{{ x }}</button>',
			'			}',
			'		</hlm-dropdown-menu-content> <!-- the end',
			'	of it --></ng-container>',
			'}',
		].join('\n'),
	],
	[
		'the word of the reference in text and in a class',
		menu(`${OPENS} class="menu" aria-label="menu"`).replace('>M<', '>menu<'),
		`<ng-container hlmDropdownMenu><button hlmDropdownMenuTrigger class="menu" aria-label="menu">menu</button>${CONTENT}</ng-container>`,
	],
];

const rewrite = (text: string, code = CODE) =>
	applyEdits(text, findMenuMigrations('dropdown-menu', text, rewritableMenus(text, 'page.html', code)));

describe('Menus 2.0, what the fix writes', () => {
	it.each(REWRITTEN)('rewrites %s', (_, before, after) => {
		expect(rewrite(before)).toBe(after);
		expect(rewrite(after)).toBe(after);
	});

	it('leaves no finding of a menu it rewrites, and offers the one it has as a fix', () => {
		const text = menu(
			`${OPENS} side="right"`,
			'<hlm-dropdown-menu sideOffset="1"><button hlmDropdownMenuItem (triggered)="go()">A</button></hlm-dropdown-menu>',
		);
		const findings = findMenuMigrations('dropdown-menu', text, rewritableMenus(text, 'page.html', CODE));

		expect(findings.map(({ row, edits }) => [row, edits !== undefined])).toEqual([['trigger-template', true]]);
		expect(findMenuMigrations('dropdown-menu', rewrite(text))).toEqual([]);
	});

	it.each([
		['two buttons with one template', `<button ${OPENS}>N</button>${PLAIN}`],
		['a template that something else shows', `${PLAIN}<ng-container *ngTemplateOutlet="menu" />`],
		['a template that a block reads', `${PLAIN}@if (menu) {}`],
		['a template that a block passes on in an object', `${PLAIN}@if (f({ a: menu })) {}`],
		['a template that a list takes in', `${PLAIN}<my-list [of]="[...menu]" />`],
		['a template that a message reads', `${PLAIN}{menu, plural, other {x}}`],
		['a template that a block in a block reads', `${PLAIN}@if (a) { x } @else { @if (f(1, menu)) { y } }`],
		['a template that a variable in a block reads', `${PLAIN}@if (a) { x } @else { @let q = f(1, menu); }`],
		['a template that the text reads', `${PLAIN}{{ menu }}`],
		['a template that a variable reads', `${PLAIN}@let other = menu;`],
		['two templates of one name', `${PLAIN}<ng-template #menu>${LIST}</ng-template>`],
		['a template in another place', `<li><button ${OPENS}>M</button></li><ng-template #menu>${LIST}</ng-template>`],
		['a template in another block', `@if (on) {<button ${OPENS}>M</button>}<ng-template #menu>${LIST}</ng-template>`],
		['something between the two', PLAIN.replace('<ng-template', 'x<ng-template')],
		['data for the template', menu(`${OPENS} [hlmDropdownMenuTriggerData]="data"`)],
		['a variable of the template', PLAIN.replace('#menu', '#menu let-x')],
		['an output of the trigger', menu(`${OPENS} (hlmDropdownMenuOpened)="go()"`)],
		['another directive on the button', menu(`${OPENS} hlmSidebarMenuButton`)],
		['a brain directive on the button', menu(`${OPENS} brnPopoverTrigger`)],
		['a reference to the trigger', menu(`${OPENS} #t="hlmDropdownMenuTrigger"`)],
		['an input that the trigger of 2.0 has', menu(`${OPENS} delay="4"`)],
		['an attribute that the trigger of 2.0 writes', menu(`${OPENS} [attr.aria-expanded]="on"`)],
		['a loop on the button', menu(`*ngFor="let x of list" ${OPENS}`)],
		['an *ngIf with a variable', menu(`*ngIf="on as x" ${OPENS}`)],
		['a link', `<a ${OPENS}>M</a><ng-template #menu>${LIST}</ng-template>`],
		['a template from a call', PLAIN.replace('"menu"', '"menuOf(x)"')],
		[
			'a submenu',
			menu(OPENS, LIST.replace('hlmDropdownMenuItem', 'hlmDropdownMenuItem [hlmDropdownMenuSubTrigger]="sub"')),
		],
		['a checkbox item', menu(OPENS, LIST.replace('hlmDropdownMenuItem', 'hlmDropdownMenuCheckbox'))],
		['a radio item', menu(OPENS, LIST.replace('hlmDropdownMenuItem', 'hlmDropdownMenuRadio'))],
		['an indicator', menu(OPENS, LIST.replace('A<', '<hlm-dropdown-menu-item-sub-indicator />A<'))],
		['another menu in the list', menu(OPENS, LIST.replace('hlmDropdownMenuItem', '[hlmDropdownMenuTrigger]="other"'))],
		['the details of an item', menu(OPENS, LIST.replace('(click)="go()"', '(triggered)="go($event)"'))],
		['two lists', menu(OPENS, `${LIST}${LIST}`)],
		['something beside the list', menu(OPENS, `@let x = 1;${LIST}`)],
		['a list of the user', menu(OPENS, '<my-list />')],
		['a bound offset', menu(OPENS, LIST.replace('menu>', 'menu [sideOffset]="gap()">'))],
		['a tooltip on the list', menu(OPENS, LIST.replace('menu>', 'menu hlmTooltip="a">'))],
		['a reference on the list', menu(OPENS, LIST.replace('menu>', 'menu #list>'))],
		['a condition on the list', menu(OPENS, LIST.replace('menu>', 'menu *ngIf="on">'))],
		['a state class on the list', menu(OPENS, LIST.replace('menu>', 'menu class="data-[state=open]:a">'))],
		['a tag nobody can read', menu(OPENS, LIST.replace('A<', '<b title="a"class="b"></b>A<'))],
		['a field of a form', menu(OPENS, LIST.replace('A<', '<input formControlName="a" />A<'))],
		['a label with nothing behind it', listOf(`${ITEM}${LABEL}`)],
		['a label before a separator', listOf(`${LABEL}<hlm-dropdown-menu-separator />${ITEM}`)],
		['a label before a group', listOf(`${LABEL}<hlm-dropdown-menu-group>${ITEM}</hlm-dropdown-menu-group>`)],
		['a label in a block', listOf(`@if (on) {${LABEL}${ITEM}}`)],
		[
			'a label whose separator is in a block',
			listOf(`${LABEL}${ITEM}@if (on) {<hlm-dropdown-menu-separator />}${ITEM}`),
		],
		[
			'a label whose separator has a condition',
			listOf(`${LABEL}${ITEM}<hlm-dropdown-menu-separator *ngIf="on" />${ITEM}`),
		],
		[
			'a label whose next group has a condition',
			listOf(`${LABEL}${ITEM}<i hlmDropdownMenuGroup *ngIf="on"></i>${ITEM}`),
		],
		['a label before another kind of separator', listOf(`${LABEL}${ITEM}<hr />${ITEM}`)],
		[
			'a label before a separator in blocks, with a text of braces',
			listOf(`${LABEL}${ITEM}@if (on) {@if (on) {{{ '}}' }}<hlm-dropdown-menu-separator />}}`),
		],
		[
			'a label before a separator in a block, with an escaped quote',
			listOf(`${LABEL}${ITEM}{{ '\\'' }}@if (on) {it's {{ on }}<hlm-dropdown-menu-separator />${ITEM}}`),
		],
		['a label in an element', listOf(`<div>${LABEL}${ITEM}</div>`)],
		['a label with a condition', listOf(`<b hlmDropdownMenuLabel *ngIf="on">L</b>${ITEM}`)],
		['a label beside a brace that is no block', listOf(`${LABEL}{n, plural, other {x}}${ITEM}`)],
		['two labels, of which one has no items', listOf(`${LABEL}${LABEL}${ITEM}`)],
		[
			'the details of an item that is an element',
			menu(OPENS, '<hlm-dropdown-menu><hlm-dropdown-menu-item (triggered)="go($event)" /></hlm-dropdown-menu>'),
		],
		['an item of the CDK', menu(OPENS, LIST.replace('hlmDropdownMenuItem', 'cdkMenuItem'))],
		['a trigger without quotes', PLAIN.replace('"menu"', 'menu')],
		['a parent that selects its children', `<my-bar>${PLAIN}</my-bar>`],
		['a translated parent', `<p i18n>${PLAIN}</p>`],
	])('leaves %s to a person', (_, text) => {
		expect(rewritableMenus(text, 'page.html', CODE)).toEqual([]);
		expect(rewrite(text)).toBe(text);
	});

	it('rewrites an item with a CDK directive that is no part of a menu', () => {
		expect(rewrite(PLAIN.replace('hlmDropdownMenuItem', 'hlmDropdownMenuItem cdkCopyToClipboard="a"'))).toContain(
			'<button hlmDropdownMenuItem cdkCopyToClipboard="a"',
		);
		expect(rewrite(PLAIN.replace('hlmDropdownMenuItem', 'hlmDropdownMenuItem cdkCopyToClipboard="a"'))).toContain(
			'*hlmDropdownMenuPortal',
		);
	});

	it('rewrites a menu in a block that has commas in it', () => {
		const text = `@if (a) { x } @else { ${PLAIN.replace('>A<', '>Save, close<')} }`;

		expect(rewrite(text)).toContain('*hlmDropdownMenuPortal');
	});

	it('rewrites a menu in a form that has no field of it', () => {
		expect(rewrite(`<form>${PLAIN}</form>`)).toBe(`<form>${REWRITTEN[0][2]}</form>`);
	});

	it.each([
		['does not import the helm list', CODE.replace('HlmDropdownMenuImports', 'HlmDropdownMenuTrigger')],
		['reads the template', CODE.replace('{}', "{ menu = viewChild('menu'); }")],
		['reads the trigger', CODE.replace('{}', '{ trigger = viewChild(HlmDropdownMenuTrigger); }')],
		['reads the trigger of the CDK', CODE.replace('{}', '{ trigger = viewChild(CdkMenuTrigger); }')],
		['has another template', CODE.replace('page.html', 'other.html')],
	])('leaves the menu alone when its component %s', (_, code) => {
		expect(rewrite(PLAIN, code)).toBe(PLAIN);
	});

	it('goes by the component of an inline template, and reads each one alone', () => {
		const component = (imports: string) =>
			`@Component({ imports: [${imports}], template: \`${PLAIN}\` })\nexport class A {}\n`;
		const text = `${component('HlmDropdownMenuImports')}${component('Other')}`;

		expect(applyEdits(text, findMenuMigrations('dropdown-menu', text, rewritableMenus(text, 'page.ts', text)))).toBe(
			text.replace(PLAIN, REWRITTEN[0][2]),
		);
	});

	it.each([
		['puts a value into', `\`${PLAIN.replace('A<', '${ITEMS}<')}\``],
		['joins', `'${PLAIN.replace('<ng-template', "' +\n'<ng-template")}'`],
	])('leaves the menu alone when the file %s the template', (_, template) => {
		const text = `@Component({ imports: [HlmDropdownMenuImports], template: ${template} })\nexport class A {}\n`;

		expect(rewritableMenus(text, 'page.ts', text)).toEqual([]);
	});

	describe('in a workspace', () => {
		let tree: Tree;
		const withHelm = (list: string) => {
			writeJson(tree, 'tsconfig.base.json', {
				compilerOptions: { paths: { [`${ALIAS}/dropdown-menu`]: ['./libs/ui/dropdown-menu/src/index.ts'] } },
			});
			tree.write('libs/ui/dropdown-menu/src/index.ts', `export const HlmDropdownMenuImports = [${list}] as const;\n`);
		};
		const run = () => runHealthcheck(tree, menus2Healthcheck, ALIAS);
		const fix = () => fixable(menus2Healthcheck).fix(tree, { importAlias: ALIAS });

		beforeEach(() => {
			tree = createTreeWithEmptyWorkspace();
			writeJson(tree, 'package.json', { dependencies: { '@spartan-ng/brain': '^2.0.0' } });
			tree.write('app/page.ts', CODE);
			tree.write('app/page.html', PLAIN);
		});

		it('fixes the menu, says so, and settles', async () => {
			withHelm(MENU_PARTS.join(', '));

			const report = await run();
			await fix();

			expect(report.fixable).toBe(true);
			expect(report.issues?.map(({ details }) => details?.split('\n')[0])).toEqual([
				expect.stringContaining('accept the fix that `nx g @spartan-ng/cli:healthcheck` offers [trigger-template].'),
			]);
			expect(tree.read('app/page.html', 'utf-8')).toBe(REWRITTEN[0][2]);
			expect((await run()).issues).toBeUndefined();
		});

		it.each([
			['has the 1.x list of the user', () => withHelm('HlmDropdownMenu, HlmDropdownMenuItem, HlmDropdownMenuTrigger')],
			['has no helm menu', () => undefined],
			[
				'is on brain 1.x',
				() => {
					withHelm(MENU_PARTS.join(', '));
					writeJson(tree, 'package.json', { dependencies: { '@spartan-ng/brain': '^1.11.3' } });
				},
			],
		])('changes nothing in a workspace that %s', async (_, prepare) => {
			prepare();

			expect((await run()).fixable ?? false).toBe(false);
			await fix();

			expect(tree.read('app/page.html', 'utf-8')).toBe(PLAIN);
		});
	});

	it('writes menus that compile with strict templates against the helm of 2.0', async () => {
		const { performCompilation, readConfiguration } = await import('@angular/compiler-cli');
		mkdirSync(join(workspaceRoot, 'tmp'), { recursive: true });
		const dir = mkdtempSync(join(workspaceRoot, 'tmp', 'menu-'));
		// each program takes some seconds: one for all that is clean, and one file of its own for what must fail
		const component = (name: string, template: string) => {
			const file = join(dir, `${name}.ts`);
			writeFileSync(
				file,
				[
					"import { NgIf } from '@angular/common';",
					"import { Component } from '@angular/core';",
					"import { HlmButton } from '@spartan-ng/helm/button-next';",
					"import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu-next';",
					`@Component({ selector: 'app-${name}', imports: [NgIf, HlmButton, HlmDropdownMenuImports], template: \`${template}\` })`,
					"export class Page { protected on = true; protected list = ['a']; protected go(): void {} protected align(): 'end' { return 'end'; } }",
				].join('\n'),
			);
			return file;
		};
		try {
			const files = [
				component('clean', REWRITTEN.map(([, , after]) => after).join('\n')),
				component(
					'old',
					REWRITTEN.map(([, before]) => before.replaceAll('menu"', 'on"').replaceAll('#menu', '')).join('\n'),
				),
			];
			const { options } = readConfiguration(join(workspaceRoot, 'apps/app/tsconfig.json'));
			const { diagnostics } = performCompilation({
				rootNames: files,
				options: { ...options, noEmit: true, composite: false, strictTemplates: true },
			});
			const messagesOf = (file: string) =>
				diagnostics
					.filter((diagnostic) => diagnostic.file?.fileName === file)
					.map(({ messageText }) => (typeof messageText === 'string' ? messageText : messageText.messageText));

			expect(diagnostics.filter(({ file }) => file === undefined)).toEqual([]);
			expect(messagesOf(files[0])).toEqual([]);
			expect(messagesOf(files[1])).toContainEqual(expect.stringContaining("Can't bind to 'hlmDropdownMenuTrigger'"));
		} finally {
			rmSync(dir, { recursive: true, force: true });
		}
	}, 60_000);
});
