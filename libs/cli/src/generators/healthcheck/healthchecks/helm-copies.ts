import { joinPathFragments, readJson, type Tree } from '@nx/devkit';
import { posix } from 'node:path';
import { HELM_FILE_CUSTOM, helmDigest, recordedHelmFiles, recordHelmFiles } from '../../../utils/helm-files';
import { type Style, STYLES } from '../../../utils/supported-styles';
import { readTsConfigPathsFromTree } from '../../../utils/tsconfig';
import { helmLibraryNames, loadStyleMap, renderHelmLibrary } from '../../base/lib/render-helm';
import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';
import released from '../helm/released-helm-files.json';
import { isRewriteReleased } from '../utils/rewrite-files';

/**
 * What a helm file of the user's project is, next to the helm this CLI generates:
 * - `current`: what this CLI generates (formatting aside). Nothing to do.
 * - `unchanged`: what an earlier CLI generated, untouched. The fix replaces it.
 * - `customised`: components.json records what was generated, and the file differs from it. Kept.
 * - `unknown`: nothing records what was generated and it is no released helm file. Kept.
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
	/** The style to generate the file in: the one components.json names, or the one the copy was made in. */
	style: Style;
}

export interface HelmLibrary {
	name: string;
	srcDir: string;
	files: HelmFile[];
	/** Whether the fix may add and remove files: the library's index is current or unchanged. */
	complete: boolean;
}

export const HELM_UNCHANGED_ROW = 'helm-unchanged';
export const HELM_CUSTOMISED_ROW = 'helm-customised';
export const HELM_UNKNOWN_ROW = 'helm-unknown-original';

/**
 * What the 2.0 helm of a library adds that a rewrite of 1.x code relies on. Every 1.x hlm-tabs already
 * passes activationMode on, so only the accordion is here.
 */
const NEEDED_BY_REWRITES: Record<string, string> = {
	accordion:
		'hlm-accordion passes arrowKeyNavigation to the brain accordion; the accordion rewrite writes it (accordion-1x.json, arrow-keys)',
};

const SKIP_REASON =
	'Runs once @spartan-ng/brain is 2.0 or later: until then the helm copies of 1.x are the ones to keep.';
const INDEX = 'index.ts';
const FALLBACK_STYLE: Style = 'vega';

const releasedFiles = released.files as Record<string, Record<string, string[]>>;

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

	for (const file of names) {
		const path = joinPathFragments(srcDir, file);
		const content = tree.read(path, 'utf-8');
		const generated = file in current;
		if (content === null) {
			if (generated) files.push({ file, path, state: 'missing', generated, style });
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
		else if (record !== undefined) state = digest === record ? 'unchanged' : 'customised';
		else state = releasedStyles.length > 0 ? 'unchanged' : 'unknown';
		if (state === 'unchanged' && !generated) state = 'obsolete';
		files.push({ file, path, state, generated, style: copyStyle });
	}

	const index = files.find((entry) => entry.file === INDEX);
	const complete = index !== undefined && (index.state === 'current' || index.state === 'unchanged');
	return { name, srcDir, files, complete };
}

/**
 * Compares every helm library of the project with the helm this CLI generates. Null before
 * `@spartan-ng/brain` 2.0, where the check does not run. A file of the user's own in a library folder,
 * one spartan never generated, is not looked at.
 */
export async function scanHelmCopies(tree: Tree, importAlias: string): Promise<HelmLibrary[] | null> {
	if (!isRewriteReleased(tree)) return null;
	const renderer = createRenderer(importAlias);
	const libraries = installedLibraries(tree, importAlias, await helmLibraryNames());
	return Promise.all(libraries.map((library) => scanLibrary(tree, library, importAlias, renderer)));
}

/** The files the fix changes in a library: unchanged ones, and missing or obsolete ones when it is complete. */
export function replaceableFiles(library: HelmLibrary): HelmFile[] {
	return library.files.filter(
		({ state }) => state === 'unchanged' || (library.complete && (state === 'missing' || state === 'obsolete')),
	);
}

function templateOf(name: string, file: string): string {
	return `node_modules/@spartan-ng/cli/src/generators/ui/libs/${name}/files/${file}.template`;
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
			`Step: move what you need from it into your code and delete it, or keep it as your own. ${accept}`
		);
	}
	if (entry.state === 'customised') {
		return (
			`${entry.path}: changed since the CLI generated it (components.json records what it generated), so it is ` +
			`kept. [${HELM_CUSTOMISED_ROW}] Step: merge into it ${template}: ${what}. ${accept}`
		);
	}
	return (
		`${entry.path}: no helm file of a spartan release this CLI knows, and components.json does not record what ` +
		`was generated, so the CLI cannot tell whether you changed it; it is kept. [${HELM_UNKNOWN_ROW}] Step: compare ` +
		`it with ${template}. If you never changed it, replace it with that file. Otherwise merge in ${what}. ${accept}`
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
	const missing = library.complete ? [] : library.files.filter(({ state }) => state === 'missing');
	const manual = [
		...kept.map((entry) => describeKept(library, entry, importAlias)),
		...missing.map(
			(entry) =>
				`${entry.path}: the helm of this CLI has this file and the project does not; it is not added while the ` +
				`library's index.ts is kept. [${HELM_CUSTOMISED_ROW}] Step: add ${templateOf(library.name, entry.file)} ` +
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
 * are left alone. Returns the paths it changed.
 */
export async function updateHelmCopies(tree: Tree, importAlias: string): Promise<string[]> {
	const libraries = (await scanHelmCopies(tree, importAlias)) ?? [];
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
