import type { Tree } from '@nx/devkit';
import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';
import map from '../migrations/accordion-1x.json';
import {
	type Rewrite,
	REWRITE_APPLIED_REASON,
	type RewriteVisit,
	settleRewrite,
	visitRewriteFiles,
} from '../utils/rewrite-files';
import { lineOf, scanTemplateTags, type TemplateTag } from '../utils/template-tags';

export interface AccordionFinding {
	row: string;
	line: number;
	/** The opening of the accordion the health check found, as written in the file. */
	found: string;
	/** Where the health check writes the arrow-key setting. */
	insertAt: number;
}

/** The map row this health check reads. */
export const ACCORDION_ARROW_KEYS_ROW = 'arrow-keys';
/** What the health check writes: the arrow-key movement every 1.x accordion had without saying so. */
export const ACCORDION_ARROW_KEYS_ATTRIBUTE = 'arrowKeyNavigation';

const row = map.rows.find((candidate) => candidate.id === ACCORDION_ARROW_KEYS_ROW);
const ROOT_TAGS = ['hlm-accordion', 'brn-accordion'];
const ROOT_ATTRIBUTES = ['brnAccordion', 'hlmAccordion'];
const SKIP_REASON =
	'Runs once @spartan-ng/brain is 2.0 or later, or on files that import accordion-next: ' +
	'the 1.x accordion moves focus with the arrow keys by default, so it needs no setting.';

const has = (tag: TemplateTag, names: string[]) => tag.attributes.some((attribute) => names.includes(attribute.name));
const isRoot = (tag: TemplateTag) => ROOT_TAGS.includes(tag.name) || has(tag, ROOT_ATTRIBUTES);

/** Lists the accordions that say nothing about arrow keys: no `arrowKeyNavigation`, bound or not. */
export function findAccordionArrowKeyMigrations(text: string): AccordionFinding[] {
	const findings: AccordionFinding[] = [];
	for (const tag of scanTemplateTags(text)) {
		if (!isRoot(tag) || has(tag, [ACCORDION_ARROW_KEYS_ATTRIBUTE])) continue;
		const marker = tag.attributes.find((attribute) => ROOT_ATTRIBUTES.includes(attribute.name));
		const insertAt = marker ? marker.end : tag.start + 1 + tag.name.length;
		findings.push({
			row: ACCORDION_ARROW_KEYS_ROW,
			line: lineOf(text, tag.start),
			found: text.slice(tag.start, insertAt),
			insertAt,
		});
	}
	return findings;
}

export function describeAccordionFinding(file: string, finding: AccordionFinding): string {
	return `${file}:${finding.line} ${finding.found}: ${row?.note} The health check can make this change. [${finding.row}]`;
}

export function applyAccordionEdits(text: string, findings: AccordionFinding[]): string {
	return [...findings]
		.sort((a, b) => b.insertAt - a.insertAt)
		.reduce(
			(result, { insertAt }) =>
				`${result.slice(0, insertAt)} ${ACCORDION_ARROW_KEYS_ATTRIBUTE}${result.slice(insertAt)}`,
			text,
		);
}

const REWRITE: Rewrite = { primitives: ['accordion'], migration: 'accordion-arrow-keys' };

/**
 * The new accordion has no arrow keys, as Base UI: every trigger is a tab stop and Tab moves between
 * them. It replaces the 1.x accordion with 2.0, and can be used before that from its accordion-next
 * entry point. Code that stays on 1.x moves focus with the arrow keys without saying so and is left
 * alone. A workspace that started on 2.0, or was migrated before, is left alone too: its bare
 * accordions have no arrow keys on purpose. `always` is for a run by hand.
 */
export function visitAccordionFiles(
	tree: Tree,
	visit: (file: string, contents: string) => void,
	always = false,
): RewriteVisit {
	return visitRewriteFiles(tree, REWRITE, visit, always);
}

/**
 * Writes arrowKeyNavigation on every accordion that says nothing about it, and records the rewrite
 * as applied. Returns the files it changed.
 */
export function migrateAccordionArrowKeys(tree: Tree, always = false): string[] {
	const changed: string[] = [];
	const visit = visitAccordionFiles(
		tree,
		(file, contents) => {
			const fixed = applyAccordionEdits(contents, findAccordionArrowKeyMigrations(contents));
			if (fixed === contents) return;
			tree.write(file, fixed);
			changed.push(file);
		},
		always,
	);
	if (visit === 'visited') settleRewrite(tree, REWRITE, 0);
	return changed;
}

export const accordion2Healthcheck: Healthcheck = {
	name: 'Accordion arrow keys',
	detect(tree, failure, skip) {
		let found = 0;
		const visit = visitAccordionFiles(tree, (file, contents) => {
			for (const finding of findAccordionArrowKeyMigrations(contents)) {
				found++;
				failure(describeAccordionFinding(file, finding), HealthcheckSeverity.Error, true);
			}
		});
		if (visit === 'unused') skip(SKIP_REASON);
		else if (visit === 'applied') skip(REWRITE_APPLIED_REASON);
		else settleRewrite(tree, REWRITE, found);
	},
	fix(tree) {
		migrateAccordionArrowKeys(tree);
		return true;
	},
	prompt:
		'Would you like to write arrowKeyNavigation on the accordions that say nothing, so the arrow keys keep moving focus between their triggers as in 1.x?',
};
