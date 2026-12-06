import { readJson, type Tree, visitNotIgnoredFiles } from '@nx/devkit';
import { basename } from 'node:path';
import * as semver from 'semver';
import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';
import map from '../migrations/popover-1x.json';
import { lineOf, scanTemplateTags, type TemplateAttribute, type TemplateTag } from '../utils/template-tags';

interface MigrationRow {
	id: string;
	from: string;
	to: string | null;
	by: string;
	lib: string;
	note: string;
	step?: string;
}

interface Edit {
	start: number;
	end: number;
	text: string;
}

export interface PopoverFinding {
	row: string;
	line: number;
	/** What the health check found, as written in the file. */
	found: string;
	/** Present when the health check can make the change itself. */
	edits?: Edit[];
}

const rows = new Map((map.rows as MigrationRow[]).map((row) => [row.id, row]));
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
	BrnPopoverConfig: 'sym-config-type',
};

const SYMBOL_REPORTS: Record<string, string> = {
	injectBrnPopoverConfig: 'sym-inject-config',
	provideBrnPopoverDefaultOptions: 'sym-default-options',
	injectBrnPopoverDefaultOptions: 'sym-inject-default-options',
	BRN_POPOVER_OVERLAY_DEFAULT_OPTIONS: 'sym-overlay-defaults',
	BRN_POPOVER_DIALOG_DEFAULT_OPTIONS: 'sym-dialog-defaults',
};

/** The ids of the map rows this health check looks for. */
export const POPOVER_ROWS_COVERED: string[] = [
	...Object.values(ROOT_REPORTS),
	...Object.values(TRIGGER_FOR),
	...Object.values(SYMBOL_RENAMES),
	...Object.values(SYMBOL_REPORTS),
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
];

const has = (tag: TemplateTag, ...names: string[]) =>
	tag.attributes.some((attribute) => names.includes(attribute.name));
const rename = (attribute: TemplateAttribute, to: string): Edit => ({
	start: attribute.start,
	end: attribute.nameEnd,
	text: attribute.raw.replace(attribute.name, to),
});

