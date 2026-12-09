import type { Tree } from '@nx/devkit';
import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';
import map from '../migrations/tabs-1x.json';
import {
	type Rewrite,
	REWRITE_APPLIED_REASON,
	type RewriteVisit,
	settleRewrite,
	visitRewriteFiles,
} from '../utils/rewrite-files';
import { lineOf, scanTemplateTags, type TemplateTag } from '../utils/template-tags';

export interface TabsFinding {
	row: string;
	line: number;
	/** The opening of the tabs the health check found, as written in the file. */
	found: string;
	/** Where the health check writes the activation mode. */
	insertAt: number;
}

/** The map row this health check reads. */
export const TABS_ACTIVATION_ROW = 'activation-mode-default';
/** What the health check writes: the activation mode every 1.x tabs had without saying so. */
export const TABS_ACTIVATION_ATTRIBUTE = 'activationMode="automatic"';

const row = map.rows.find((candidate) => candidate.id === TABS_ACTIVATION_ROW);
const ROOT_TAG = 'hlm-tabs';
const ROOT_ATTRIBUTES = ['brnTabs', 'hlmTabs'];
const LIST_TAGS = ['hlm-tabs-list', 'hlm-paginated-tabs-list'];
const LIST_ATTRIBUTES = ['brnTabsList', 'hlmTabsList', 'brnTabsPaginatedList'];
const SKIP_REASON =
	'Runs once @spartan-ng/brain is 2.0 or later, or on files that import tabs-next: ' +
	'the 1.x tabs select on focus by default, so they need no activation mode.';

const has = (tag: TemplateTag, names: string[]) => tag.attributes.some((attribute) => names.includes(attribute.name));
const isRoot = (tag: TemplateTag) => tag.name === ROOT_TAG || has(tag, ROOT_ATTRIBUTES);
const isList = (tag: TemplateTag) => LIST_TAGS.includes(tag.name) || has(tag, LIST_ATTRIBUTES);

/**
 * Lists the tabs that leave the activation to the default: no `activationMode` on the tabs and no
 * `activateOnFocus` on their list. The list of a tabs is the first one after it, before the next tabs.
 */
export function findTabsActivationMigrations(text: string): TabsFinding[] {
	const findings: TabsFinding[] = [];
	const tags = scanTemplateTags(text);
	tags.forEach((tag, index) => {
		if (!isRoot(tag) || has(tag, ['activationMode'])) return;
		const next = tags.slice(index + 1).find((candidate) => isRoot(candidate) || isList(candidate));
		if (next && !isRoot(next) && has(next, ['activateOnFocus'])) return;
		const marker = tag.attributes.find((attribute) => ROOT_ATTRIBUTES.includes(attribute.name));
		const insertAt = marker ? marker.end : tag.start + 1 + tag.name.length;
		findings.push({
			row: TABS_ACTIVATION_ROW,
			line: lineOf(text, tag.start),
			found: text.slice(tag.start, insertAt),
			insertAt,
		});
	});
	return findings;
}

export function describeTabsFinding(file: string, finding: TabsFinding): string {
	return `${file}:${finding.line} ${finding.found}: ${row?.note} The health check can make this change. [${finding.row}]`;
}

export function applyTabsEdits(text: string, findings: TabsFinding[]): string {
	return [...findings]
		.sort((a, b) => b.insertAt - a.insertAt)
		.reduce(
			(result, { insertAt }) => `${result.slice(0, insertAt)} ${TABS_ACTIVATION_ATTRIBUTE}${result.slice(insertAt)}`,
			text,
		);
}

const REWRITE: Rewrite = { primitives: ['tabs'], migration: 'tabs-activation' };

/**
 * The new tabs select a tab on Enter or Space; the arrow keys only move focus. They replace the 1.x
 * tabs with 2.0, and can be used before that from their tabs-next entry point. Code that stays on
 * 1.x selects on focus without saying so and is left alone. A workspace that started on 2.0, or was
 * migrated before, is left alone too: its bare tabs are manual on purpose. `always` is for a run by hand.
 */
export function visitTabsFiles(
	tree: Tree,
	visit: (file: string, contents: string) => void,
	always = false,
): RewriteVisit {
	return visitRewriteFiles(tree, REWRITE, visit, always);
}

/**
 * Writes the activation mode on every tabs that leaves it to the default, and records the rewrite
 * as applied. Returns the files it changed.
 */
export function migrateTabsActivation(tree: Tree, always = false): string[] {
	const changed: string[] = [];
	const visit = visitTabsFiles(
		tree,
		(file, contents) => {
			const fixed = applyTabsEdits(contents, findTabsActivationMigrations(contents));
			if (fixed === contents) return;
			tree.write(file, fixed);
			changed.push(file);
		},
		always,
	);
	if (visit === 'visited') settleRewrite(tree, REWRITE, 0);
	return changed;
}

export const tabs2Healthcheck: Healthcheck = {
	name: 'Tabs activation mode',
	detect(tree, failure, skip) {
		let found = 0;
		const visit = visitTabsFiles(tree, (file, contents) => {
			for (const finding of findTabsActivationMigrations(contents)) {
				found++;
				failure(describeTabsFinding(file, finding), HealthcheckSeverity.Error, true);
			}
		});
		if (visit === 'unused') skip(SKIP_REASON);
		else if (visit === 'applied') skip(REWRITE_APPLIED_REASON);
		else settleRewrite(tree, REWRITE, found);
	},
	fix(tree) {
		migrateTabsActivation(tree);
		return true;
	},
	prompt:
		'Would you like to write activationMode="automatic" on the tabs that say nothing, so they keep selecting on focus as in 1.x?',
};
