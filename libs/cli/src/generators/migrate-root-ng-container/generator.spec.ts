import { logger, type Tree } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { BRAIN_EXPOSED, BRAIN_INHERITED, decoratorsOf, exposedBy, hostDirectivesOf, membersOf } from './declarations';
import migrateRootNgContainerGenerator, { findRootUsages } from './generator';

const HELM = join(__dirname, '../../../../helm');
const BRAIN = join(__dirname, '../../../../brain');
const helm = (path: string) => readFileSync(join(HELM, path), 'utf-8');

/** The helm declarations as the ui generator copies them into a project. */
const DECLARATIONS: Record<string, string> = {
	'libs/ui/popover/src/lib/hlm-popover.ts': helm('popover/src/lib/hlm-popover.ts'),
	'libs/ui/popover-next/src/lib/hlm-popover.ts': helm('popover-next/src/lib/hlm-popover.ts'),
	'libs/ui/dialog/src/lib/hlm-dialog.ts': helm('dialog/src/lib/hlm-dialog.ts'),
	'libs/ui/dialog/src/lib/hlm-dialog-overlay.ts': helm('dialog/src/lib/hlm-dialog-overlay.ts'),
	'libs/ui/dialog-next/src/lib/hlm-dialog.ts': helm('dialog-next/src/lib/hlm-dialog.ts'),
	'libs/ui/alert-dialog/src/lib/hlm-alert-dialog.ts': helm('alert-dialog/src/lib/hlm-alert-dialog.ts'),
	'libs/ui/sheet/src/lib/hlm-sheet.ts': helm('sheet/src/lib/hlm-sheet.ts'),
	'libs/ui/drawer/src/lib/hlm-drawer.ts': helm('drawer/src/lib/hlm-drawer.ts'),
	'libs/ui/dropdown-menu/src/lib/hlm-dropdown-menu.ts': helm('dropdown-menu/src/lib/hlm-dropdown-menu.ts'),
	'libs/ui/dropdown-menu-next/src/lib/hlm-dropdown-menu.ts': helm('dropdown-menu-next/src/lib/hlm-dropdown-menu.ts'),
	'libs/ui/hover-card/src/lib/hlm-hover-card.ts': helm('hover-card/src/lib/hlm-hover-card.ts'),
	'libs/ui/tooltip-next/src/lib/hlm-tooltip.ts': helm('tooltip-next/src/lib/hlm-tooltip.ts'),
};

/** The 1.x helm dialog root: a component that renders its overlay and projects its content. */
const COMPONENT_DIALOG = `import { ChangeDetectionStrategy, Component, forwardRef } from '@angular/core';
import { BrnDialog, provideBrnDialogDefaultOptions } from '@spartan-ng/brain/dialog';
import { HlmDialogOverlay } from './hlm-dialog-overlay';

@Component({
	selector: 'hlm-dialog',
	exportAs: 'hlmDialog',
	imports: [HlmDialogOverlay],
	providers: [{ provide: BrnDialog, useExisting: forwardRef(() => HlmDialog) }, provideBrnDialogDefaultOptions({})],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: \`<hlm-dialog-overlay /><ng-content />\`,
})
export class HlmDialog extends BrnDialog {}
`;

const DIALOG_IMPORTS = `import { HlmDialogImports } from '@spartan-ng/helm/dialog';`;

const FILE = 'apps/app/src/app/app.ts';

function component(
	template: string,
	imports = `import { HlmPopoverImports } from '@spartan-ng/helm/popover-next';`,
): string {
	return `import { Component } from '@angular/core';
${imports}

@Component({
	selector: 'app-root',
	imports: [HlmPopoverImports],
	template: \`${template}\`,
})
export class App {}
`;
}

