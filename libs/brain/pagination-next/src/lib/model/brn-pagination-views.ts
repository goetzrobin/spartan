import {
	BRN_PAGINATION_FIRST_PAGE,
	BRN_PAGINATION_NO_PAGES,
	BRN_PAGINATION_STEP,
	type BrnPaginationEdge,
	type BrnPaginationState,
} from './brn-pagination-model';

const ACTIVATION_KEYS: readonly string[] = ['Enter', ' '];

export function brnPaginationPageCount(state: BrnPaginationState<unknown>): number {
	switch (state.kind) {
		case 'live': {
			return state.pageCount;
		}
		case 'destroyed': {
			return BRN_PAGINATION_NO_PAGES;
		}
	}
}

export function brnPaginationFirstPage(page: number): boolean {
	return page <= BRN_PAGINATION_FIRST_PAGE;
}

export function brnPaginationLastPage(page: number, pageCount: number): boolean {
	return page >= pageCount;
}

export function brnPaginationInRange(page: number, pageCount: number): boolean {
	return Number.isInteger(page) && page >= BRN_PAGINATION_FIRST_PAGE && page <= pageCount;
}

export function brnPaginationEdgeTarget(edge: BrnPaginationEdge, page: number, pageCount: number): number {
	switch (edge) {
		case 'first': {
			return BRN_PAGINATION_FIRST_PAGE;
		}
		case 'previous': {
			return page - BRN_PAGINATION_STEP;
		}
		case 'next': {
			return page + BRN_PAGINATION_STEP;
		}
		case 'last': {
			return pageCount;
		}
	}
}

export function brnPaginationEdgeBlocked(edge: BrnPaginationEdge, page: number, pageCount: number): boolean {
	switch (edge) {
		case 'first':
		case 'previous': {
			return brnPaginationFirstPage(page);
		}
		case 'next':
		case 'last': {
			return brnPaginationLastPage(page, pageCount);
		}
	}
}

export function brnPaginationActivationKey(key: string): boolean {
	return ACTIVATION_KEYS.includes(key);
}

export function brnParsePage(raw: unknown): number {
	if (raw === null || raw === undefined || raw === '') return BRN_PAGINATION_FIRST_PAGE;
	const page = Number(raw);
	return Number.isFinite(page) ? page : BRN_PAGINATION_FIRST_PAGE;
}

export function brnParsePageCount(raw: unknown): number {
	const pageCount = Number(raw);
	return Number.isFinite(pageCount) && pageCount > BRN_PAGINATION_NO_PAGES ? pageCount : BRN_PAGINATION_NO_PAGES;
}

export function brnPaginationMark(present: boolean): '' | null {
	return present ? '' : null;
}
