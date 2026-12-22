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

interface RemovedInputs {
	map: MapName;
	/** The element name or attribute of the part that had the inputs. */
	part: RegExp;
	/** The row of each input and output of 1.x that 2.0 does not have. */
	rows: Record<string, string>;
}
interface RemovedName extends MigrationFinding {
	map: MapName;
}

const MODAL_ROWS = { state: 'root-state', stateChanged: 'state-changed', closed: 'root-closed' };
const PARTS: RemovedInputs[] = [
	{ map: 'sheet', part: /^(?:hlm|brn)(?:-s|S)heet$/, rows: MODAL_ROWS },
	// the 1.x drawer is a dialog
	{ map: 'dialog', part: /^(?:hlm|brn)(?:-(?:alert-)?dialog|(?:Alert)?Dialog|-drawer|Drawer)$/, rows: MODAL_ROWS },
	{ map: 'tabs', part: /^(?:hlm-tabs|hlmTabs)$/, rows: { tab: 'value-controlled', tabChange: 'value-controlled' } },
	{ map: 'tabs', part: /^brnTabsChange$/, rows: { brnTabsChange: 'value-controlled' } },
	{
		map: 'collapsible',
		part: /^(?:hlm|brn)(?:-c|C)ollapsible$/,
		rows: { expanded: 'open-inputs', expandedChange: 'open-inputs' },
	},
	{
		map: 'toggle',
		part: /^(?:hlm|brn)Toggle$/,
		rows: { state: 'state-input', stateChange: 'state-change-output' },
	},
	{
		map: 'toggle-group',
		part: /^(?:hlm|brn)(?:-toggle-group|ToggleGroup)$/,
		rows: { type: 'type-input', change: 'change-output' },
	},
];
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

/** The rows this health check looks for. A finding takes no other row, so a test of these is complete. */
export const REMOVED_NAMES_ROWS: { map: MapName; row: string }[] = [
	...PARTS.flatMap(({ map, rows }) => Object.values(rows).map((row) => ({ map, row }))),
	...OTHER_ROWS,
];

/** Lists what 1.x templates and code have that 2.0 has under another name, and that no other health check reports. */
export function findRemovedNames(text: string): RemovedName[] {
	const findings: RemovedName[] = [];
	const add = (row: (typeof OTHER_ROWS)[number], offset: number, found: string) =>
		findings.push({ ...row, line: lineOf(text, offset), found });

	for (const { name: element, attributes } of scanTemplateTags(text)) {
		const names = [element, ...attributes.filter(({ kind }) => kind !== 'ref').map(({ name }) => name)];
		const parts = PARTS.filter(({ part }) => names.some((name) => part.test(name)));
		for (const { name, kind, value, raw, start } of attributes) {
			if (kind === 'ref' || kind === 'star') continue;
			const trigger = TRIGGER_FOR.exec(name);
			if (trigger !== null) add({ map: trigger[1] === 'Sheet' ? 'sheet' : 'dialog', row: 'trigger-for' }, start, raw);
			// the attribute alone is the selector of 2.0
			if (name === 'brnTabs' && value) add({ map: 'tabs', row: 'value-controlled' }, start, raw);
			// on another element, change can be the event of a native input inside
			if (name === 'change' && (kind !== 'output' || !/-toggle-group$/.test(element))) continue;
			for (const { map, rows } of parts) {
				if (Object.hasOwn(rows, name)) findings.push({ map, row: rows[name], line: lineOf(text, start), found: raw });
			}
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
