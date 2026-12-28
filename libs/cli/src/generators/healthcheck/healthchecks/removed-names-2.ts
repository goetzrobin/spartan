import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';
import collapsibleMap from '../migrations/collapsible-1x.json';
import comboboxMap from '../migrations/combobox-1x.json';
import dialogMap from '../migrations/dialog-1x.json';
import drawerMap from '../migrations/drawer-1x.json';
import sheetMap from '../migrations/sheet-1x.json';
import tabsMap from '../migrations/tabs-1x.json';
import toggleMap from '../migrations/toggle-1x.json';
import toggleGroupMap from '../migrations/toggle-group-1x.json';
import { callsOf } from '../utils/function-calls';
import { hostedInputs } from '../utils/hosted-inputs';
import { namesTakenFrom } from '../utils/module-names';
import {
	describeFinding,
	type MigrationFinding,
	rowsById,
	skipReason,
	visitMigratable,
} from '../utils/overlay-migration';
import { lineOf, scanTemplateTags } from '../utils/template-tags';

/** The rows of each map this health check reads. */
export const REMOVED_NAMES_MAPS = {
	collapsible: rowsById(collapsibleMap),
	combobox: rowsById(comboboxMap),
	dialog: rowsById(dialogMap),
	drawer: rowsById(drawerMap),
	sheet: rowsById(sheetMap),
	tabs: rowsById(tabsMap),
	toggle: rowsById(toggleMap),
	'toggle-group': rowsById(toggleGroupMap),
};

/** The element name or attribute of the parts that had the inputs. */
const SHEET = /^(?:hlm|brn)(?:-s|S)heet$/;
// the 1.x drawer is a dialog
const DIALOG = /^(?:hlm|brn)(?:-(?:alert-)?dialog|(?:Alert)?Dialog|-drawer|Drawer)$/;
const TABS = /^(?:hlm-tabs|hlmTabs)$/;
const COLLAPSIBLE = /^(?:hlm|brn)(?:-c|C)ollapsible$/;
const COMBOBOX = /^(?:hlm|brn)(?:-combobox(?:-multiple)?|Combobox(?:Multiple)?)$/;
const HELM_COMBOBOX = /^hlm(?:-combobox(?:-multiple)?|Combobox(?:Multiple)?)$/;
const COMBOBOX_CHIP = /^(?:hlm|brn)(?:-combobox-chip|ComboboxChip)$/;
const HELM_COMBOBOX_CHIP = /^hlm(?:-combobox-chip|ComboboxChip)$/;
const TOGGLE = /^(?:hlm|brn)Toggle$/;
const TOGGLE_GROUP = /^(?:hlm|brn)(?:-toggle-group|ToggleGroup)$/;

