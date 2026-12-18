import type { Tree } from '@nx/devkit';
import { recordAppliedMigration } from '../../../utils/applied-migrations';
import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';
import map from '../migrations/sheet-1x.json';
import {
	isRewriteReleased,
	type Rewrite,
	REWRITE_APPLIED_REASON,
	type RewriteVisit,
	settleRewrite,
	visitRewriteFiles,
} from '../utils/rewrite-files';
import { lineOf, scanTemplateTags, type TemplateAttribute, type TemplateTag } from '../utils/template-tags';

interface SheetEdit {
	start: number;
	end: number;
	text: string;
}

export interface SheetFinding {
	row: string;
	/** Offset of the tag in the file. */
	start: number;
	line: number;
	/** The opening of the tag the health check found, as written in the file. */
	found: string;
	/** What the health check writes; empty when the row needs a person. */
	edits: SheetEdit[];
}

/** The map rows this health check reads. */
export const SHEET_SIDE_ROW = 'side-on-content';
export const SHEET_DEFAULT_SIDE_ROW = 'default-side';
export const SHEET_TRIGGER_SIDE_ROW = 'trigger-side';
/** What the health check writes on a sheet that names no side: where every 1.x sheet opened. */
export const SHEET_DEFAULT_SIDE_ATTRIBUTE = 'side="top"';

const ROOT_TAGS = ['hlm-sheet', 'brn-sheet'];
const ROOT_ATTRIBUTES = ['brnSheet', 'hlmSheet'];
const CONTENT_TAG = 'hlm-sheet-content';
const CONTENT_ATTRIBUTES = ['brnSheetPopup', 'brnSheetContent'];
const TRIGGER_ATTRIBUTES = ['brnSheetTrigger', 'hlmSheetTrigger'];
const SIDE = 'side';
const SKIP_REASON =
	'Runs once @spartan-ng/brain is 2.0 or later, or on files that import sheet-next: ' +
	'the 1.x sheet takes its side on the root and opens at the top by default.';

const find = (tag: TemplateTag, names: string[]) => tag.attributes.find((attribute) => names.includes(attribute.name));
const isRoot = (tag: TemplateTag) =>
	ROOT_TAGS.includes(tag.name) ||
	tag.attributes.some((attribute) => ROOT_ATTRIBUTES.includes(attribute.name) && attribute.kind !== 'ref');
const isContent = (tag: TemplateTag) =>
	tag.name === CONTENT_TAG ||
	tag.attributes.some((attribute) => CONTENT_ATTRIBUTES.includes(attribute.name) && attribute.kind === 'plain');
const sideOf = (tag: TemplateTag) =>
	tag.attributes.find(
		(attribute) => attribute.name === SIDE && (attribute.kind === 'plain' || attribute.kind === 'input'),
	);

function endOf(text: string, tag: TemplateTag): number {
	const last = tag.attributes[tag.attributes.length - 1];
	return text.indexOf('>', last === undefined ? tag.start + 1 + tag.name.length : last.end);
}

/** Where the element a tag opens is closed, or -1 when the text does not close it. */
function closeOf(text: string, tags: TemplateTag[], tag: TemplateTag): number {
	const end = endOf(text, tag);
	if (end === -1 || text[end - 1] === '/') return -1;
	const opens = tags
		.filter((other) => other.name === tag.name && other.start > tag.start)
		.filter((other) => text[endOf(text, other) - 1] !== '/')
		.map((other) => ({ at: other.start, step: 1 }));
	const closes = [...text.matchAll(new RegExp(`</${tag.name}\\s*>`, 'gi'))]
		.filter((match) => match.index > end)
		.map((match) => ({ at: match.index, step: -1 }));
	let depth = 1;
	for (const { at, step } of [...opens, ...closes].sort((x, y) => x.at - y.at)) {
		depth += step;
		if (depth === 0) return at;
	}
	return -1;
}

function removal(text: string, attribute: TemplateAttribute): SheetEdit {
	let start = attribute.start;
	while (start > 0 && /\s/.test(text[start - 1])) start--;
	return { start, end: attribute.end, text: '' };
}

function insertion(tag: TemplateTag, written: string): SheetEdit {
	const marker = tag.attributes.find((attribute) => CONTENT_ATTRIBUTES.includes(attribute.name));
	const at = tag.name === CONTENT_TAG || marker === undefined ? tag.start + 1 + tag.name.length : marker.end;
	return { start: at, end: at, text: ` ${written}` };
}

/** The parts of a sheet: the tags inside its root element that are not inside a sheet nested in it. */
function partsOf(text: string, tags: TemplateTag[], index: number, close: number): TemplateTag[] {
	const parts: TemplateTag[] = [];
	let skipUntil = 0;
	for (const tag of tags.slice(index + 1)) {
		if (tag.start >= close) break;
		if (tag.start < skipUntil) continue;
		if (isRoot(tag)) skipUntil = Math.max(closeOf(text, tags, tag), endOf(text, tag));
		else parts.push(tag);
	}
	return parts;
}

/** The quote of the string literal that is open at an offset of the text, or null outside one. */
function openQuoteAt(text: string, at: number): string | null {
	let open: string | null = null;
	for (let index = 0; index < at; index++) {
		const char = text[index];
		if (char === '\\') index++;
		else if (open === null && (char === '"' || char === "'" || char === '`')) open = char;
		else if (char === open) open = null;
	}
	return open;
}

/** The default side as it can be written at this place: with single quotes inside a "..." string. */
function defaultSideAt(text: string, at: number): string {
	return openQuoteAt(text, at) === '"'
		? SHEET_DEFAULT_SIDE_ATTRIBUTE.replaceAll('"', "'")
		: SHEET_DEFAULT_SIDE_ATTRIBUTE;
}