describe('migrate-root-ng-container generator', () => {
	let tree: Tree;

	beforeEach(() => {
		tree = createTreeWithEmptyWorkspace();
		for (const [path, content] of Object.entries(DECLARATIONS)) tree.write(path, content);
	});

	async function migrate(): Promise<string> {
		await migrateRootNgContainerGenerator(tree, { skipFormat: true });
		return tree.read(FILE, 'utf-8') ?? '';
	}

	function reasons(): string[] {
		return findRootUsages(tree)
			.filter((usage) => usage.reason !== null)
			.map((usage) => `${usage.tag}: ${usage.reason}`);
	}

	it('moves a wrapper root onto an ng-container, keeping inputs, outputs, exportAs refs and structural directives', async () => {
		tree.write(
			FILE,
			component(`
		<hlm-popover sideOffset="5" [align]="align" (openChange)="log($event)" #pop="hlmPopover" *ngIf="show">
			<button hlmPopoverTrigger>Open</button>
			<hlm-popover-content *hlmPopoverPortal="let ctx">
				<hlm-popover align="end">
					<button hlmPopoverTrigger>Nested</button>
				</hlm-popover>
			</hlm-popover-content>
		</hlm-popover>`),
		);

		const result = await migrate();

		expect(result).toContain(
			`<ng-container hlmPopover sideOffset="5" [align]="align" (openChange)="log($event)" #pop="hlmPopover" *ngIf="show">`,
		);
		expect(result).toContain(`<ng-container hlmPopover align="end">`);
		expect(result).not.toContain('hlm-popover>');
		expect(result.match(/<\/ng-container>/g)).toHaveLength(2);
		expect(result).toContain('<hlm-popover-content *hlmPopoverPortal="let ctx">');
	});

	it('is idempotent', async () => {
		tree.write(FILE, component(`<hlm-popover><button hlmPopoverTrigger>Open</button></hlm-popover>`));
		const once = await migrate();
		const twice = await migrate();
		expect(twice).toBe(once);
		expect(once).toContain('<ng-container hlmPopover><button hlmPopoverTrigger>Open</button></ng-container>');
	});

	it('moves roots in external templates and self-closing roots', async () => {
		tree.write(
			'apps/app/src/app/menu.ts',
			`import { Component } from '@angular/core';
import { HlmPopoverImports } from '@spartan-ng/helm/popover-next';
@Component({ selector: 'app-menu', imports: [HlmPopoverImports], templateUrl: './menu.html' })
export class Menu {}
`,
		);
		tree.write(
			'apps/app/src/app/menu.html',
			`<hlm-popover align="end" />\n<hlm-popover>\n  <button>x</button>\n</hlm-popover>\n`,
		);

		await migrateRootNgContainerGenerator(tree, { skipFormat: true });

		expect(tree.read('apps/app/src/app/menu.html', 'utf-8')).toBe(
			`<ng-container hlmPopover align="end" />\n<ng-container hlmPopover>\n  <button>x</button>\n</ng-container>\n`,
		);
	});

	it('changes only template literals in ts files', async () => {
		tree.write(
			FILE,
			`${component('<hlm-popover></hlm-popover>')}\nexport const snippet = '<hlm-popover></hlm-popover>';\n`,
		);
		const result = await migrate();
		expect(result).toContain('template: `<ng-container hlmPopover></ng-container>`');
		expect(result).toContain(`export const snippet = '<hlm-popover></hlm-popover>';`);
	});

	it.each([
		['class="mt-2"', 'class applies to the root element, which ng-container does not render'],
		['style="display: block"', 'style applies to the root element, which ng-container does not render'],
		['[class.open]="open"', '[class.open] applies to the root element, which ng-container does not render'],
		['[ngClass]="classes"', '[ngClass] applies to the root element, which ng-container does not render'],
		['[attr.aria-label]="label"', '[attr.aria-label] applies to the root element, which ng-container does not render'],
		['id="settings"', 'id is not an input of HlmPopover'],
		['data-testid="popover"', 'data-testid is not an input of HlmPopover'],
		['(click)="toggle()"', '(click) listens on the root element and never fires on ng-container'],
		['#pop', 'template ref #pop reads the element (a comment node on ng-container); use #pop="hlmPopover"'],
	])('leaves a root with %s as an element', async (attribute, reason) => {
		tree.write(FILE, component(`<hlm-popover ${attribute}><button>x</button></hlm-popover>`));
		expect(reasons()).toEqual([`hlm-popover: ${reason}`]);
		expect(await migrate()).toContain(`<hlm-popover ${attribute}>`);
	});

	it('leaves a root whose exportAs ref the component reads as an element', () => {
		tree.write(
			FILE,
			component(`<hlm-popover #pop="hlmPopover"></hlm-popover>`).replace(
				'export class App {}',
				`export class App { el = viewChild('pop', { read: ElementRef }); }`,
			),
		);
		expect(reasons()).toEqual(['hlm-popover: template ref #pop is queried with { read } in the component']);
	});

	it('leaves a root that renders several children in place, but not counting portal content', () => {
		tree.write(
			FILE,
			component(`
		<hlm-popover><button hlmPopoverTrigger>a</button><span>hint</span></hlm-popover>
		<hlm-popover><button hlmPopoverTrigger>b</button><input /><hlm-popover-content *hlmPopoverPortal="let ctx" /></hlm-popover>
		<hlm-popover><button hlmPopoverTrigger>c</button><hlm-popover-content *hlmPopoverPortal="let ctx">x</hlm-popover-content><ng-template>y</ng-template></hlm-popover>`),
		);
		expect(reasons()).toEqual([
			'hlm-popover: it renders 2 children in place (elements and text); without the wrapper they become separate items of the parent layout',
			'hlm-popover: it renders 2 children in place (elements and text); without the wrapper they become separate items of the parent layout',
		]);
	});

	it.each([
		['apps/app/src/styles.css', 'hlm-popover { display: block; }'],
		['apps/app/src/app/card.scss', '.card [data-slot="popover"] { margin: 0; }'],
		['apps/app/src/app/other.ts', `const el = document.querySelector('hlm-popover');`],
		['apps/app/src/app/other.html', `<div class="*:data-[slot=popover]:block"></div>`],
		['apps/app/src/app/row.html', `<div class="flex [&>hlm-popover]:grow"></div>`],
		['apps/app/src/app/styled.ts', 'styles: [`\n  hlm-popover { display: block; }`]'],
		['apps/e2e/src/app.spec.ts', `await expect(page.locator('main hlm-popover')).toBeVisible();`],
	])('leaves every root of a tag that %s selects', (path, content) => {
		tree.write(FILE, component(`<hlm-popover></hlm-popover>`));
		tree.write(path, content);
		const line = content.startsWith('styles') ? 2 : 1;
		expect(reasons()).toEqual([`hlm-popover: the project selects hlm-popover or its data-slot (${path}:${line})`]);
	});

	it('does not count prose that names a tag as a selector', async () => {
		tree.write(FILE, component(`<hlm-popover></hlm-popover>`));
		tree.write(
			'apps/app/src/app/docs.ts',
			'export const text = `Use <code>hlm-popover</code> as the root. Selector: hlm-popover`;',
		);
		expect(await migrate()).toContain('<ng-container hlmPopover></ng-container>');
	});

	it('leaves roots that are components or style their own element', () => {
		tree.write('libs/ui/dialog/src/lib/hlm-dialog.ts', COMPONENT_DIALOG);
		tree.write(
			FILE,
			component(
				`<hlm-dialog><button>x</button></hlm-dialog><hlm-dropdown-menu><button>y</button></hlm-dropdown-menu>`,
				`${DIALOG_IMPORTS}\nimport { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu';`,
			),
		);
		expect(reasons()).toEqual([
			'hlm-dialog: HlmDialog is a @Component, which always renders its own element (libs/ui/dialog/src/lib/hlm-dialog.ts)',
			'hlm-dropdown-menu: HlmDropdownMenu binds [attr.data-state] on its host, which needs an element (libs/ui/dropdown-menu/src/lib/hlm-dropdown-menu.ts)',
		]);
	});

	it('tells a tag declared twice apart by the entry point the component imports', async () => {
		tree.write(
			FILE,
			component(
				`<hlm-dropdown-menu sideOffset="4"><button hlmDropdownMenuTrigger>x</button></hlm-dropdown-menu>`,
				`import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu-next';`,
			),
		);
		tree.write(
			'apps/app/src/app/unknown.ts',
			component(`<hlm-dropdown-menu></hlm-dropdown-menu>`, `import { Something } from './somewhere';`),
		);

		expect(reasons()).toEqual([
			"hlm-dropdown-menu: hlm-dropdown-menu is declared in several entry points (dropdown-menu, dropdown-menu-next) and the component's imports do not say which one",
		]);
		expect(await migrate()).toContain('<ng-container hlmDropdownMenu sideOffset="4">');
	});

	it('leaves a root whose declaration has no attribute selector, and leaves helm library code alone', () => {
		tree.write(
			'libs/ui/tooltip-next/src/lib/hlm-tooltip.ts',
			DECLARATIONS['libs/ui/tooltip-next/src/lib/hlm-tooltip.ts'].replace(
				`'[hlmTooltip],hlm-tooltip'`,
				`'hlm-tooltip'`,
			),
		);
		tree.write('libs/ui/date-picker/src/lib/hlm-date-picker.ts', component('<hlm-popover></hlm-popover>'));
		tree.write(FILE, component(`<hlm-tooltip></hlm-tooltip>`));

		expect(findRootUsages(tree).map((usage) => `${usage.path}: ${usage.reason}`)).toEqual([
			`${FILE}: HlmTooltip has no [hlmTooltip] selector; regenerate it with the ui generator (libs/ui/tooltip-next/src/lib/hlm-tooltip.ts)`,
		]);
	});

	it.each([
		['^1.11.2', false],
		['^2.0.0', true],
	])('with @spartan-ng/brain %s, moves the legacy popover: %s', async (range, moves) => {
		tree.write('package.json', JSON.stringify({ dependencies: { '@spartan-ng/brain': range } }));
		const legacy = component(
			`<hlm-popover><button hlmPopoverTrigger>Open</button></hlm-popover>`,
			`import { HlmPopoverImports } from '@spartan-ng/helm/popover';`,
		);
		tree.write(FILE, legacy);

		expect(reasons()).toEqual(
			moves
				? []
				: [
						`hlm-popover: HlmPopover needs @spartan-ng/brain 2.0 or later on an ng-container (found ${range}); older brain fails server-side hydration there (NG0500)`,
					],
		);
		const result = await migrate();
		expect(result).toContain(
			moves
				? '<ng-container hlmPopover><button hlmPopoverTrigger>Open</button></ng-container>'
				: '<hlm-popover><button hlmPopoverTrigger>Open</button></hlm-popover>',
		);
	});

	it('counts the inputs a brain root exposes through its own host directives', async () => {
		tree.write(
			FILE,
			component(
				`<hlm-tooltip side="top" [sideOffset]="8" (openChange)="log($event)"><button>x</button></hlm-tooltip>`,
				`import { HlmTooltipImports } from '@spartan-ng/helm/tooltip-next';`,
			),
		);
		expect(await migrate()).toContain(
			'<ng-container hlmTooltip side="top" [sideOffset]="8" (openChange)="log($event)"><button>x</button></ng-container>',
		);
	});

	it.each(Object.entries(BRAIN_EXPOSED))('knows what %s exposes', (key, names) => {
		const [entry, className] = key.split(':');
		const file = `${entry}/src/lib/brn-${entry.replace(/-next$/, '')}.ts`;
		const decorator = decoratorsOf(readFileSync(join(BRAIN, file), 'utf-8')).find(
			(found) => found.className === className,
		);
		expect(exposedBy(hostDirectivesOf(decorator?.metadata ?? ''))).toEqual(names);
	});

	it('moves the dialog-family roots, keeping the inputs and outputs they inherit from brain', async () => {
		tree.write(
			FILE,
			component(
				`
		<hlm-dialog role="alertdialog" [state]="state" (closed)="done($event)"><button hlmDialogTrigger>a</button></hlm-dialog>
		<hlm-alert-dialog aria-label="Delete" (stateChanged)="log($event)"><button>b</button></hlm-alert-dialog>
		<hlm-sheet side="left" [restoreFocus]="false"><button>c</button></hlm-sheet>
		<hlm-drawer direction="right"><button>d</button></hlm-drawer>`,
				DIALOG_IMPORTS,
			),
		);
		expect(reasons()).toEqual([]);
		const result = await migrate();
		expect(result).toContain(
			'<ng-container hlmDialog role="alertdialog" [state]="state" (closed)="done($event)"><button hlmDialogTrigger>a</button></ng-container>',
		);
		expect(result).toContain('<ng-container hlmAlertDialog aria-label="Delete" (stateChanged)="log($event)">');
		expect(result).toContain(
			'<ng-container hlmSheet side="left" [restoreFocus]="false"><button>c</button></ng-container>',
		);
		expect(result).toContain('<ng-container hlmDrawer direction="right"><button>d</button></ng-container>');
	});

	it('names the export of a bare ref on a dialog-family root, and then moves it', async () => {
		tree.write(FILE, component(`<hlm-dialog #dialog><button>x</button></hlm-dialog>`, DIALOG_IMPORTS));
		const once = await migrate();
		expect(once).toContain('<ng-container hlmDialog #dialog="hlmDialog"><button>x</button></ng-container>');
		expect(await migrate()).toBe(once);
	});

	it('names the export of a bare ref on a 1.x component root it cannot move', async () => {
		tree.write('libs/ui/dialog/src/lib/hlm-dialog.ts', COMPONENT_DIALOG);
		tree.write(
			FILE,
			component(`<hlm-sheet #sheet><button>x</button></hlm-sheet>\n<hlm-dialog #d></hlm-dialog>`, DIALOG_IMPORTS),
		);
		const result = await migrate();
		expect(result).toContain('<ng-container hlmSheet #sheet="hlmSheet"><button>x</button></ng-container>');
		expect(result).toContain('<hlm-dialog #d="hlmDialog"></hlm-dialog>');
	});

	it('leaves a root with dir, whose direction would no longer reach the children, but names its ref', async () => {
		tree.write(FILE, component(`<hlm-dialog dir="rtl" #d><button>x</button></hlm-dialog>`, DIALOG_IMPORTS));
		expect(reasons()).toEqual([
			"hlm-dialog: dir sets the direction of the root's children; on ng-container it reaches none of them",
		]);
		expect(await migrate()).toContain('<hlm-dialog dir="rtl" #d="hlmDialog"><button>x</button></hlm-dialog>');
	});

	it('drops an empty overlay written inside a dialog-family root and keeps one with a class', async () => {
		tree.write(
			FILE,
			component(
				`
		<hlm-dialog>
			<hlm-dialog-overlay />
			<button>x</button>
		</hlm-dialog>
		<hlm-sheet><hlm-sheet-overlay></hlm-sheet-overlay><button>y</button></hlm-sheet>
		<hlm-drawer><hlm-drawer-overlay class="bg-black/80" /><button>z</button></hlm-drawer>`,
				DIALOG_IMPORTS,
			),
		);
		const result = await migrate();
		expect(result).toContain('<ng-container hlmDialog>\n\t\t\t<button>x</button>\n\t\t</ng-container>');
		expect(result).toContain('<ng-container hlmSheet><button>y</button></ng-container>');
		expect(result).toContain('<hlm-drawer><hlm-drawer-overlay class="bg-black/80" /><button>z</button></hlm-drawer>');
		expect(reasons()).toEqual([
			'hlm-drawer: it renders 2 children in place (elements and text); without the wrapper they become separate items of the parent layout',
		]);
	});

	it('edits nested dialog roots once each', async () => {
		tree.write(
			FILE,
			component(
				`<hlm-dialog #outer><hlm-dialog-overlay /><hlm-dialog-content *hlmDialogPortal="let ctx"><hlm-dialog #inner><hlm-dialog-overlay /><button>x</button></hlm-dialog></hlm-dialog-content></hlm-dialog>`,
				DIALOG_IMPORTS,
			),
		);
		expect(await migrate()).toContain(
			'<ng-container hlmDialog #outer="hlmDialog"><hlm-dialog-content *hlmDialogPortal="let ctx"><ng-container hlmDialog #inner="hlmDialog"><button>x</button></ng-container></hlm-dialog-content></ng-container>',
		);
	});

	it('leaves a bare ref on a next dialog root alone and the root an element, since it already read the element', async () => {
		const next = component(
			`<hlm-dialog #d><button>x</button></hlm-dialog>`,
			`import { HlmDialogImports } from '@spartan-ng/helm/dialog-next';`,
		);
		tree.write(FILE, next);
		expect(reasons()).toEqual([
			'hlm-dialog: template ref #d reads the element (a comment node on ng-container); use #d="hlmDialog"',
		]);
		expect(await migrate()).toBe(next);
	});

	it('does not name refs when it cannot tell which dialog declaration a component uses', async () => {
		const unknown = component(
			`<hlm-dialog #d><button>x</button></hlm-dialog>`,
			`import { Something } from './somewhere';`,
		);
		tree.write(FILE, unknown);
		expect(await migrate()).toBe(unknown);
	});

	it.each([
		['@ViewChild', "@ViewChild('pop', { read: ElementRef }) pop!: ElementRef;"],
		['@ViewChildren', "@ViewChildren('pop', { read: ElementRef }) pops!: QueryList<ElementRef>;"],
		['@ContentChild', "@ContentChild('pop', { read: ElementRef }) pop!: ElementRef;"],
	])('leaves a root whose ref a %s decorator reads with { read }', (_, query) => {
		tree.write(
			FILE,
			component(`<hlm-popover #pop="hlmPopover"><button>x</button></hlm-popover>`).replace(
				'export class App {}',
				`export class App {\n\t${query}\n}`,
			),
		);
		expect(reasons()).toEqual(['hlm-popover: template ref #pop is queried with { read } in the component']);
	});

	it.each([
		[
			'a @for block',
			`@for (item of items; track item) {<button hlmPopoverTrigger>{{ item }}</button>}`,
			'it renders a @for block in place; without the wrapper each repeated node becomes a separate item of the parent layout',
		],
		[
			'text next to an element',
			`Hi <button hlmPopoverTrigger>x</button>`,
			'it renders 2 children in place (elements and text); without the wrapper they become separate items of the parent layout',
		],
		[
			'an interpolation next to an element',
			`{{ label }}<button hlmPopoverTrigger>x</button>`,
			'it renders 2 children in place (elements and text); without the wrapper they become separate items of the parent layout',
		],
	])('leaves a root that renders %s in place', (_, content, reason) => {
		tree.write(FILE, component(`<hlm-popover>${content}</hlm-popover>`));
		expect(reasons()).toEqual([`hlm-popover: ${reason}`]);
	});

	it('moves a root whose only content sits in @if branches and comments', async () => {
		tree.write(
			FILE,
			component(
				`<hlm-popover><!-- note -->@if (ready) {<button hlmPopoverTrigger>a</button>} @else {<span>b</span>}</hlm-popover>`,
			),
		);
		expect(reasons()).toEqual([
			'hlm-popover: it renders 2 children in place (elements and text); without the wrapper they become separate items of the parent layout',
		]);
		tree.write(
			FILE,
			component(`<hlm-popover><!-- note -->@if (ready) {<button hlmPopoverTrigger>a</button>}</hlm-popover>`),
		);
		expect(reasons()).toEqual([]);
	});

	it.each([
		['^1.11.2', false],
		['~1.0.0-alpha.400', false],
		['^2.0.0', true],
		['2.0.0-alpha.3', true],
		['workspace:*', true],
	])('with @spartan-ng/brain %s, moves the dialog roots: %s, and names their refs either way', async (range, moves) => {
		tree.write('package.json', JSON.stringify({ dependencies: { '@spartan-ng/brain': range } }));
		tree.write(
			FILE,
			component(
				`<hlm-dialog #d><button>x</button></hlm-dialog>\n<hlm-popover><button>y</button></hlm-popover>`,
				`${DIALOG_IMPORTS}\nimport { HlmPopoverImports } from '@spartan-ng/helm/popover-next';`,
			),
		);
		expect(reasons()).toEqual(
			moves
				? []
				: [
						`hlm-dialog: HlmDialog needs @spartan-ng/brain 2.0 or later on an ng-container (found ${range}); older brain fails server-side hydration there (NG0500)`,
					],
		);
		const result = await migrate();
		expect(result).toContain(moves ? '<ng-container hlmDialog #d="hlmDialog">' : '<hlm-dialog #d="hlmDialog">');
		expect(result).toContain('<ng-container hlmPopover><button>y</button></ng-container>');
	});

	it.each(Object.entries(BRAIN_INHERITED))('knows what %s inherits', (key, names) => {
		const [entry, className] = key.split(':');
		const read = (file: string, name: string) =>
			decoratorsOf(readFileSync(join(BRAIN, file), 'utf-8')).find((found) => found.className === name);
		const own = read(`${entry}/src/lib/brn-${entry}.ts`, className);
		const base = own?.base === 'BrnDialog' ? read('dialog/src/lib/brn-dialog.ts', 'BrnDialog') : undefined;
		expect([...membersOf(base?.body ?? ''), ...membersOf(own?.body ?? '')].sort()).toEqual([...names].sort());
	});

	it('prints the roots it left and why', async () => {
		const warn = vi.spyOn(logger, 'warn').mockImplementation(() => undefined);
		tree.write(FILE, component(`\n<hlm-popover class="x"></hlm-popover>`));
		await migrate();
		expect(warn).toHaveBeenCalledWith('Left 1 root part(s) as elements:');
		expect(warn).toHaveBeenCalledWith(
			`  ${FILE}:8 <hlm-popover>: class applies to the root element, which ng-container does not render`,
		);
		warn.mockRestore();
	});
});
