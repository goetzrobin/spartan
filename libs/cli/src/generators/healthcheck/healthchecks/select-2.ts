import type { Tree } from '@nx/devkit';
import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';
import map from '../migrations/select-1x.json';
import { callsOf } from '../utils/function-calls';
import {
	describeFinding,
	type MigrationFinding,
	rowsById,
	skipReason,
	visitMigratable,
} from '../utils/overlay-migration';
import { lineOf, scanTemplateTags } from '../utils/template-tags';
import { templateTextOf } from '../utils/template-text';

const rows = rowsById(map);
const MENTIONS = /(?:hlm|brn)-?select|SelectItemEqualToValue|SelectItemToString|BRN_SELECT_/i;

const ROOT = /^(?:hlm|brn)(?:-select(?:-multiple)?|Select(?:Multiple)?)$/;
const TRIGGER = /^(?:hlm-select-trigger|(?:hlm|brn)SelectTrigger)$/;
const CONTENT = /^hlm-select-content$/;
const PORTAL = /^(?:hlm|brn)SelectPortal$/;
/** The parts that had `data-hidden` in 1.x. */
const HIDDEN =
	/^(?:hlm|brn)(?:-select-(?:value|placeholder|scroll-(?:up|down))|Select(?:Value|Placeholder|Scroll(?:Up|Down)))$/;

/** The inputs and outputs of 1.x that 2.0 does not have on this part. */
const INPUTS = [
	{ part: ROOT, input: 'itemToString', row: 'item-to-string' },
	{ part: ROOT, input: 'isSingleValuePresent', row: 'is-single-value-present' },
	{ part: ROOT, input: 'offsetX', row: 'offset-x' },
	{ part: ROOT, input: 'state', row: 'state' },
	{ part: ROOT, input: 'stateChanged', row: 'state-changed' },
	{ part: ROOT, input: 'closed', row: 'closed' },
	{ part: ROOT, input: 'closeOnOutsidePointerEvents', row: 'close-on-outside' },
	{ part: ROOT, input: 'scrollStrategy', row: 'scroll-strategy' },
	{ part: /^brnSelect(?:Multiple)?$/, input: 'brnPopover', row: 'brain-popover-attribute' },
	{ part: TRIGGER, input: 'forceInvalid', row: 'trigger-force-invalid' },
	{ part: CONTENT, input: 'showScroll', row: 'helm-show-scroll' },
	{ part: PORTAL, input: 'context', row: 'portal-context' },
	{ part: PORTAL, input: 'class', row: 'portal-class' },
] as const;

/** The elements and attributes that are 1.x wherever they stand. */
const PARTS = {
	brnSelectContent: 'content-element',
	brnSelectScrollUp: 'scroll-up',
	brnSelectScrollDown: 'scroll-down',
	brnSelectPlaceholder: 'placeholder',
	hlmSelectPlaceholder: 'placeholder',
	'hlm-select-placeholder': 'placeholder',
	brnSelectValueTemplate: 'value-template',
	hlmSelectValueTemplate: 'value-template',
	brnSelectValues: 'values-template',
	hlmSelectValues: 'values-template',
	hlmSelectValuesContent: 'helm-values-content',
	'hlm-select-values-content': 'helm-values-content',
	hlmSelectValue: 'helm-value-attribute',
} as const;

