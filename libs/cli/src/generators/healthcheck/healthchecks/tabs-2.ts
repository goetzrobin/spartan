import { type Tree, visitNotIgnoredFiles } from '@nx/devkit';
import { isRewriteSettled } from '../../../utils/applied-migrations';
import { ownedHelmCopies, recordedHelmFiles } from '../../../utils/helm-files';
import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';
import {
	importsRewrite,
	isRewriteReleased,
	type Rewrite,
	REWRITE_APPLIED_REASON,
	type RewriteVisit,
	settleRewrite,
} from '../utils/rewrite-files';
import { bindsInput, lineOf, type TemplateAttribute, type TemplateTag } from '../utils/template-tags';
import { templateTextsOf } from '../utils/template-text';
import { elementsOf, type TemplateAncestor } from '../utils/template-tree';
import { replaceableFiles, scanHelmCopies, updateHelmCopies } from './helm-copies';
import {
	resolveTabsWrappers,
	TABS_FOCUS_INPUT,
	TABS_LIST,
	TABS_MODE_INPUT,
	TABS_ROOT,
	type TabsWrapper,
	type TabsWrapperPart,
} from './tabs-wrappers';

export interface TabsEdit {
	start: number;
	end: number;
	text: string;
}

export interface TabsFinding {
	row: string;
	line: number;
	/** The opening of the tabs or of the list the health check found, as written in the file. */
	found: string;
	/** What the health check writes, or null when a person has to decide. */
	edits: TabsEdit[] | null;
}

/** Selectors of a part of the tabs, each with the input that says whether focus selects; null when it has none. */
export interface TabsSelectors {
	tags: Map<string, string | null>;
	attributes: Map<string, string | null>;
}

export interface TabsParts {
	roots: TabsSelectors;
	lists: TabsSelectors;
}

/** The map rows this health check reads. */
export const TABS_ACTIVATION_ROW = 'activation-mode-default';
export const TABS_WRAPPER_ROW = 'activation-mode-host-directive';

const selectorsOf = (tags: string[], attributes: string[], input: string): TabsSelectors => ({
	tags: new Map(tags.map((name) => [name, input])),
	attributes: new Map(attributes.map((name) => [name, input])),
});
const noSelectors = (): TabsSelectors => ({ tags: new Map(), attributes: new Map() });
const builtInParts = (): TabsParts => ({
	roots: selectorsOf(['hlm-tabs'], ['brnTabs', 'hlmTabs'], TABS_MODE_INPUT),
	lists: selectorsOf(
		['hlm-tabs-list', 'hlm-paginated-tabs-list'],
		['brnTabsList', 'hlmTabsList', 'brnTabsPaginatedList'],
		TABS_FOCUS_INPUT,
	),
});
const SKIP_REASON =
	'Runs once @spartan-ng/brain is 2.0 or later, or on files that import tabs-next: ' +
	'the 1.x tabs select on focus by default and have activationMode.';

const markerOf = (tag: TemplateTag, part: TabsSelectors) =>
	tag.attributes.find((attribute) => bindsInput(attribute) && part.attributes.has(attribute.name));
const isPart = (tag: TemplateTag, part: TabsSelectors) => part.tags.has(tag.name) || markerOf(tag, part) !== undefined;
/** Whether an element around a list is its tabs, or can be its tabs when its tag cannot be read. */
const mayBePart = ({ name, written, tag }: TemplateAncestor, part: TabsSelectors) =>
	tag === undefined
		? part.tags.has(name) || [...part.attributes.keys()].some((attribute) => written.includes(attribute))
		: isPart(tag, part);
const inputOf = (tag: TemplateTag, part: TabsSelectors): string | null =>
	part.tags.get(tag.name) ?? part.attributes.get(markerOf(tag, part)?.name ?? '') ?? null;
const attributeOf = (tag: TemplateTag, name: string | null) =>
	tag.attributes.find((attribute) => attribute.name === name && bindsInput(attribute));
const openingEnd = (tag: TemplateTag, part: TabsSelectors) =>
	part.tags.has(tag.name) ? tag.start + 1 + tag.name.length : (markerOf(tag, part)?.end ?? tag.start);

