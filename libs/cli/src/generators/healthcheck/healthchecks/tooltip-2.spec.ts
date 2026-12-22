import { type Tree, writeJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { HealthcheckStatus } from '../healthchecks';
import map from '../migrations/tooltip-1x.json';
import { runHealthcheck } from '../utils/runner';
import {
	describeRemovedNames,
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

	it('names what a value becomes on the first line only when 2.0 has a name for it', () => {
		const [message] = describeRemovedNames('a.html', '<hlm-toggle-group type="multiple"></hlm-toggle-group>');
		const [first, ...details] = message.split('\n');

		expect(first).toMatch(/^a\.html:1 type changed in 2\.0\. /);
		expect(details.join()).toContain('In 2.0: multiple = input');
	});

	it('names only rows that their maps have', () => {
		expect(REMOVED_NAMES_ROWS.filter(({ map, row }) => !REMOVED_NAMES_MAPS[map].has(row))).toEqual([]);
	});

	it.each([
		['<hlm-select-multiple></hlm-select-multiple>', '`<hlm-select multiple>`'],
		['<div brnSelectMultiple></div>', '`brnSelect multiple`'],
		['<div hlmSelectMultiple></div>', '`hlmSelect multiple`'],
	])('reports %s, whose map has no row yet, with the step %s', (text, step) => {
		expect(describeRemovedNames('a.html', text)).toHaveLength(1);
		expect(describeRemovedNames('a.html', text)[0]).toContain(step);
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
		expect(describeRemovedNames('a.html', templates)).toEqual([]);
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
