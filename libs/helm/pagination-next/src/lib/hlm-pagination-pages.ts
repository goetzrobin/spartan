export type HlmPaginationPage = number | '...';

export const HLM_PAGINATION_ELLIPSIS = '...';

const NO_PAGES = 0;
const FIRST_PAGE = 1;
const HALVES = 2;
const OPENING_ELLIPSIS_SLOT = 2;
const CLOSING_ELLIPSIS_FROM_END = 1;

/** The number of pages for a number of items; a pagination without items still shows one empty page. */
export function hlmPaginationPageCount(totalItems: number, itemsPerPage: number): number {
	return Math.max(Math.ceil(totalItems / itemsPerPage), FIRST_PAGE);
}

/** The current page moved into the range of pages. Adapted from ngx-pagination. */
export function hlmPaginationCorrectPage(totalItems: number, itemsPerPage: number, currentPage: number): number {
	const totalPages = Math.ceil(totalItems / itemsPerPage);
	if (totalPages < currentPage && NO_PAGES < totalPages) return totalPages;
	return currentPage < FIRST_PAGE ? FIRST_PAGE : currentPage;
}

/** The pages and ellipses to show around the current page. Adapted from ngx-pagination. */
export function hlmPaginationPages(
	currentPage: number,
	itemsPerPage: number,
	totalItems: number,
	paginationRange: number,
): HlmPaginationPage[] {
	const range = +paginationRange;
	const pages: HlmPaginationPage[] = [];
	const totalPages = hlmPaginationPageCount(totalItems, itemsPerPage);
	const halfWay = Math.ceil(range / HALVES);
	const isStart = currentPage <= halfWay;
	const isEnd = totalPages - halfWay < currentPage;
	const isMiddle = !isStart && !isEnd;
	const ellipsesNeeded = range < totalPages;

	for (let i = FIRST_PAGE; i <= totalPages && i <= range; i++) {
		const openingEllipsis = i === OPENING_ELLIPSIS_SLOT && (isMiddle || isEnd);
		const closingEllipsis = i === range - CLOSING_ELLIPSIS_FROM_END && (isMiddle || isStart);
		pages.push(
			ellipsesNeeded && (openingEllipsis || closingEllipsis)
				? HLM_PAGINATION_ELLIPSIS
				: pageNumber(i, currentPage, range, totalPages),
		);
	}
	return pages;
}

/** A stable identity for a page in a `@for`: its number, or its position for an ellipsis. */
export function hlmPaginationTrack(index: number, page: HlmPaginationPage): string {
	return page === HLM_PAGINATION_ELLIPSIS ? `ellipsis-${index}` : `page-${page}`;
}

/** The page sizes to offer, with the current one added when it is missing. */
export function hlmPaginationPageSizes(pageSizes: readonly number[], itemsPerPage: number): readonly number[] {
	return pageSizes.includes(itemsPerPage) ? pageSizes : [...pageSizes, itemsPerPage].sort((a, b) => a - b);
}

function pageNumber(i: number, currentPage: number, range: number, totalPages: number): number {
	const halfWay = Math.ceil(range / HALVES);
	if (i === range) return totalPages;
	if (i === FIRST_PAGE) return i;
	if (range < totalPages) {
		if (totalPages - halfWay < currentPage) return totalPages - range + i;
		if (halfWay < currentPage) return currentPage - halfWay + i;
	}
	return i;
}

export type HlmPaginationEdgesAtLimit = 'disabled' | 'removed';

export function hlmPaginationEdgesAtLimit(value: unknown): HlmPaginationEdgesAtLimit {
	if (value === 'disabled' || value === 'removed') return value;
	throw new Error(
		`HlmPagination: edgesAtLimit must be one of disabled, removed, got "${String(value)}". ` +
			'Previous and Next with no page to go to are kept and disabled, or removed. ' +
			'Fix: set `edgesAtLimit` to `disabled` or `removed`.',
	);
}

export function hlmPaginationEdgeShown(
	edge: 'previous' | 'next',
	page: number,
	pageCount: number,
	edgesAtLimit: HlmPaginationEdgesAtLimit,
): boolean {
	if (edgesAtLimit === 'disabled') return true;
	return edge === 'previous' ? page > 1 : page < pageCount;
}
