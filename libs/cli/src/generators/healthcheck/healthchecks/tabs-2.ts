import { type Tree, visitNotIgnoredFiles } from '@nx/devkit';
import { isRewriteSettled } from '../../../utils/applied-migrations';
import { ownedHelmCopies } from '../../../utils/helm-files';
import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';
import map from '../migrations/tabs-1x.json';
import {
	importsRewrite,
	isRewriteReleased,
	type Rewrite,
	REWRITE_APPLIED_REASON,
	type RewriteVisit,
	settleRewrite,
} from '../utils/rewrite-files';
import { lineOf, scanTemplateTags, type TemplateTag } from '../utils/template-tags';
import { resolveTabsWrappers, TABS_ACTIVATION_INPUT, type TabsWrapper } from './tabs-wrappers';

export interface TabsFinding {
	row: string;
	line: number;
	/** The opening of the tabs the health check found, as written in the file. */
	found: string;
	/** Where the health check writes the activation mode, and the input it writes it to. */
	insertAt: number;
	input: string;
}

/** The selectors that are a tabs root, each with the input that sets its activation mode. */
export interface TabsRoots {
	tags: Map<string, string>;
	attributes: Map<string, string>;
}

/** The map rows this health check reads. */
export const TABS_ACTIVATION_ROW = 'activation-mode-default';
export const TABS_WRAPPER_ROW = 'activation-mode-host-directive';
/** What the health check writes: the activation mode every 1.x tabs had without saying so. */
export const TABS_ACTIVATION_ATTRIBUTE = `${TABS_ACTIVATION_INPUT}="automatic"`;

const row = map.rows.find((candidate) => candidate.id === TABS_ACTIVATION_ROW);
const wrapperRow = map.rows.find((candidate) => candidate.id === TABS_WRAPPER_ROW);
const builtInRoots = (): TabsRoots => ({
	tags: new Map([['hlm-tabs', TABS_ACTIVATION_INPUT]]),
	attributes: new Map([
		['brnTabs', TABS_ACTIVATION_INPUT],
		['hlmTabs', TABS_ACTIVATION_INPUT],
	]),
});
const LIST_TAGS = ['hlm-tabs-list', 'hlm-paginated-tabs-list'];
const LIST_ATTRIBUTES = ['brnTabsList', 'hlmTabsList', 'brnTabsPaginatedList'];
const SKIP_REASON =
	'Runs once @spartan-ng/brain is 2.0 or later, or on files that import tabs-next: ' +
	'the 1.x tabs select on focus by default, so they need no activation mode.';

const has = (tag: TemplateTag, names: string[]) => tag.attributes.some((attribute) => names.includes(attribute.name));
const isList = (tag: TemplateTag) => LIST_TAGS.includes(tag.name) || has(tag, LIST_ATTRIBUTES);
const markerOf = (tag: TemplateTag, roots: TabsRoots) =>
	tag.attributes.find((attribute) => roots.attributes.has(attribute.name));
const inputOf = (tag: TemplateTag, roots: TabsRoots) =>
	roots.tags.get(tag.name) ?? roots.attributes.get(markerOf(tag, roots)?.name ?? '');

/**
 * Lists the tabs that leave the activation to the default: no `activationMode` on the tabs and no
 * `activateOnFocus` on their list. The list of a tabs is the first one after it, before the next tabs.
 * `roots` adds the selectors of wrapper components, with the name they expose the input under.
 */
export function findTabsActivationMigrations(text: string, roots: TabsRoots = builtInRoots()): TabsFinding[] {
	const findings: TabsFinding[] = [];
	const tags = scanTemplateTags(text);
	tags.forEach((tag, index) => {
		const input = inputOf(tag, roots);
		if (input === undefined || has(tag, [input])) return;
		const next = tags
			.slice(index + 1)
			.find((candidate) => inputOf(candidate, roots) !== undefined || isList(candidate));
		if (next && inputOf(next, roots) === undefined && has(next, ['activateOnFocus'])) return;
		const insertAt = roots.tags.has(tag.name) ? tag.start + 1 + tag.name.length : (markerOf(tag, roots)?.end ?? 0);
		findings.push({
			row: TABS_ACTIVATION_ROW,
			line: lineOf(text, tag.start),
			found: text.slice(tag.start, insertAt),
			insertAt,
			input,
		});
	});
	return findings;
}

export function describeTabsFinding(file: string, finding: TabsFinding): string {
	return `${file}:${finding.line} ${finding.found}: ${row?.note} The health check can make this change. [${finding.row}]`;
}

/** A wrapper that hides the activation mode: nothing in a template can set it. */
export function describeTabsWrapper({ file, line, className, hosts }: TabsWrapper): string {
	const name = className ?? 'the class';
	return `${file}:${line} ${name} hosts ${hosts}: ${wrapperRow?.note} ${wrapperRow?.step} [${TABS_WRAPPER_ROW}]`;
}

export function applyTabsEdits(text: string, findings: TabsFinding[]): string {
	return [...findings]
		.sort((a, b) => b.insertAt - a.insertAt)
		.reduce(
			(result, { insertAt, input }) => `${result.slice(0, insertAt)} ${input}="automatic"${result.slice(insertAt)}`,
			text,
		);
}

