import { readJson, type Tree, workspaceRoot, writeJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { healthcheckGenerator } from '../generator';
import { HealthcheckStatus } from '../healthchecks';
import { runHealthcheck } from '../utils/runner';
import { buttonType2Healthcheck, migrateButtonType, TYPED_IN_1X, TYPED_IN_2_ONLY } from './button-type-2';
import { fixable } from './fixable.test';

const ALIAS = '@spartan-ng/helm';
const PAGE = 'app/page.html';

vi.mock('enquirer', () => ({ prompt: vi.fn() }));

/** What the fix does, by the text of the template. */
const REWRITTEN: [name: string, before: string, after: string][] = [
	['a button', '<form><button hlmBtn>Save</button></form>', '<form><button type="submit" hlmBtn>Save</button></form>'],
	[
		'a brain button',
		'<form><button brnButton>Save</button></form>',
		'<form><button type="submit" brnButton>Save</button></form>',
	],
	[
		'a plain button with a tooltip',
		'<form><button hlmTooltip="Save it">Save</button><button [brnTooltip]="text">Save</button></form>',
		'<form><button type="submit" hlmTooltip="Save it">Save</button><button type="submit" [brnTooltip]="text">Save</button></form>',
	],
	[
		'a button deep in the form and in the blocks of Angular',
		'<form [formGroup]="f"><div>@if (a) {<p *ngIf="b"><ng-template [ngIf]="c"><button hlmBtn>x</button></ng-template></p>}</div></form>',
		'<form [formGroup]="f"><div>@if (a) {<p *ngIf="b"><ng-template [ngIf]="c"><button type="submit" hlmBtn>x</button></ng-template></p>}</div></form>',
	],
	[
		'a button that names its form',
		'<form id="f"></form><button hlmBtn form="f">Save</button>',
		'<form id="f"></form><button type="submit" hlmBtn form="f">Save</button>',
	],
	[
		'a button that binds the name of its form',
		'<button hlmBtn [attr.form]="f">Save</button>',
		'<button type="submit" hlmBtn [attr.form]="f">Save</button>',
	],
	[
		'a button that names its form from another place',
		'<p><ng-template #actions><button hlmBtn form="f">Save</button></ng-template></p>',
		'<p><ng-template #actions><button type="submit" hlmBtn form="f">Save</button></ng-template></p>',
	],
	[
		'a button in each block of a structural directive',
		'<form><p *ngFor="let a of b"><i *ngSwitchCase="1"><b *ngSwitchDefault><button hlmBtn>x</button></b></i></p></form>',
		'<form><p *ngFor="let a of b"><i *ngSwitchCase="1"><b *ngSwitchDefault><button type="submit" hlmBtn>x</button></b></i></p></form>',
	],
	[
		'a button beside a reference with the name of a trigger',
		'<form><button hlmBtn #hlmDialogTrigger>x</button></form>',
		'<form><button type="submit" hlmBtn #hlmDialogTrigger>x</button></form>',
	],
	[
		'a button with a click of its own',
		'<form><button hlmBtn (click)="save()">Save</button></form>',
		'<form><button type="submit" hlmBtn (click)="save()">Save</button></form>',
	],
	[
		'a button in a form of a portal',
		'<ng-template hlmDialogPortal><form><button hlmBtn>Save</button></form></ng-template>',
		'<ng-template hlmDialogPortal><form><button type="submit" hlmBtn>Save</button></form></ng-template>',
	],
	[
		'each of two buttons, over several lines',
		'<form>\n\t<button\n\t\thlmBtn\n\t>A</button>\n\t<button hlmBtn>B</button>\n</form>',
		'<form>\n\t<button type="submit"\n\t\thlmBtn\n\t>A</button>\n\t<button type="submit" hlmBtn>B</button>\n</form>',
	],
];

const UNTOUCHED: [name: string, template: string][] = [
	['a button outside of a form', '<form></form><button hlmBtn>x</button>'],
	['a button with a type', '<form><button hlmBtn type="button">x</button></form>'],
	[
		'a button with a bound type',
		'<form><button hlmBtn [type]="t">x</button><button hlmBtn [attr.type]="t">x</button></form>',
	],
	['a link', '<form><a hlmBtn href="/">x</a></form>'],
	['a button of the browser, which still submits', '<form><button>x</button></form>'],
	['a button in a comment', '<form><!-- <button hlmBtn>x</button> --></form>'],
	['the trigger of a dialog', '<form><button hlmBtn hlmDialogTrigger>x</button></form>'],
	['the trigger of a dropdown menu', '<form><button hlmBtn [hlmDropdownMenuTrigger]="menu">x</button></form>'],
	['a trigger with a tooltip', '<form><button hlmTooltip="Open" hlmDialogTrigger>x</button></form>'],
	['a tooltip on another element', '<form><span hlmTooltip="Save">x</span></form>'],
	['a part of 2.0 with a tooltip', '<form><button brnMenubarTrigger hlmTooltip="a">x</button></form>'],
	['a close button of 2.0', '<form><button hlmPopoverClose>x</button></form>'],
	['a directive of the user that ends in Close', '<form><button [hlmAutoClose]="false">x</button></form>'],
	[
		'a reference and an output in a tag it cannot read',
		'<form><button class="a"#hlmTooltip (hlmDialogClose)="b()">x</button></form>',
	],
	['a reference to a tooltip', '<form><button #hlmTooltip>x</button></form>'],
	['a trigger of the CDK', '<form><button hlmBtn [cdkMenuTriggerFor]="menu">x</button></form>'],
	['a menu trigger of an early release', '<form><button hlmBtn [brnMenuTriggerFor]="menu">x</button></form>'],
	['a part that only 2.0 has', '<form><button hlmBtn brnMenuTrigger>x</button></form>'],
	['a type in capitals', '<form><button hlmBtn TYPE="button">x</button></form>'],
	['a reference and an output with the name of a button', '<form><button #hlmBtn (brnButton)="a()">x</button></form>'],
	['a toggle', '<form><button hlmBtn brnToggle>x</button></form>'],
];

const REPORTED: [name: string, reason: string, template: string][] = [
	[
		'the trigger of a 2.0 tooltip',
		'the trigger of a 2.0 tooltip',
		'<form><hlm-tooltip><button hlmTooltipTrigger>x</button></hlm-tooltip></form>',
	],
	['a plain close button of a drawer', 'hlmDrawerClose', '<form><button hlmDrawerClose>Cancel</button></form>'],
	['a tag it cannot read with a tooltip', 'cannot be read', '<form><button class="a"hlmTooltip="b">x</button></form>'],
	['a plain close button', 'hlmSheetClose', '<form><button hlmSheetClose>Cancel</button></form>'],
	['a plain close button of brain', 'brnDialogClose', '<form><button brnDialogClose>Cancel</button></form>'],
	['a close button of brain', 'brnDialogClose', '<form><button hlmBtn brnDialogClose>Cancel</button></form>'],
	['a tag it cannot read', 'cannot be read', '<form><button class="a"hlmBtn>x</button></form>'],
	['a close button', 'hlmDialogClose', '<form><button hlmBtn hlmDialogClose>Cancel</button></form>'],
	[
		'a button in a portal in the form',
		'hlmPopoverPortal',
		'<form><hlm-popover-content *hlmPopoverPortal="let ctx"><button hlmBtn>x</button></hlm-popover-content></form>',
	],
	[
		'a button in a template that is shown elsewhere',
		'ng-template',
		'<form><ng-template #menu><button hlmBtn>x</button></ng-template></form>',
	],
];

describe('the type of a 1.x button in a form', () => {
	let tree: Tree;
	const withBrain = (version: string) =>
		writeJson(tree, 'package.json', { dependencies: { '@spartan-ng/brain': version } });
	const run = () => runHealthcheck(tree, buttonType2Healthcheck, ALIAS);
	const details = async () => ((await run()).issues ?? []).map((issue) => issue.details);
	const fix = async () => {
		await fixable(buttonType2Healthcheck).fix(tree, { importAlias: ALIAS });
	};
	const applied = () =>
		tree.exists('components.json') ? readJson(tree, 'components.json')['appliedMigrations'] : undefined;

	beforeEach(() => {
		tree = createTreeWithEmptyWorkspace();
		withBrain('^2.0.0');
	});

	it.each(REWRITTEN)('is written on %s, once', async (_, before, after) => {
		tree.write(PAGE, before);
		expect((await run()).fixable).toBe(true);
		await fix();
		expect(tree.read(PAGE, 'utf-8')).toBe(after);
		expect(applied()).toEqual(['button-type']);
		expect((await run()).status).toBe(HealthcheckStatus.Skipped);
		await fix();
		expect(tree.read(PAGE, 'utf-8')).toBe(after);
	});

	it.each(UNTOUCHED)('is not written on %s', async (_, template) => {
		tree.write(PAGE, template);
		expect(await details()).toEqual([]);
		await fix();
		expect(tree.read(PAGE, 'utf-8')).toBe(template);
		expect(applied()).toEqual(['button-type']);
	});

	it.each(REPORTED)('is left to a person on %s, until it has one', async (_, reason, template) => {
		tree.write(PAGE, template);
		const { issues, fixable: canFix } = await run();
		expect(canFix).toBe(false);
		expect(issues).toHaveLength(1);
		expect(issues?.[0].details).toContain(reason);
		await fix();
		expect(tree.read(PAGE, 'utf-8')).toBe(template);
		expect(applied()).toBeUndefined();

		tree.write(PAGE, template.replace('<button ', '<button type="button" '));
		expect(await details()).toEqual([]);
		expect(applied()).toEqual(['button-type']);
	});

	describe('with a directive of the user', () => {
		const button = '<form><button hlmBtn appX>x</button></form>';
		const directive = (config: string, rest = 'class X {}') =>
			`@Directive({ selector: '[appX]', ${config} })\n${rest}\n`;

		it.each([
			['a type', directive("host: { type: 'button' }")],
			['a part of spartan', directive('hostDirectives: [{ directive: HlmDropdownMenuTrigger, inputs: ["a"] }]')],
			['the menu trigger of the CDK', directive('hostDirectives: [CdkMenuTrigger]')],
			[
				'a directive of the user that comes later',
				directive('hostDirectives: [Menu]') + '@Directive({ hostDirectives: [CdkMenuTrigger] })\nclass Menu {}\n',
			],
			[
				'the class it extends',
				directive('', 'class X extends Base {}') + "@Directive({ host: { type: 'button' } })\nclass Base {}\n",
			],
			[
				'two directives of the user that come later',
				directive('hostDirectives: [Two]') +
					'@Directive({ hostDirectives: [Three] })\nclass Two {}\n@Directive({ hostDirectives: [CdkMenuTrigger] })\nclass Three {}\n',
			],
			[
				'the default of an input',
				directive("host: { '[type]': 'type()' }", "class X { type = input<'button' | 'submit'>('button'); }"),
			],
			[
				'the helm button of the user',
				"@Directive({ selector: 'button[hlmBtn], a[hlmBtn]', host: { '[type]': 'type()' } })\nclass X { type = input('button'); }\n",
			],
			['a host binding with a value', directive('', "class X { @HostBinding('attr.type') type = 'button'; }")],
			[
				'a selector without an attribute',
				"@Directive({ selector: 'button:not([type])', host: { type: 'button' } })\nclass X {}\n",
			],
		])('leaves the button alone that gets its type from %s', async (_, code) => {
			tree.write('app/x.ts', code);
			tree.write(PAGE, button);
			expect(await details()).toEqual([]);
			await fix();
			expect(tree.read(PAGE, 'utf-8')).toBe(button);
		});

		it.each([
			['no type', directive("host: { class: 'a' }")],
			['the type submit', directive("host: { type: 'submit' }")],
			['a type, on a link', "@Directive({ selector: 'a[appX]', host: { type: 'button' } })\nclass X {}\n"],
			[
				'a type, on a button with another attribute',
				"@Directive({ selector: 'button[hlmBtn][appY]', host: { type: 'button' } })\nclass X {}\n",
			],
			[
				'a type, on a button without this one',
				"@Directive({ selector: '[hlmBtn]:not([appX])', host: { type: 'button' } })\nclass X {}\n",
			],
			['a bound type that is submit', directive("host: { '[type]': 'type()' }", "class X { type = input('submit'); }")],
		])('writes the type for a directive with %s', async (_, code) => {
			tree.write('app/x.ts', code);
			tree.write(PAGE, button);
			await fix();
			expect(tree.read(PAGE, 'utf-8')).toBe(button.replace('<button', '<button type="submit"'));
		});

		it.each(['[type]', '[attr.type]'])('leaves the button to a person that gets a bound %s', async (name) => {
			tree.write('app/x.ts', directive(`host: { '${name}': 'type()' }`));
			tree.write(PAGE, button);
			const { issues, fixable: canFix } = await run();

			expect(canFix).toBe(false);
			expect(issues?.[0].details).toContain('its directive X sets the type too');
		});
	});

	it('reads the directives of the user once, and only for a button in a form', async () => {
		tree.write('app/x.ts', "@Directive({ selector: '[appX]', host: { type: 'button' } })\nclass X {}\n");
		const readsWith = async (...pages: string[]) => {
			for (const [index, page] of pages.entries()) tree.write(`app/${index}.html`, page);
			const read = vi.spyOn(tree, 'read');
			await run();
			const count = read.mock.calls.filter(([path]) => path === 'app/x.ts').length;
			read.mockRestore();
			return count;
		};
		const page = '<form><button hlmBtn #a>x</button><button hlmBtn>x</button></form>';
		const without = await readsWith('<button hlmBtn>x</button>');
		// the record of the first run would end the check
		tree.delete('components.json');

		expect(await readsWith(page, page)).toBe(without + 1);
	});

	it.each([
		['is outside of the form', '<form></form><button class="a"hlmBtn>x</button>'],
		['has a trigger', '<form><button class="a"hlmBtn hlmDialogTrigger>x</button></form>'],
		['has only a class with the name', '<form><button class="hlmBtn"id="x">x</button></form>'],
	])('says nothing of a button it cannot read that %s', async (_, template) => {
		tree.write(PAGE, template);
		expect(await details()).toEqual([]);
	});

	it('says nothing of the markup a test expects', async () => {
		tree.write('app/a.spec.ts', "expect(html).toBe('<form><button hlmBtn>x</button></form>');\n");
		expect(await details()).toEqual([]);
	});

	it('reports each of two buttons on one line', async () => {
		tree.write(PAGE, '<form><button hlmBtn>A</button><button hlmBtn>B</button></form>');

		expect(await details()).toHaveLength(2);
	});

	it.each([
		['escaped quotes', '"<form><button hlmBtn class=\\"a\\">x</button></form>"', "type='submit'"],
		['escaped white space', "'<form><button\\n\\thlmBtn>x</button></form>'", 'type="submit"'],
	])('is written in a string with %s', async (_, template, type) => {
		tree.write('app/a.ts', `@Component({ template: ${template} }) class A {}\n`);
		await fix();

		expect(tree.read('app/a.ts', 'utf-8')).toBe(
			`@Component({ template: ${template.replace('<button', `<button ${type}`)} }) class A {}\n`,
		);
	});

	it.each([
		[
			'a constant',
			"const page = '<form><button hlmBtn>x</button></form>';\n@Component({ template: page }) class A {}\n",
		],
		['a story', "export const Page = { render: () => ({ template: '<form><button hlmBtn>x</button></form>' }) };\n"],
	])('is left to a person in %s', async (_, code) => {
		tree.write('app/a.ts', code);
		const { issues, fixable: canFix } = await run();

		expect(canFix).toBe(false);
		expect(issues?.[0].details).toContain('outside of the template of a component');
		await fix();
		expect(tree.read('app/a.ts', 'utf-8')).toBe(code);
	});

	const fixEverything = async () => {
		vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ version: '9.9.9' }) }));
		writeJson(tree, 'components.json', {
			componentsPath: 'libs/ui',
			buildable: true,
			generateAs: 'entrypoint',
			importAlias: ALIAS,
			style: 'vega',
		});
		try {
			await healthcheckGenerator(tree, { skipFormat: true, autoFix: true });
		} finally {
			vi.unstubAllGlobals();
		}
		return tree.read(PAGE, 'utf-8') ?? '';
	};

	it('is written by the whole health check, and not on the triggers that another fix renames', async () => {
		tree.write(
			PAGE,
			'<form><button hlmBtn>Save</button><button hlmBtn hlmDialogTrigger>A</button><button hlmBtn [brnMenuTriggerFor]="m">B</button></form>',
		);
		const page = await fixEverything();

		expect(page.match(/type="submit"/g)).toHaveLength(1);
		expect(page).toContain('<button type="submit" hlmBtn>Save</button>');
		expect(applied()).toContain('button-type');
	});

	it('is written by the whole health check before the fix of the tooltip makes the button a trigger', async () => {
		writeJson(tree, 'tsconfig.base.json', {
			compilerOptions: { paths: { '@spartan-ng/helm/tooltip': ['./libs/ui/tooltip/src/index.ts'] } },
		});
		tree.write(
			'libs/ui/tooltip/src/index.ts',
			'export class HlmTooltipTrigger {}\nexport const HlmTooltipImports = [HlmTooltipProvider, HlmTooltip, HlmTooltipTrigger, HlmTooltipPortal, HlmTooltipContent, HlmTooltipArrow] as const;\n',
		);
		tree.write(
			'app/page.ts',
			"import { HlmTooltipImports } from '@spartan-ng/helm/tooltip';\n@Component({ imports: [HlmTooltipImports], templateUrl: './page.html' })\nexport class Page {}\n",
		);
		tree.write(PAGE, '<form><button hlmTooltip="A">A</button><button hlmBtn hlmTooltip="B">B</button></form>');
		const page = await fixEverything();

		expect(page.match(/<button type="submit"[^>]* hlmTooltipTrigger/g)).toHaveLength(2);
		expect(applied()).toContain('button-type');
	});

	it('names each button with a click of its own, and says once what it does not see', async () => {
		tree.write(PAGE, '<form>\n<button hlmBtn (click)="a()">A</button>\n<button hlmBtn>B</button>\n</form>');
		const [first, second] = await details();

		expect(first).toContain(`${PAGE}:2`);
		expect(first).toContain('with a (click)');
		expect(first).toContain('or `type="button"` when its (click) is all it should do');
		expect(first).not.toContain('not seen');
		expect(second).toContain(`${PAGE}:3`);
		expect(second).not.toContain('(click)');
		expect(second).toContain("a button in a component used inside another template's form is not seen");
	});

	it.each(["'", '"', '`'])('keeps an inline template in %s a string', async (quote) => {
		const component = (button: string) =>
			`@Component({ template: ${quote}<form>${button}</form>${quote} })\nclass A {}\n`;
		tree.write('app/a.ts', component('<button hlmBtn>x</button>'));
		await fix();

		const type = quote === '"' ? "type='submit'" : 'type="submit"';
		expect(tree.read('app/a.ts', 'utf-8')).toBe(component(`<button ${type} hlmBtn>x</button>`));
	});

	it('is not written in the strings of a story or a test, nor over two components', async () => {
		const code =
			"@Component({ template: '<form>' }) class A {}\n@Component({ template: '<button hlmBtn>x</button>' }) class B {}\nconst text = '<form><button hlmBtn>x</button></form>';\n";
		tree.write('app/a.ts', code);
		await fix();

		expect(tree.read('app/a.ts', 'utf-8')).toBe(code);
	});

	describe('runs once', () => {
		const template = '<form><button hlmBtn>x</button></form>';
		beforeEach(() => tree.write(PAGE, template));

		it('and not in a workspace that started on 2.0', async () => {
			writeJson(tree, 'components.json', { startedOn: '2' });
			expect((await run()).status).toBe(HealthcheckStatus.Skipped);
			await fix();
			expect(tree.read(PAGE, 'utf-8')).toBe(template);
		});

		it('and not on brain 1.x, where the button still submits', async () => {
			withBrain('^1.11.3');
			expect((await run()).status).toBe(HealthcheckStatus.Skipped);
			await fix();
			expect(tree.read(PAGE, 'utf-8')).toBe(template);
			expect(applied()).toBeUndefined();
		});

		it('but on 1.x in a component that imports the 2.0 button, without a record', async () => {
			withBrain('^1.11.3');
			tree.write('app/page.ts', "import { HlmButtonImports } from '@spartan-ng/helm/button-next';\n");
			await fix();
			expect(tree.read(PAGE, 'utf-8')).toContain('type="submit"');
			expect(applied()).toBeUndefined();
		});

		it.each([
			['tooltip', 'hlmTooltip="a"', true],
			['dialog', 'hlmDialogClose', false],
			['sheet', 'hlmSheetClose', false],
			['drawer', 'hlmDrawerClose', false],
		])('but on 1.x in a component that imports the 2.0 %s, for that part only', async (library, part, isWritten) => {
			withBrain('^1.11.3');
			tree.write('app/page.ts', `import { A } from '@spartan-ng/helm/${library}-next';\n`);
			const other = '<form><button hlmBtn>a</button></form>\n';
			tree.write(PAGE, `${other}<form><button ${part}>x</button></form>`);
			const [found, ...rest] = await details();

			expect(rest).toEqual([]);
			expect(found).toContain(`${PAGE}:2`);
			// nothing is recorded on 1.x, so the generator does not end the check
			expect(found).not.toContain('migrate-button-type');
			await fix();
			expect(tree.read(PAGE, 'utf-8')).toBe(
				`${other}<form><button${isWritten ? ' type="submit"' : ''} ${part}>x</button></form>`,
			);
		});

		it('and names the generator that ends it on 2.0', async () => {
			tree.write(PAGE, '<form><button hlmDialogClose hlmBtn>x</button></form>');
			const [found] = await details();

			expect(found).toContain('<button hlmBtn>');
			expect(found).toContain('nx g @spartan-ng/cli:migrate-button-type');
		});

		it('and again when a person asks for it', () => {
			writeJson(tree, 'components.json', { appliedMigrations: ['button-type'] });
			expect(migrateButtonType(tree)).toEqual({ changed: [], left: [] });
			expect(migrateButtonType(tree, true)).toEqual({ changed: [PAGE], left: [] });
		});
	});
});

