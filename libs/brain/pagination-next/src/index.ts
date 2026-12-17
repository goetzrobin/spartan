import { BrnPagination } from './lib/brn-pagination';
import { BrnPaginationButton } from './lib/brn-pagination-button';
import {
	BrnPaginationFirst,
	BrnPaginationLast,
	BrnPaginationNext,
	BrnPaginationPrevious,
} from './lib/brn-pagination-edges';

export * from './lib/brn-pagination';
export * from './lib/brn-pagination-button';
export * from './lib/brn-pagination-control';
export * from './lib/brn-pagination-edges';
export * from './lib/brn-pagination-token';
export * from './lib/model/brn-pagination-model';
export * from './lib/model/brn-pagination-update';
export * from './lib/model/brn-pagination-views';

export const BrnPaginationImports = [
	BrnPagination,
	BrnPaginationButton,
	BrnPaginationFirst,
	BrnPaginationPrevious,
	BrnPaginationNext,
	BrnPaginationLast,
] as const;
