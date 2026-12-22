import { joinPathFragments, readJson, type Tree, visitNotIgnoredFiles } from '@nx/devkit';
import { posix } from 'node:path';
import {
	HELM_DIGEST_FORMAT,
	HELM_FILE_CUSTOM,
	helmDigest,
	isCurrentDigest,
	recordedHelmFiles,
	recordHelmFiles,
} from '../../../utils/helm-files';
import { type Style, STYLES } from '../../../utils/supported-styles';
import { readTsConfigPathsFromTree } from '../../../utils/tsconfig';
import { helmLibraryNames, loadStyleMap, renderHelmLibrary, unstyledHelmLibrary } from '../../base/lib/render-helm';
import { selectSelectorsOf } from '../../migrate-brn-select/generator';
import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';
import released from '../helm/released-helm-files.json';
import { exportedNames, namesTakenFrom } from '../utils/module-names';
import { isRewriteReleased } from '../utils/rewrite-files';

/**
 * What a helm file of the user's project is, next to the helm this CLI generates:
 * - `current`: what this CLI generates (formatting aside). Nothing to do.
 * - `unchanged`: what an earlier CLI generated, untouched. The fix replaces it.
 * - `customised`: components.json records what was generated, and the file differs from it. Kept.
 * - `unknown`: nothing records what was generated (or the record is of an earlier digest format) and
 *   it is no released helm file. Kept.
 * - `missing`: this CLI generates it and the project has none. Added when the library's index is replaced.
 * - `obsolete`: an unchanged helm file this CLI no longer generates. Removed when the index is replaced.
 * - `owned`: components.json marks it `custom`: the user owns it. Left alone.
 */
export type HelmFileState = 'current' | 'unchanged' | 'customised' | 'unknown' | 'missing' | 'obsolete' | 'owned';

export interface HelmFile {
	/** The path from the library's `src` folder, e.g. `lib/hlm-accordion.ts`. */
	file: string;
	/** The path from the workspace root. */
	path: string;
	state: HelmFileState;
	/** Whether this CLI generates the file. */
	generated: boolean;
	/** The library files that the version of this CLI imports (relative imports, resolved). */
	imports: string[];
	/** The library files whose content in the project imports this one. */
	importedBy: string[];
	/** What the file takes from others of the library by name, once the fix has run. */
	needs: { file: string; name: string }[];
	/** The names the file exports, once the fix has run, or null when it does not say. */
	exports: ReadonlySet<string> | null;
	/** Whether the file is the 1.x trigger beside a select of 2.0, which hides the select of the app from `Brain Select`. */
	hidesSelect: boolean;
	/** The style to generate the file in: the one components.json names, or the one the copy was made in. */
	style: Style;
}

export interface HelmLibrary {
	name: string;
	srcDir: string;
	files: HelmFile[];
	/** The index this CLI generates. */
	newIndex: string;
	/** Whether the fix may add and remove files: the library's index is current or unchanged. */
	complete: boolean;
}

export const HELM_UNCHANGED_ROW = 'helm-unchanged';
export const HELM_CUSTOMISED_ROW = 'helm-customised';
export const HELM_UNKNOWN_ROW = 'helm-unknown-original';
export const HELM_MISSING_ROW = 'helm-missing-file';

/**
 * What the 2.0 helm of a library adds that a rewrite of 1.x code relies on.
 */
const NEEDED_BY_REWRITES: Record<string, string> = {
	accordion:
		'hlm-accordion passes arrowKeyNavigation to the brain accordion; the accordion rewrite writes it (accordion-1x.json, arrow-keys). It passes multiple in place of type (type-input)',
	pagination:
		'the numbered paginations have the model page in place of currentPage; the pagination rewrite writes page where they are used (pagination-1x.json, current-page)',
	tabs: 'the tabs lists pass activateOnFocus to the brain tabs list; the tabs rewrite writes it (tabs-1x.json, activation-mode-default)',
};

const SKIP_REASON =
	'Runs once @spartan-ng/brain is 2.0 or later: until then the helm copies of 1.x are the ones to keep.';
const INDEX = 'index.ts';
const FALLBACK_STYLE: Style = 'vega';

/** The tree of an Angular CLI workspace throws for a missing file in some versions of `@nx/devkit`. */
const readIfThere = (tree: Tree, path: string) => (tree.exists(path) ? tree.read(path, 'utf-8') : null);

/**
 * What the released CLIs wrote: the styles that give each digest, and `unstyled` for the template itself, which a
 * copy written without a style is. An unstyled copy is replaced in the style of components.json.
 * A list of another digest format cannot be compared with this CLI's digests: nothing is known then.
 */
