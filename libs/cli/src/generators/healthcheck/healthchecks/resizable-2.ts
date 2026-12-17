import type { Tree } from '@nx/devkit';
import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';
import map from '../migrations/resizable-1x.json';
import {
	type Rewrite,
	REWRITE_APPLIED_REASON,
	type RewriteVisit,
	settleRewrite,
	visitRewriteFiles,
} from '../utils/rewrite-files';
import { lineOf, scanTemplateTags, type TemplateTag } from '../utils/template-tags';

interface Edit {
	start: number;
	end: number;
	text: string;
}

export interface ResizableFinding {
	row: string;
	line: number;
	/** What the health check found, as written in the file. */
	found: string;
	/** Present when the health check can make the change itself. */
	edits?: Edit[];
}

/** The map row this health check reads. */
export const RESIZABLE_SIZE_ROW = 'numeric-size-pixels';

const row = map.rows.find((candidate) => candidate.id === RESIZABLE_SIZE_ROW);
const SIZE_INPUTS = ['defaultSize', 'minSize', 'maxSize', 'collapsedSize'];
const PANEL_TAGS = ['brn-resizable-panel', 'hlm-resizable-panel'];
const PANEL_ATTRIBUTES = ['brnResizablePanel', 'hlmResizablePanel'];
const NUMBER = /^\s*(\d+(?:\.\d*)?|\.\d+)\s*$/;
const STRING = /^\s*(['"`])[^'"`]*\1\s*$/;
const SIZES = SIZE_INPUTS.join('|');
const RESIZABLE_IMPORT = /from\s+['"][^'"]*\/resizable(-next)?['"]/;
const SKIP_REASON =
	'Runs once @spartan-ng/brain is 2.0 or later, or on files that import resizable-next: ' +
	"1.x reads sizes only as numbers, so '30%' would break it.";

const isPanel = (tag: TemplateTag) =>
	PANEL_TAGS.includes(tag.name) || tag.attributes.some((attribute) => PANEL_ATTRIBUTES.includes(attribute.name));

const percent = (value: string) => `${value.trim()}%`;

export function findResizableSizeMigrations(text: string): ResizableFinding[] {
	const findings: ResizableFinding[] = [];
	const add = (offset: number, found: string, edits?: Edit[]) =>
		findings.push({ row: RESIZABLE_SIZE_ROW, line: lineOf(text, offset), found, edits });

	for (const tag of scanTemplateTags(text).filter(isPanel)) {
		for (const { name, kind, value, raw, start, end } of tag.attributes) {
			if (kind !== 'input' || !SIZE_INPUTS.includes(name) || value === null || STRING.test(value)) continue;
			const number = NUMBER.exec(value);
			const written = `${raw}="${value}"`;
			if (number) add(start, written, [{ start, end, text: `${name}="${percent(number[1])}"` }]);
			else add(start, written);
		}
	}

	if (RESIZABLE_IMPORT.test(text)) typescript(text, add);
	return findings.sort((a, b) => a.line - b.line);
}

function typescript(text: string, add: (offset: number, found: string, edits?: Edit[]) => void): void {
	const calls = new RegExp(
		`\\b(setInput|inputBinding)\\(\\s*(['"])(${SIZES})\\2\\s*,\\s*(\\(\\s*\\)\\s*=>\\s*)?([^,()]+?)\\s*\\)`,
		'g',
	);
	for (const call of text.matchAll(calls)) {
		const value = call[5];
		if (STRING.test(value)) continue;
		const number = NUMBER.exec(value);
		const valueStart = call.index + call[0].lastIndexOf(value);
		const edits = number
			? [{ start: valueStart, end: valueStart + value.length, text: `'${percent(number[1])}'` }]
			: undefined;
		add(call.index, call[0], edits);
	}
	const keys = new RegExp(`(?<![\\w$.])(${SIZES})\\s*:\\s*(\\d+(?:\\.\\d*)?|\\.\\d+)(?![\\w.])`, 'g');
	for (const key of text.matchAll(keys)) add(key.index, key[0]);
}

export function describeResizableFinding(file: string, finding: ResizableFinding): string {
	const fix = finding.edits ? 'The health check can make this change.' : row?.step;
	return `${file}:${finding.line} ${finding.found}: ${row?.note} ${fix} [${finding.row}]`;
}

export function applyResizableEdits(text: string, findings: ResizableFinding[]): string {
	const edits = findings.flatMap((finding) => finding.edits ?? []).sort((a, b) => b.start - a.start);
	return edits.reduce((result, edit) => result.slice(0, edit.start) + edit.text + result.slice(edit.end), text);
}

const REWRITE: Rewrite = { primitives: ['resizable'], migration: 'resizable-sizes' };

/**
 * The new resizable reads a number as pixels. It replaces the 1.x resizable with 2.0, and can be
 * used before that from its resizable-next entry point. 1.x reads only numbers ('30%' is NaN
 * there), so code that stays on 1.x is left alone. A workspace that started on 2.0, or was migrated
 * before, is left alone too: its numbers are pixels on purpose. `always` is for a run by hand.
 */
export function visitResizableFiles(
	tree: Tree,
	visit: (file: string, contents: string) => void,
	always = false,
): RewriteVisit {
	return visitRewriteFiles(tree, REWRITE, visit, always);
}

/** Rewrites the sizes it can and returns the reports of those it cannot. Records the rewrite once nothing is left. */
export function migrateResizableSizes(tree: Tree, always = false): string[] {
	const reports: string[] = [];
	const visit = visitResizableFiles(
		tree,
		(file, contents) => {
			const findings = findResizableSizeMigrations(contents);
			const fixed = applyResizableEdits(contents, findings);
			if (fixed !== contents) tree.write(file, fixed);
			reports.push(
				...findings.filter((finding) => !finding.edits).map((finding) => describeResizableFinding(file, finding)),
			);
		},
		always,
	);
	if (visit === 'visited') settleRewrite(tree, REWRITE, reports.length);
	return reports;
}

export const resizable2Healthcheck: Healthcheck = {
	name: 'Resizable sizes',
	detect(tree, failure, skip) {
		let found = 0;
		const visit = visitResizableFiles(tree, (file, contents) => {
			for (const finding of findResizableSizeMigrations(contents)) {
				found++;
				failure(describeResizableFinding(file, finding), HealthcheckSeverity.Error, finding.edits !== undefined);
			}
		});
		if (visit === 'unused') skip(SKIP_REASON);
		else if (visit === 'applied') skip(REWRITE_APPLIED_REASON);
		else settleRewrite(tree, REWRITE, found);
	},
	fix(tree) {
		migrateResizableSizes(tree);
		return true;
	},
	prompt: 'Would you like to write the numeric resizable panel sizes, which 1.x read as percentages, as percentages?',
};
