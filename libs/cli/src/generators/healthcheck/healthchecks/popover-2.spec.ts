import { type Tree, updateJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { HealthcheckStatus } from '../healthchecks';
import map from '../migrations/popover-1x.json';
import { runHealthcheck } from '../utils/runner';
import { findPopoverMigrations, popover2Healthcheck, POPOVER_ROWS_COVERED } from './popover-2';

const FILE = 'libs/my-lib/src/example.component.html';

describe('popover 2.0 healthcheck', () => {
	let tree: Tree;

	const setBrainVersion = (version: string) =>
		updateJson(tree, 'package.json', (json) => ({ ...json, dependencies: { '@spartan-ng/brain': version } }));
	const run = () => runHealthcheck(tree, popover2Healthcheck, '@spartan-ng/helm');
	const fix = async () => {
		if (!('fix' in popover2Healthcheck)) throw new Error('Expected the popover healthcheck to be fixable.');
		await popover2Healthcheck.fix(tree, { importAlias: '@spartan-ng/helm' });
		return tree.read(FILE, 'utf-8') ?? '';
	};
	const rowsFound = (text: string) => findPopoverMigrations(text).map((finding) => finding.row);

	beforeEach(() => {
		tree = createTreeWithEmptyWorkspace();
		setBrainVersion('^2.0.0');
	});

	it.each([
		['the content of a helm combobox', '<div *brnPopoverContent hlmComboboxContent></div>'],
		['a class in the microsyntax', `<div *brnPopoverContent="let ctx; class: 'p-4'"></div>`],
	])('reports %s and leaves it', (_, template) => {
		const findings = findPopoverMigrations(template);
		expect(findings.filter(({ row }) => row === 'content-structural').map(({ edits }) => edits)).toEqual([undefined]);
	});

	it('looks for every row of the map that is not "nothing", and for no row the map lacks', () => {
		const toMigrate = map.rows.filter((row) => row.by !== 'nothing' && row.by !== 'notice').map((row) => row.id);
		expect([...new Set(POPOVER_ROWS_COVERED)].sort()).toEqual(toMigrate.sort());
	});

	it('is skipped before 2.0, where the new popover does not exist', async () => {
		setBrainVersion('^1.4.0');
		tree.write(FILE, `<brn-popover offsetX="4"></brn-popover>`);

		const report = await run();

		expect(report.status).toBe(HealthcheckStatus.Skipped);
		expect(await fix()).toContain('offsetX="4"');
	});

	it('runs on a 2.0 prerelease', async () => {
		setBrainVersion('2.0.0-next.3');
		tree.write(FILE, `<brn-popover offsetX="4"></brn-popover>`);

		expect((await run()).status).toBe(HealthcheckStatus.Failure);
	});

	it('reads and changes inputs whose value has no quotes', async () => {
		tree.write(FILE, '<div #pop=brnPopover brnPopover id=a offsetX=8 state=open></div><p (click)="pop.open()"></p>');

		expect(await fix()).toBe(
			'<div #pop=brnPopover brnPopover id=a alignOffset=8 defaultOpen></div><p (click)="pop.api.open()"></p>',
		);
	});

	it.each([
		// 1.x reads a literal once, so the popover can still be closed. A bound open could never be.
		['<div brnPopover state="open" align="end"></div>', '<div brnPopover defaultOpen align="end"></div>'],
		['<hlm-popover state="open"></hlm-popover>', '<hlm-popover defaultOpen></hlm-popover>'],
		['<div brnPopover state="closed" align="end"></div>', '<div brnPopover align="end"></div>'],
	])('keeps a popover that manages itself: %s', async (template, migrated) => {
		tree.write(FILE, template);

		expect(await fix()).toBe(migrated);
		expect((await run()).status).toBe(HealthcheckStatus.Success);
	});

	it.each(['[state]="state()"', '[state]="open"', `[state]="'open'"`, 'state="{{ state }}"'])(
		'leaves the bound %s to a person, and names the output it needs',
		async (state) => {
			const template = `<div brnPopover ${state}></div>`;
			tree.write(FILE, template);

			const report = await run();

			expect(report.fixable).toBe(false);
			expect(report.issues?.[0].details).toContain('[root-state]');
			expect(report.issues?.[0].details).toContain('(openChange)');
			expect(await fix()).toBe(template);
		},
	);

	it('names the file, the line, the row and what to do', async () => {
		tree.write(FILE, `<div>\n<div hlmPopover [closeOnOutsidePointerEvents]="true"></div>\n</div>`);

		const report = await run();

		expect(report.fixable).toBe(false);
		expect(report.issues).toHaveLength(1);
		expect(report.issues?.[0].details).toContain(`${FILE}:2 [closeOnOutsidePointerEvents] removed in 2.0.`);
		expect(report.issues?.[0].details).toContain(
			"call cancel() when details.open is false and details.reason is 'outside-press'",
		);
		expect(report.issues?.[0].details).toContain('[root-close-on-outside]');
	});

	it('points a CDK block scroll strategy at scrollBehavior block and leaves the binding alone', async () => {
		const template = `<div hlmPopover [scrollStrategy]="blockScroll"></div>`;
		tree.write(FILE, template);

		const report = await run();

		expect(report.fixable).toBe(false);
		expect(report.issues).toHaveLength(1);
		expect(report.issues?.[0].details).toContain(`${FILE}:1 [scrollStrategy] becomes scrollBehavior.`);
		expect(report.issues?.[0].details).toContain('For a CDK block strategy');
		expect(report.issues?.[0].details).toContain('use scrollBehavior="block"');
		expect(report.issues?.[0].details).not.toContain('[modal]');
		expect(report.issues?.[0].details).toContain('[root-scroll-strategy]');
		expect(await fix()).toBe(template);
	});

	it('makes the mechanical changes and leaves a file with nothing more to report', async () => {
		tree.write(
			FILE,
			`
			<brn-popover #pop="brnPopover" [offsetX]="8" state="open" (stateChanged)="isOpen = $event === 'open'">
				<button brnPopoverTrigger [type]="kind" class="data-[state=open]:bg-accent">Open</button>
				<div *brnPopoverContent="let ctx" class="data-[state=open]:animate-in data-[state=closed]:animate-out">
					<button (click)="ctx.close()">Done</button>
				</div>
			</brn-popover>
			<button (click)="pop.open()">Open from outside</button>
			`,
		);

		const report = await run();
		expect(report.fixable).toBe(true);

		const fixed = await fix();
		expect(fixed).toContain(
			`<brn-popover #pop="brnPopover" [alignOffset]="8" defaultOpen (openChange)="isOpen = $event">`,
		);
		expect(fixed).toContain(`<button brnPopoverTrigger [attr.type]="kind" class="data-popup-open:bg-accent">`);
		expect(fixed).toContain(
			`<div *brnPopoverPortal="let ctx" brnPopoverPopup class="data-open:animate-in data-closed:animate-out">`,
		);
		expect(fixed).toContain(`(click)="pop.api.open()"`);
		expect((await run()).status).toBe(HealthcheckStatus.Success);
	});

	it('uses the helm spelling for a helm popover', async () => {
		tree.write(FILE, `<hlm-popover #pop="hlmPopover"><p>x</p></hlm-popover><button (click)="pop.open()"></button>`);

		const fixed = await fix();

		expect(fixed).toContain(`<hlm-popover #pop="hlmPopover"><p>x</p></hlm-popover>`);
		expect(fixed).toContain(`(click)="pop.popover.open()"`);
	});

	it.each(['hlm-popover', 'brn-popover', 'div hlmPopover', 'div brnPopover'])(
		'leaves the calls of a bare reference on <%s> alone: it is the element, in 1.x too',
		async (root) => {
			const template = `<${root} #pop></${root.split(' ')[0]}><button (click)="pop.open()"></button>`;
			tree.write(FILE, template);

			expect((await run()).status).toBe(HealthcheckStatus.Success);
			expect(await fix()).toBe(template);
		},
	);

	describe('the <hlm-popover> element', () => {
		it('keeps the element of a root and rewrites its inputs and outputs', async () => {
			tree.write(
				FILE,
				`<hlm-popover side="top" [offsetX]="4" (stateChanged)="on($event === 'open')">
					<button hlmPopoverTrigger>Open</button>
					<hlm-popover-content *hlmPopoverPortal="let ctx">x</hlm-popover-content>
				</hlm-popover>`,
			);

			const fixed = await fix();

			expect(fixed).toContain(`<hlm-popover side="top" [alignOffset]="4" (openChange)="on($event)">`);
			expect(fixed).toContain(`</hlm-popover-content>\n\t\t\t\t</hlm-popover>`);
		});

		it.each([
			['a class', `<hlm-popover class="ms-auto"><button hlmPopoverTrigger></button></hlm-popover>`],
			['a style', `<hlm-popover [style.width.px]="w"><button hlmPopoverTrigger></button></hlm-popover>`],
			['a DOM listener', `<hlm-popover (mouseleave)="x()"><button hlmPopoverTrigger></button></hlm-popover>`],
			['several children', `<hlm-popover><span>Name</span><button hlmPopoverTrigger></button></hlm-popover>`],
			['text beside the trigger', `<hlm-popover>Name <button hlmPopoverTrigger></button></hlm-popover>`],
			['a control-flow block', `<hlm-popover>@if (a) {<button hlmPopoverTrigger></button>}</hlm-popover>`],
		])('leaves a root with %s alone', async (_, template) => {
			tree.write(FILE, template);

			expect((await run()).status).toBe(HealthcheckStatus.Success);
			expect(await fix()).toBe(template);
		});

		it('rewrites the content of a root and not the root', async () => {
			tree.write(
				FILE,
				`<hlm-popover><button hlmPopoverTrigger></button><div *brnPopoverContent="let ctx">x</div><!-- note --></hlm-popover>`,
			);

			expect(await fix()).toMatch(/^<hlm-popover><button hlmPopoverTrigger>/);
		});

		it('leaves nested roots alone', async () => {
			tree.write(
				FILE,
				`<hlm-popover><hlm-popover-content *hlmPopoverPortal><hlm-popover><button hlmPopoverTrigger></button></hlm-popover></hlm-popover-content></hlm-popover>`,
			);

			expect(await fix()).toBe(
				`<hlm-popover><hlm-popover-content *hlmPopoverPortal><hlm-popover><button hlmPopoverTrigger></button></hlm-popover></hlm-popover-content></hlm-popover>`,
			);
		});

		it('leaves a self-closing root and an attribute root alone', async () => {
			tree.write(FILE, `<hlm-popover sideOffset="4" /><div hlmPopover class="x"></div>`);

			expect(await fix()).toBe(`<hlm-popover sideOffset="4" /><div hlmPopover class="x"></div>`);
		});
	});

	it('renames restoreFocus to finalFocus, bound or not', async () => {
		tree.write(FILE, `<brn-popover restoreFocus="false"></brn-popover><div hlmPopover [restoreFocus]="keep"></div>`);

		const fixed = await fix();

		expect(fixed).toContain('<brn-popover finalFocus="false">');
		expect(fixed).toContain('<div hlmPopover [finalFocus]="keep">');
	});

	it('reports what needs a decision and does not touch it', async () => {
		const template = `
			<brn-popover #pop="brnPopover" [state]="state()" (stateChanged)="changed($event)" (closed)="done($event)" autoFocus="false" role="menu">
				<ng-template brnPopoverContent [context]="data"></ng-template>
				<div *brnPopoverContent="let ctx"><button (click)="ctx.close('saved')"></button></div>
			</brn-popover>
			<button [brnPopoverTriggerFor]="pop" (click)="pop.toggle(); pop.close()"></button>
		`;
		tree.write(FILE, template);

		expect(rowsFound(template).sort()).toEqual(
			[
				'api-close',
				'api-toggle',
				'content-context',
				'content-structural',
				'ctx-close',
				'root-auto-focus',
				'root-closed',
				'root-role',
				'root-state',
				'root-state-changed',
				'trigger-for',
			].sort(),
		);
		const fixed = await fix();
		expect(fixed).toContain(`[state]="state()" (stateChanged)="changed($event)" (closed)="done($event)"`);
		expect(fixed).toContain(`ctx.close('saved')`);
	});

	it('reports a portal written inside a <form>, and not one outside it', () => {
		const portal = `<div hlmPopover><hlm-popover-content *hlmPopoverPortal="let ctx"><input name="a" ngModel /></hlm-popover-content></div>`;
		expect(rowsFound(`<form #f="ngForm">${portal}</form>`)).toEqual(['form-isolation']);
		expect(rowsFound(`<form></form>${portal}`)).toEqual([]);
		expect(rowsFound(`<form><ng-template brnPopoverPortal><div brnPopoverPopup></div></ng-template></form>`)).toEqual([
			'form-isolation',
		]);
	});

	it('leaves brain-only rows alone on a helm popover', () => {
		expect(rowsFound(`<div hlmPopover role="menu" id="a"></div>`)).toEqual([]);
		expect(rowsFound(`<brn-popover role="menu" id="a"></brn-popover>`).sort()).toEqual(['root-id', 'root-role']);
	});

	it('does not flag other elements or a migrated popover', () => {
		const template = `
			<hlm-dialog state="open" (closed)="done()" [offsetX]="2"></hlm-dialog>
			<button [type]="kind" class="data-[state=open]:bg-accent"></button>
			<brn-popover #pop [open]="isOpen()" (openChange)="isOpen.set($event)" [alignOffset]="4" [modal]="true">
				<button brnPopoverTrigger type="submit" id="t" class="data-popup-open:bg-accent"></button>
				<div *brnPopoverPortal="let ctx" brnPopoverPopup id="c" class="data-open:animate-in">
					<button (click)="ctx.close(); pop.api.open()"></button>
				</div>
			</brn-popover>
		`;

		expect(rowsFound(template)).toEqual([]);
	});

	it('renames the exported names in files that import the brain popover', async () => {
		const file = 'libs/my-lib/src/config.ts';
		tree.write(
			file,
			`import { type BrnPopoverAlign, type BrnPopoverConfig, provideBrnPopoverConfig, injectBrnPopoverConfig } from '@spartan-ng/brain/popover';
			const align: BrnPopoverAlign = 'start';
			const offsetX = 2;
			export const a = provideBrnPopoverConfig({ align, offsetX: 4 });
			export const b = provideBrnPopoverConfig({ offsetX });
			export const c = () => injectBrnPopoverConfig();
			`,
		);

		await fix();
		const fixed = tree.read(file, 'utf-8') ?? '';

		expect(fixed).toContain(
			`import { type BrnAlign, type BrnPopoverConfig, provideBrnPopoverConfig, injectBrnPopoverConfig }`,
		);
		expect(fixed).toContain(`const align: BrnAlign = 'start';`);
		expect(fixed).toContain(`provideBrnPopoverConfig({ align, alignOffset: 4 })`);
		expect(fixed).toContain(`provideBrnPopoverConfig({ alignOffset: offsetX })`);
		expect(rowsFound(fixed)).toEqual(['sym-inject-config']);
	});

	it('makes the type of a config variable partial, once', async () => {
		const file = 'libs/my-lib/src/typed-config.ts';
		tree.write(
			file,
			`import { type BrnPopoverConfig, provideBrnPopoverConfig } from '@spartan-ng/brain/popover';
			const config: BrnPopoverConfig = { align: 'start', sideOffset: 4 };
			export const read = (value: BrnPopoverConfig) => value.align;
			export const a = provideBrnPopoverConfig(config);
			`,
		);

		await fix();
		await fix();
		const fixed = tree.read(file, 'utf-8') ?? '';

		expect(fixed).toContain(`const config: Partial<BrnPopoverConfig> = {`);
		expect(fixed).toContain(`(value: BrnPopoverConfig) =>`);
		expect(rowsFound(fixed)).toEqual(['sym-config-type']);
	});

	it('renames offsetX in a typed config object', async () => {
		const file = 'libs/my-lib/src/typed-offset.ts';
		tree.write(
			file,
			`import type { BrnPopoverConfig } from '@spartan-ng/brain/popover';
			const offsetX = 1;
			const a: BrnPopoverConfig = { align: 'start', offsetX: 4 };
			const b: BrnPopoverConfig = { offsetX };
			const other = { offsetX: 2 };
			`,
		);

		await fix();
		await fix();
		const fixed = tree.read(file, 'utf-8') ?? '';

		expect(fixed).toContain(`const a: Partial<BrnPopoverConfig> = { align: 'start', alignOffset: 4 };`);
		expect(fixed).toContain(`const b: Partial<BrnPopoverConfig> = { alignOffset: offsetX };`);
		expect(fixed).toContain(`const other = { offsetX: 2 };`);
		expect(rowsFound(fixed)).toEqual([]);
	});

	it.each([
		['an aliased import', `import { type BrnPopoverConfig as Config } from '@spartan-ng/brain/popover';`, ''],
		['a type argument', '', `const map = new Map<string, BrnPopoverConfig>();`],
		['a return type', '', `const make = (): BrnPopoverConfig => ({ align: 'start' });`],
		['satisfies', '', `const config = { align: 'start' } satisfies BrnPopoverConfig;`],
		['an array', '', `const configs: BrnPopoverConfig[] = [];`],
		['a union', '', `let config: BrnPopoverConfig | null = null;`],
		['a parameter', '', `const read = (value: BrnPopoverConfig) => value.align;`],
		['a parameter with a default', '', `const read = (value: BrnPopoverConfig = {}) => value.align;`],
		['a member of a type', '', `type Options = { name: string, config: BrnPopoverConfig, open: boolean };`],
	])('reports the config type that it does not change: %s', async (_form, imports, code) => {
		const file = 'libs/my-lib/src/reported-config.ts';
		const source = `${imports || `import type { BrnPopoverConfig } from '@spartan-ng/brain/popover';`}\n${code}\n`;
		tree.write(file, source);

		expect(rowsFound(source)).toEqual(['sym-config-type']);
		await fix();
		expect(tree.read(file, 'utf-8')).toBe(source);
	});

	it.each([
		['reads a removed key', `const read = (value: BrnPopoverConfig) => value.offsetX;`],
		[
			'is called with some of the keys',
			`const read = (value: BrnPopoverConfig) => value.align;\nread({ align: 'start' });`,
		],
		['is optional', `function read(id: string, value?: BrnPopoverConfig) {}`],
		['is a union', `const read = (value: BrnPopoverConfig | null) => value?.align;`],
		['is in a constructor', `class Reader { constructor(private readonly config: BrnPopoverConfig) {} }`],
		['has a default value', `const read = (value: BrnPopoverConfig = {}) => value.align;`],
	])('fails for a parameter of the config type that %s', async (_form, code) => {
		tree.write(
			'libs/my-lib/src/parameter.ts',
			`import type { BrnPopoverConfig } from '@spartan-ng/brain/popover';\n${code}\n`,
		);

		expect((await run()).status).toBe(HealthcheckStatus.Failure);
	});

	it('says that the config type changed, because its name did not', async () => {
		tree.write(FILE, '');
		tree.write(
			'libs/my-lib/src/parameter.ts',
			`import type { BrnPopoverConfig } from '@spartan-ng/brain/popover';\nconst read = (value: BrnPopoverConfig) => value.align;\n`,
		);

		const details = (await run()).issues?.map((issue) => issue.details).join('\n');

		expect(details).toContain('libs/my-lib/src/parameter.ts:2 BrnPopoverConfig changed in 2.0.');
	});

	it('does not report a re-export of the config type', () => {
		expect(rowsFound(`export type { BrnPopoverConfig } from '@spartan-ng/brain/popover';`)).toEqual([]);
	});

	it('does not report the plain import or a partial config type', () => {
		expect(
			rowsFound(`import {
				type BrnPopoverConfig,
			} from '@spartan-ng/brain/popover';
			const config: Partial<BrnPopoverConfig> = {};
			const configs: Array< Partial< BrnPopoverConfig > > = [];`),
		).toEqual([]);
	});

	it('ignores the same names in a file that does not import the brain popover', () => {
		expect(rowsFound(`import { BrnPopoverConfig } from './mine'; const x: BrnPopoverConfig = {};`)).toEqual([]);
	});

	it.each(['brnSelect', 'brnSelectMultiple'])('leaves what a 1.x %s took from its popover to Select 2.0', (select) => {
		const inputs =
			'state="open" (stateChanged)="a()" (closed)="b()" offsetX="4" closeOnOutsidePointerEvents="false" [scrollStrategy]="s"';

		expect(
			rowsFound(`<div brnPopover ${select} ${inputs}><div brnSelectContent *brnPopoverContent></div></div>`),
		).toEqual([]);
		expect(rowsFound(`<div brnPopover ${select} restoreFocus="a"></div>`)).toEqual(['root-restore-focus']);
	});

	it('takes a reference with the name of a select part for no select', () => {
		expect(
			rowsFound(
				'<div brnPopover #brnSelect="brnPopover" offsetX="1"><b #brnSelectContent *brnPopoverContent></b></div>',
			),
		).toEqual(['root-offset-x', 'content-structural']);
	});

	it('skips the helm components the CLI generated', async () => {
		tree.write('libs/ui/popover/src/lib/hlm-popover.ts', `// <brn-popover offsetX="4"></brn-popover>`);
		tree.write(
			'libs/ui/select/src/lib/hlm-select.ts',
			`import { provideBrnPopoverDefaultOptions } from '@spartan-ng/brain/popover';`,
		);

		expect((await run()).status).toBe(HealthcheckStatus.Success);
	});
});
