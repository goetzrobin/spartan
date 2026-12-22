import { type Tree, workspaceRoot, writeJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { convertSelectTemplates } from '../../migrate-brn-select/convert-select';
import { runHealthcheck } from '../utils/runner';
import { brnSelectHealthcheck } from './brn-select';
import { fixable } from './fixable.test';

const ALIAS = '@spartan-ng/helm';
const OF_2 = { isOn2: true, hasHelmOf2: true };
const ICON = '<hlm-select-trigger-icon />';
const NEW_TRIGGER = 'libs/helm/select-next/src/lib/hlm-select-trigger.ts';
const OLD_TRIGGER = 'libs/cli/src/generators/ui/libs/select/files/lib/hlm-select-trigger.ts.template';

const CONVERTED: [string, string, string][] = [
	[
		'an early select, whole',
		'<brn-select class="block" placeholder="Pick" [compareWith]="same" [(ngModel)]="value"><hlm-select-trigger class="w-56"><hlm-select-value /></hlm-select-trigger><hlm-select-content><hlm-select-scroll-up /><hlm-select-label>Fruits</hlm-select-label><hlm-option value="a">A</hlm-option></hlm-select-content></brn-select>',
		`<hlm-select class="block" [isItemEqualToValue]="same" [(ngModel)]="value"><button hlmSelectTrigger class="w-56"><hlm-select-value placeholder="Pick" />${ICON}</button><hlm-select-content *hlmSelectPortal><hlm-select-group><hlm-select-label>Fruits</hlm-select-label><hlm-select-item value="a">A</hlm-select-item></hlm-select-group></hlm-select-content></hlm-select>`,
	],
	[
		'the select of 1.11',
		'<hlm-select [(value)]="value"><hlm-select-trigger size="sm" buttonId="fruit"><hlm-select-value placeholder="Pick" /></hlm-select-trigger><hlm-select-content *hlmSelectPortal><hlm-select-item value="a">A</hlm-select-item></hlm-select-content></hlm-select>',
		`<hlm-select [(value)]="value"><button hlmSelectTrigger size="sm" id="fruit"><hlm-select-value placeholder="Pick" />${ICON}</button><hlm-select-content *hlmSelectPortal><hlm-select-item value="a">A</hlm-select-item></hlm-select-content></hlm-select>`,
	],
	[
		'a multiple select with its change',
		'<brn-select multiple (openChange)="on = $event"><hlm-select-trigger #trigger="hlmSelectTrigger" [buttonId]="id" (click)="go()"></hlm-select-trigger\n></brn-select>',
		`<hlm-select multiple (openChange)="on = $event"><button hlmSelectTrigger #trigger="hlmSelectTrigger" [id]="id" (click)="go()">${ICON}</button\n></hlm-select>`,
	],
	[
		'a trigger that closes itself',
		'<hlm-select><hlm-select-trigger class="w-56" /></hlm-select>',
		`<hlm-select><button hlmSelectTrigger class="w-56" >${ICON}</button></hlm-select>`,
	],
	[
		'another icon in the trigger',
		'<hlm-select><hlm-select-trigger><ng-icon name="x" /></hlm-select-trigger></hlm-select>',
		`<hlm-select><button hlmSelectTrigger><ng-icon name="x" />${ICON}</button></hlm-select>`,
	],
	[
		'a placeholder with markup, where the finding puts it',
		'<hlm-select><hlm-select-trigger><hlm-select-value #selected="hlmSelectValue">@if (selected.value() !== null) { {{ selected.value() }} } @else { <ng-icon name="x" /> Pick }</hlm-select-value></hlm-select-trigger></hlm-select>',
		`<hlm-select><button hlmSelectTrigger><hlm-select-value #selected="hlmSelectValue">@if (selected.value() !== null) { {{ selected.value() }} } @else { <ng-icon name="x" /> Pick }</hlm-select-value>${ICON}</button></hlm-select>`,
	],
];

/** What the finding says about names of 1.x that give no error. */
const NAMES_WITHOUT_ERROR =
	'<hlm-select state="open" closeOnOutsidePointerEvents="false" (stateChanged)="go()" (closed)="go()"><button hlmSelectTrigger><ng-template hlmSelectValueTemplate let-v>{{ v }}</ng-template><span hlmSelectValue></span><span hlmSelectPlaceholder>Pick</span></button></hlm-select>';

describe('Brain Select, for the select of 2.0', () => {
	it.each(CONVERTED)('converts %s', (_, before, after) => {
		expect(convertSelectTemplates('a.html', before, OF_2)).toBe(after);
		expect(convertSelectTemplates('a.html', after, OF_2)).toBe(after);
	});

	it('keeps the trigger element of an early select while the helm copy is the one of 1.x', () => {
		const target = { isOn2: true, hasHelmOf2: false };

		expect(convertSelectTemplates('a.html', '<brn-select><hlm-select-trigger /></brn-select>', target)).toBe(
			'<hlm-select><hlm-select-trigger /></hlm-select>',
		);
	});

	it.each([
		['a brain value of 2.0', '<hlm-select-value><brn-select-value /></hlm-select-value>', ''],
		['a reference to the value', '<hlm-select-value #v="hlmSelectValue">{{ v.value() }}</hlm-select-value>', ''],
		['a value by attribute of brain', '<span brnSelectValue></span>', ''],
		['a value template in a comment', '<!-- <b hlmSelectValue></b> -->', ''],
		['a label in a group by attribute', '', '<div hlmSelectGroup><hlm-select-label>L</hlm-select-label></div>'],
		['an icon outside the trigger', '', '<ng-icon hlm name="x" />'],
	])('converts the trigger beside %s', (_, inside, beside) => {
		expect(convertSelectTemplates('a.html', `<hlm-select-trigger>${inside}</hlm-select-trigger>${beside}`, OF_2)).toBe(
			`<button hlmSelectTrigger>${inside}${ICON}</button>${beside}`,
		);
	});

	it.each([
		`[class]="on ? 'a' : 'b'"`,
		`[class]="'a'"`,
		`[class]="on ? 'w-[4px]' : ''"`,
		`[class]="on ? 'a' : null"`,
		`[class]="(on && b) ? 'a' : (c ? 'b' : undefined)"`,
		`[class]="'w-' + size()"`,
		`[class]="size() + ' w-56'"`,
		`[class]="(on ? 'a' : null) ?? 'b'"`,
		`[class]="on ? 'a' : 'b' + list()"`,
		'[class]="`w-${size}`"',
		`[class]='on ? "a[b]" : "c"'`,
		'[class.a]="on"',
		'#buttonId="hlmSelectTrigger"',
	])('keeps %s on the button', (attribute) => {
		expect(convertSelectTemplates('a.html', `<hlm-select-trigger ${attribute}></hlm-select-trigger>`, OF_2)).toBe(
			`<button hlmSelectTrigger ${attribute}>${ICON}</button>`,
		);
	});

	it('leaves a comparison to a person with the select of 1.x, which calls it with null', () => {
		const template = '<brn-select [compareWith]="same"></brn-select>';

		expect(convertSelectTemplates('a.html', template, { isOn2: false, hasHelmOf2: false })).toBeNull();
		expect(convertSelectTemplates('a.html', '<brn-select #compareWith></brn-select>', OF_2)).toBe(
			'<hlm-select #compareWith></hlm-select>',
		);
	});

	it('does not ask for a group around a label with the select of 1.x', () => {
		const label = '<b hlmSelectLabel>L</b><hlm-select-label>L</hlm-select-label>';

		expect(
			convertSelectTemplates('a.html', `<brn-select></brn-select>${label}`, { isOn2: true, hasHelmOf2: false }),
		).toBe(`<hlm-select></hlm-select>${label}`);
	});

	it('converts a select with a label in a group of its own', () => {
		const content =
			'<hlm-select-content *hlmSelectPortal><hlm-select-group><hlm-select-label>L</hlm-select-label></hlm-select-group></hlm-select-content>';

		expect(convertSelectTemplates('a.html', `<hlm-select-trigger />${content}`, OF_2)).toBe(
			`<button hlmSelectTrigger >${ICON}</button>${content}`,
		);
	});

	it('reads the classes of a template in a string with escaped quotes', () => {
		const page = (trigger: string) => `@Component({ template: '${trigger}' })\nexport class A {}\n`;
		const classes = `[class]="on ? \\'a\\' : \\'b\\'"`;

		expect(convertSelectTemplates('a.ts', page(`<hlm-select-trigger ${classes}></hlm-select-trigger>`), OF_2)).toBe(
			page(`<button hlmSelectTrigger ${classes}>${ICON}</button>`),
		);
	});

	it('keeps a value template with the helm select of 1.x, which still has it', () => {
		const value = '<ng-template hlmSelectValueTemplate let-v>{{ v }}</ng-template>';

		expect(
			convertSelectTemplates('a.html', `<brn-select>${value}</brn-select>`, { isOn2: true, hasHelmOf2: false }),
		).toBe(`<hlm-select>${value}</hlm-select>`);
	});

	it.each([
		['the validity on the trigger', '<hlm-select-trigger [forceInvalid]="on"></hlm-select-trigger>'],
		['two ids', '<hlm-select-trigger id="a" buttonId="b"></hlm-select-trigger>'],
		['a reference to the trigger', '<hlm-select-trigger #trigger></hlm-select-trigger>'],
		['an icon that may be the one of the trigger', '<hlm-select-trigger><ng-icon hlm name="x" /></hlm-select-trigger>'],
		[
			'a label outside a group',
			'<hlm-select-trigger /><hlm-select-content *hlmSelectPortal><hlm-select-label>L</hlm-select-label></hlm-select-content>',
		],
		['a disabled trigger', '<hlm-select-trigger disabled></hlm-select-trigger>'],
		['a list of classes', `<hlm-select-trigger [class]="['a b', c]"></hlm-select-trigger>`],
		['classes that may be a list', `<hlm-select-trigger [class]="on ? ['a b'] : ''"></hlm-select-trigger>`],
		['an object of classes', `<hlm-select-trigger [class]="{ 'a b': on }"></hlm-select-trigger>`],
		['classes from a call', '<hlm-select-trigger bind-class="list(on)"></hlm-select-trigger>'],
		...[
			`on && 'a'`,
			`'a' && on`,
			'cfg().trigger',
			'cfg()?.trigger',
			'cfg?.trigger',
			'on ? a : b',
			`on ? wide : ''`,
			`on ? '' : wide`,
			`classes() ?? ''`,
			`'' || classes()`,
			'cls()!',
			'(cls())',
			'classes | async',
			`'a' | translate`,
			'a + b',
			`'a' === 'b'`,
			`list(\n'a',\n'b')`,
			`'a'; 'b'`,
			'',
		].map((code): [string, string] => [
			`the classes ${code}`,
			`<hlm-select-trigger [class]="${code}"></hlm-select-trigger>`,
		]),
		...[
			'<ng-template hlmSelectValueTemplate let-v>{{ v }}</ng-template>',
			'<b *hlmSelectValueTemplate="let v">{{ v }}</b>',
			'<ng-template brnSelectValueTemplate let-v>{{ v }}</ng-template>',
			'<ng-template hlmSelectValues let-v>{{ v }}</ng-template>',
			'<ng-template brnSelectValues let-v>{{ v }}</ng-template>',
			'<div hlmSelectValuesContent></div>',
			'<span hlmSelectValue></span>',
			'<ng-template [hlmSelectValueTemplate]="t"></ng-template>',
			'<span hlmSelectPlaceholder>Pick</span><hlm-select-value />',
			'<span brnSelectPlaceholder>Pick</span><hlm-select-value />',
			'<span hlmSelectPlaceholder/>',
			'<span class="a" hlmSelectValue />',
		].map((value): [string, string] => [
			`the value part ${value}`,
			`<hlm-select-trigger>${value}</hlm-select-trigger>`,
		]),
		['classes from a name', '<hlm-select-trigger [class]="classes()"></hlm-select-trigger>'],
		['a label by attribute outside a group', '<hlm-select-trigger /><b hlmSelectLabel>L</b>'],
		['an icon the scanner cannot read', '<hlm-select-trigger><ng-icon name="x"hlm /></hlm-select-trigger>'],
		['a brain value of 1.x', '<brn-select><hlm-select-trigger><brn-select-value /></hlm-select-trigger></brn-select>'],
		[
			'a placeholder on the select and on its value',
			'<hlm-select placeholder="A"><hlm-select-trigger><hlm-select-value placeholder="B" /></hlm-select-trigger></hlm-select>',
		],
		['a placeholder without a value', '<hlm-select placeholder="A"><hlm-select-trigger /></hlm-select>'],
		['a bound open', '<hlm-select [open]="on"><hlm-select-trigger /></hlm-select>'],
	])('leaves %s to a person', (_, template) => {
		expect(convertSelectTemplates('a.html', template, OF_2)).toBeNull();
	});

	it('writes templates that compile with strict templates against the select of 2.0', async () => {
		const { performCompilation, readConfiguration } = await import('@angular/compiler-cli');
		mkdirSync(join(workspaceRoot, 'tmp'), { recursive: true });
		const dir = mkdtempSync(join(workspaceRoot, 'tmp', 'select-'));
		const file = join(dir, 'page.ts');
		const compile = (templates: string[]) => {
			writeFileSync(
				file,
				[
					"import { Component } from '@angular/core';",
					"import { FormsModule } from '@angular/forms';",
					"import { NgIcon } from '@ng-icons/core';",
					"import { HlmSelectImports } from '@spartan-ng/helm/select-next';",
					`@Component({ selector: 'app-page', imports: [FormsModule, NgIcon, HlmSelectImports], template: \`${templates.join('\n')}\` })`,
					"export class Page { protected value = 'a'; protected id = 'b'; protected on = false; protected go(): void {} protected same = (a: string, b: string | null) => a === b; }",
				].join('\n'),
			);
			const { options } = readConfiguration(join(workspaceRoot, 'apps/app/tsconfig.json'));
			const { diagnostics } = performCompilation({
				rootNames: [file],
				options: { ...options, noEmit: true, composite: false, strictTemplates: true },
			});
			return diagnostics.map(({ messageText }) =>
				typeof messageText === 'string' ? messageText : messageText.messageText,
			);
		};
		try {
			// each call builds a program of some seconds, so all templates without an error share one
			expect(compile([...CONVERTED.map(([, , after]) => after), NAMES_WITHOUT_ERROR])).toEqual([]);
			// not any message: an import the template does not use gives one too
			expect(compile([CONVERTED[1][1]])).toContainEqual(
				expect.stringContaining("'hlm-select-trigger' is not a known element"),
			);
		} finally {
			rmSync(dir, { recursive: true, force: true });
		}
	}, 60_000);

	describe('in a workspace on brain 2.0', () => {
		const PAGE = 'app/page.html';
		const [, before, after] = CONVERTED[1];
		let tree: Tree;
		const check = () => runHealthcheck(tree, brnSelectHealthcheck, ALIAS);
		const useHelm = (source: string) =>
			tree.write('libs/ui/select/src/lib/hlm-select-trigger.ts', readFileSync(join(workspaceRoot, source), 'utf-8'));

		beforeEach(() => {
			tree = createTreeWithEmptyWorkspace();
			writeJson(tree, 'package.json', { dependencies: { '@spartan-ng/brain': '^2.0.0' } });
			tree.write(
				'app/page.ts',
				"@Component({ imports: [HlmSelectImports], templateUrl: './page.html' })\nexport class Page {}\n",
			);
			tree.write(PAGE, before);
		});

		it('changes the trigger once the helm copy is the one of 2.0, and settles', async () => {
			useHelm(NEW_TRIGGER);

			const report = await check();
			await fixable(brnSelectHealthcheck).fix(tree, { importAlias: ALIAS });

			expect(report.issues).toHaveLength(1);
			expect(report.issues?.[0].details).toMatch(
				/`\[items\]`[\s\S]*`itemToStringLabel`[\s\S]*`defaultValue`[\s\S]*`align="start"`[\s\S]*`\[modal\]="false"` and `\[alignItemWithTrigger\]="false"`[\s\S]*`HlmSelectTriggerIcon`/,
			);
			expect(tree.read(PAGE, 'utf-8')).toBe(after);
			expect((await check()).issues).toBeUndefined();
		});

		it('knows the helm copy of 2.0 in double quotes, and with its icon in another file', async () => {
			const [trigger, icon] = ['trigger', 'trigger-icon'].map((part) => `libs/ui/select/src/lib/hlm-select-${part}.ts`);
			tree.write(trigger, 'selector: "[hlmSelectTrigger]"');
			tree.write(icon, 'selector: "hlm-select-trigger-icon"');

			expect((await check()).fixable).toBe(true);
		});

		it('changes each file on its own, and explains the changes once', async () => {
			useHelm(NEW_TRIGGER);
			const module =
				"import { BrnSelectImports } from '@spartan-ng/brain/select';\n@NgModule({ imports: [BrnSelectImports, HlmSelectImports], declarations: [B, C] })\nexport class M {}\n";
			const left = '<hlm-select-trigger forceInvalid></hlm-select-trigger>';
			tree.write('app/m.ts', module);
			tree.write('app/b.ts', "@Component({ templateUrl: './b.html' })\nexport class B {}\n");
			tree.write('app/b.html', before);
			tree.write('app/c.ts', "@Component({ templateUrl: './c.html' })\nexport class C {}\n");
			tree.write('app/c.html', left);
			tree.write('app/done.html', '<div brnSelect><brn-select-value /></div>');

			const details = (await check()).issues?.map((issue) => issue.details ?? '') ?? [];
			await fixable(brnSelectHealthcheck).fix(tree, { importAlias: ALIAS });

			expect(details.map((text) => text.split(':')[0]).sort()).toEqual(['app/b.html', 'app/c.html', PAGE]);
			expect(details.filter((text) => text.includes('`[items]`'))).toHaveLength(1);
			expect(details.find((text) => text.startsWith('app/c.html'))).toMatch(/needs a decision[\s\S]*`forceInvalid`/);
			expect(tree.read('app/b.html', 'utf-8')).toBe(after);
			expect([tree.read('app/m.ts', 'utf-8'), tree.read('app/c.html', 'utf-8')]).toEqual([module, left]);
		});

		it('explains the changes once also when the first file needs a person', async () => {
			useHelm(NEW_TRIGGER);
			tree.write(PAGE, '<hlm-select-trigger disabled></hlm-select-trigger>');
			tree.write('app/z.html', before);

			const details = (await check()).issues?.map((issue) => issue.details ?? '') ?? [];

			expect(details.map((text) => text.split(':')[0])).toEqual([PAGE, 'app/z.html']);
			expect(details.map((text) => text.includes('`[items]`'))).toEqual([true, false]);
		});

		it('keeps the import of the brain select, which 2.0 has as well', async () => {
			useHelm(NEW_TRIGGER);
			const page = (template: string) =>
				`import { BrnSelectImports } from '@spartan-ng/brain/select';\n@Component({ imports: [BrnSelectImports, HlmSelectImports], template: '${template}' })\nexport class Own {}\n`;
			tree.write('app/own.ts', page('<hlm-select-trigger></hlm-select-trigger>'));

			await fixable(brnSelectHealthcheck).fix(tree, { importAlias: ALIAS });

			expect(tree.read('app/own.ts', 'utf-8')).toBe(page(`<button hlmSelectTrigger>${ICON}</button>`));
		});

		it('explains the changes also when every file needs a person', async () => {
			useHelm(NEW_TRIGGER);
			tree.write(PAGE, '<hlm-select-trigger disabled></hlm-select-trigger>');

			const { issues, fixable: canFix } = await check();

			expect(canFix).toBe(false);
			const parts = [
				'run the healthcheck again. That does not help where `open` is right already',
				'`hlmSelectValueTemplate`, `hlmSelectValues`, `brnSelectValueTemplate` or `brnSelectValues`',
				'`selected.value()` there, in an `@if` with the placeholder in its `@else`',
				'write `<hlm-select-value />`',
				'`hlmSelectValuesContent` as an attribute',
				'`class="flex gap-2"`',
				'`hlmSelectPlaceholder` or `brnSelectPlaceholder`',
				'put its text in `placeholder` on the `<hlm-select-value>`, or one with markup',
				'in the `@else` of `@if (selected.value() !== null)`, or of a test for an empty list in a multiple select; ',
				'a `placeholder` on the select without a `<hlm-select-value>` in it, or with one that has a `placeholder` already: keep one, on the value, and add a `<hlm-select-value>` where there is none',
				'`value="a"`',
				'multiple select with []',
				'`<hlm-select-placeholder>`',
				'One with markup goes into the content of `<hlm-select-value #selected="hlmSelectValue">`, in the `@else` of `@if (selected.value() !== null)`, or of a test for an empty list in a multiple select.',
				'`<hlm-select-values-content>`',
			];
			const offsets = parts.map((part) => issues?.[0].details?.indexOf(part));
			expect(offsets).not.toContain(-1);
			expect(offsets).toEqual([...offsets].sort((a, b) => (a ?? 0) - (b ?? 0)));
			expect(issues?.[0].details).toMatch(
				/needs a decision[\s\S]*`\[items\]`[\s\S]*null, not with undefined[\s\S]*`class="block"`[\s\S]*`\[hlmSelectTrigger\]`[\s\S]*`HlmSelectPortal`[\s\S]*`state="open"`/,
			);
		});

		it('goes by the helm copy also on brain 1.x', async () => {
			writeJson(tree, 'package.json', { dependencies: { '@spartan-ng/brain': '^1.11.3' } });
			useHelm(NEW_TRIGGER);

			expect((await check()).fixable).toBe(true);
		});

		it('leaves the trigger while one of two helm copies is the one of 1.x', async () => {
			useHelm(NEW_TRIGGER);
			tree.write('libs/old/hlm-select-trigger.ts', "selector: 'hlm-select-trigger'");

			expect((await check()).issues).toBeUndefined();
		});

		it.each([
			['the helm copy is still the one of 1.x', () => useHelm(OLD_TRIGGER)],
			['there is no helm copy', () => undefined],
		])('leaves the trigger while %s', async (_, prepare) => {
			prepare();

			expect((await check()).issues).toBeUndefined();
			await fixable(brnSelectHealthcheck).fix(tree, { importAlias: ALIAS });

			expect(tree.read(PAGE, 'utf-8')).toBe(before);
		});
	});
});