/** The names that `@spartan-ng/brain/select` exported in 1.x only. */
const SYMBOLS = {
	BrnSelectContent: 'content-element',
	BrnSelectScrollUp: 'scroll-up',
	BrnSelectScrollDown: 'scroll-down',
	BrnSelectPlaceholder: 'placeholder',
	BrnSelectValueTemplate: 'value-template',
	BrnSelectValues: 'values-template',
	BrnSelectBase: 'base-token',
	BrnSelectBaseToken: 'base-token',
	provideBrnSelectBase: 'base-token',
	injectBrnSelectBase: 'base-token',
	BrnSelectItemToken: 'item-token',
	provideBrnSelectItem: 'item-token',
	SelectItemEqualToValue: 'types',
	SelectItemToString: 'types',
	BRN_SELECT_VALUE_ACCESSOR: 'value-accessors',
	BRN_SELECT_MULTIPLE_VALUE_ACCESSOR: 'value-accessors',
} as const;
const BRAIN_IMPORT = /\bimport\s+(?:type\s+)?\{([^}]*)\}\s*from\s*['"]@spartan-ng\/brain\/select['"]/g;

/** The options of the provider in 1.x. In 2.0 it has the same name and others. */
const PROVIDER_OPTIONS = ['isItemEqualToValue', 'isSingleValuePresent', 'itemToString'];

/** The rows of the map this health check looks for. The type of a finding takes no other row, so a test of these is complete. */
export const SELECT_ROWS_COVERED = [
	...INPUTS.map(({ row }) => row),
	...Object.values(PARTS),
	...Object.values(SYMBOLS),
	'attr-data-hidden',
	'var-select-width',
	'config-provider',
] as const;
type SelectRow = (typeof SELECT_ROWS_COVERED)[number];

const rowOf = <Row>(names: Readonly<Record<string, Row>>, name: string): Row | undefined =>
	Object.hasOwn(names, name) ? names[name] : undefined;

/**
 * Lists what 1.x templates and code have that the select of 2.0 does not. What is right in both, such as a one-way
 * `[value]`, is no finding, because it would come back in each run.
 */
export function findSelectMigrations(text: string, file = 'page.html'): MigrationFinding[] {
	const findings: (MigrationFinding & { row: SelectRow })[] = [];
	const add = (row: SelectRow, offset: number, found: string) =>
		findings.push({ row, line: lineOf(text, offset), found });

	for (const { name: element, start: tagStart, attributes } of scanTemplateTags(templateTextOf(file, text))) {
		const own = attributes.filter(({ kind }) => kind !== 'ref');
		const is = (part: RegExp) => part.test(element) || own.some(({ name, kind }) => kind !== 'star' && part.test(name));
		const elementRow = rowOf(PARTS, element);
		if (elementRow !== undefined) add(elementRow, tagStart, `<${element}>`);
		for (const { name, kind, raw, value, valueStart, start } of own) {
			const partRow = rowOf(PARTS, name);
			if (partRow !== undefined) add(partRow, start, raw);
			if (kind === 'star') continue;
			for (const { part, input, row } of INPUTS) if (input === name && is(part)) add(row, start, raw);
			if (name === 'class' && value !== null && is(HIDDEN)) {
				const variant = /data-(?:hidden|\[hidden[^\]]*\]):/.exec(value);
				if (variant) add('attr-data-hidden', valueStart + variant.index, variant[0]);
			}
		}
	}
	for (const { index, 0: found } of text.matchAll(/--brn-select-width(?![\w-])/g))
		add('var-select-width', index, found);
	for (const { index, 0: statement, 1: names } of text.matchAll(BRAIN_IMPORT)) {
		const offset = index + statement.indexOf('{') + 1;
		for (const { index: at, 0: name } of names.matchAll(/(?<!\bas\s+)(?<![\w$])[A-Za-z_$][\w$]*/g)) {
			const row = rowOf(SYMBOLS, name);
			if (row !== undefined) add(row, offset + at, name);
		}
	}
	for (const { start, properties } of callsOf(text, ['provideBrnSelectConfig'])) {
		const option = properties?.find((property) => PROVIDER_OPTIONS.includes(property));
		if (option !== undefined) add('config-provider', start, `provideBrnSelectConfig({ ${option} })`);
	}
	return findings.sort((a, b) => a.line - b.line);
}

export const select2Healthcheck: Healthcheck = {
	name: 'Select 2.0',
	detect(tree: Tree, failure, skip) {
		const reason = skipReason(tree);
		if (reason) return skip(reason);

		visitMigratable(tree, MENTIONS, (file, contents) => {
			for (const finding of findSelectMigrations(contents, file)) {
				failure(describeFinding(rows, file, finding), HealthcheckSeverity.Error, false);
			}
		});
	},
};
