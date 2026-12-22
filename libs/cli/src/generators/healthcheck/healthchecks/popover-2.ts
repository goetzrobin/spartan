import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';
import map from '../migrations/popover-1x.json';
import { BRAIN_PARTS, isHelmContent, isOwnRoot, ownPortalsIn } from '../utils/brain-parts';
import {
	type AddFinding as Add,
	applyEdits,
	closingOf,
	dataStateVariants as dataState,
	describeFinding,
	type Edit,
	hasAttribute as has,
	insideForm,
	type MigrationFinding,
	removeAttribute,
	renameAttribute as rename,
	rowsById,
	skipReason,
	visitMigratable,
} from '../utils/overlay-migration';
import { lineOf, scanTemplateTags, type TemplateAttribute } from '../utils/template-tags';

export type PopoverFinding = MigrationFinding;

const rows = rowsById(map);
const MENTIONS = /popover/i;
const EVENT = '__event__';
const BRAIN_IMPORT = /from\s+['"]@spartan-ng\/brain\/popover['"]/;

/** Root inputs and outputs the health check only reports. Brain-only rows skip helm popovers. */
const ROOT_REPORTS: Record<string, string> = {
	'aria-modal': 'root-aria-modal',
	hasBackdrop: 'root-has-backdrop',
	scrollStrategy: 'root-scroll-strategy',
	closeOnOutsidePointerEvents: 'root-close-on-outside',
	disableClose: 'root-disable-close',
	attachTo: 'root-attach-to',
	attachPositions: 'root-attach-positions',
	positionStrategy: 'root-position-strategy',
	autoFocus: 'root-auto-focus',
	role: 'root-role',
	id: 'root-id',
	closed: 'root-closed',
};

const TRIGGER_FOR: Record<string, string> = {
	brnPopoverTriggerFor: 'trigger-for',
	hlmPopoverTriggerFor: 'trigger-for',
	brnOverlayTriggerFor: 'trigger-overlay-for',
};

const SYMBOL_RENAMES: Record<string, string> = {
	BrnPopoverAlign: 'sym-align-type',
};

const SYMBOL_REPORTS: Record<string, string> = {
	injectBrnPopoverConfig: 'sym-inject-config',
	provideBrnPopoverDefaultOptions: 'sym-default-options',
	injectBrnPopoverDefaultOptions: 'sym-inject-default-options',
	BRN_POPOVER_OVERLAY_DEFAULT_OPTIONS: 'sym-overlay-defaults',
	BRN_POPOVER_DIALOG_DEFAULT_OPTIONS: 'sym-dialog-defaults',
};

const PORTAL_NAMES = ['brnPopoverContent', 'brnPopoverPortal', 'hlmPopoverPortal'];
const [POPOVER_PART] = BRAIN_PARTS;
/** What the 1.x select took from the popover on its own element. The health check `Select 2.0` says what each is now. */
const SELECT_INPUTS = ['offsetX', 'state', 'stateChanged', 'closed', 'closeOnOutsidePointerEvents', 'scrollStrategy'];
const SELECTS = ['brnSelect', 'brnSelectMultiple'];

/** The ids of the map rows this health check looks for. */
export const POPOVER_ROWS_COVERED: string[] = [
	...Object.values(ROOT_REPORTS),
	...Object.values(TRIGGER_FOR),
	...Object.values(SYMBOL_RENAMES),
	...Object.values(SYMBOL_REPORTS),
	// The class is rewritten by `brainParts2Healthcheck`, which reads how the file uses it.
	'sym-content',
	'root-offset-x',
	'root-restore-focus',
	'root-state',
	'root-state-changed',
	'api-open',
	'api-close',
	'api-toggle',
	'trigger-type',
	'content-structural',
	'content-context',
	'ctx-close',
	'attr-data-state',
	'sym-provide-config',
	'sym-config-type',
	'form-isolation',
];

export function findPopoverMigrations(text: string): PopoverFinding[] {
	const findings: PopoverFinding[] = [];
	const add = (row: string, offset: number, found: string, edits?: Edit[]) =>
		findings.push({ row, line: lineOf(text, offset), found, edits });

	const refs = new Map<string, 'brain' | 'helm'>();
	const contexts = new Set<string>();

	const tags = scanTemplateTags(text);
	const own = ownPortalsIn(text, tags);
	for (const tag of tags) {
		const helmRoot = tag.name === 'hlm-popover' || has(tag, 'hlmPopover');
		const root = helmRoot || tag.name === 'brn-popover' || has(tag, 'brnPopover');
		const trigger = has(tag, 'brnPopoverTrigger', 'hlmPopoverTrigger', ...Object.keys(TRIGGER_FOR));
		const helmContent = tag.name === 'hlm-popover-content' || has(tag, 'hlmPopoverContent');
		const isSelect = tag.attributes.some(({ name, kind }) => SELECTS.includes(name) && kind !== 'ref');
		const content = helmContent || has(tag, 'brnPopoverContent', 'brnPopoverPopup');

		for (const attribute of tag.attributes) {
			const { name, kind, value, raw } = attribute;

			if (kind === 'star' && ['brnPopoverContent', 'brnPopoverPortal', 'hlmPopoverPortal'].includes(name)) {
				const context = /\blet\s+([A-Za-z_$][\w$]*)/.exec(value ?? '');
				if (context) contexts.add(context[1]);
			}
			const portal = kind === 'star' || tag.name === 'ng-template';
			if (portal && PORTAL_NAMES.includes(name) && insideForm(text, attribute.start)) {
				add('form-isolation', attribute.start, `${raw} inside a <form>`);
			}
			// `Brain part names 2.0` says what a content with a portal of its own becomes, and a root on the same element
			if (kind === 'star' && name === 'brnPopoverContent' && !own.has(tag) && !isOwnRoot(tag)) {
				const isLeftToPerson = /\bclass\s*:/.test(value ?? '');
				const edits =
					isLeftToPerson || isHelmContent(tag, POPOVER_PART)
						? undefined
						: [
								rename(attribute, 'brnPopoverPortal'),
								{ start: attribute.end, end: attribute.end, text: ' brnPopoverPopup' },
							];
				add('content-structural', attribute.start, raw, edits);
			}
			if (TRIGGER_FOR[name]) add(TRIGGER_FOR[name], attribute.start, raw);

			if (root && !(isSelect && SELECT_INPUTS.includes(name))) {
				if (kind === 'ref' && (value === 'brnPopover' || value === 'hlmPopover')) {
					refs.set(name, value === 'hlmPopover' ? 'helm' : 'brain');
				}
				if (name === 'offsetX' && kind !== 'output')
					add('root-offset-x', attribute.start, raw, [rename(attribute, 'alignOffset')]);
				if (name === 'restoreFocus' && kind !== 'output')
					add('root-restore-focus', attribute.start, raw, [rename(attribute, 'finalFocus')]);
				if (name === 'state' && kind === 'plain' && (value === 'open' || value === 'closed')) {
					// 1.x reads a literal once, and the popover manages itself from there on
					const edit =
						value === 'open'
							? { start: attribute.start, end: attribute.end, text: 'defaultOpen' }
							: removeAttribute(text, attribute);
					add('root-state', attribute.start, `${raw}="${value}"`, [edit]);
				} else if (name === 'state' && kind !== 'output' && kind !== 'ref') {
					add('root-state', attribute.start, raw);
				}
				if (name === 'stateChanged' && kind === 'output')
					add('root-state-changed', attribute.start, raw, stateChanged(attribute));
				const report = ROOT_REPORTS[name];
				const applies = report && (kind === 'output') === (name === 'closed') && kind !== 'ref' && kind !== 'star';
				if (applies && (rows.get(report)?.lib !== 'brain' || !helmRoot)) add(report, attribute.start, raw);
			}

			if (trigger && name === 'type' && kind === 'input')
				add('trigger-type', attribute.start, raw, [rename(attribute, 'attr.type')]);
			if (tag.name === 'ng-template' && content && name === 'context' && kind === 'input' && !own.has(tag)) {
				add('content-context', attribute.start, raw);
			}
			if ((content || trigger) && name === 'class' && kind === 'plain' && value) {
				dataState(attribute, value, trigger && !content).forEach((finding) => add('attr-data-state', ...finding));
			}
		}
	}

	for (const [ref, lib] of refs) {
		const member = lib === 'helm' ? 'popover' : 'api';
		for (const call of text.matchAll(new RegExp(`(?<![\\w$.])${escape(ref)}\\.(open|close|toggle)\\(`, 'g'))) {
			const offset = call.index + ref.length + 1;
			const edits = call[1] === 'open' ? [{ start: offset, end: offset, text: `${member}.` }] : undefined;
			add(`api-${call[1]}`, call.index, `${ref}.${call[1]}()`, edits);
		}
	}
	for (const context of contexts) {
		for (const call of text.matchAll(new RegExp(`(?<![\\w$.])${escape(context)}\\.close\\(\\s*[^)\\s]`, 'g'))) {
			add('ctx-close', call.index, `${context}.close(result)`);
		}
	}

	if (BRAIN_IMPORT.test(text)) symbols(text, add);
	return findings.sort((a, b) => a.line - b.line);
}

/** The handler can be rewritten only when every `$event` in it is compared with 'open' or 'closed'. */
function stateChanged(attribute: TemplateAttribute): Edit[] | undefined {
	const value = attribute.value ?? '';
	const rewritten = value
		.replace(/\$event\s*===?\s*(['"])open\1/g, EVENT)
		.replace(/\$event\s*!==?\s*(['"])closed\1/g, EVENT)
		.replace(/\$event\s*===?\s*(['"])closed\1/g, `!${EVENT}`)
		.replace(/\$event\s*!==?\s*(['"])open\1/g, `!${EVENT}`);
	if (rewritten.includes('$event')) return undefined;
	const edits = [rename(attribute, 'openChange')];
	if (rewritten !== value) {
		const text = rewritten.replaceAll(EVENT, '$event');
		edits.push({ start: attribute.valueStart, end: attribute.valueStart + value.length, text });
	}
	return edits;
}

function symbols(text: string, add: Add): void {
	for (const [name, row] of Object.entries(SYMBOL_RENAMES)) {
		const to = rows.get(row)?.to ?? name;
		for (const use of text.matchAll(new RegExp(`(?<![\\w$])${name}(?![\\w$])`, 'g'))) {
			add(row, use.index, name, [{ start: use.index, end: use.index + name.length, text: to }]);
		}
	}
	for (const [name, row] of Object.entries(SYMBOL_REPORTS)) {
		const use = new RegExp(`(?<![\\w$])${name}(?![\\w$])`).exec(text);
		if (use) add(row, use.index, name);
	}
	configTypes(text, add);
	for (const call of text.matchAll(/(?<![\w$])provideBrnPopoverConfig\(/g)) {
		const start = call.index + call[0].length;
		renameOffsetKeys(text, start, closingOf(text, start, '(', ')'), add);
	}
}

function renameOffsetKeys(text: string, start: number, end: number, add: Add): void {
	for (const key of text.slice(start, end).matchAll(/(?<![\w$.]|:\s*)offsetX(?:(\s*:)|(?=\s*[,}]))/g)) {
		const offset = start + key.index;
		const replacement = key[1] ? 'alignOffset' : 'alignOffset: offsetX';
		add('sym-provide-config', offset, 'offsetX', [
			{ start: offset, end: offset + 'offsetX'.length, text: replacement },
		]);
	}
}

/** Changes the type of a config variable to a partial one, and reports every other use of the type. */
function configTypes(text: string, add: Add): void {
	const imports = [...text.matchAll(/\bimport\s+(?:type\s+)?\{[^}]*\}/g)].map((match) => [
		match.index,
		match.index + match[0].length,
	]);
	const exports = [...text.matchAll(/\bexport\s+(?:type\s+)?\{[^}]*\}/g)];
	for (const use of text.matchAll(/(?<![\w$]|\bPartial\s*<\s*)BrnPopoverConfig(?![\w$])/g)) {
		const end = use.index + use[0].length;
		const after = text.slice(end);
		if (exports.some((match) => use.index > match.index && use.index < match.index + match[0].length)) continue;
		if (imports.some(([from, to]) => use.index > from && use.index < to)) {
			if (/^\s+as\s/.test(after)) add('sym-config-type', use.index, use[0]);
			continue;
		}
		const isVariable = /(?:const|let|var|readonly|public|private|protected)\s+[\w$]+\s*:\s*$/.test(
			text.slice(0, use.index),
		);
		const value = /^\s*=(?![=>])\s*/.exec(after);
		if (!isVariable || value === null) {
			add('sym-config-type', use.index, use[0]);
			continue;
		}
		add('sym-config-type', use.index, use[0], [{ start: use.index, end, text: `Partial<${use[0]}>` }]);
		const start = end + value[0].length;
		if (text[start] === '{') renameOffsetKeys(text, start + 1, closingOf(text, start + 1, '{', '}'), add);
	}
}

function escape(text: string): string {
	return text.replace(/[$]/g, '\\$&');
}

export const describePopoverFinding = (file: string, finding: PopoverFinding): string =>
	describeFinding(rows, file, finding);

export const popover2Healthcheck: Healthcheck = {
	name: 'Popover 2.0',
	detect(tree, failure, skip) {
		const reason = skipReason(tree);
		if (reason) return skip(reason);

		visitMigratable(tree, MENTIONS, (file, contents) => {
			for (const finding of findPopoverMigrations(contents)) {
				failure(describePopoverFinding(file, finding), HealthcheckSeverity.Error, finding.edits !== undefined);
			}
		});
	},
	fix(tree) {
		if (skipReason(tree)) return false;

		visitMigratable(tree, MENTIONS, (file, contents) => {
			const fixed = applyEdits(contents, findPopoverMigrations(contents));
			if (fixed !== contents) tree.write(file, fixed);
		});
		return true;
	},
	prompt: 'Would you like to apply the popover 2.0 changes that need no decision?',
};