export function findPopoverMigrations(text: string): PopoverFinding[] {
	const findings: PopoverFinding[] = [];
	const add = (row: string, offset: number, found: string, edits?: Edit[]) =>
		findings.push({ row, line: lineOf(text, offset), found, edits });

	const refs = new Map<string, 'brain' | 'helm'>();
	const contexts = new Set<string>();

	for (const tag of scanTemplateTags(text)) {
		const helmRoot = tag.name === 'hlm-popover' || has(tag, 'hlmPopover');
		const root = helmRoot || tag.name === 'brn-popover' || has(tag, 'brnPopover');
		const trigger = has(tag, 'brnPopoverTrigger', 'hlmPopoverTrigger', ...Object.keys(TRIGGER_FOR));
		const helmContent = tag.name === 'hlm-popover-content' || has(tag, 'hlmPopoverContent');
		const content = helmContent || has(tag, 'brnPopoverContent');

		for (const attribute of tag.attributes) {
			const { name, kind, value, raw } = attribute;

			if (kind === 'star' && ['brnPopoverContent', 'brnPopoverPortal', 'hlmPopoverPortal'].includes(name)) {
				const context = /\blet\s+([A-Za-z_$][\w$]*)/.exec(value ?? '');
				if (context) contexts.add(context[1]);
			}
			if (kind === 'star' && name === 'brnPopoverContent') {
				const edits = helmContent
					? undefined
					: [
							rename(attribute, 'brnPopoverPortal'),
							{ start: attribute.end, end: attribute.end, text: ' brnPopoverContent' },
						];
				add('content-structural', attribute.start, raw, edits);
			}
			if (TRIGGER_FOR[name]) add(TRIGGER_FOR[name], attribute.start, raw);

			if (root) {
				if (kind === 'ref' && (value === null || value === 'brnPopover' || value === 'hlmPopover')) {
					refs.set(name, value === 'hlmPopover' || (value === null && helmRoot) ? 'helm' : 'brain');
				}
				if (name === 'offsetX' && kind !== 'output')
					add('root-offset-x', attribute.start, raw, [rename(attribute, 'alignOffset')]);
				if (name === 'restoreFocus' && kind !== 'output')
					add('root-restore-focus', attribute.start, raw, [rename(attribute, 'finalFocus')]);
				if (name === 'state' && kind === 'plain' && (value === 'open' || value === 'closed')) {
					const text = `[open]="${value === 'open'}"`;
					add('root-state', attribute.start, `${raw}="${value}"`, [
						{ start: attribute.start, end: attribute.end, text },
					]);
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
			if (tag.name === 'ng-template' && content && name === 'context' && kind === 'input') {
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

function dataState(attribute: TemplateAttribute, value: string, onTrigger: boolean): [number, string, Edit[]?][] {
	return [...value.matchAll(/data-\[state=(open|closed)\]:/g)].map((match) => {
		const start = attribute.valueStart + match.index;
		const to = onTrigger ? (match[1] === 'open' ? 'data-popup-open:' : null) : `data-${match[1]}:`;
		const edits = to === null ? undefined : [{ start, end: start + match[0].length, text: to }];
		return [start, match[0], edits];
	});
}

function symbols(text: string, add: (row: string, offset: number, found: string, edits?: Edit[]) => void): void {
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
	for (const call of text.matchAll(/(?<![\w$])provideBrnPopoverConfig\(/g)) {
		const start = call.index + call[0].length;
		let depth = 1;
		let end = start;
		while (end < text.length && depth > 0) {
			if (text[end] === '(') depth++;
			if (text[end] === ')') depth--;
			end++;
		}
		for (const key of text.slice(start, end).matchAll(/(?<![\w$.]|:\s*)offsetX(?:(\s*:)|(?=\s*[,}]))/g)) {
			const offset = start + key.index;
			const replacement = key[1] ? 'alignOffset' : 'alignOffset: offsetX';
			add('sym-provide-config', offset, 'offsetX', [
				{ start: offset, end: offset + 'offsetX'.length, text: replacement },
			]);
		}
	}
}

function escape(text: string): string {
	return text.replace(/[$]/g, '\\$&');
}

export function describePopoverFinding(file: string, finding: PopoverFinding): string {
	const row = rows.get(finding.row);
	if (!row) return `${file}:${finding.line} ${finding.found}`;
	const target = row.to === null ? 'removed in 2.0' : `becomes ${row.to}`;
	const fix = finding.edits ? 'The health check can make this change.' : (row.step ?? row.note);
	return `${file}:${finding.line} ${finding.found} ${target}. ${fix} [${row.id}]`;
}

function applyEdits(text: string, findings: PopoverFinding[]): string {
	const edits = findings.flatMap((finding) => finding.edits ?? []).sort((a, b) => b.start - a.start || b.end - a.end);
	return edits.reduce((result, edit) => result.slice(0, edit.start) + edit.text + result.slice(edit.end), text);
}

/** Files named `hlm-*` are the helm components the CLI generated. The CLI replaces them; nobody migrates them by hand. */
function isMigratable(file: string): boolean {
	return (file.endsWith('.ts') || file.endsWith('.html')) && !basename(file).startsWith('hlm-');
}

/** The new popover ships with 2.0, so there is nothing to migrate to before that. */
function skipReason(tree: Tree): string | null {
	if (!tree.exists('package.json')) return 'No package.json found.';
	const packageJson = readJson(tree, 'package.json');
	const range = { ...packageJson.dependencies, ...packageJson.devDependencies }['@spartan-ng/brain'];
	const version = typeof range === 'string' && semver.validRange(range) ? semver.minVersion(range) : null;
	if (!version) return 'Could not read the @spartan-ng/brain version from package.json.';
	return version.major < 2 ? 'Runs once @spartan-ng/brain is 2.0 or later.' : null;
}

export const popover2Healthcheck: Healthcheck = {
	name: 'Popover 2.0',
	detect(tree, failure, skip) {
		const reason = skipReason(tree);
		if (reason) return skip(reason);

		visitNotIgnoredFiles(tree, '/', (file) => {
			const contents = isMigratable(file) ? tree.read(file, 'utf-8') : null;
			if (!contents || !contents.toLowerCase().includes('popover')) return;
			for (const finding of findPopoverMigrations(contents)) {
				failure(describePopoverFinding(file, finding), HealthcheckSeverity.Error, finding.edits !== undefined);
			}
		});
	},
	fix(tree) {
		if (skipReason(tree)) return false;

		visitNotIgnoredFiles(tree, '/', (file) => {
			const contents = isMigratable(file) ? tree.read(file, 'utf-8') : null;
			if (!contents || !contents.toLowerCase().includes('popover')) return;
			const fixed = applyEdits(contents, findPopoverMigrations(contents));
			if (fixed !== contents) tree.write(file, fixed);
		});
		return true;
	},
	prompt: 'Would you like to apply the popover 2.0 changes that need no decision?',
};