const releasedFiles: Record<string, Record<string, string[]>> = released.format === HELM_DIGEST_FORMAT
	? (released.files as Record<string, Record<string, string[]>>)
	: {};

const IMPORT = /(?:\bfrom|\bimport)\s*\(?\s*['"](\.{1,2}\/[^'"]+)['"]/g;

/** The file of a library that a relative path in one of its files means, by what exists. */
function resolveIn(file: string, specifier: string, exists: (file: string) => boolean): string {
	const target = posix.normalize(posix.join(posix.dirname(file), specifier));
	const candidates = [`${target}.ts`, `${target}/index.ts`, target];
	return candidates.find(exists) ?? candidates[0];
}

/** The files of a library that a file imports with a relative path, resolved against what exists. */
const relativeImports = (file: string, content: string, exists: (file: string) => boolean): string[] => [
	...new Set([...content.matchAll(IMPORT)].map(([, specifier]) => resolveIn(file, specifier, exists))),
];

function configuredStyle(tree: Tree): Style {
	const style = tree.exists('components.json') ? readJson(tree, 'components.json').style : undefined;
	return STYLES.includes(style) ? style : FALLBACK_STYLE;
}

/** The `src` folder of each helm library the project has, found by its path in the root tsconfig. */
function installedLibraries(tree: Tree, importAlias: string, names: string[]): { name: string; srcDir: string }[] {
	const paths = readTsConfigPathsFromTree(tree);
	return names.flatMap((name) => {
		const entry = paths[`${importAlias}/${name}`]?.[0];
		if (typeof entry !== 'string') return [];
		const srcDir = posix.dirname(posix.normalize(entry.replace(/\\/g, '/')).replace(/^\.\//, ''));
		return tree.exists(joinPathFragments(srcDir, INDEX)) ? [{ name, srcDir }] : [];
	});
}

type Renderer = (name: string, style: Style) => Promise<Record<string, string>>;

/** Renders a helm library in a style once, however often it is asked for. */
function createRenderer(importAlias: string): Renderer {
	const cache = new Map<string, Promise<Record<string, string>>>();
	return (name, style) => {
		const key = `${name}|${style}`;
		let rendered = cache.get(key);
		if (!rendered) {
			rendered = loadStyleMap(style).then((styleMap) => renderHelmLibrary(name, importAlias, styleMap));
			cache.set(key, rendered);
		}
		return rendered;
	};
}

async function scanLibrary(
	tree: Tree,
	{ name, srcDir }: { name: string; srcDir: string },
	importAlias: string,
	renderer: Renderer,
): Promise<HelmLibrary> {
	const style = configuredStyle(tree);
	const recorded = recordedHelmFiles(tree);
	const current = await renderer(name, style);
	const prefix = `${name}/`;
	const releasedOfLibrary = Object.keys(releasedFiles)
		.filter((key) => key.startsWith(prefix))
		.map((key) => key.slice(prefix.length));
	const names = [...new Set([...Object.keys(current), ...releasedOfLibrary])].sort();
	const files: HelmFile[] = [];
	const importsOf = (file: string) =>
		file in current
			? relativeImports(file, current[file], (candidate) => candidate in current || names.includes(candidate))
			: [];
	const needsOf = (file: string, content: string) =>
		namesTakenFrom(content)
			.filter(({ from }) => from.startsWith('.'))
			.map(({ from, name }) => ({ file: resolveIn(file, from, (candidate) => names.includes(candidate)), name }));
	const isSelectOf2 =
		name === 'select' &&
		Object.values(current).some((content) => selectSelectorsOf(content).includes('hlm-select-trigger-icon'));
	const importers = new Map<string, string[]>();
	visitNotIgnoredFiles(tree, srcDir, (path) => {
		if (!path.endsWith('.ts')) return;
		const file = posix.relative(srcDir, path);
		const exists = (candidate: string) => tree.exists(joinPathFragments(srcDir, candidate));
		for (const target of relativeImports(file, tree.read(path, 'utf-8') ?? '', exists)) {
			importers.set(target, [...(importers.get(target) ?? []), file]);
		}
	});

	for (const file of names) {
		const path = joinPathFragments(srcDir, file);
		const content = readIfThere(tree, path);
		const generated = file in current;
		if (content === null) {
			if (generated)
				files.push({
					file,
					path,
					state: 'missing',
					generated,
					style,
					imports: importsOf(file),
					importedBy: [],
					needs: needsOf(file, current[file]),
					exports: exportedNames(current[file]),
					hidesSelect: false,
				});
			continue;
		}
		const digest = helmDigest(content, importAlias);
		const releasedStyles = (releasedFiles[`${name}/${file}`]?.[digest] ?? []).filter((candidate): candidate is Style =>
			STYLES.includes(candidate as Style),
		);
		const copyStyle = releasedStyles.includes(style) ? style : (releasedStyles[0] ?? style);
		const record = recorded[path];

		let state: HelmFileState;
		if (record === HELM_FILE_CUSTOM) state = 'owned';
		else if (generated && digest === helmDigest(current[file], importAlias)) state = 'current';
		else if (
			generated &&
			copyStyle !== style &&
			digest === helmDigest((await renderer(name, copyStyle))[file], importAlias)
		)
			state = 'current';
		else if (record !== undefined && !isCurrentDigest(record)) state = 'unknown';
		else if (record !== undefined) state = digest === record ? 'unchanged' : 'customised';
		else state = releasedFiles[`${name}/${file}`]?.[digest] === undefined ? 'unknown' : 'unchanged';
		if (state === 'unchanged' && !generated) state = 'obsolete';
		const later = state === 'current' || state === 'unchanged' ? current[file] : content;
		files.push({
			file,
			path,
			state,
			generated,
			style: copyStyle,
			imports: importsOf(file),
			importedBy: importers.get(file) ?? [],
			needs: needsOf(file, later),
			exports: exportedNames(later),
			hidesSelect: isSelectOf2 && selectSelectorsOf(later).includes('hlm-select-trigger'),
		});
	}

	const index = files.find((entry) => entry.file === INDEX);
	const complete = index !== undefined && (index.state === 'current' || index.state === 'unchanged');
	return { name, srcDir, files, newIndex: current[INDEX] ?? '', complete };
}

/**
 * Compares every helm library of the project with the helm this CLI generates. Null before
 * `@spartan-ng/brain` 2.0, where the check does not run. A file of the user's own in a library folder,
 * one spartan never generated, is not looked at. `only` names the one library to look at.
 */
export async function scanHelmCopies(tree: Tree, importAlias: string, only?: string): Promise<HelmLibrary[] | null> {
	if (!isRewriteReleased(tree)) return null;
	const renderer = createRenderer(importAlias);
	const names = (await helmLibraryNames()).filter((name) => only === undefined || name === only);
	const libraries = installedLibraries(tree, importAlias, names);
	return Promise.all(libraries.map((library) => scanLibrary(tree, library, importAlias, renderer)));
}

/**
 * Whether a helm library of the project has the named parts of 2.0 in its list, or gets them with the fix. A copy the
 * user changed and kept on 1.x has none.
 */
export async function helmHasParts(
	tree: Tree,
	importAlias: string,
	library: string,
	list: string,
	parts: readonly string[],
	isOf1x: (read: (file: string) => string) => boolean,
): Promise<boolean> {
	const found = ((await scanHelmCopies(tree, importAlias)) ?? []).find(({ name }) => name === library);
	if (found === undefined) return false;
	const hasParts = (index: string) => {
		const names = new RegExp(`\\b${list}\\b[^=]*=\\s*\\[([^\\]]*)\\]`).exec(index)?.[1].split(',') ?? [];
		return parts.every((part) => names.some((name) => name.trim() === part));
	};
	if (found.files.every(({ state }) => ['current', 'unchanged', 'missing', 'obsolete'].includes(state))) {
		return hasParts(found.newIndex);
	}
	const read = (name: string) => {
		const path = found.files.find(({ file }) => file === name)?.path;
		return path === undefined ? '' : (readIfThere(tree, path) ?? '');
	};
	return hasParts(read(INDEX)) && !isOf1x(read);
}

/**
 * Whether the project holds a helm file of a 1.x release: one that is a released helm file and none
 * that this CLI generates, in any style or without one. Such a project came from 1.x, whatever its brain is now.
 */
export async function hasHelmOfEarlierRelease(tree: Tree, importAlias: string): Promise<boolean> {
	const renderer = createRenderer(importAlias);
	for (const { name, srcDir } of installedLibraries(tree, importAlias, await helmLibraryNames())) {
		const prefix = `${name}/`;
		for (const [key, digests] of Object.entries(releasedFiles)) {
			if (!key.startsWith(prefix)) continue;
			const file = key.slice(prefix.length);
			const content = readIfThere(tree, joinPathFragments(srcDir, file));
			if (content === null) continue;
			const digest = helmDigest(content, importAlias);
			if (!(digest in digests)) continue;
			const unstyled = (await unstyledHelmLibrary(name, importAlias))[file];
			let current = unstyled !== undefined && helmDigest(unstyled, importAlias) === digest;
			for (const style of STYLES) {
				const rendered = (await renderer(name, style))[file];
				if (rendered !== undefined && helmDigest(rendered, importAlias) === digest) {
					current = true;
					break;
				}
			}
			if (!current) return true;
		}
	}
	return false;
}

/**
 * The files the fix changes in a library: the unchanged ones, and with them every missing file the
 * new version of a written file imports (transitively), so no import dangles. When the index is
 * replaced too, every missing file is added and the obsolete ones are removed, unless a file that
 * stays imports one. An obsolete file that is removed itself does not count as one that stays.
 */
export function replaceableFiles(library: HelmLibrary): HelmFile[] {
	const byFile = new Map(library.files.map((entry) => [entry.file, entry]));
	const chosen = new Set(
		library.files.filter(
			({ state }) => state === 'unchanged' || (library.complete && (state === 'missing' || state === 'obsolete')),
		),
	);
	const queue = [...chosen].filter(({ state }) => state !== 'obsolete');
	while (queue.length > 0) {
		for (const target of queue.shift()?.imports ?? []) {
			const entry = byFile.get(target);
			if (entry?.state === 'missing' && !chosen.has(entry)) {
				chosen.add(entry);
				queue.push(entry);
			}
		}
	}
	const written = new Set([...chosen].filter(({ state }) => state !== 'obsolete').map(({ file }) => file));
	const obsolete = [...chosen].filter(({ state }) => state === 'obsolete');
	const goes = (importer: string) =>
		written.has(importer) || obsolete.some((entry) => entry.file === importer && chosen.has(entry));
	for (let kept = -1; kept !== chosen.size;) {
		kept = chosen.size;
		for (const entry of obsolete) if (!entry.importedBy.every(goes)) chosen.delete(entry);
	}
	return library.files.filter((entry) => chosen.has(entry));
}

function templateOf(name: string, file: string): string {
	return `node_modules/@spartan-ng/cli/src/generators/ui/libs/${name}/files/${file}.template`;
}

/**
 * What no longer fits between a kept file and the others, once those are the ones of this CLI: a name they take from it
 * that it does not export, or one it takes from them that they do not export any more.
 */
function describeMisfit(library: HelmLibrary, entry: HelmFile): string {
	const replaceable = replaceableFiles(library);
	const files = library.files.filter(({ state, file }) =>
		state === 'missing' || state === 'obsolete'
			? replaceable.some((each) => each.file === file) === (state === 'missing')
			: true,
	);
	const lacking = (user: HelmFile, source: HelmFile) =>
		user.needs
			.filter(({ file, name }) => file === source.file && source.exports !== null && !source.exports.has(name))
			.map(({ name }) => ({ user: user.file, source: source.file, name }));
	const others = files.filter(({ file }) => file !== entry.file);
	const wanted = others.flatMap((other) => lacking(other, entry));
	const gone = others.flatMap((other) => lacking(entry, other));
	const list = (values: string[]) => [...new Set(values)].sort().join(', ');
	const misfits: string[] = [];
	if (wanted.length > 0) {
		misfits.push(
			`this file does not export ${list(wanted.map(({ name }) => name))}, used in ${list(wanted.map(({ user }) => user))}`,
		);
	}
	if (gone.length > 0) {
		misfits.push(
			`it uses ${list(gone.map(({ name }) => name))}, which ${list(gone.map(({ source }) => source))} no longer has`,
		);
	}
	const incomplete =
		` With the other files of this CLI, the ${library.name} helm and all that imports it do not compile until you have ` +
		`merged: ${misfits.join('; ')}.`;
	const hidden =
		' The select in this app is checked only after that, once no selector in this file is hlm-select-trigger: run the ' +
		'healthcheck again.';
	return `${misfits.length > 0 ? incomplete : ''}${entry.hidesSelect ? hidden : ''}`;
}

function describeKept(library: HelmLibrary, entry: HelmFile, importAlias: string): string {
	const needed = NEEDED_BY_REWRITES[library.name];
	const template = `${templateOf(library.name, entry.file)} (with <%- importAlias %> as ${importAlias})`;
	const what =
		`what is new in it${needed ? `, in particular: ${needed}` : ''}; ` +
		'the 2.0 migration guide lists what changed (/documentation/migrating-to-2)';
	const accept =
		`After merging, set "${entry.path}": "${HELM_FILE_CUSTOM}" under "helmFiles" in components.json, ` +
		'so this report stops: the CLI then leaves the file to you.';
	if (!entry.generated) {
		return (
			`${entry.path}: a helm file of an earlier release that this CLI no longer generates, and you changed it or ` +
			`the CLI cannot tell, so it is kept. [${entry.state === 'customised' ? HELM_CUSTOMISED_ROW : HELM_UNKNOWN_ROW}] ` +
			`Step: move what you need from it into your code and delete it, or keep it as your own.` +
			`${describeMisfit(library, entry)} ${accept}`
		);
	}
	if (entry.state === 'customised') {
		return (
			`${entry.path}: changed since the CLI generated it (components.json records what it generated), so it is ` +
			`kept. [${HELM_CUSTOMISED_ROW}] Step: merge into it ${template}: ${what}.${describeMisfit(library, entry)} ${accept}`
		);
	}
	return (
		`${entry.path}: no helm file of a spartan release this CLI knows, and components.json does not record what ` +
		`was generated, so the CLI cannot tell whether you changed it; it is kept. [${HELM_UNKNOWN_ROW}] Step: compare ` +
		`it with ${template}. If you never changed it, replace it with that file. Otherwise merge in ${what}.` +
		`${describeMisfit(library, entry)} ${accept}`
	);
}

function describeReplaceable(library: HelmLibrary, files: HelmFile[]): string {
	const list = (state: HelmFileState) =>
		files
			.filter((entry) => entry.state === state)
			.map((entry) => entry.file)
			.join(', ');
	const parts = [
		list('unchanged') && `replaces ${list('unchanged')}`,
		list('missing') && `adds ${list('missing')}`,
		list('obsolete') && `removes ${list('obsolete')}, which it no longer generates`,
	].filter(Boolean);
	return (
		`${library.srcDir}: the ${library.name} helm is a copy of an earlier release that you did not change. ` +
		`The fix ${parts.join(', ')} with the helm of this CLI. [${HELM_UNCHANGED_ROW}]`
	);
}

/** The findings of a library: the first one is the fixable one, when there is something to replace. */
export function describeHelmLibrary(library: HelmLibrary, importAlias: string): { text: string; fixable: boolean }[] {
	const replaceable = replaceableFiles(library);
	const kept = library.files.filter(({ state }) => state === 'customised' || state === 'unknown');
	const missing = library.files.filter((entry) => entry.state === 'missing' && !replaceable.includes(entry));
	const manual = [
		...kept.map((entry) => describeKept(library, entry, importAlias)),
		...missing.map(
			(entry) =>
				`${entry.path}: the helm of this CLI has this file and the project does not; it is not added while the ` +
				`library's index.ts is kept. [${HELM_MISSING_ROW}] Step: add ${templateOf(library.name, entry.file)} ` +
				`if your index.ts should export it.`,
		),
	];
	return [
		...(replaceable.length > 0 ? [{ text: describeReplaceable(library, replaceable), fixable: true }] : []),
		...manual.map((text) => ({ text, fixable: false })),
	];
}

/**
 * Replaces the unchanged helm copies with the helm of this CLI, adds and removes files of a library
 * whose index is replaced, and records what it wrote in components.json. Customised and unknown copies
 * are left alone. Returns the paths it changed. `only` names the one library to replace.
 */
export async function updateHelmCopies(tree: Tree, importAlias: string, only?: string): Promise<string[]> {
	const libraries = (await scanHelmCopies(tree, importAlias, only)) ?? [];
	const renderer = createRenderer(importAlias);
	const changed: string[] = [];
	const record: Record<string, string | null> = {};
	for (const library of libraries) {
		for (const entry of replaceableFiles(library)) {
			if (entry.state === 'obsolete') {
				tree.delete(entry.path);
				record[entry.path] = null;
			} else {
				const content = (await renderer(library.name, entry.style))[entry.file];
				tree.write(entry.path, content);
				record[entry.path] = helmDigest(content, importAlias);
			}
			changed.push(entry.path);
		}
	}
	recordHelmFiles(tree, record);
	return changed;
}

export const helmCopiesHealthcheck: Healthcheck = {
	name: 'Helm copies',
	async detect(tree, failure, skip, { importAlias }) {
		const libraries = await scanHelmCopies(tree, importAlias);
		if (libraries === null) return skip(SKIP_REASON);
		for (const library of libraries) {
			for (const { text, fixable } of describeHelmLibrary(library, importAlias)) {
				failure(text, HealthcheckSeverity.Warning, fixable);
			}
		}
	},
	async fix(tree, { importAlias }) {
		await updateHelmCopies(tree, importAlias);
		return true;
	},
	prompt: 'Replace the helm files you did not change with the helm of this CLI?',
};
