export type HlmPaginationPage = number | '...';

export const HLM_PAGINATION_ELLIPSIS = '...';

/** The number of pages for a number of items; a pagination without items still shows one empty page. */
export function hlmPaginationPageCount(totalItems: number, itemsPerPage: number): number {
	return Math.max(Math.ceil(totalItems / itemsPerPage), 1);
}

/** The current page moved into the range of pages. Adapted from ngx-pagination. */
export function hlmPaginationCorrectPage(totalItems: number, itemsPerPage: number, currentPage: number): number {
	const totalPages = Math.ceil(totalItems / itemsPerPage);
	if (totalPages < currentPage && 0 < totalPages) return totalPages;
	return currentPage < 1 ? 1 : currentPage;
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
	const halfWay = Math.ceil(range / 2);
	const isStart = currentPage <= halfWay;
	const isEnd = totalPages - halfWay < currentPage;
	const isMiddle = !isStart && !isEnd;
	const ellipsesNeeded = range < totalPages;

	for (let i = 1; i <= totalPages && i <= range; i++) {
		const openingEllipsis = i === 2 && (isMiddle || isEnd);
		const closingEllipsis = i === range - 1 && (isMiddle || isStart);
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
	const halfWay = Math.ceil(range / 2);
	if (i === range) return totalPages;
	if (i === 1) return i;
	if (range < totalPages) {
		if (totalPages - halfWay < currentPage) return totalPages - range + i;
		if (halfWay < currentPage) return currentPage - halfWay + i;
	}
	return i;
}