/** Whether the 1.x tabs select on focus, or null when the value is only known at run time. */
function selectsOnFocus(mode: TemplateAttribute | undefined): boolean | null {
	if (mode === undefined) return true;
	const value = mode.value ?? '';
	const literal = mode.kind === 'plain' ? value : (/^\s*'(\w+)'\s*$/.exec(value)?.[1] ?? '');
	return literal === 'automatic' ? true : literal === 'manual' ? false : null;
}

function removalOf(text: string, { start, end }: TemplateAttribute): TabsEdit {
	const before = text.slice(0, start);
	return { start: before.trimEnd().length, end, text: '' };
}

/**
 * Lists the tabs that 2.0 reads differently. The 1.x root says whether focus selects, with
 * `activationMode`, and selects by default; the 2.0 list says it, with `activateOnFocus`, and does not by
 * default. The tabs of a list are the nearest ones it is written in, in the same template. Each list that
 * says nothing gets what its tabs say. A bound mode, a mode without a list and a list that is not inside its
 * tabs, or is inside tabs whose tag cannot be read, are reported without an edit. `parts` adds the selectors
 * of wrapper components.
 */
export function findTabsActivationMigrations(
	file: string,
	text: string,
	parts: TabsParts = builtInParts(),
): TabsFinding[] {
	const listsOf = new Map<TemplateTag, TemplateTag[]>();
	const alone: TemplateTag[] = [];
	for (const { tag, ancestors } of templateTextsOf(file, text).flatMap(elementsOf)) {
		if (isPart(tag, parts.roots)) listsOf.set(tag, []);
		else if (isPart(tag, parts.lists) && inputOf(tag, parts.lists) !== null) {
			const root = ancestors.find((ancestor) => mayBePart(ancestor, parts.roots))?.tag;
			(listsOf.get(root ?? tag) ?? alone).push(tag);
		}
	}
	const isSilent = (list: TemplateTag) => attributeOf(list, inputOf(list, parts.lists)) === undefined;
	const findingOf = (tag: TemplateTag, part: TabsSelectors, edits: TabsEdit[] | null): TabsFinding => ({
		row: TABS_ACTIVATION_ROW,
		line: lineOf(text, tag.start),
		found: text.slice(tag.start, openingEnd(tag, part)),
		edits,
	});

	const ofRoots = [...listsOf].flatMap(([root, lists]) => {
		const silent = lists.filter(isSilent);
		const mode = attributeOf(root, inputOf(root, parts.roots));
		const selects = selectsOnFocus(mode);
		if (mode === undefined && silent.length === 0) return [];
		if (lists.length === 0 || (selects === null && silent.length > 0)) return [findingOf(root, parts.roots, null)];
		const writes = silent.map((list): TabsEdit => {
			const at = openingEnd(list, parts.lists);
			const input = inputOf(list, parts.lists);
			return { start: at, end: at, text: selects ? ` ${input}` : ` [${input}]="false"` };
		});
		return [findingOf(root, parts.roots, [...(mode === undefined ? [] : [removalOf(text, mode)]), ...writes])];
	});
	return [...alone.filter(isSilent).map((list) => findingOf(list, parts.lists, null)), ...ofRoots];
}

/** Tabs the health check can rewrite. */
function describeTabsFix(file: string, { line, found, row }: TabsFinding): string {
	return `${file}:${line} ${found}: the 2.0 tabs select on focus only when their list has activateOnFocus. 1.x selected on focus by default, and activationMode on the tabs is gone. Fix: accept the fix that \`nx g @spartan-ng/cli:healthcheck\` offers [${row}].`;
}

/** Tabs a person has to decide about. */
function describeTabsChoice(file: string, { line, found, row }: TabsFinding): string {
	return `${file}:${line} ${found}: the 2.0 tabs select on focus only when their list has activateOnFocus. 1.x selected on focus by default, and activationMode on the tabs is gone. Fix: remove \`activationMode\` from the tabs and write on their list \`activateOnFocus\` to keep the 1.x behaviour, \`[activateOnFocus]="false"\` to take the 2.0 default, or \`[activateOnFocus]="mode === 'automatic'"\` for a bound mode [${row}].`;
}

