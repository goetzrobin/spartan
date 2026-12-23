import { type Tree, workspaceRoot, writeJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { applyEdits } from '../utils/overlay-migration';
import { runHealthcheck } from '../utils/runner';
import { fixable } from './fixable.test';
import { findTooltipMigrations, tooltip2Healthcheck } from './tooltip-2';

const COMPONENT = "@Component({ imports: [HlmTooltipImports], templateUrl: './page.html' })\nexport class Page {}\n";
const CODE = `import { HlmTooltipImports } from '@spartan-ng/helm/tooltip';\n${COMPONENT}`;
const fixed = (template: string, code: string | null = CODE) =>
	applyEdits(template, findTooltipMigrations(template, 'page.html', code));
const wrapped = (element: string, text = 'Save', root = '') =>
	`<ng-container hlmTooltip${root}>${element}<hlm-tooltip-content *hlmTooltipPortal>${text}<hlm-tooltip-arrow /></hlm-tooltip-content></ng-container>`;

/** The 1.x templates the fix rewrites, with what they become. */
const REWRITTEN: [string, string, string][] = [
	['a text', '<button hlmTooltip="Save">x</button>', wrapped('<button hlmTooltipTrigger delay="0">x</button>')],
	[
		'every input that has a place in 2.0',
		'<b hlmTooltip="Save" position="right" [showDelay]="1" hideDelay="2" sideOffset="4" [tooltipDisabled]="off">x</b>',
		wrapped(
			'<b hlmTooltipTrigger [delay]="1" closeDelay="2">x</b>',
			'Save',
			' side="right" sideOffset="4" [disabled]="off"',
		),
	],
	[
		'an element with other directives and children of the same name',
		'<div class="a" hlmTooltip="Save" (click)="go()"><div>x</div></div>',
		wrapped('<div class="a" hlmTooltipTrigger delay="0" (click)="go()"><div>x</div></div>'),
	],
	[
		'a button that is disabled',
		'<button hlmBtn hlmTooltip="Save" [disabled]="off">x</button>',
		wrapped('<button hlmBtn hlmTooltipTrigger delay="0" [disabled]="off">x</button>'),
	],
	['a void element', '<input hlmTooltip="Save">', wrapped('<input hlmTooltipTrigger delay="0">')],
	[
		'a self-closing element',
		'<ng-icon hlm hlmTooltip="Save" />',
		wrapped('<ng-icon hlm hlmTooltipTrigger delay="0" />'),
	],
	[
		'a structural directive, which goes to the root',
		'<b *ngIf="on" hlmTooltip="Save">x</b>',
		wrapped('<b hlmTooltipTrigger delay="0">x</b>', 'Save', ' *ngIf="on"'),
	],
	['an entity', '<b hlmTooltip="A &amp; B">x</b>', wrapped('<b hlmTooltipTrigger delay="0">x</b>', 'A &amp; B')],
	[
		'two elements side by side',
		'<b hlmTooltip="Save">x</b><b hlmTooltip="Go">y</b>',
		wrapped('<b hlmTooltipTrigger delay="0">x</b>') + wrapped('<b hlmTooltipTrigger delay="0">y</b>', 'Go'),
	],
	[
		'a reference with the name of an input',
		'<b #position hlmTooltip="Save">x</b>',
		wrapped('<b #position hlmTooltipTrigger delay="0">x</b>'),
	],
	[
		'an element in a helm component',
		'<hlm-card><b hlmTooltip="Save">x</b></hlm-card>',
		`<hlm-card>${wrapped('<b hlmTooltipTrigger delay="0">x</b>')}</hlm-card>`,
	],
	[
		'a text with an expression in it',
		'<b hlmTooltip="Bold &#10; {{ name + \'!\' }}">x</b>',
		wrapped('<b hlmTooltipTrigger delay="0">x</b>', "Bold &#10; {{ name + '!' }}"),
	],
	['a bound text', `<b [hlmTooltip]="'Next page'">x</b>`, wrapped('<b hlmTooltipTrigger delay="0">x</b>', 'Next page')],
	[
		'a bound text that content would read in another way',
		`<b [hlmTooltip]="'A\\nB'">x</b>`,
		wrapped('<b hlmTooltipTrigger delay="0">x</b>', "{{ 'A\\nB' }}"),
	],
	[
		'a condition between two texts',
		`<b [hlmTooltip]="on ? 'On' : off ? 'Off' : 'Mode ' + name">x</b>`,
		wrapped('<b hlmTooltipTrigger delay="0">x</b>', "{{ on ? 'On' : off ? 'Off' : 'Mode ' + name }}"),
	],
	[
		'the result of a pipe, which can be nothing',
		`<b *ngIf="on" [hlmTooltip]="day?.at | date: 'medium'">x</b>`,
		wrapped(
			'<b hlmTooltipTrigger delay="0">x</b>',
			"{{ day?.at | date: 'medium' }}",
			` *ngIf="on" [disabled]="!(day?.at | date: 'medium')"`,
		),
	],
];

/** What stays a finding, because nothing in the template says that a rewrite keeps it working. */
const LEFT: [string, string][] = [
	['a value, which can be a template', '<b [hlmTooltip]="label">x</b>'],
	['a call', '<b [hlmTooltip]="label()">x</b>'],
	['a value with a text as its default', `<b [hlmTooltip]="label || 'Save'">x</b>`],
	['a condition with an empty text', `<b [hlmTooltip]="on ? 'Save' : ''">x</b>`],
	['a condition with a value', `<b [hlmTooltip]="on ? 'Save' : label">x</b>`],
	['a sum that can be empty', `<b [hlmTooltip]="'' + label">x</b>`],
	['a number', '<b [hlmTooltip]="1 + 2">x</b>'],
	['a pipe that can give anything', '<b [hlmTooltip]="label | async">x</b>'],
	['such a pipe behind a text', `<b [hlmTooltip]="'Save' | mine">x</b>`],
	['such a pipe behind a date', '<b [hlmTooltip]="day | date | mine">x</b>'],
	['the name of a pipe inside a text', `<b [hlmTooltip]="label || ' | date '">x</b>`],
	['a pipe that only begins like one', '<b [hlmTooltip]="day | dateRange">x</b>'],
	['a pipe beside an own condition', '<b [hlmTooltip]="day | date" [tooltipDisabled]="off">x</b>'],
	['a bound text with syntax', `<b [hlmTooltip]="'me@home'">x</b>`],
	['a bound text with an entity', '<b [hlmTooltip]="on ? &quot;On&quot; : &quot;Off&quot;">x</b>'],
	['a bound text with a comment', `<b [hlmTooltip]="'Save' // soon">x</b>`],
	['an empty bound text', `<b [hlmTooltip]="' '">x</b>`],
	['a text of expressions only', '<b hlmTooltip="{{ name }}, {{ name }}">x</b>'],
	['an entity beside an expression', '<b hlmTooltip="{{ name }}&nbsp;">x</b>'],
	['an expression with syntax in it', '<b hlmTooltip="Save {{ a < b }}">x</b>'],
	['an expression that does not end', '<b hlmTooltip="Save {{ name">x</b>'],
	['the trigger of a 2.0 menu', '<button hlmDropdownMenuTrigger hlmTooltip="Save">x</button>'],
	['the trigger of a 1.x menu', '<button [hlmDropdownMenuTrigger]="menu" hlmTooltip="Save">x</button>'],
	['a text that is syntax in content', '<b hlmTooltip="me@home">x</b>'],
	['a translated text', '<b i18n-hlmTooltip hlmTooltip="Save">x</b>'],
	['the brain tooltip, which has no styles of its own', '<b brnTooltip="Save">x</b>'],
	['a reference to the tooltip', '<b #tip="hlmTooltip" hlmTooltip="Save">x</b>'],
	['an output 2.0 has no name for', '<b hlmTooltip="Save" (show)="a()">x</b>'],
	['an element without its closing tag', '<b hlmTooltip="Save">x'],
	['a structural directive that needs its element', '<b *hlmDialogPortal hlmTooltip="Save">x</b>'],
	['a disabled that the trigger would take from the element', '<button hlmTooltip="Save" [disabled]="off">x</button>'],
	['the same on an input group button', '<button hlmInputGroupButton hlmTooltip="Save" [disabled]="off">x</button>'],
	['the same with an expression in the attribute', '<button hlmTooltip="Save" disabled="{{ off }}">x</button>'],
	['the same on a field', '<input [(ngModel)]="v" [disabled]="off" hlmTooltip="Save" />'],
	['an input the trigger has too', '<b hlmTooltip="Save" [payload]="p">x</b>'],
	['another popup trigger on the element', '<button hlmDialogTrigger hlmTooltip="Save">x</button>'],
	['a close button, which looks for its popup', '<button hlmDialogClose hlmTooltip="Save">x</button>'],
	['a popup part inside the element', '<li hlmTooltip="Save"><button hlmDialogTrigger>x</button></li>'],
	['a component inside the element', '<li hlmTooltip="Save"><app-menu /></li>'],
	['a component of the app', '<app-menu hlmTooltip="Save"></app-menu>'],
	['a parent that can select its children', '<mat-card><b hlmTooltip="Save">x</b></mat-card>'],
	['such a parent around a block', '<app-card><ng-container><b hlmTooltip="Save">x</b></ng-container></app-card>'],
	['a description of its own', '<input aria-describedby="hint" hlmTooltip="Save" />'],
	['a bound description', '<input [attr.aria-describedby]="hint" hlmTooltip="Save" />'],
	['a bound id attribute', '<input [attr.id]="id" hlmTooltip="Save" />'],
	['a text without quotes', '<b hlmTooltip=Save>x</b>'],
	['an element of an svg', '<svg><circle hlmTooltip="Save" /></svg>'],
	['an element of a translated message', '<p i18n="@@id">a <b hlmTooltip="Save">x</b></p>'],
	['a template that is shown as text', '<p ngNonBindable><b hlmTooltip="Save">x</b></p>'],
	['a reference named as the tooltip', '<b #hlmTooltip="hlmTooltip" hlmTooltip="Save">x</b>'],
	['a second, bound text', '<b hlmTooltip="Save" [hlmTooltip]="label">x</b>'],
	['a tag inside that cannot be read', '<div hlmTooltip="Save"><hlm-dialog [class.w-1/2]="a"></hlm-dialog></div>'],
	[
		'a tag inside with no space between two attributes',
		'<div hlmTooltip="Save"><hlm-dialog id="a"class="b"></hlm-dialog></div>',
	],
	['a helm parent that selects its children', '<hlm-avatar><img hlmTooltip="Save" /></hlm-avatar>'],
];

/** The tooltip helm of a workspace, as a copy the CLI does not know: only what it holds counts. */
const PARTS_INDEX =
	'export const HlmTooltipImports = [HlmTooltipProvider, HlmTooltip, HlmTooltipTrigger, HlmTooltipPortal, HlmTooltipContent, HlmTooltipArrow] as const;';

function withHelm(tree: Tree, code: string, index = PARTS_INDEX): void {
	writeJson(tree, 'tsconfig.base.json', {
		compilerOptions: { paths: { '@spartan-ng/helm/tooltip': ['./libs/ui/tooltip/src/index.ts'] } },
	});
	tree.write('libs/ui/tooltip/src/index.ts', `export * from './lib/hlm-tooltip';\n${index}\n`);
	tree.write('libs/ui/tooltip/src/lib/hlm-tooltip.ts', `${code}\n`);
}

describe('the rewrite of the 1.x tooltip', () => {
	it.each(REWRITTEN)('rewrites %s', (_, before, after) => {
		expect(fixed(before)).toBe(after);
	});

	it.each(REWRITTEN)('changes nothing in a second run: %s', (_, __, after) => {
		expect(findTooltipMigrations(after, 'page.html', CODE)).toEqual([]);
	});

	it.each(LEFT)('leaves %s, and reports it', (_, template) => {
		const findings = findTooltipMigrations(template, 'page.html', CODE);

		expect(findings[0].row).toBe('text-input');
		expect(findings.every(({ edits }) => edits === undefined)).toBe(true);
	});

	it.each([
		['the component is not found', null],
		['the component does not import all parts', CODE.replace('[HlmTooltipImports]', '[HlmTooltip]')],
		[
			'another component of the file imports them',
			`${CODE.replace('[HlmTooltipImports]', '[HlmTooltip]')}${COMPONENT.replace('page', 'other')}`,
		],
		['the component reads the tooltip', `${CODE} class A { tip = viewChild(HlmTooltip); }`],
	])('leaves the template when %s', (_, code) => {
		const template = '<b hlmTooltip="Save">x</b>';

		expect(fixed(template, code)).toBe(template);
	});

	it('rewrites an inline template, and no other string of the file', () => {
		const file = (template: string) =>
			`@Component({ imports: [HlmTooltipImports], template: '${template}' })\nexport class A { text = '<b hlmTooltip="Save">x</b>'; }\n`;
		const text = file('<b hlmTooltip="Save">x</b>');

		expect(applyEdits(text, findTooltipMigrations(text, 'a.ts', text))).toBe(
			file(wrapped('<b hlmTooltipTrigger delay="0">x</b>')),
		);
	});

	it.each([
		['joins from strings', `'<b hlmTooltip="Hi ' + TEXT + '">x</b>'`],
		['puts a value into', '`<b hlmTooltip="Hi">${TEXT}</b>`'],
	])('leaves a template that the file %s, whose text is not all there', (_, template) => {
		const text = `@Component({ imports: [HlmTooltipImports], template: ${template} })\nexport class A {}\n`;

		expect(applyEdits(text, findTooltipMigrations(text, 'a.ts', text))).toBe(text);
	});

	it('says in the finding of a bound text how to keep a text that can be null', async () => {
		const tree: Tree = createTreeWithEmptyWorkspace();
		writeJson(tree, 'package.json', { dependencies: { '@spartan-ng/brain': '^2.0.0' } });
		tree.write('app/page.html', '<b [hlmTooltip]="label">x</b>');

		const report = await runHealthcheck(tree, tooltip2Healthcheck, '@spartan-ng/helm');

		expect(report.fixable).toBe(false);
		expect(report.issues?.[0].details).toContain('[disabled]');
	});

	it('writes the template file of a component, once', async () => {
		const tree: Tree = createTreeWithEmptyWorkspace();
		writeJson(tree, 'package.json', { dependencies: { '@spartan-ng/brain': '^2.0.0' } });
		tree.write('app/page.ts', CODE);
		withHelm(tree, 'export class HlmTooltipTrigger {}');
		tree.write('app/page.html', REWRITTEN[0][1]);

		expect((await runHealthcheck(tree, tooltip2Healthcheck, '@spartan-ng/helm')).fixable).toBe(true);
		await fixable(tooltip2Healthcheck).fix(tree, { importAlias: '@spartan-ng/helm' });
		await fixable(tooltip2Healthcheck).fix(tree, { importAlias: '@spartan-ng/helm' });

		expect(tree.read('app/page.html', 'utf-8')).toBe(REWRITTEN[0][2]);
		expect((await runHealthcheck(tree, tooltip2Healthcheck, '@spartan-ng/helm')).issues).toBeUndefined();
	});

	it.each([
		[
			'a helm copy of the user has no 2.0 parts',
			(tree: Tree) => withHelm(tree, 'export class HlmTooltip { mine = 1; }', ''),
		],
		[
			'the index of the user lists no 2.0 parts, though a file names one',
			(tree: Tree) =>
				withHelm(
					tree,
					'provideHlmTooltipTriggerConfigLayer();',
					'export const HlmTooltipImports = [HlmTooltip] as const;',
				),
		],
		[
			'the root is still the 1.x one of the user',
			(tree: Tree) =>
				withHelm(
					tree,
					"@Directive({ hostDirectives: [{ directive: BrnTooltip, inputs: ['brnTooltip: hlmTooltip'] }] })",
				),
		],
		['the helm tooltip is not found', () => undefined],
	])('leaves the templates when %s', async (_, prepare) => {
		const tree: Tree = createTreeWithEmptyWorkspace();
		writeJson(tree, 'package.json', { dependencies: { '@spartan-ng/brain': '^2.0.0' } });
		tree.write('app/page.ts', CODE);
		tree.write('app/page.html', REWRITTEN[0][1]);
		prepare(tree);

		const report = await runHealthcheck(tree, tooltip2Healthcheck, '@spartan-ng/helm');
		await fixable(tooltip2Healthcheck).fix(tree, { importAlias: '@spartan-ng/helm' });

		expect(report.issues).toHaveLength(1);
		expect(report.fixable).toBe(false);
		expect(tree.read('app/page.html', 'utf-8')).toBe(REWRITTEN[0][1]);
	});

	it('writes no delay in an app that has its own defaults, which would lose against it', () => {
		const text = '<b hlmTooltip="Save">x</b>';

		expect(applyEdits(text, findTooltipMigrations(text, 'page.html', CODE, true))).toBe(
			wrapped('<b hlmTooltipTrigger>x</b>'),
		);
	});

	it.each([
		['provideBrnTooltipDefaultOptions({ showDelay: 300 })', false],
		["provideBrnTooltipDefaultOptions({ 'showDelay': 300 })", false],
		['provideBrnTooltipDefaultOptions(options)', false],
		["provideBrnTooltipDefaultOptions({ position: 'right' })", true],
		['provideHlmTooltipConfig({ delay: 300 })', false],
		['provideHlmTooltipConfig({ sideOffset: 8 })', true],
	])('with %s in the app, writes a delay: %s', async (provider, isWritten) => {
		const tree: Tree = createTreeWithEmptyWorkspace();
		writeJson(tree, 'package.json', { dependencies: { '@spartan-ng/brain': '^2.0.0' } });
		tree.write('app/page.ts', CODE);
		tree.write('app/page.html', REWRITTEN[0][1]);
		tree.write('app/config.ts', `export const config = { providers: [${provider}] };`);
		withHelm(tree, 'export class HlmTooltipTrigger {}');

		await fixable(tooltip2Healthcheck).fix(tree, { importAlias: '@spartan-ng/helm' });

		expect(tree.read('app/page.html', 'utf-8')).toContain('hlmTooltipTrigger');
		expect(tree.read('app/page.html', 'utf-8')?.includes('delay="0"')).toBe(isWritten);
	});

	it('writes templates that compile with strict templates against the 2.0 helm', async () => {
		const { performCompilation, readConfiguration } = await import('@angular/compiler-cli');
		mkdirSync(join(workspaceRoot, 'tmp'), { recursive: true });
		const dir = mkdtempSync(join(workspaceRoot, 'tmp', 'tooltip-'));
		const file = join(dir, 'page.ts');
		const compile = (templates: string[]) => {
			writeFileSync(
				file,
				[
					"import { DatePipe, NgIf } from '@angular/common';",
					"import { Component } from '@angular/core';",
					"import { NgIcon } from '@ng-icons/core';",
					"import { HlmButton } from '@spartan-ng/helm/button-next';",
					"import { HlmCardImports } from '@spartan-ng/helm/card';",
					"import { HlmTooltipImports } from '@spartan-ng/helm/tooltip-next';",
					`@Component({ selector: 'app-page', imports: [DatePipe, NgIf, NgIcon, HlmButton, HlmCardImports, HlmTooltipImports], template: ${JSON.stringify(templates.join('\n'))} })`,
					'export class Page { protected off = false; protected on = true; protected name = String(1); protected day: { at: Date } | null = null; protected go(): void {} }',
				].join('\n'),
			);
			const { options } = readConfiguration(join(workspaceRoot, 'apps/app/tsconfig.json'));
			const { diagnostics } = performCompilation({
				rootNames: [file],
				options: { ...options, noEmit: true, composite: false, strictTemplates: true },
			});
			return diagnostics.map(({ messageText }) => String(messageText));
		};
		try {
			expect(
				compile(REWRITTEN.map(([, before]) => fixed(before).replace('hlm-card', 'div').replace('/hlm-card', '/div'))),
			).toEqual([]);
			// not any message: an import the template does not use gives one too
			expect(compile(['<b hlmTooltipTrigger [delay]="missing">x</b>'])).toContainEqual(
				expect.stringContaining("Property 'missing' does not exist"),
			);
		} finally {
			rmSync(dir, { recursive: true, force: true });
		}
	}, 60_000);
});