/** The inputs and outputs of 1.x that 2.0 does not have, each with the row of its map. */
const INPUTS = [
	{ part: SHEET, input: 'state', is: { map: 'sheet', row: 'root-state' } },
	{ part: SHEET, input: 'stateChanged', is: { map: 'sheet', row: 'state-changed' } },
	{ part: SHEET, input: 'closed', is: { map: 'sheet', row: 'root-closed' } },
	{ part: DIALOG, input: 'state', is: { map: 'dialog', row: 'root-state' } },
	{ part: DIALOG, input: 'stateChanged', is: { map: 'dialog', row: 'state-changed' } },
	{ part: DIALOG, input: 'closed', is: { map: 'dialog', row: 'root-closed' } },
	{ part: TABS, input: 'tab', is: { map: 'tabs', row: 'value-controlled' } },
	{ part: TABS, input: 'tabChange', is: { map: 'tabs', row: 'value-controlled' } },
	{ part: /^brnTabsChange$/, input: 'brnTabsChange', is: { map: 'tabs', row: 'value-controlled' } },
	{ part: COLLAPSIBLE, input: 'expanded', is: { map: 'collapsible', row: 'open-inputs' } },
	{ part: COLLAPSIBLE, input: 'expandedChange', is: { map: 'collapsible', row: 'open-inputs' } },
	{ part: COMBOBOX, input: 'search', is: { map: 'combobox', row: 'input-search' } },
	{ part: COMBOBOX, input: 'searchChange', is: { map: 'combobox', row: 'input-search' } },
	{ part: COMBOBOX, input: 'itemToString', is: { map: 'combobox', row: 'input-item-to-string' } },
	{ part: COMBOBOX, input: 'filterOptions', is: { map: 'combobox', row: 'input-filter-options' } },
	{ part: COMBOBOX, input: 'closeOnSelect', is: { map: 'combobox', row: 'input-close-on-select' } },
	{ part: COMBOBOX, input: 'isSingleValuePresent', is: { map: 'combobox', row: 'input-value-present' } },
	{ part: COMBOBOX, input: 'isValuePresent', is: { map: 'combobox', row: 'input-value-present' } },
	{ part: HELM_COMBOBOX, input: 'state', is: { map: 'combobox', row: 'popover-state' } },
	{ part: HELM_COMBOBOX, input: 'offsetX', is: { map: 'combobox', row: 'popover-offset-x' } },
	{
		part: HELM_COMBOBOX,
		input: 'closeOnOutsidePointerEvents',
		is: { map: 'combobox', row: 'popover-close-on-outside' },
	},
	{ part: HELM_COMBOBOX, input: 'scrollStrategy', is: { map: 'combobox', row: 'popover-scroll-strategy' } },
	{ part: HELM_COMBOBOX, input: 'stateChanged', is: { map: 'combobox', row: 'popover-state-changed' } },
	{ part: HELM_COMBOBOX, input: 'closed', is: { map: 'combobox', row: 'popover-closed' } },
	{ part: COMBOBOX_CHIP, input: 'value', is: { map: 'combobox', row: 'chip-value' } },
	{ part: HELM_COMBOBOX_CHIP, input: 'showRemove', is: { map: 'combobox', row: 'helm-chip-show-remove' } },
	{
		part: /^brnComboboxPopoverTrigger$/,
		input: 'closeOnTriggerClick',
		is: { map: 'combobox', row: 'close-on-trigger-click-removed' },
	},
	{ part: TOGGLE, input: 'state', is: { map: 'toggle', row: 'state-input' } },
	{ part: TOGGLE, input: 'stateChange', is: { map: 'toggle', row: 'state-change-output' } },
	{ part: TOGGLE_GROUP, input: 'type', is: { map: 'toggle-group', row: 'type-input' } },
	{ part: TOGGLE_GROUP, input: 'change', is: { map: 'toggle-group', row: 'change-output' } },
] as const;
/** The parts of 1.x that 2.0 does not have under this name, each with the row of its map. */
const PARTS = {
	'hlm-combobox-multiple': { map: 'combobox', row: 'helm-multiple' },
	hlmComboboxMultiple: { map: 'combobox', row: 'helm-multiple' },
	'hlm-combobox-input': { map: 'combobox', row: 'helm-input' },
	hlmComboboxChipInput: { map: 'combobox', row: 'helm-chip-input' },
	'hlm-combobox-trigger': { map: 'combobox', row: 'helm-trigger' },
	'hlm-combobox-value': { map: 'combobox', row: 'helm-value' },
	hlmComboboxValue: { map: 'combobox', row: 'helm-value' },
	hlmComboboxValueTemplate: { map: 'combobox', row: 'helm-value' },
	'hlm-combobox-placeholder': { map: 'combobox', row: 'helm-placeholder' },
	hlmComboboxPlaceholder: { map: 'combobox', row: 'helm-placeholder' },
	'hlm-combobox-status': { map: 'combobox', row: 'helm-status' },
	hlmComboboxStatus: { map: 'combobox', row: 'helm-status' },
	hlmComboboxValues: { map: 'combobox', row: 'helm-values' },
	hlmComboboxSeparator: { map: 'combobox', row: 'helm-separator' },
	brnComboboxChipInput: { map: 'combobox', row: 'brain-chip-input' },
	brnComboboxContent: { map: 'combobox', row: 'brain-content' },
	brnComboboxPopoverTrigger: { map: 'combobox', row: 'brain-popover-trigger' },
	brnComboboxLabel: { map: 'combobox', row: 'brain-label' },
	brnComboboxSeparator: { map: 'combobox', row: 'brain-separator' },
	brnComboboxStatus: { map: 'combobox', row: 'brain-status' },
	brnComboboxValue: { map: 'combobox', row: 'brain-value' },
	brnComboboxPlaceholder: { map: 'combobox', row: 'brain-placeholder' },
	brnComboboxValueTemplate: { map: 'combobox', row: 'brain-value-templates' },
	brnComboboxValues: { map: 'combobox', row: 'brain-value-templates' },
} as const;
const BRAIN_COMBOBOX = '@spartan-ng/brain/combobox';
/** 2.0 has another type of this name, for the state of its model. It takes two types, and the one of 1.x took one. */
const BASE_OF_2 = /\bBrnComboboxBase<[^<>]*(?:<[^<>]*>[^<>]*)*,/;
/** The names of the brain combobox that 2.0 does not export and that no template shows. */
const COMBOBOX_EXPORTS = {
	BrnComboboxMultiple: { map: 'combobox', row: 'brain-multiple' },
	BrnComboboxBase: { map: 'combobox', row: 'sym-base' },
	BrnComboboxBaseToken: { map: 'combobox', row: 'sym-base' },
	provideBrnComboboxBase: { map: 'combobox', row: 'sym-base' },
	injectBrnComboboxBase: { map: 'combobox', row: 'sym-base' },
	ComboboxInputMode: { map: 'combobox', row: 'sym-base' },
	BrnComboboxItemToken: { map: 'combobox', row: 'sym-item-token' },
	provideBrnComboboxItem: { map: 'combobox', row: 'sym-item-token' },
	BRN_COMBOBOX_VALUE_ACCESSOR: { map: 'combobox', row: 'sym-value-accessors' },
	BRN_COMBOBOX_MULTIPLE_VALUE_ACCESSOR: { map: 'combobox', row: 'sym-value-accessors' },
	comboboxContainsFilter: { map: 'combobox', row: 'sym-filters' },
	comboboxStartsWithFilter: { map: 'combobox', row: 'sym-filters' },
	comboboxEndsWithFilter: { map: 'combobox', row: 'sym-filters' },
	ComboboxFilter: { map: 'combobox', row: 'sym-types' },
	ComboboxFilterOptions: { map: 'combobox', row: 'sym-types' },
	ComboboxItemToString: { map: 'combobox', row: 'sym-types' },
	ComboboxItemEqualToValue: { map: 'combobox', row: 'sym-types' },
} as const;
/** The keys of `provideBrnComboboxConfig` that 2.0 does not have. */
const COMBOBOX_CONFIG = {
	filterOptions: { map: 'combobox', row: 'config-filter-options' },
	itemToString: { map: 'combobox', row: 'config-item-to-string' },
	closeOnSelect: { map: 'combobox', row: 'config-close-on-select' },
	isSingleValuePresent: { map: 'combobox', row: 'config-single-value-present' },
} as const;
/** The names that had a type argument, which 2.0 does not take. */
const COMBOBOX_TYPED = {
	provideBrnComboboxConfig: { map: 'combobox', row: 'sym-provide-config' },
	injectBrnComboboxConfig: { map: 'combobox', row: 'sym-inject-config' },
	BrnComboboxConfig: { map: 'combobox', row: 'sym-config-type' },
} as const;
/** The directives whose `type` input 2.0 does not have. In a template the type of the button takes its place. */
const TYPED = {
	BrnCollapsibleTrigger: { map: 'collapsible', row: 'trigger-type-input' },
	HlmCollapsibleTrigger: { map: 'collapsible', row: 'trigger-type-input' },
	BrnToggle: { map: 'toggle', row: 'button-type-input' },
	HlmToggle: { map: 'toggle', row: 'button-type-input' },
	BrnToggleGroupItem: { map: 'toggle-group', row: 'item-type-input' },
	HlmToggleGroupItem: { map: 'toggle-group', row: 'item-type-input' },
	BrnDialogTrigger: { map: 'dialog', row: 'trigger-type-input' },
	HlmDialogTrigger: { map: 'dialog', row: 'trigger-type-input' },
	BrnAlertDialogTrigger: { map: 'dialog', row: 'trigger-type-input' },
	HlmAlertDialogTrigger: { map: 'dialog', row: 'trigger-type-input' },
	BrnSheetTrigger: { map: 'sheet', row: 'trigger-type-input' },
	HlmSheetTrigger: { map: 'sheet', row: 'trigger-type-input' },
	BrnDrawerTrigger: { map: 'drawer', row: 'trigger-type-input' },
	HlmDrawerTrigger: { map: 'drawer', row: 'trigger-type-input' },
	HlmAlertDialogAction: { map: 'dialog', row: 'alert-action-type-input' },
	HlmAlertDialogCancel: { map: 'dialog', row: 'alert-action-type-input' },
} as const;
const TRIGGER_FOR = /^(?:hlm|brn)(Sheet|Dialog|AlertDialog)TriggerFor$/;
const MULTIPLE = /^(hlm|brn)(?:-select-multiple|SelectMultiple)$/;
const MENTIONS = /sheet|dialog|drawer|tabs|collapsible|toggle|select-?multiple|combobox/i;