/** A wrapper whose hostDirectives entry has to change: no template can do it. */
function describeTabsWrapper({ file, line, className, hosts }: TabsWrapper): string {
	return `${file}:${line} ${className ?? 'the class'} hosts ${hosts}: the inputs of this hostDirectives entry have to change. The input that says whether focus selects is now activateOnFocus on the tabs list. Fix: remove \`activationMode\` from the inputs of an entry for the tabs, and add \`activateOnFocus\` to the inputs of an entry for the tabs list [${TABS_WRAPPER_ROW}].\n  The health check then writes activateOnFocus where the list is used. To take the new default on purpose, add "tabs-activation" to appliedMigrations in components.json.`;
}

export function applyTabsEdits(text: string, findings: TabsFinding[]): string {
	return findings
		.flatMap(({ edits }) => edits ?? [])
		.sort((a, b) => b.start - a.start)
		.reduce((result, edit) => `${result.slice(0, edit.start)}${edit.text}${result.slice(edit.end)}`, text);
}

const REWRITE: Rewrite = { primitives: ['tabs'], migration: 'tabs-activation' };

export interface TabsScan {
	visit: RewriteVisit;
	/** The files with tabs that 2.0 reads differently. */
	files: { file: string; contents: string; findings: TabsFinding[] }[];
	/** The wrappers whose hostDirectives entry needs a manual step. */
	wrappers: TabsWrapper[];
}

function namesOf({ roots, lists }: TabsParts): string[] {
	return [roots, lists]
		.flatMap(({ tags, attributes }) => [...tags.keys(), ...attributes.keys()])
		.map((name) => name.toLowerCase());
}

function addWrappers(all: TabsSelectors, own: TabsSelectors, wrappers: TabsWrapperPart[]): void {
	for (const { wrapper, input } of wrappers) {
		for (const [kind, selectors] of [
			['tags', wrapper.tags],
			['attributes', wrapper.attributes],
		] as const) {
			for (const selector of selectors) {
				if (!all[kind].has(selector)) own[kind].set(selector, input);
				all[kind].set(selector, input);
			}
		}
	}
}

/**
 * Finds what is left of the 1.x activation mode. The new tabs select a tab on Enter or Space; the
 * arrow keys only move focus. They replace the 1.x tabs with 2.0, and can be used before that from
 * their tabs-next entry point. Code that stays on 1.x selects on focus without saying so and is left
 * alone. A workspace that started on 2.0, or was migrated before, is left alone too: its bare tabs
 * are manual on purpose. `always` is for a run by hand.
 *
 * A component or directive that applies the tabs or their list through `hostDirectives` counts as that part
 * wherever its selector is used. It is reported when it exposes the mode 2.0 does not have, or hides the
 * input of the list. A helm copy the `Helm copies` check owns is neither rewritten nor reported, and
 * counts as the 2.0 copy: the CLI replaces it. So does a file in `replaced`, see `tabsHelmCopies`.
 */
export function scanTabs(tree: Tree, always = false, replaced: ReadonlySet<string> = new Set()): TabsScan {
	const released = isRewriteReleased(tree);
	if (released && !always && isRewriteSettled(tree, REWRITE.migration)) {
		return { visit: 'applied', files: [], wrappers: [] };
	}
	const owned = ownedHelmCopies(tree);
	const sources: { file: string; text: string }[] = [];
	visitNotIgnoredFiles(tree, '/', (file) => {
		if ((!file.endsWith('.ts') && !file.endsWith('.html')) || owned(file) || replaced.has(file)) return;
		const text = tree.read(file, 'utf-8');
		if (text) sources.push({ file, text });
	});

	const decorated = sources.filter(({ file, text }) => file.endsWith('.ts') && text.includes('hostDirectives'));
	const roots = resolveTabsWrappers(decorated, TABS_ROOT, !released);
	const lists = resolveTabsWrappers(decorated, TABS_LIST, !released);
	const all = builtInParts();
	const own: TabsParts = { roots: noSelectors(), lists: noSelectors() };
	addWrappers(all.roots, own.roots, roots);
	addWrappers(all.lists, own.lists, lists);

	const files: TabsScan['files'] = [];
	let next = false;
	for (const { file, text } of sources) {
		const rewritten = released || REWRITE.primitives.some((primitive) => importsRewrite(tree, file, primitive));
		next ||= rewritten;
		const parts = rewritten ? all : own;
		const lower = text.toLowerCase();
		if (!namesOf(parts).some((name) => lower.includes(name))) continue;
		const findings = findTabsActivationMigrations(file, text, parts);
		if (findings.length > 0) files.push({ file, contents: text, findings });
	}
	const wrappers = [...roots.filter(({ input }) => input !== null), ...lists.filter(({ input }) => input === null)].map(
		({ wrapper }) => wrapper,
	);
	return { visit: released || next || roots.length + lists.length > 0 ? 'visited' : 'unused', files, wrappers };
}

