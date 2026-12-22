import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';
import map from '../migrations/tooltip-1x.json';
import {
	applyEdits,
	describeFinding,
	type Edit,
	type MigrationFinding,
	rowsById,
	skipReason,
	visitMigratable,
} from '../utils/overlay-migration';
import { componentOf } from '../utils/rewrite-files';
import { lineOf } from '../utils/template-tags';
import { templateTextsOf } from '../utils/template-text';
import { elementsOf } from '../utils/template-tree';
import { canRewriteTooltips, tooltipRewrite } from '../utils/tooltip-rewrite';

const rows = rowsById(map);
const MENTIONS = /tooltip/i;
const TOOLTIPS = ['brnTooltip', 'hlmTooltip'];

/** The 1.x inputs and outputs that stood beside the text, on the trigger. */
const TRIGGER_ROWS: Record<string, string> = {
	position: 'position',
	showDelay: 'trigger-show-delay',
	hideDelay: 'trigger-hide-delay',
	tooltipDisabled: 'tooltip-disabled',
	sideOffset: 'side-offset',
	show: 'show-hide',
	hide: 'show-hide',
};
const SYMBOL_ROWS: Record<string, string> = {
	BrnTooltipContent: 'content-component',
	provideBrnTooltipDefaultOptions: 'default-options',
	injectBrnTooltipDefaultOptions: 'sym-inject-default-options',
};

/** The rows of the map this health check looks for. */
export const TOOLTIP_ROWS_COVERED: string[] = [
	'text-input',
	...Object.values(TRIGGER_ROWS),
	...Object.values(SYMBOL_ROWS),
];

/**
 * Lists the 1.x tooltips. The one sign of a 1.x tooltip is the text or template on the attribute: `hlmTooltip` alone
 * is the root of 2.0, which has `sideOffset` too. A fixed text gets the edits that make it a 2.0 tooltip, where the
 * template and its `component` show that nothing else changes. The inputs beside it are then part of those edits.
 */
export function findTooltipMigrations(
	text: string,
	file = 'page.html',
	component: string | null = null,
): MigrationFinding[] {
	const findings: MigrationFinding[] = [];
	const add = (row: string, offset: number, found: string, edits?: Edit[]) =>
		findings.push({ row, line: lineOf(text, offset), found, edits });
	const canRewrite = canRewriteTooltips(component);

	for (const template of templateTextsOf(file, text)) {
		const elements = elementsOf(template);
		for (const element of elements) {
			const { attributes } = element.tag;
			const content = attributes.find(
				({ name, kind, value }) => TOOLTIPS.includes(name) && (kind === 'plain' || kind === 'input') && value !== null,
			);
			if (content === undefined) continue;
			const edits = (canRewrite && tooltipRewrite(template, element, elements, content)) || undefined;
			const found = content.kind === 'plain' ? `${content.raw}="${content.value}"` : content.raw;
			add('text-input', content.start, found, edits);
			if (edits !== undefined) continue;
			for (const { name, kind, raw, start } of attributes) {
				const row = kind === 'ref' || kind === 'star' ? undefined : TRIGGER_ROWS[name];
				if (row !== undefined) add(row, start, raw);
			}
		}
	}
	for (const [name, row] of Object.entries(SYMBOL_ROWS)) {
		const use = new RegExp(`(?<![\\w$])${name}(?![\\w$])`).exec(text);
		if (use) add(row, use.index, name);
	}
	return findings;
}

export const tooltip2Healthcheck: Healthcheck = {
	name: 'Tooltip 2.0',
	detect(tree, failure, skip) {
		const reason = skipReason(tree);
		if (reason) return skip(reason);

		visitMigratable(tree, MENTIONS, (file, contents) => {
			for (const finding of findTooltipMigrations(contents, file, componentOf(tree, file))) {
				failure(describeFinding(rows, file, finding), HealthcheckSeverity.Error, finding.edits !== undefined);
			}
		});
	},
	fix(tree) {
		if (skipReason(tree)) return false;

		visitMigratable(tree, MENTIONS, (file, contents) => {
			const fixed = applyEdits(contents, findTooltipMigrations(contents, file, componentOf(tree, file)));
			if (fixed !== contents) tree.write(file, fixed);
		});
		return true;
	},
	prompt: 'Would you like to write the tooltips with a fixed text as 2.0 tooltips?',
};
