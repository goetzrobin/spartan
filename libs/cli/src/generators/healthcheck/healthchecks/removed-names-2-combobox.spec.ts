import { type Tree, writeJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { runHealthcheck } from '../utils/runner';
import { findRemovedNames, REMOVED_NAMES_ROWS, removedNames2Healthcheck } from './removed-names-2';

const rowsIn = (text: string) => findRemovedNames(text).map(({ map, row }) => `${map}:${row}`);

const CASES: [string, string][] = [
	['<hlm-combobox [(search)]="s"></hlm-combobox>', 'input-search'],
	['<div brnCombobox (searchChange)="a($event)"></div>', 'input-search'],
	['<div hlmCombobox [itemToString]="a"></div>', 'input-item-to-string'],
	['<hlm-combobox [filterOptions]="a"></hlm-combobox>', 'input-filter-options'],
	['<hlm-combobox closeOnSelect="false"></hlm-combobox>', 'input-close-on-select'],
	['<div brnCombobox [isSingleValuePresent]="a"></div>', 'input-value-present'],
	['<div brnCombobox [isValuePresent]="a"></div>', 'input-value-present'],
	['<hlm-combobox state="open"></hlm-combobox>', 'popover-state'],
	['<hlm-combobox [offsetX]="4"></hlm-combobox>', 'popover-offset-x'],
	['<hlm-combobox closeOnOutsidePointerEvents="false"></hlm-combobox>', 'popover-close-on-outside'],
	['<hlm-combobox [scrollStrategy]="s"></hlm-combobox>', 'popover-scroll-strategy'],
	['<hlm-combobox (stateChanged)="a($event)"></hlm-combobox>', 'popover-state-changed'],
	['<hlm-combobox (closed)="a($event)"></hlm-combobox>', 'popover-closed'],
	['<div brnComboboxMultiple [(search)]="s"></div>', 'input-search'],
	['<hlm-combobox-chip [value]="v"></hlm-combobox-chip>', 'chip-value'],
	['<span brnComboboxChip [value]="v"></span>', 'chip-value'],
	['<button brnComboboxPopoverTrigger [closeOnTriggerClick]="false"></button>', 'close-on-trigger-click-removed'],
	['<hlm-combobox-multiple></hlm-combobox-multiple>', 'helm-multiple'],
	['<div hlmComboboxMultiple></div>', 'helm-multiple'],
	['<hlm-combobox-input placeholder="a" />', 'helm-input'],
	['<input hlmComboboxChipInput />', 'helm-chip-input'],
	['<hlm-combobox-trigger></hlm-combobox-trigger>', 'helm-trigger'],
	['<hlm-combobox-value />', 'helm-value'],
	['<span hlmComboboxValue></span>', 'helm-value'],
	['<ng-template hlmComboboxValueTemplate let-v></ng-template>', 'helm-value'],
	['<hlm-combobox-placeholder>a</hlm-combobox-placeholder>', 'helm-placeholder'],
	['<span hlmComboboxPlaceholder>a</span>', 'helm-placeholder'],
	['<hlm-combobox-status>a</hlm-combobox-status>', 'helm-status'],
	['<div hlmComboboxStatus>a</div>', 'helm-status'],
	['<ng-template hlmComboboxValues let-v></ng-template>', 'helm-values'],
	['<b *hlmComboboxValues="let v"></b>', 'helm-values'],
	['<div hlmComboboxSeparator></div>', 'helm-separator'],
	['provideBrnComboboxConfig({ filterOptions: a })', 'config-filter-options'],
	['provideBrnComboboxConfig({ itemToString })', 'config-item-to-string'],
	['provideBrnComboboxConfig({ filter: a, closeOnSelect: false })', 'config-close-on-select'],
	['provideBrnComboboxConfig({ isSingleValuePresent: a })', 'config-single-value-present'],
	['provideBrnComboboxConfig({ ...base, closeOnSelect: false })', 'config-close-on-select'],
	[`provideBrnComboboxConfig({ 'itemToString': a })`, 'config-item-to-string'],
	['provideBrnComboboxConfig<Fruit>({ filter: a })', 'sym-provide-config'],
	['const config = injectBrnComboboxConfig<Fruit>();', 'sym-inject-config'],
	['let config: BrnComboboxConfig<Fruit>;', 'sym-config-type'],
];

describe('Names 2.0 does not have, for the combobox', () => {
	it.each(CASES)('reports %s', (text, row) => {
		expect(rowsIn(text)).toEqual([`combobox:${row}`]);
	});

	it('has a case for each row of the combobox it reports', () => {
		const rows = REMOVED_NAMES_ROWS.filter(({ map }) => map === 'combobox').map(({ row }) => row);

		expect([...new Set(rows)].sort()).toEqual([...new Set<string>(CASES.map(([, row]) => row))].sort());
	});

	it('reports the popover inputs of a multiple helm combobox, and leaves those beside brnPopover to Popover 2.0', () => {
		expect(rowsIn('<hlm-combobox-multiple state="open"></hlm-combobox-multiple>')).toEqual([
			'combobox:helm-multiple',
			'combobox:popover-state',
		]);
		expect(rowsIn('<div hlmComboboxMultiple (closed)="a()"></div>')).toEqual([
			'combobox:helm-multiple',
			'combobox:popover-closed',
		]);
		expect(rowsIn('<div brnPopover brnCombobox state="open" (closed)="a()"></div>')).toEqual([]);
	});

	it('finds nothing in the combobox of 2.0, or in the same names elsewhere', () => {
		const template = [
			'<hlm-combobox multiple [(value)]="v" [(inputValue)]="q" [itemToStringLabel]="l" [(open)]="o" alignOffset="4">',
			'<hlm-combobox-chips><hlm-combobox-chip><button hlmComboboxChipRemove></button></hlm-combobox-chip></hlm-combobox-chips>',
			'<input hlmComboboxInput /><button hlmComboboxTrigger></button><button hlmComboboxClear></button>',
			'<hlm-combobox-content *hlmComboboxPortal><hlm-combobox-empty /><hlm-combobox-list><hlm-combobox-item value="a" />',
			'</hlm-combobox-list></hlm-combobox-content></hlm-combobox>',
			'<div hlmCombobox (search)="native($event)"><input hlmComboboxInput type="search" /></div>',
			'<div brnCombobox #search [filter]="f" autoHighlight></div><b #hlmComboboxValues></b><app-x [search]="a" state="b" />',
			'<constructor toString __proto__></constructor>',
		].join('\n');
		const code =
			'provideBrnComboboxConfig({ filter: f, autoHighlight: true }); injectBrnComboboxConfig(); let c: BrnComboboxConfig; provideHlmComboboxConfig<A>({ closeOnSelect: a });';

		expect(rowsIn(template)).toEqual([]);
		expect(rowsIn(code)).toEqual([]);
	});

	it('names the file, the line and the step, for a person', async () => {
		const tree: Tree = createTreeWithEmptyWorkspace();
		writeJson(tree, 'package.json', { dependencies: { '@spartan-ng/brain': '^2.0.0' } });
		tree.write('app/page.html', '<hlm-combobox\n\t[(search)]="s">\n<hlm-combobox-input />\n</hlm-combobox>');

		const { issues, fixable } = await runHealthcheck(tree, removedNames2Healthcheck, '@spartan-ng/helm');

		expect(fixable).toBe(false);
		expect(issues?.map(({ details }) => details?.split(' ').slice(0, 2).join(' ')).sort()).toEqual([
			'app/page.html:2 [(search)]',
			'app/page.html:3 hlm-combobox-input',
		]);
		expect(issues?.find(({ details }) => details?.includes('[(search)]'))?.details).toMatch(
			/inputValue[\s\S]*\[input-search\]/,
		);
	});
});
