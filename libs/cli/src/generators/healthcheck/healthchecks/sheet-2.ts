import type { Tree } from '@nx/devkit';
import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';
import map from '../migrations/sheet-1x.json';
import { visitRewriteFiles } from '../utils/rewrite-files';
import { lineOf, scanTemplateTags, type TemplateAttribute, type TemplateTag } from '../utils/template-tags';

interface SheetEdit {
	start: number;
	end: number;
	text: string;
}

export interface SheetFinding {
	row: string;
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
const CONTENT_ATTRIBUTE = 'brnSheetContent';
const TRIGGER_ATTRIBUTES = ['brnSheetTrigger', 'hlmSheetTrigger'];
const SIDE = 'side';
const SKIP_REASON =
	'Runs once @spartan-ng/brain is 2.0 or later, or on files that import sheet-next: ' +
	'the 1.x sheet takes its side on the root and opens at the top by default.';

const find = (tag: TemplateTag, names: string[]) => tag.attributes.find((attribute) => names.includes(attribute.name));
const isRoot = (tag: TemplateTag) => ROOT_TAGS.includes(tag.name) || find(tag, ROOT_ATTRIBUTES) !== undefined;
const isContent = (tag: TemplateTag) =>
	tag.name === CONTENT_TAG ||
	tag.attributes.some((attribute) => attribute.name === CONTENT_ATTRIBUTE && attribute.kind === 'plain');
const sideOf = (tag: TemplateTag) =>
	tag.attributes.find(
		(attribute) => attribute.name === SIDE && (attribute.kind === 'plain' || attribute.kind === 'input'),
	);

function removal(text: string, attribute: TemplateAttribute): SheetEdit {
	let start = attribute.start;
	while (start > 0 && /\s/.test(text[start - 1])) start--;
	return { start, end: attribute.end, text: '' };
}

function insertion(tag: TemplateTag, written: string): SheetEdit {
	const marker = tag.attributes.find((attribute) => attribute.name === CONTENT_ATTRIBUTE);
	const at = tag.name === CONTENT_TAG || marker === undefined ? tag.start + 1 + tag.name.length : marker.end;
	return { start: at, end: at, text: ` ${written}` };
}

/**
 * Lists what a sheet written for 1.x says about its side in a place the new sheet does not read:
 * a side on the root, no side at all (1.x opened at the top), and a side on a trigger. The content of
 * a sheet is the first one after its root, before the next root.
 */
export function findSheetSideMigrations(text: string): SheetFinding[] {
	const findings: SheetFinding[] = [];
	const tags = scanTemplateTags(text);
	const finding = (row: string, tag: TemplateTag, until: number, edits: SheetEdit[]): SheetFinding => ({
		row,
		line: lineOf(text, tag.start),
		found: text.slice(tag.start, until),
		edits,
	});
	tags.forEach((tag, index) => {
		const triggerSide = find(tag, TRIGGER_ATTRIBUTES) === undefined ? undefined : sideOf(tag);
		if (triggerSide !== undefined) findings.push(finding(SHEET_TRIGGER_SIDE_ROW, tag, triggerSide.end, []));
		if (!isRoot(tag)) return;
		const next = tags.slice(index + 1).find((candidate) => isRoot(candidate) || isContent(candidate));
		const content = next !== undefined && isContent(next) ? next : undefined;
		const rootSide = sideOf(tag);
		if (rootSide === undefined) {
			if (content === undefined || sideOf(content) !== undefined) return;
			const edit = insertion(content, SHEET_DEFAULT_SIDE_ATTRIBUTE);
			findings.push(finding(SHEET_DEFAULT_SIDE_ROW, content, edit.start, [edit]));
			return;
		}
		const movable = content !== undefined && sideOf(content) === undefined;
		const edits = movable
			? [removal(text, rootSide), insertion(content, text.slice(rootSide.start, rootSide.end))]
			: [];
		findings.push(finding(SHEET_SIDE_ROW, tag, rootSide.end, edits));
	});
	return findings.sort((a, b) => a.line - b.line);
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

/**
 * The new sheet takes its side on the content and opens on the right. It replaces the 1.x sheet with
 * 2.0, and can be used before that from its sheet-next entry point. Code that stays on 1.x is left alone.
 */
export function visitSheetFiles(tree: Tree, visit: (file: string, contents: string) => void): boolean {
	return visitRewriteFiles(tree, 'sheet', visit);
}

/** Moves the side of every sheet to its content, and writes the 1.x default where none is named. Returns the files it changed. */
export function migrateSheetSide(tree: Tree): string[] {
	const changed: string[] = [];
	visitSheetFiles(tree, (file, contents) => {
		const fixed = applySheetEdits(contents, findSheetSideMigrations(contents));
		if (fixed === contents) return;
		tree.write(file, fixed);
		changed.push(file);
	});
	return changed;
}

export const sheet2Healthcheck: Healthcheck = {
	name: 'Sheet side',
	detect(tree, failure, skip) {
		const used = visitSheetFiles(tree, (file, contents) => {
			for (const finding of findSheetSideMigrations(contents)) {
				failure(describeSheetFinding(file, finding), HealthcheckSeverity.Error, finding.edits.length > 0);
			}
		});
		if (!used) skip(SKIP_REASON);
	},
	fix(tree) {
		migrateSheetSide(tree);
		return true;
	},
	prompt:
		'Would you like to move the side of each sheet to its content, and write side="top" on sheets that name none, so they open where they did in 1.x?',
};
