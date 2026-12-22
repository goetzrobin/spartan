import { type Tree, writeJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { HealthcheckStatus } from '../healthchecks';
import dialogMap from '../migrations/dialog-1x.json';
import sheetMap from '../migrations/sheet-1x.json';
import tabsMap from '../migrations/tabs-1x.json';
import map from '../migrations/tooltip-1x.json';
import { runHealthcheck } from '../utils/runner';
import { findRemovedNames, removedNames2Healthcheck } from './removed-names-2';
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

		expect(rowsOf(`${root}<app-marker position="left" (show)="a()" />`)).toEqual([]);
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
	const found = (text: string) => findRemovedNames(text).map(({ found, step }) => `${found}: ${step}`);

	it.each([
		['<hlm-sheet [state]="s"></hlm-sheet>', '`[open]`'],
		['<div hlmDialog state="open"></div>', '`[open]`'],
		['<hlm-tabs tab="a"></hlm-tabs>', '`value`'],
		['<hlm-tabs (tabChange)="x($event)"></hlm-tabs>', '`valueChange`'],
		['<button [hlmAlertDialogTriggerFor]="d"></button>', '`createBrnAlertDialogHandle()`'],
		['<button [brnDialogTriggerFor]="d"></button>', '`createBrnDialogHandle()`'],
		['<hlm-select-multiple></hlm-select-multiple>', '`<hlm-select multiple>`'],
		['injectBrnDialogContext<Data>({ optional: true })', '`inject(BRN_DIALOG_CONTEXT, { optional: true })`'],
	])('reports %s with its step', (text, step) => {
		expect(found(text)).toHaveLength(1);
		expect(found(text)[0]).toContain(step);
	});

	it('names a row that its map has', () => {
		const maps: Record<string, { rows: { id: string }[] }> = {
			'dialog-1x': dialogMap,
			'sheet-1x': sheetMap,
			'tabs-1x': tabsMap,
		};
		const text =
			'<hlm-sheet [state]="s"></hlm-sheet><hlm-dialog [state]="s"></hlm-dialog><hlm-tabs tab="a"></hlm-tabs>' +
			'<b [hlmSheetTriggerFor]="s"></b><b [hlmDialogTriggerFor]="s"></b> injectBrnDialogContext({ optional: true })';
		const named = findRemovedNames(text).map(({ row }) => row ?? '');

		expect(named).toHaveLength(6);
		expect(named.filter((row) => !maps[row.split(':')[0]]?.rows.some(({ id }) => id === row.split(':')[1]))).toEqual(
			[],
		);
	});

	it('leaves the code of 2.0 and other elements alone', () => {
		const templates =
			'<hlm-sheet [open]="o"></hlm-sheet><hlm-tabs value="a"></hlm-tabs><app-map [state]="s" tab="1" />';

		expect(found(`${templates} injectBrnDialogContext<Data>(); injectBrnDialogContext( );`)).toEqual([]);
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
