import { HlmNumberedPagination } from './lib/hlm-numbered-pagination';
import { HlmNumberedPaginationQueryParams } from './lib/hlm-numbered-pagination-query-params';
import { HlmPagination } from './lib/hlm-pagination';
import { HlmPaginationButton, HlmPaginationLinkButton } from './lib/hlm-pagination-button';
import { HlmPaginationContent } from './lib/hlm-pagination-content';
import { HlmPaginationEllipsis } from './lib/hlm-pagination-ellipsis';
import { HlmPaginationFirst } from './lib/hlm-pagination-first';
import { HlmPaginationItem } from './lib/hlm-pagination-item';
import { HlmPaginationLast } from './lib/hlm-pagination-last';
import { HlmPaginationLink } from './lib/hlm-pagination-link';
import { HlmPaginationNext } from './lib/hlm-pagination-next';
import { HlmPaginationPrevious } from './lib/hlm-pagination-previous';

export * from './lib/hlm-numbered-pagination';
export * from './lib/hlm-numbered-pagination-query-params';
export * from './lib/hlm-pagination';
export * from './lib/hlm-pagination-button';
export * from './lib/hlm-pagination-content';
export * from './lib/hlm-pagination-ellipsis';
export * from './lib/hlm-pagination-first';
export * from './lib/hlm-pagination-item';
export * from './lib/hlm-pagination-last';
export * from './lib/hlm-pagination-link';
export * from './lib/hlm-pagination-next';
export * from './lib/hlm-pagination-pages';
export * from './lib/hlm-pagination-previous';
export * from './lib/hlm-pagination.token';

export const HlmPaginationImports = [
	HlmPagination,
	HlmPaginationContent,
	HlmPaginationItem,
	HlmPaginationLink,
	HlmPaginationButton,
	HlmPaginationLinkButton,
	HlmPaginationFirst,
	HlmPaginationPrevious,
	HlmPaginationNext,
	HlmPaginationLast,
	HlmPaginationEllipsis,
	HlmNumberedPagination,
	HlmNumberedPaginationQueryParams,
] as const;