const REWRITE: Rewrite = { primitives: ['tabs'], migration: 'tabs-activation' };

export interface TabsScan {
	visit: RewriteVisit;
	/** The files with tabs that say nothing, which the health check can rewrite. */
	files: { file: string; contents: string; findings: TabsFinding[] }[];
	/** The wrappers that do not expose the activation mode, which need a manual step. */
	hidden: TabsWrapper[];
}

function names(roots: TabsRoots): string[] {
	return [...roots.tags.keys(), ...roots.attributes.keys()].map((name) => name.toLowerCase());
}

/**
 * Finds what is left of the 1.x activation default. The new tabs select a tab on Enter or Space; the
 * arrow keys only move focus. They replace the 1.x tabs with 2.0, and can be used before that from
 * their tabs-next entry point. Code that stays on 1.x selects on focus without saying so and is left
 * alone. A workspace that started on 2.0, or was migrated before, is left alone too: its bare tabs
 * are manual on purpose. `always` is for a run by hand.
 *
 * A component or directive that applies the tabs root through `hostDirectives` is a root too: its
 * selector is rewritten wherever it is used when it exposes the input, and reported when it does not.
 * A helm copy the `Helm copies` check owns still declares wrappers, but is neither rewritten nor
 * reported: the CLI replaces it.
 */
export function scanTabs(tree: Tree, always = false): TabsScan {
	const released = isRewriteReleased(tree);
	if (released && !always && isRewriteSettled(tree, REWRITE.migration)) {
		return { visit: 'applied', files: [], hidden: [] };
	}
	const sources: { file: string; text: string }[] = [];
	visitNotIgnoredFiles(tree, '/', (file) => {
		if (!file.endsWith('.ts') && !file.endsWith('.html')) return;
		const text = tree.read(file, 'utf-8');
		if (text) sources.push({ file, text });
	});

	const wrappers = resolveTabsWrappers(
		sources.filter(({ file, text }) => file.endsWith('.ts') && text.includes('hostDirectives')),
		!released,
	);
	const all = builtInRoots();
	const own: TabsRoots = { tags: new Map(), attributes: new Map() };
	for (const { wrapper, input } of wrappers) {
		for (const [kind, selectors] of [
			['tags', wrapper.tags],
			['attributes', wrapper.attributes],
		] as const) {
			for (const selector of selectors) {
				const builtIn = builtInRoots()[kind].has(selector);
				if (input === null) all[kind].delete(selector);
				else all[kind].set(selector, input);
				if (input !== null && !builtIn) own[kind].set(selector, input);
			}
		}
	}

	const files: TabsScan['files'] = [];
	const owned = ownedHelmCopies(tree);
	let next = false;
	for (const { file, text } of sources) {
		if (owned(file)) continue;
		const rewritten = released || REWRITE.primitives.some((primitive) => importsRewrite(tree, file, primitive));
		next ||= rewritten;
		const roots = rewritten ? all : own;
		const lower = text.toLowerCase();
		if (!names(roots).some((name) => lower.includes(name))) continue;
		const findings = findTabsActivationMigrations(text, roots);
		if (findings.length > 0) files.push({ file, contents: text, findings });
	}
	const hidden = wrappers
		.filter(({ wrapper, input }) => input === null && !owned(wrapper.file))
		.map(({ wrapper }) => wrapper);
	return { visit: released || next || wrappers.length > 0 ? 'visited' : 'unused', files, hidden };
}

/**
 * Writes the activation mode on every tabs that leaves it to the default, and records the rewrite
 * as applied unless a wrapper that hides the input is left. Returns the files it changed and the
 * reports of those wrappers.
 */
export function migrateTabsActivation(tree: Tree, always = false): { changed: string[]; reports: string[] } {
	const { visit, files, hidden } = scanTabs(tree, always);
	for (const { file, contents, findings } of files) tree.write(file, applyTabsEdits(contents, findings));
	if (visit === 'visited') settleRewrite(tree, REWRITE, hidden.length);
	return { changed: files.map(({ file }) => file), reports: hidden.map(describeTabsWrapper) };
}

export const tabs2Healthcheck: Healthcheck = {
	name: 'Tabs activation mode',
	detect(tree, failure, skip) {
		const { visit, files, hidden } = scanTabs(tree);
		for (const { file, findings } of files) {
			for (const finding of findings) failure(describeTabsFinding(file, finding), HealthcheckSeverity.Error, true);
		}
		for (const wrapper of hidden) failure(describeTabsWrapper(wrapper), HealthcheckSeverity.Error, false);
		if (visit === 'unused') skip(SKIP_REASON);
		else if (visit === 'applied') skip(REWRITE_APPLIED_REASON);
		else settleRewrite(tree, REWRITE, files.length + hidden.length);
	},
	fix(tree) {
		migrateTabsActivation(tree);
		return true;
	},
	prompt:
		'Would you like to write activationMode="automatic" on the tabs that say nothing, so they keep selecting on focus as in 1.x?',
};
