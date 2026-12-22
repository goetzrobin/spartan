import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';
import collapsibleMap from '../migrations/collapsible-1x.json';
import dialogMap from '../migrations/dialog-1x.json';
import sheetMap from '../migrations/sheet-1x.json';
import tabsMap from '../migrations/tabs-1x.json';
import toggleMap from '../migrations/toggle-1x.json';
import toggleGroupMap from '../migrations/toggle-group-1x.json';
import { callsOf } from '../utils/function-calls';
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
	dialog: rowsById(dialogMap),
	sheet: rowsById(sheetMap),
	tabs: rowsById(tabsMap),
	toggle: rowsById(toggleMap),
	'toggle-group': rowsById(toggleGroupMap),
};
type MapName = keyof typeof REMOVED_NAMES_MAPS;

/** The element name or attribute of the parts that had the inputs. */
const SHEET = /^(?:hlm|brn)(?:-s|S)heet$/;
// the 1.x drawer is a dialog
const DIALOG = /^(?:hlm|brn)(?:-(?:alert-)?dialog|(?:Alert)?Dialog|-drawer|Drawer)$/;
const TABS = /^(?:hlm-tabs|hlmTabs)$/;
const COLLAPSIBLE = /^(?:hlm|brn)(?:-c|C)ollapsible$/;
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
	{ part: TOGGLE, input: 'state', is: { map: 'toggle', row: 'state-input' } },
	{ part: TOGGLE, input: 'stateChange', is: { map: 'toggle', row: 'state-change-output' } },
	{ part: TOGGLE_GROUP, input: 'type', is: { map: 'toggle-group', row: 'type-input' } },
	{ part: TOGGLE_GROUP, input: 'change', is: { map: 'toggle-group', row: 'change-output' } },
] as const;
const TRIGGER_FOR = /^(?:hlm|brn)(Sheet|Dialog|AlertDialog)TriggerFor$/;
const MULTIPLE = /^(hlm|brn)(?:-select-multiple|SelectMultiple)$/;
const MENTIONS = /sheet|dialog|drawer|tabs|collapsible|toggle|select-?multiple/i;

/** The rows that are not an input or output of a part. */
const OTHER_ROWS = [
	{ map: 'dialog', row: 'trigger-for' },
	{ map: 'sheet', row: 'trigger-for' },
	{ map: 'dialog', row: 'context-options' },
	{ map: 'tabs', row: 'value-controlled' },
] as const;

type RemovedRow = (typeof INPUTS)[number]['is'] | (typeof OTHER_ROWS)[number];
type RemovedName = MigrationFinding & RemovedRow;

/** The rows this health check looks for. The type of a finding takes no other row, so a test of these is complete. */
export const REMOVED_NAMES_ROWS: readonly RemovedRow[] = [...INPUTS.map((input) => input.is), ...OTHER_ROWS];

/** Lists what 1.x templates and code have that 2.0 has under another name, and that no other health check reports. */
export function findRemovedNames(text: string): RemovedName[] {
	const findings: RemovedName[] = [];
	const add = (row: RemovedRow, offset: number, found: string) =>
		findings.push({ ...row, line: lineOf(text, offset), found });

	for (const { name: element, attributes } of scanTemplateTags(text)) {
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
			for (const { input, is } of inputs) if (input === name) add(is, start, raw);
		}
	}
	for (const { start } of callsOf(text, ['injectBrnDialogContext'])) {
		add({ map: 'dialog', row: 'context-options' }, start, 'injectBrnDialogContext(options)');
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