/** The rows that are not an input or output of a part. */
const OTHER_ROWS = [
	{ map: 'dialog', row: 'trigger-for' },
	{ map: 'sheet', row: 'trigger-for' },
	{ map: 'dialog', row: 'context-options' },
	{ map: 'tabs', row: 'value-controlled' },
	{ map: 'combobox', row: 'brain-clear' },
] as const;

const NAMED = { ...PARTS, ...COMBOBOX_EXPORTS, ...COMBOBOX_CONFIG, ...COMBOBOX_TYPED, ...TYPED };

type RemovedRow = (typeof INPUTS)[number]['is'] | (typeof OTHER_ROWS)[number] | (typeof NAMED)[keyof typeof NAMED];
type RemovedName = MigrationFinding & RemovedRow;

/** The rows this health check looks for. The type of a finding takes no other row, so a test of these is complete. */
export const REMOVED_NAMES_ROWS: readonly RemovedRow[] = [
	...INPUTS.map((input) => input.is),
	...Object.values(NAMED),
	...OTHER_ROWS,
];

const rowOf = <Row>(names: Readonly<Record<string, Row>>, name: string): Row | undefined =>
	Object.hasOwn(names, name) ? names[name] : undefined;

/** Lists what 1.x templates and code have that 2.0 has under another name, and that no other health check reports. */
export function findRemovedNames(text: string): RemovedName[] {
	const findings: RemovedName[] = [];
	const add = (row: RemovedRow, offset: number, found: string) =>
		findings.push({ ...row, line: lineOf(text, offset), found });

	for (const { name: element, start: tagStart, attributes } of scanTemplateTags(text)) {
		const part = rowOf(PARTS, element);
		if (part !== undefined) add(part, tagStart, element);
		for (const { name, kind, value, raw, start } of attributes) {
			if (kind === 'ref' && value === 'brnComboboxMultiple') add(COMBOBOX_EXPORTS.BrnComboboxMultiple, start, raw);
			// 2.0 has it as a button, 1.x had it as a template
			if (name === 'brnComboboxClear' && (kind === 'star' || (kind !== 'ref' && element === 'ng-template'))) {
				add({ map: 'combobox', row: 'brain-clear' }, start, raw);
			}
			const own = kind === 'ref' ? undefined : rowOf(PARTS, name);
			if (own !== undefined) add(own, start, raw);
		}
		const names = [element, ...attributes.filter(({ kind }) => kind !== 'ref').map(({ name }) => name)];
		const inputs = INPUTS.filter(({ part }) => names.some((name) => part.test(name)));
		for (const { name, kind, value, raw, start } of attributes) {
			if (kind === 'ref' || kind === 'star') continue;
			const trigger = TRIGGER_FOR.exec(name);
			if (trigger !== null) add({ map: trigger[1] === 'Sheet' ? 'sheet' : 'dialog', row: 'trigger-for' }, start, raw);
			// the attribute alone is the selector of 2.0
			if (name === 'brnTabs' && value) add({ map: 'tabs', row: 'value-controlled' }, start, raw);
			// on another element, change can be the event of a native input inside
			if (name === 'change' && (kind !== 'output' || !/-toggle-group$/.test(element))) continue;
			// the browser has an event of this name, and 1.x had searchChange
			if (name === 'search' && kind === 'output') continue;
			for (const { input, is } of inputs) if (input === name) add(is, start, raw);
		}
	}
	for (const { from, name, start } of text.includes(BRAIN_COMBOBOX) ? namesTakenFrom(text) : []) {
		const row = from === BRAIN_COMBOBOX ? rowOf(COMBOBOX_EXPORTS, name) : undefined;
		if (row !== undefined && !(name === 'BrnComboboxBase' && BASE_OF_2.test(text))) add(row, start, name);
	}
	for (const { directive, written, start } of hostedInputs(text, 'type')) {
		const row = rowOf(TYPED, directive);
		if (row !== undefined) add(row, start, `${written} of ${directive}`);
	}
	for (const { start } of callsOf(text, ['injectBrnDialogContext'])) {
		add({ map: 'dialog', row: 'context-options' }, start, 'injectBrnDialogContext(options)');
	}
	for (const { start, written } of callsOf(text, ['provideBrnComboboxConfig'])) {
		for (const property of written) {
			const row = rowOf(COMBOBOX_CONFIG, property);
			if (row !== undefined) add(row, start, `provideBrnComboboxConfig({ ${property} })`);
		}
	}
	for (const { index, 1: name } of text.matchAll(/(?<![\w$])((?:provide|inject)?BrnComboboxConfig)</g)) {
		const row = rowOf(COMBOBOX_TYPED, name);
		if (row !== undefined) add(row, index, `${name}<T>`);
	}
	return findings;
}