/**
 * Moves the activation mode of every tabs to its list, and records the rewrite as applied unless
 * something needs a manual step. Returns the files it changed and the reports of what is left.
 */
export function migrateTabsActivation(tree: Tree, always = false): { changed: string[]; reports: string[] } {
	const { visit, files, wrappers } = scanTabs(tree, always);
	const changed: string[] = [];
	const reports = wrappers.map(describeTabsWrapper);
	for (const { file, contents, findings } of files) {
		const fixed = applyTabsEdits(contents, findings);
		if (fixed !== contents) {
			tree.write(file, fixed);
			changed.push(file);
		}
		reports.push(...findings.filter(({ edits }) => edits === null).map((finding) => describeTabsChoice(file, finding)));
	}
	if (visit === 'visited') settleRewrite(tree, REWRITE, reports.length);
	return { changed, reports };
}

/**
 * The 1.x tabs copies that the fix replaces before it writes the lists. The old list ignores `activateOnFocus`,
 * so the two go together: with the lists alone the tabs would stop selecting on focus without a word.
 */
async function tabsHelmCopies(tree: Tree, importAlias: string): Promise<{ replaced: Set<string>; lost: string[] }> {
	const tabs = ((await scanHelmCopies(tree, importAlias)) ?? []).filter(({ name }) => name === 'tabs');
	const known = new Set(tabs.flatMap(({ files }) => files.map(({ path }) => path)));
	const owned = ownedHelmCopies(tree);
	return {
		replaced: new Set(tabs.flatMap(replaceableFiles).map(({ path }) => path)),
		lost: Object.keys(recordedHelmFiles(tree)).filter(
			(path) => /\/hlm-tabs-list\.ts$/.test(path) && !known.has(path) && tree.exists(path) && owned(path),
		),
	};
}

/** A recorded copy the CLI cannot replace, because it finds a helm library by its path in the root tsconfig. */
function describeLostCopy(path: string, importAlias: string): string {
	return `${path}: the root tsconfig has no path \`${importAlias}/tabs\` that leads to this tabs helm file. The health check cannot replace it, and the 1.x list ignores the activateOnFocus that 2.0 needs. Fix: add the path \`${importAlias}/tabs\` with the index.ts of the library to the root tsconfig, and run the health check again.`;
}

export const tabs2Healthcheck: Healthcheck = {
	name: 'Tabs activation mode',
	async detect(tree, failure, skip, { importAlias }) {
		const { replaced, lost } = await tabsHelmCopies(tree, importAlias);
		const { visit, files, wrappers } = scanTabs(tree, false, replaced);
		if (files.length > 0 && lost.length > 0) {
			for (const path of lost) failure(describeLostCopy(path, importAlias), HealthcheckSeverity.Error, false);
			return;
		}
		for (const { file, findings } of files) {
			for (const finding of findings) {
				if (finding.edits === null) failure(describeTabsChoice(file, finding), HealthcheckSeverity.Error, false);
				else failure(describeTabsFix(file, finding), HealthcheckSeverity.Error, true);
			}
		}
		for (const wrapper of wrappers) failure(describeTabsWrapper(wrapper), HealthcheckSeverity.Error, false);
		if (visit === 'unused') skip(SKIP_REASON);
		else if (visit === 'applied') skip(REWRITE_APPLIED_REASON);
		else settleRewrite(tree, REWRITE, files.length + wrappers.length + replaced.size + lost.length);
	},
	async fix(tree, { importAlias }) {
		if ((await tabsHelmCopies(tree, importAlias)).lost.length > 0) return false;
		await updateHelmCopies(tree, importAlias, 'tabs');
		migrateTabsActivation(tree);
		return true;
	},
	prompt:
		'Would you like to move activationMode to activateOnFocus on the tabs lists, so the tabs keep selecting on focus as in 1.x? It also replaces the tabs helm files you did not change: the 1.x list ignores activateOnFocus.',
};
