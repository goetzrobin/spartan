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

	it('names the file, the line, the row and what to do', async () => {
		tree.write(FILE, `<div>\n<hlm-popover [closeOnOutsidePointerEvents]="true"></hlm-popover>\n</div>`);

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
		const template = `<hlm-popover [scrollStrategy]="blockScroll"></hlm-popover>`;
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
			`<brn-popover #pop="brnPopover" [alignOffset]="8" [open]="true" (openChange)="isOpen = $event">`,
		);
		expect(fixed).toContain(`<button brnPopoverTrigger [attr.type]="kind" class="data-popup-open:bg-accent">`);
		expect(fixed).toContain(
			`<div *brnPopoverPortal="let ctx" brnPopoverContent class="data-open:animate-in data-closed:animate-out">`,
		);
		expect(fixed).toContain(`(click)="pop.api.open()"`);
		expect((await run()).status).toBe(HealthcheckStatus.Success);
	});

	it('uses the helm spelling for a helm popover', async () => {
		tree.write(FILE, `<hlm-popover #pop><p>x</p></hlm-popover><button (click)="pop.open()"></button>`);

		expect(await fix()).toContain(`(click)="pop.popover.open()"`);
	});

	it('renames restoreFocus to finalFocus, bound or not', async () => {
		tree.write(
			FILE,
			`<brn-popover restoreFocus="false"></brn-popover><hlm-popover [restoreFocus]="keep"></hlm-popover>`,
		);

		const fixed = await fix();

		expect(fixed).toContain('<brn-popover finalFocus="false">');
		expect(fixed).toContain('<hlm-popover [finalFocus]="keep">');
	});

	it('reports what needs a decision and does not touch it', async () => {
		const template = `
			<brn-popover #pop [state]="state()" (stateChanged)="changed($event)" (closed)="done($event)" autoFocus="false" role="menu">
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

	it('leaves brain-only rows alone on a helm popover', () => {
		expect(rowsFound(`<hlm-popover role="menu" id="a"></hlm-popover>`)).toEqual([]);
		expect(rowsFound(`<brn-popover role="menu" id="a"></brn-popover>`).sort()).toEqual(['root-id', 'root-role']);
	});

	it('does not flag other elements or a migrated popover', () => {
		const template = `
			<hlm-dialog state="open" (closed)="done()" [offsetX]="2"></hlm-dialog>
			<button [type]="kind" class="data-[state=open]:bg-accent"></button>
			<brn-popover #pop [open]="isOpen()" (openChange)="isOpen.set($event)" [alignOffset]="4" [modal]="true">
				<button brnPopoverTrigger type="submit" id="t" class="data-popup-open:bg-accent"></button>
				<div *brnPopoverPortal="let ctx" brnPopoverContent id="c" class="data-open:animate-in">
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
			`import { type BrnAlign, type BrnPopoverSettings, provideBrnPopoverConfig, injectBrnPopoverConfig }`,
		);
		expect(fixed).toContain(`const align: BrnAlign = 'start';`);
		expect(fixed).toContain(`provideBrnPopoverConfig({ align, alignOffset: 4 })`);
		expect(fixed).toContain(`provideBrnPopoverConfig({ alignOffset: offsetX })`);
		expect(rowsFound(fixed)).toEqual(['sym-inject-config']);
	});

	it('ignores the same names in a file that does not import the brain popover', () => {
		expect(rowsFound(`import { BrnPopoverConfig } from './mine'; const x: BrnPopoverConfig = {};`)).toEqual([]);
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
