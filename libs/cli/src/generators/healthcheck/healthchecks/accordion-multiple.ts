import type { Tree } from '@nx/devkit';
import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';
import { visitRewrittenFiles } from '../utils/rewrite-files';
import { bindsInput, lineOf, scanTemplateTags, type TemplateAttribute } from '../utils/template-tags';
import { templateTextOf } from '../utils/template-text';

/** The map row this health check reads. */
export const ACCORDION_MULTIPLE_ROW = 'type-input';

interface TypeFinding {
	line: number;
	found: string;
	start: number;
	end: number;
	/** What replaces the attribute and the space before it, or null when a person has to decide. */
	replacement: string | null;
}

const ROOT_TAGS = ['hlm-accordion', 'brn-accordion'];
const ROOT_ATTRIBUTES = ['brnAccordion', 'hlmAccordion'];
const REPLACEMENTS = new Map([
	['multiple', 'multiple'],
	['single', ''],
]);
const SKIP_REASON =
	'Runs once @spartan-ng/brain is 2.0 or later, or on files that import accordion-next: ' +
	'the 1.x accordion has the type input.';

function replacementOf({ kind, value }: TemplateAttribute): string | null {
	const text = value ?? '';
	const literal = kind === 'input' ? (/^\s*'(\w+)'\s*$/.exec(text)?.[1] ?? '') : text;
	return REPLACEMENTS.get(literal) ?? null;
}

/** Lists the accordions that still set the 1.x `type` input. */
export function findAccordionTypes(file: string, text: string): TypeFinding[] {
	return scanTemplateTags(templateTextOf(file, text)).flatMap((tag) => {
		const isRoot =
			ROOT_TAGS.includes(tag.name) ||
			tag.attributes.some((attribute) => bindsInput(attribute) && ROOT_ATTRIBUTES.includes(attribute.name));
		const type = tag.attributes.find(({ name, kind }) => name === 'type' && (kind === 'plain' || kind === 'input'));
		if (!isRoot || type === undefined) return [];
		const { start, end } = type;
		return [
			{ line: lineOf(text, tag.start), found: text.slice(start, end), start, end, replacement: replacementOf(type) },
		];
	});
}

export function applyAccordionTypes(file: string, text: string): string {
	return findAccordionTypes(file, text)
		.sort((a, b) => b.start - a.start)
		.reduce((result, { start, end, replacement }) => {
			if (replacement === null) return result;
			const before = result.slice(0, start);
			return `${replacement === '' ? before.trimEnd() : before}${replacement}${result.slice(end)}`;
		}, text);
}

export const accordionMultipleHealthcheck: Healthcheck = {
	name: 'Accordion multiple',
	detect(tree, failure, skip) {
		const applies = visitRewrittenFiles(tree, 'accordion', (file, contents) => {
			for (const { line, found, replacement } of findAccordionTypes(file, contents)) {
				if (replacement === null) {
					failure(
						`${file}:${line} ${found}: the 2.0 accordion has no type input. The true/false input multiple replaces it, as in Base UI. Fix: replace a bound \`[type]="x"\` with \`[multiple]="x === 'multiple'"\` [${ACCORDION_MULTIPLE_ROW}].`,
						HealthcheckSeverity.Error,
						false,
					);
				} else {
					failure(
						`${file}:${line} ${found}: the 2.0 accordion has no type input. The true/false input multiple replaces it, as in Base UI. Fix: accept the fix that \`nx g @spartan-ng/cli:healthcheck\` offers [${ACCORDION_MULTIPLE_ROW}].`,
						HealthcheckSeverity.Error,
						true,
					);
				}
			}
		});
		if (!applies) skip(SKIP_REASON);
	},
	fix(tree: Tree) {
		visitRewrittenFiles(tree, 'accordion', (file, contents) => {
			const fixed = applyAccordionTypes(file, contents);
			if (fixed !== contents) tree.write(file, fixed);
		});
		return true;
	},
	prompt: 'Would you like to replace the type input of the accordions with multiple?',
};
