import { readJson, type Tree, visitNotIgnoredFiles } from '@nx/devkit';
import { basename } from 'node:path';
import * as semver from 'semver';
import { ownedHelmCopies } from '../../../utils/helm-files';
import type { TemplateAttribute, TemplateTag } from './template-tags';

/** A row of a `migrations/<component>-1x.json` map. */
export interface MigrationRow {
	id: string;
	from: string;
	to: string | null;
	by: string;
	lib: string;
	note: string;
	step?: string;
}

export interface Edit {
	start: number;
	end: number;
	text: string;
}

export interface MigrationFinding {
	row: string;
	line: number;
	/** What the health check found, as written in the file. */
	found: string;
	/** Present when the health check can make the change itself. */
	edits?: Edit[];
}

export type AddFinding = (row: string, offset: number, found: string, edits?: Edit[]) => void;

export const rowsById = (map: { rows: unknown[] }): ReadonlyMap<string, MigrationRow> =>
	new Map((map.rows as MigrationRow[]).map((row) => [row.id, row]));

export const hasAttribute = (tag: TemplateTag, ...names: string[]) =>
	tag.attributes.some((attribute) => names.includes(attribute.name));

export const renameAttribute = (attribute: TemplateAttribute, to: string): Edit => ({
	start: attribute.start,
	end: attribute.nameEnd,
	text: attribute.raw.replace(attribute.name, to),
});

/** The attribute and the white space before it. */
export function removeAttribute(text: string, attribute: TemplateAttribute): Edit {
	let start = attribute.start;
	while (start > 0 && /\s/.test(text[start - 1])) start--;
	return { start, end: attribute.end, text: '' };
}

/** The `data-[state=open]:` and `data-[state=closed]:` variants in a class attribute, and what they become. */
export function dataStateVariants(
	attribute: TemplateAttribute,
	value: string,
	onTrigger: boolean,
): [number, string, Edit[]?][] {
	return [...value.matchAll(/data-\[state=(open|closed)\]:/g)].map((match) => {
		const start = attribute.valueStart + match.index;
		const to = onTrigger ? (match[1] === 'open' ? 'data-popup-open:' : null) : `data-${match[1]}:`;
		const edits = to === null ? undefined : [{ start, end: start + match[0].length, text: to }];
		return [start, match[0], edits];
	});
}

/** The offset after the bracket that closes the one opened just before `start`. */
export function closingOf(text: string, start: number, open: string, close: string): number {
	let depth = 1;
	let end = start;
	while (end < text.length && depth > 0) {
		if (text[end] === open) depth++;
		if (text[end] === close) depth--;
		end++;
	}
	return end;
}

/** The offset of the `>` that ends an opening tag, or -1. */
export function openTagEnd(text: string, tag: TemplateTag): number {
	return text.indexOf('>', tag.attributes.at(-1)?.end ?? tag.start + 1 + tag.name.length);
}

/** The offset of the closing tag of an element, or -1 when it has none. */
export function closeTagStart(text: string, tag: TemplateTag): number {
	const end = openTagEnd(text, tag);
	if (end === -1 || text[end - 1] === '/') return -1;
	let depth = 1;
	const sameName = new RegExp(`<(/?)${tag.name}(?![\\w-])(?:"[^"]*"|'[^']*'|[^>"'])*?(/?)>`, 'gi');
	for (const match of text.slice(end + 1).matchAll(sameName)) {
		if (match[2]) continue;
		depth += match[1] ? -1 : 1;
		if (depth === 0) return end + 1 + match.index;
	}
	return -1;
}

/** A <form> opened before the offset and not closed yet, in the same file. */
export function insideForm(text: string, offset: number): boolean {
	const before = text.slice(0, offset);
	return (before.match(/<form\b/g)?.length ?? 0) > (before.match(/<\/form\s*>/g)?.length ?? 0);
}

export function describeFinding(
	rows: ReadonlyMap<string, MigrationRow>,
	file: string,
	finding: MigrationFinding,
): string {
	const row = rows.get(finding.row);
	if (!row) return `${file}:${finding.line} ${finding.found}`;
	const target = row.to === null ? 'removed in 2.0' : row.to === finding.found ? 'changed in 2.0' : `becomes ${row.to}`;
	const fix = finding.edits ? 'The health check can make this change.' : (row.step ?? row.note);
	return `${file}:${finding.line} ${finding.found} ${target}. ${fix} [${row.id}]`;
}

/** Makes the edits of the findings. Two insertions at the same offset keep the order of the findings. */
export function applyEdits(text: string, findings: MigrationFinding[]): string {
	const edits = findings.flatMap((finding) => finding.edits ?? []).sort((a, b) => a.start - b.start || a.end - b.end);
	let result = '';
	let offset = 0;
	for (const edit of edits) {
		result += text.slice(offset, edit.start) + edit.text;
		offset = edit.end;
	}
	return result + text.slice(offset);
}

/** The 2.0 overlays ship with 2.0, so there is nothing to migrate to before that. */
export function skipReason(tree: Tree): string | null {
	if (!tree.exists('package.json')) return 'No package.json found.';
	const packageJson = readJson(tree, 'package.json');
	const range = { ...packageJson.dependencies, ...packageJson.devDependencies }['@spartan-ng/brain'];
	const version = typeof range === 'string' && semver.validRange(range) ? semver.minVersion(range) : null;
	if (!version) return 'Could not read the @spartan-ng/brain version from package.json.';
	return version.major < 2 ? 'Runs once @spartan-ng/brain is 2.0 or later.' : null;
}

/**
 * Visits the files a person migrates, where they match `mentions`. Files named `hlm-*` are the helm
 * components the CLI generated. The CLI replaces them; nobody migrates them by hand. A helm copy the
 * `Helm copies` check owns is left alone whatever its name.
 */
export function visitMigratable(tree: Tree, mentions: RegExp, visit: (file: string, contents: string) => void): void {
	const owned = ownedHelmCopies(tree);
	visitNotIgnoredFiles(tree, '/', (file) => {
		if (!file.endsWith('.ts') && !file.endsWith('.html')) return;
		if (basename(file).startsWith('hlm-') || owned(file)) return;
		const contents = tree.read(file, 'utf-8');
		if (contents && mentions.test(contents)) visit(file, contents);
	});
}
