import type { Tree } from '@nx/devkit';
import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';
import { visitRewrittenFiles } from '../utils/rewrite-files';
import { lineOf, scanTemplateTags } from '../utils/template-tags';
import { templateTextOf } from '../utils/template-text';

/** The map row this health check reads. */
export const PAGINATION_PAGE_ROW = 'current-page';

interface PageFinding {
	found: string;
	start: number;
	end: number;
	replacement: string;
}

const TAGS = ['hlm-numbered-pagination', 'hlm-numbered-pagination-query-params'];
const NAMES = new Map([
	['currentPage', 'page'],
	['currentPageChange', 'pageChange'],
]);
const SKIP_REASON =
	'Runs once @spartan-ng/brain is 2.0 or later, or on files that import pagination-next: ' +
	'the 1.x numbered paginations have the currentPage input.';

/** Lists the numbered paginations that still bind the 1.x `currentPage`. */
export function findCurrentPages(file: string, text: string): PageFinding[] {
	return scanTemplateTags(templateTextOf(file, text))
		.filter((tag) => TAGS.includes(tag.name))
		.flatMap((tag) => tag.attributes)
		.flatMap(({ name, kind, raw, start, end, nameEnd }) => {
			const to = NAMES.get(name);
			if (to === undefined || kind === 'ref') return [];
			return [{ found: text.slice(start, end), start, end: nameEnd, replacement: raw.replace(name, to) }];
		});
}

export function applyCurrentPages(file: string, text: string): string {
	return findCurrentPages(file, text)
		.sort((a, b) => b.start - a.start)
		.reduce(
			(result, { start, end, replacement }) => `${result.slice(0, start)}${replacement}${result.slice(end)}`,
			text,
		);
}

export const paginationPageHealthcheck: Healthcheck = {
	name: 'Pagination page',
	detect(tree, failure, skip) {
		const applies = visitRewrittenFiles(tree, 'pagination', (file, contents) => {
			for (const { start, found } of findCurrentPages(file, contents)) {
				failure(
					`${file}:${lineOf(contents, start)} ${found}: the 2.0 numbered paginations have no currentPage input. The input is page now, the same name as on nav[hlmPagination]. Fix: accept the fix that \`nx g @spartan-ng/cli:healthcheck\` offers, and rename \`currentPage\` by hand in stories, in test \`render(...)\` calls and in code that reads the component [${PAGINATION_PAGE_ROW}].`,
					HealthcheckSeverity.Error,
					true,
				);
			}
		});
		if (!applies) skip(SKIP_REASON);
	},
	fix(tree: Tree) {
		visitRewrittenFiles(tree, 'pagination', (file, contents) => {
			const fixed = applyCurrentPages(file, contents);
			if (fixed !== contents) tree.write(file, fixed);
		});
		return true;
	},
	prompt: 'Would you like to rename the currentPage input of the numbered paginations to page?',
};
