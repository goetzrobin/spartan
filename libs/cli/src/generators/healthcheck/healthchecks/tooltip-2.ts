import type { Tree } from '@nx/devkit';
import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';
import map from '../migrations/tooltip-1x.json';
import { decoratedClasses, ownerOf } from '../utils/component-parts';
import { callsOf } from '../utils/function-calls';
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
import { importsTooltipParts, readsTooltip, tooltipRewrite } from '../utils/tooltip-rewrite';
import { scanHelmCopies, updateHelmCopies } from './helm-copies';

const rows = rowsById(map);
const MENTIONS = /tooltip/i;
const TOOLTIPS = ['brnTooltip', 'hlmTooltip'];

/** The 1.x inputs and outputs that stood beside the text, on the trigger. */
const TRIGGER_ROWS = {
	position: 'position',
	showDelay: 'trigger-show-delay',
	hideDelay: 'trigger-hide-delay',
	tooltipDisabled: 'tooltip-disabled',
	sideOffset: 'side-offset',
	show: 'show-hide',
	hide: 'show-hide',
} as const;
const SYMBOL_ROWS = {
	BrnTooltipContent: 'content-component',
	provideBrnTooltipDefaultOptions: 'default-options',
	injectBrnTooltipDefaultOptions: 'sym-inject-default-options',
} as const;

/** The provider of the tooltip defaults in 1.x and in 2.0, each with its name for the delay. */
const DELAY_OF: Record<string, string> = {
	provideBrnTooltipDefaultOptions: 'showDelay',
	provideBrnTooltipConfig: 'delay',
	provideHlmTooltipConfig: 'delay',
};
/** What a rewritten template uses. */
const HELM_PARTS = ['HlmTooltip', 'HlmTooltipTrigger', 'HlmTooltipPortal', 'HlmTooltipContent', 'HlmTooltipArrow'];

/** The rows of the map this health check looks for. The type of a finding takes no other row, so a test of these is complete. */
export const TOOLTIP_ROWS_COVERED = [
	'text-input',
	...Object.values(TRIGGER_ROWS),
	...Object.values(SYMBOL_ROWS),
] as const;
type TooltipRow = (typeof TOOLTIP_ROWS_COVERED)[number];

/**
 * Lists the 1.x tooltips. The one sign of a 1.x tooltip is the text or template on the attribute: `hlmTooltip` alone
 * is the root of 2.0, which has `sideOffset` too. What is surely a text gets the edits that make it a 2.0 tooltip, where the
 * template and its `component` show that nothing else changes. The inputs beside it are then part of those edits.
 */