/** The multiple select of 1.x, the row `multiple-root` of its map, with the one step that is the same for all forms. */
export function findMultipleSelects(text: string): { line: number; found: string; step: string }[] {
	return scanTemplateTags(text).flatMap(({ name, start, attributes }) =>
		[{ name, start, isElement: true }, ...attributes.map((attribute) => ({ ...attribute, isElement: false }))].flatMap(
			({ name: found, start: offset, isElement }) => {
				const prefix = MULTIPLE.exec(found)?.[1];
				if (prefix === undefined) return [];
				const step = isElement ? `<${prefix}-select multiple>` : `${prefix}Select multiple`;
				return { line: lineOf(text, offset), found, step };
			},
		),
	);
}

export const removedNames2Healthcheck: Healthcheck = {
	name: 'Names 2.0 does not have',
	detect(tree, failure, skip) {
		const reason = skipReason(tree);
		if (reason) return skip(reason);

		visitMigratable(tree, MENTIONS, (file, contents) => {
			for (const { map, ...finding } of findRemovedNames(contents)) {
				failure(describeFinding(REMOVED_NAMES_MAPS[map], file, finding), HealthcheckSeverity.Error, false);
			}
			for (const { line, found, step } of findMultipleSelects(contents)) {
				failure(
					`${file}:${line} ${found} was removed in 2.0. The select has a multiple input, as in Base UI. Fix: write \`${step}\` in its place.`,
					HealthcheckSeverity.Error,
					false,
				);
			}
		});
	},
};
