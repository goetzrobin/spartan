import type { Tree } from '@nx/devkit';
import ts from 'typescript';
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
import { lineOf, type TemplateTag } from '../utils/template-tags';
import { stringTextsOf } from '../utils/template-text';
import { elementsOf } from '../utils/template-tree';

const rows = rowsById(map);
const MENTIONS = /(?:hlm|brn)-?select|SelectItemEqualToValue|SelectItemToString|BRN_SELECT_/i;

const ROOT = /^(?:hlm|brn)(?:-select(?:-multiple)?|Select(?:Multiple)?)$/;
const TRIGGER = /^(?:hlm-select-trigger|(?:hlm|brn)SelectTrigger)$/;
const CONTENT = /^hlm-select-content$/;
const LABEL = /^brnSelectLabel$/;
const GROUP = /^(?:hlm-select-group|(?:hlm|brn)SelectGroup)$/;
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

/** The names that the brain select, or the helm one, exported in 1.x only. */
const SYMBOLS = {
	BrnSelectMultiple: 'multiple-root',
	HlmSelectMultiple: 'multiple-root',
	HlmSelectPlaceholder: 'placeholder',
	HlmSelectValueTemplate: 'value-template',
	HlmSelectValues: 'values-template',
	HlmSelectValuesContent: 'helm-values-content',
	HlmSelectScrollUp: 'helm-scroll-up',
	HlmSelectScrollDown: 'helm-scroll-down',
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
const BRAIN_SELECT = '@spartan-ng/brain/select';

/** The options of the provider in 1.x. In 2.0 it has the same name and others. */
const PROVIDER_OPTIONS = ['isItemEqualToValue', 'isSingleValuePresent', 'itemToString'];

/** The rows of the map this health check looks for. The type of a finding takes no other row, so a test of these is complete. */
export const SELECT_ROWS_COVERED = [
	...INPUTS.map(({ row }) => row),
	...Object.values(PARTS),
	...Object.values(SYMBOLS),
	'group-label',
	'attr-data-hidden',
	'var-select-width',
	'config-provider',
] as const;
type SelectRow = (typeof SELECT_ROWS_COVERED)[number];

const rowOf = <Row>(names: Readonly<Record<string, Row>>, name: string): Row | undefined =>
	Object.hasOwn(names, name) ? names[name] : undefined;

const isPart = ({ name: element, attributes }: TemplateTag, part: RegExp): boolean =>
	part.test(element) || attributes.some(({ name, kind }) => kind !== 'ref' && kind !== 'star' && part.test(name));

/** The names a file imports or exports again: those of the brain select, and those of helm from another library. */
function importsOf(text: string): { name: string; start: number }[] {
	const { statements } = ts.createSourceFile('file.ts', text, ts.ScriptTarget.Latest, true);
	return statements.flatMap((statement) => {
		if (!ts.isImportDeclaration(statement) && !ts.isExportDeclaration(statement)) return [];
		const named = ts.isImportDeclaration(statement) ? statement.importClause?.namedBindings : statement.exportClause;
		const source = statement.moduleSpecifier;
		if (named === undefined || !(ts.isNamedImports(named) || ts.isNamedExports(named))) return [];
		if (source === undefined || !ts.isStringLiteral(source)) return [];
		return [...named.elements]
			.map((element) => element.propertyName ?? element.name)
			.filter((name) => source.text === BRAIN_SELECT || (name.text.startsWith('Hlm') && !source.text.startsWith('.')))
			.map((name) => ({ name: name.text, start: name.getStart() }));
	});
}

/**
 * Lists what 1.x templates and code have that the select of 2.0 does not. What is right in both, such as a one-way
 * `[value]`, is no finding, because it would come back in each run.
 */
export function findSelectMigrations(text: string, file = 'page.html'): MigrationFinding[] {
	const findings: (MigrationFinding & { row: SelectRow })[] = [];
	const add = (row: SelectRow, offset: number, found: string) =>
		findings.push({ row, line: lineOf(text, offset), found });

	for (const template of stringTextsOf(file, text, MENTIONS)) {
		for (const { tag, ancestors } of elementsOf(template)) {
			const own = tag.attributes.filter(({ kind }) => kind !== 'ref');
			const is = (part: RegExp) => isPart(tag, part);
			const elementRow = rowOf(PARTS, tag.name);
			if (elementRow !== undefined) add(elementRow, tag.start, `<${tag.name}>`);
			for (const { name, kind, raw, value, valueStart, start } of own) {
				const partRow = rowOf(PARTS, name);
				if (partRow !== undefined) add(partRow, start, raw);
				if (kind === 'star') continue;
				for (const { part, input, row } of INPUTS) if (input === name && is(part)) add(row, start, raw);
				// outside a group it is the label of the select in 2.0
				if (LABEL.test(name) && ancestors.some((ancestor) => ancestor.tag && isPart(ancestor.tag, GROUP))) {
					add('group-label', start, raw);
				}
				if (name === 'class' && value !== null && is(HIDDEN)) {
					const variant = /(?<![\w-])data-(?:hidden|\[hidden[^\]]*\]):/.exec(value);
					if (variant) add('attr-data-hidden', valueStart + variant.index, variant[0]);
				}
			}
		}
		for (const { index, 0: found } of template.matchAll(/--brn-select-width(?![\w-])/g)) {
			add('var-select-width', index, found);
		}
	}
	for (const { name, start } of importsOf(text)) {
		const row = rowOf(SYMBOLS, name);
		if (row !== undefined) add(row, start, name);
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
