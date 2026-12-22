import { type Tree, writeJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { HealthcheckStatus } from '../healthchecks';
import map from '../migrations/tooltip-1x.json';
import { describeFinding, rowsById } from '../utils/overlay-migration';
import { runHealthcheck } from '../utils/runner';
import {
	findMultipleSelects,
	findRemovedNames,
	REMOVED_NAMES_MAPS,
	REMOVED_NAMES_ROWS,
	removedNames2Healthcheck,
} from './removed-names-2';
import { findTooltipMigrations, tooltip2Healthcheck, TOOLTIP_ROWS_COVERED } from './tooltip-2';

const rowsOf = (text: string) => findTooltipMigrations(text).map(({ row }) => row);

describe('Tooltip 2.0', () => {
	it.each([
		'<button hlmTooltip="Save"></button>',
		'<button [hlmTooltip]="label()"></button>',
		'<button brnTooltip="Save"></button>',
		'<button [brnTooltip]="template"></button>',
	])('reports the text of %s, which 2.0 does not show', (template) => {
		expect(rowsOf(template)).toEqual(['text-input']);
	});

	it('reports the inputs and outputs beside the text', () => {
		const inputs =
			'position="left" [showDelay]="1" hideDelay="2" [tooltipDisabled]="off" sideOffset="4" (show)="a()" (hide)="b()"';

		expect(rowsOf(`<b hlmTooltip="x" ${inputs}></b>`)).toEqual([
			'text-input',
			'position',
			'trigger-show-delay',
			'trigger-hide-delay',
			'tooltip-disabled',
			'side-offset',
			'show-hide',
			'show-hide',
		]);
	});

	it.each(['constructor', 'toString', '[valueOf]', '(hasOwnProperty)', '__proto__'])(
		'takes the attribute %s beside a text for no input',
		(name) => {
			expect(rowsOf(`<b hlmTooltip="x" ${name}="1"></b>`)).toEqual(['text-input']);
		},
	);

	it('leaves the tooltips of 2.0 and other elements alone', () => {
		const root =
			'<ng-container hlmTooltip side="right" sideOffset="4"><button hlmTooltipTrigger delay="1"></button></ng-container>';

		expect(
			rowsOf(`${root}<ng-container hlmTooltip=""></ng-container><app-marker position="left" (show)="a()" />`),
		).toEqual([]);
	});

	it('reports the names that code imports', () => {
		expect(rowsOf('provideBrnTooltipDefaultOptions({}); injectBrnTooltipDefaultOptions(); BrnTooltipContent;')).toEqual(
			['content-component', 'default-options', 'sym-inject-default-options'],
		);
	});

	it('names only rows of the map', () => {
		const ids = map.rows.map(({ id }) => id);

		expect(TOOLTIP_ROWS_COVERED.filter((id) => !ids.includes(id))).toEqual([]);
	});
});

describe('Names 2.0 does not have', () => {
	const rowsIn = (text: string) => findRemovedNames(text).map(({ map, row }) => `${map}:${row}`);

	it.each([
		['<hlm-sheet [state]="s"></hlm-sheet>', 'sheet:root-state'],
		['<div hlmDialog state="open"></div>', 'dialog:root-state'],
		['<hlm-drawer state="open"></hlm-drawer>', 'dialog:root-state'],
		['<hlm-sheet (stateChanged)="x($event)"></hlm-sheet>', 'sheet:state-changed'],
		['<hlm-alert-dialog (closed)="x($event)"></hlm-alert-dialog>', 'dialog:root-closed'],
		['<hlm-tabs tab="a"></hlm-tabs>', 'tabs:value-controlled'],
		['<hlm-tabs (tabChange)="x($event)"></hlm-tabs>', 'tabs:value-controlled'],
		['<div brnTabs="a"></div>', 'tabs:value-controlled'],
		['<div [(brnTabs)]="a"></div>', 'tabs:value-controlled'],
		['<button [hlmAlertDialogTriggerFor]="d"></button>', 'dialog:trigger-for'],
		['<button [brnSheetTriggerFor]="d"></button>', 'sheet:trigger-for'],
		['<brn-collapsible [(expanded)]="e"></brn-collapsible>', 'collapsible:open-inputs'],
		['<button hlmToggle state="on"></button>', 'toggle:state-input'],
		['<button brnToggle (stateChange)="x($event)"></button>', 'toggle:state-change-output'],
		['<hlm-toggle-group type="multiple"></hlm-toggle-group>', 'toggle-group:type-input'],
		['injectBrnDialogContext<Data>({ optional: true })', 'dialog:context-options'],
	])('reports %s with the row %s', (text, row) => {
		expect(rowsIn(text)).toEqual([row]);
	});

	it('says what 2.0 has in place of a name that has no new one, on the first line', () => {
		const finding = { row: 'type-input', line: 1, found: 'type' };

		expect(describeFinding(REMOVED_NAMES_MAPS['toggle-group'], 'a.html', finding)).toMatch(
			/^a\.html:1 type changed in 2\.0: multiple = input.* As multiple in Base UI\. Fix: .*\[type-input\]\.$/m,
		);
	});

	it('names only rows that their maps have', () => {
		expect(REMOVED_NAMES_ROWS.filter(({ map, row }) => !REMOVED_NAMES_MAPS[map].has(row))).toEqual([]);
	});

	it.each([
		['<hlm-select-multiple></hlm-select-multiple>', '`<hlm-select multiple>`'],
		['<div brnSelectMultiple></div>', '`brnSelect multiple`'],
		['<div hlmSelectMultiple></div>', '`hlmSelect multiple`'],
	])('reports %s with the step %s', (text, step) => {
		expect(findMultipleSelects(text).map((select) => `\`${select.step}\``)).toEqual([step]);
	});

	it('says in the health check how to write a multiple select', async () => {
		const tree: Tree = createTreeWithEmptyWorkspace();
		writeJson(tree, 'package.json', { dependencies: { '@spartan-ng/brain': '^2.0.0' } });
		tree.write('app/page.html', '<p></p>\n<hlm-select-multiple></hlm-select-multiple>');

		const { issues, fixable } = await runHealthcheck(tree, removedNames2Healthcheck, '@spartan-ng/helm');

		expect(issues?.map(({ details }) => details)).toEqual([
			'app/page.html:2 hlm-select-multiple was removed in 2.0. The select has a multiple input, as in Base UI. Fix: write `<hlm-select multiple>` in its place.',
		]);
		expect(fixable).toBe(false);
	});

	it('leaves the code of 2.0 and other elements alone', () => {
		const templates =
			'<hlm-sheet [open]="o"></hlm-sheet><hlm-tabs value="a"></hlm-tabs><div brnTabs value="a"></div>' +
			'<button hlmToggle type="button" pressed></button><hlm-toggle-group multiple></hlm-toggle-group>' +
			'<app-map [state]="s" tab="1" expanded (closed)="c()" />';

		expect(
			rowsIn(
				`${templates}; x(injectBrnDialogContext<A>(), inject<B>(TOKEN)); injectBrnDialogContext( )\nopen = signal<boolean>(false)`,
			),
		).toEqual([]);
		expect(rowsIn('a = injectBrnDialogContext<A>()\nopen = signal<boolean>(false)')).toEqual([]);
		expect(rowsIn(templates)).toEqual([]);
		expect(findMultipleSelects(templates)).toEqual([]);
	});
});

describe('the messages of both, whole, in the fence grammar', () => {
	const tooltip = rowsById(map);

	it.each([
		...TOOLTIP_ROWS_COVERED.map((row) => ['tooltip', row, tooltip] as const),
		...REMOVED_NAMES_ROWS.map(({ map: name, row }) => [name, row, REMOVED_NAMES_MAPS[name]] as const),
	])('%s: %s', (_, row, rows) => {
		const finding = { row, line: 3, found: '[found]' };

		for (const message of [finding, { ...finding, edits: [] }].map((each) => describeFinding(rows, 'a.html', each))) {
			const [first, ...details] = message.split('\n');
			const [said, fix, ...more] = first.split(' Fix: ');

			expect(said).toMatch(/^a\.html:3 \[found\] .*\.$/);
			expect(said.split(/(?<=\.)\s+/)).toHaveLength(2);
			expect(fix).toMatch(/`[^`]+`.* \[[\w-]+\]\.$/);
			expect(fix.replace(/\.$/, '')).not.toMatch(/\.\s/);
			expect(more).toEqual([]);
			expect(details.filter((detail) => !detail.startsWith('  '))).toEqual([]);
		}
	});
});

describe.each([tooltip2Healthcheck, removedNames2Healthcheck])('$name', (healthcheck) => {
	const run = async (brain: string) => {
		const tree: Tree = createTreeWithEmptyWorkspace();
		writeJson(tree, 'package.json', { dependencies: { '@spartan-ng/brain': brain } });
		tree.write('app/page.html', '<hlm-sheet [state]="s">\n<b hlmTooltip="Save"></b></hlm-sheet>');
		return runHealthcheck(tree, healthcheck, '@spartan-ng/helm');
	};

	it('reports the file and line on brain 2.0, and offers no fix', async () => {
		const report = await run('^2.0.0');

		expect(report.issues?.[0].details).toMatch(/^app\/page\.html:[12] /);
		expect(report.fixable).toBe(false);
	});

	it('is skipped on 1.x', async () => {
		expect((await run('^1.11.3')).status).toBe(HealthcheckStatus.Skipped);
	});
});