/**
 * Lists what a sheet written for 1.x says about its side in a place the new sheet does not read:
 * a side on the root, no side at all (1.x opened at the top), and a side on a trigger. The health
 * check writes only where one reading is possible: a sheet with exactly one content inside its root
 * element, and for the default, with no trigger that names a side (it opened there in 1.x). Everything
 * else is reported with its step and left for a person.
 */
export function findSheetSideMigrations(text: string): SheetFinding[] {
	const findings: SheetFinding[] = [];
	const tags = scanTemplateTags(text);
	const finding = (row: string, tag: TemplateTag, until: number, edits: SheetEdit[]): SheetFinding => ({
		row,
		start: tag.start,
		line: lineOf(text, tag.start),
		found: text.slice(tag.start, until),
		edits,
	});
	const namesSide = (tag: TemplateTag) => sideOf(tag) !== undefined;
	tags.forEach((tag, index) => {
		const triggerSide = find(tag, TRIGGER_ATTRIBUTES) === undefined ? undefined : sideOf(tag);
		if (triggerSide !== undefined) findings.push(finding(SHEET_TRIGGER_SIDE_ROW, tag, triggerSide.end, []));
		if (!isRoot(tag)) return;
		const parts = partsOf(text, tags, index, closeOf(text, tags, tag));
		const contents = parts.filter(isContent);
		const only = contents.length === 1 && !namesSide(contents[0]) ? contents[0] : undefined;
		const rootSide = sideOf(tag);
		if (rootSide !== undefined) {
			const edits = only ? [removal(text, rootSide), insertion(only, text.slice(rootSide.start, rootSide.end))] : [];
			findings.push(finding(SHEET_SIDE_ROW, tag, rootSide.end, edits));
			return;
		}
		if (contents.length > 0 && contents.every(namesSide)) return;
		if (only === undefined) {
			findings.push(finding(SHEET_DEFAULT_SIDE_ROW, tag, tag.start + 1 + tag.name.length, []));
			return;
		}
		const triggerNamesSide = parts.some((part) => find(part, TRIGGER_ATTRIBUTES) !== undefined && namesSide(part));
		const edit = insertion(only, defaultSideAt(text, only.start));
		findings.push(finding(SHEET_DEFAULT_SIDE_ROW, only, edit.start, triggerNamesSide ? [] : [edit]));
	});
	return findings.sort((a, b) => a.start - b.start);
}

export function describeSheetFinding(file: string, finding: SheetFinding): string {
	const row = map.rows.find((candidate) => candidate.id === finding.row);
	const how = finding.edits.length > 0 ? 'The health check can make this change.' : (row?.step ?? '');
	return `${file}:${finding.line} ${finding.found}: ${row?.note} ${how} [${finding.row}]`;
}

export function applySheetEdits(text: string, findings: SheetFinding[]): string {
	return findings
		.flatMap((finding) => finding.edits)
		.sort((a, b) => b.start - a.start)
		.reduce((result, edit) => `${result.slice(0, edit.start)}${edit.text}${result.slice(edit.end)}`, text);
}

const REWRITE: Rewrite = { primitives: ['sheet'], migration: 'sheet-side' };

/**
 * The new sheet takes its side on the content and opens on the right. It replaces the 1.x sheet with
 * 2.0, and can be used before that from its sheet-next entry point. Code that stays on 1.x is left
 * alone. A workspace that started on 2.0, or was migrated before, is left alone too: its sheets that
 * name no side open on the right on purpose. `always` is for a run by hand.
 */
export function visitSheetFiles(
	tree: Tree,
	visit: (file: string, contents: string) => void,
	always = false,
): RewriteVisit {
	return visitRewriteFiles(tree, REWRITE, visit, always);
}

/**
 * Moves the side of every sheet to its content, and writes the 1.x default where none is named.
 * Returns the files it changed. The rewrite is recorded as applied once nothing is left to report;
 * a run by hand (`always`) records it whatever is left, which is how a person says the rest is dealt with.
 */
export function migrateSheetSide(tree: Tree, always = false): string[] {
	const changed: string[] = [];
	let remaining = 0;
	const visit = visitSheetFiles(
		tree,
		(file, contents) => {
			const fixed = applySheetEdits(contents, findSheetSideMigrations(contents));
			remaining += findSheetSideMigrations(fixed).length;
			if (fixed === contents) return;
			tree.write(file, fixed);
			changed.push(file);
		},
		always,
	);
	if (visit !== 'visited') return changed;
	if (always && isRewriteReleased(tree)) recordAppliedMigration(tree, REWRITE.migration);
	else settleRewrite(tree, REWRITE, remaining);
	return changed;
}

export const sheet2Healthcheck: Healthcheck = {
	name: 'Sheet side',
	detect(tree, failure, skip) {
		let found = 0;
		const visit = visitSheetFiles(tree, (file, contents) => {
			for (const finding of findSheetSideMigrations(contents)) {
				found++;
				failure(describeSheetFinding(file, finding), HealthcheckSeverity.Error, finding.edits.length > 0);
			}
		});
		if (visit === 'unused') skip(SKIP_REASON);
		else if (visit === 'applied') skip(REWRITE_APPLIED_REASON);
		else settleRewrite(tree, REWRITE, found);
	},
	fix(tree) {
		migrateSheetSide(tree);
		return true;
	},
	prompt:
		'Would you like to move the side of each sheet to its content, and write side="top" on sheets that name none, so they open where they did in 1.x?',
};