interface Part {
	attributes: string[];
	setsType: boolean;
	uses: string[];
}

/** The class that starts at an offset, up to the brace that ends it. */
const classAt = (code: string, start: number) => code.slice(start, code.indexOf('\n}', start));

/** The directives of the brain and helm libraries by class, with the attributes that apply each to a button. */
function partsOf(isNext: boolean): Map<string, Part> {
	const parts = new Map<string, Part>();
	for (const kind of ['brain', 'helm']) {
		const libraries = readdirSync(join(workspaceRoot, 'libs', kind)).filter(
			(library) => library.endsWith('-next') === isNext,
		);
		for (const library of libraries) {
			const source = join(workspaceRoot, 'libs', kind, library, 'src');
			if (!existsSync(source)) continue;
			const files = readdirSync(source, { recursive: true, encoding: 'utf-8' });
			for (const file of files.filter((path) => /(?<!\.spec|\.test)\.ts$/.test(path))) {
				const code = readFileSync(join(source, file), 'utf-8');
				for (const { 0: written, 1: config, 2: name, 3: parent, index } of code.matchAll(
					/@(?:Directive|Component)\(\{([\s\S]*?)\n\}\)\s*export (?:abstract )?class (\w+)(?:<[^{]*?>)?(?:\s+extends (\w+))?/g,
				)) {
					const selector = /selector:\s*(['"`])([\s\S]*?)\1/.exec(config)?.[2] ?? '';
					const hosted = /hostDirectives:\s*\[([\s\S]*?)\n?\t?\],?\n/.exec(`${config}\n`)?.[1] ?? '';
					parts.set(name, {
						attributes: selector.split(',').flatMap((one) => {
							const [, element, attribute] = /^\s*([\w-]*)\[([\w-]+)\]/.exec(one) ?? [];
							return attribute !== undefined && (element === '' || element === 'button') ? [attribute] : [];
						}),
						setsType:
							/(?:^|[\s{,])(?:type: 'button'|'\[(?:attr\.)?type\]':)/.test(config) ||
							classAt(code, index + written.length).includes('brnDefaultButtonType()'),
						uses: [...(hosted.match(/\b(?:Brn|Hlm|Cdk)\w+/g) ?? []), ...(parent ? [parent] : [])],
					});
				}
			}
		}
	}
	return parts;
}

/** The attributes of the parts that set `type="button"` on a button, themselves or through a directive they use. */
function typedAttributes(parts: Map<string, Part>): Set<string> {
	const setsType = (name: string): boolean => {
		// `_setType` of the CDK, on the trigger of a menu and on its items
		if (/^Cdk(?:MenuTrigger|MenuItem\w*)$/.test(name)) return true;
		const part = parts.get(name);
		return part !== undefined && (part.setsType || part.uses.some(setsType));
	};
	return new Set([...parts].flatMap(([name, { attributes }]) => (setsType(name) ? attributes : [])));
}

describe('the parts that set the type of a button', () => {
	const old = partsOf(false);
	const next = partsOf(true);
	const BUTTONS = ['hlmBtn', 'hlmButton', 'brnButton'];

	it('are those of the 1.x libraries', () => {
		expect([...typedAttributes(old)].sort()).toEqual([...TYPED_IN_1X].sort());
	});

	it('and those only 2.0 has', () => {
		const known = new Set([...old.values()].flatMap(({ attributes }) => attributes));
		expect([...typedAttributes(next)].filter((name) => !known.has(name) && !BUTTONS.includes(name)).sort()).toEqual(
			[...TYPED_IN_2_ONLY].sort(),
		);
	});

	it('are not the buttons themselves in 1.x', () => {
		for (const name of ['HlmButton', 'BrnButton']) expect(old.get(name)?.setsType).toBe(false);
	});
});