export function findTooltipMigrations(
	text: string,
	file = 'page.html',
	component: string | null = null,
	hasOwnDelay = false,
): MigrationFinding[] {
	const findings: (MigrationFinding & { row: TooltipRow })[] = [];
	const add = (row: TooltipRow, offset: number, found: string, edits?: Edit[]) =>
		findings.push({ row, line: lineOf(text, offset), found, edits });
	const isClosed = component === null || readsTooltip(component);
	const inline = file.endsWith('.ts') ? decoratedClasses(text) : [];
	const owner = isClosed || file.endsWith('.ts') ? null : ownerOf(component, file);
	const canRewrite = (offset: number) =>
		!isClosed &&
		importsTooltipParts(
			owner ??
				inline.find(
					({ template, hasOpaqueTemplate }) =>
						!hasOpaqueTemplate && template !== null && template.start <= offset && offset < template.end,
				),
		);

	for (const template of templateTextsOf(file, text)) {
		const elements = elementsOf(template);
		for (const element of elements) {
			const { attributes } = element.tag;
			const content = attributes.find(
				({ name, kind, value }) => TOOLTIPS.includes(name) && (kind === 'plain' || kind === 'input') && !!value,
			);
			if (content === undefined) continue;
			const edits =
				(canRewrite(content.start) && tooltipRewrite(template, element, elements, content, hasOwnDelay)) || undefined;
			const found = content.kind === 'plain' ? `${content.raw}="${content.value}"` : content.raw;
			add('text-input', content.start, found, edits);
			if (edits !== undefined) continue;
			for (const { name, kind, raw, start } of attributes) {
				if (kind === 'ref' || kind === 'star') continue;
				const row = Object.entries(TRIGGER_ROWS).find(([input]) => input === name)?.[1];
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

/**
 * Whether the tooltips can be written as 2.0 ones: the helm of the workspace has the 2.0 parts, or gets them with the
 * fix. A copy the user changed and kept on 1.x has none, and its templates stay.
 */
async function helmHasParts(tree: Tree, importAlias: string): Promise<boolean> {
	const tooltip = ((await scanHelmCopies(tree, importAlias)) ?? []).find(({ name }) => name === 'tooltip');
	if (tooltip === undefined) return false;
	if (tooltip.files.every(({ state }) => ['current', 'unchanged', 'missing', 'obsolete'].includes(state))) return true;
	const read = (name: string) => {
		const path = tooltip.files.find(({ file }) => file === name)?.path;
		return path !== undefined && tree.exists(path) ? (tree.read(path, 'utf-8') ?? '') : '';
	};
	const exported = /\bHlmTooltipImports\b[^=]*=\s*\[([^\]]*)\]/.exec(read('index.ts'))?.[1] ?? '';
	const names = exported.split(',').map((name) => name.trim());
	const root = read('lib/hlm-tooltip.ts');
	const isRootOf1x = /provideBrnTooltipDefaultOptions|:\s*hlmTooltip['"]/.test(root);
	return HELM_PARTS.every((part) => names.includes(part)) && !isRootOf1x;
}

/** Whether code of the app sets the delay of its tooltips, on 1.x or on 2.0: a delay on the trigger would win over it. */
function setsDelay(tree: Tree): boolean {
	const providers = Object.keys(DELAY_OF);
	let found = false;
	visitMigratable(tree, new RegExp(providers.join('|')), (_, contents) => {
		found ||= providers.some((provider) =>
			callsOf(contents, [provider]).some(({ properties }) => properties?.includes(DELAY_OF[provider]) ?? true),
		);
	});
	return found;
}

export const tooltip2Healthcheck: Healthcheck = {
	name: 'Tooltip 2.0',
	async detect(tree, failure, skip, { importAlias }) {
		const reason = skipReason(tree);
		if (reason) return skip(reason);
		const hasParts = await helmHasParts(tree, importAlias);
		const hasOwnDelay = setsDelay(tree);

		visitMigratable(tree, MENTIONS, (file, contents) => {
			for (const finding of findTooltipMigrations(
				contents,
				file,
				hasParts ? componentOf(tree, file) : null,
				hasOwnDelay,
			)) {
				failure(describeFinding(rows, file, finding), HealthcheckSeverity.Error, finding.edits !== undefined);
			}
		});
	},
	async fix(tree, { importAlias }) {
		if (skipReason(tree)) return false;
		if (!(await helmHasParts(tree, importAlias))) return false;
		await updateHelmCopies(tree, importAlias, 'tooltip');
		const hasOwnDelay = setsDelay(tree);

		visitMigratable(tree, MENTIONS, (file, contents) => {
			const fixed = applyEdits(contents, findTooltipMigrations(contents, file, componentOf(tree, file), hasOwnDelay));
			if (fixed !== contents) tree.write(file, fixed);
		});
		return true;
	},
	prompt:
		'Would you like to write the tooltips that surely hold a text as 2.0 tooltips? They keep the delay and the arrow of 1.x: delay="0" on the trigger and <hlm-tooltip-arrow /> in the content. Remove the two afterwards to get the 2.0 defaults, a delay of 600ms and no arrow. It also replaces the tooltip helm files you did not change.',
};
