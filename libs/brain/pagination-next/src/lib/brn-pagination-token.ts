import { InjectionToken, type Signal } from '@angular/core';
import type { BrnFormControlChangeDetails, BrnFormControlOptions } from '@spartan-ng/brain/form-control-next';
import { BRN_PAGINATION_FIRST_PAGE, type BrnPaginationEdge } from './model/brn-pagination-model';
import { brnParsePage } from './model/brn-pagination-views';

export type BrnPaginationChangeDetails = BrnFormControlChangeDetails<number>;

export interface BrnPaginationControlHandle {
	readonly element: HTMLElement;
	readonly disabled: Signal<boolean>;
	readonly selected: Signal<boolean>;
}

export interface BrnPaginationRef {
	readonly page: Signal<number>;
	readonly pageCount: Signal<number>;
	readonly disabled: Signal<boolean>;
	readonly firstPage: Signal<boolean>;
	readonly lastPage: Signal<boolean>;
	requestPage(page: number, cause: Event, ownDisabled: boolean): void;
	requestEdge(edge: BrnPaginationEdge, cause: Event, ownDisabled: boolean): void;
	controlDisabledChanged(): void;
	controlAdded(control: BrnPaginationControlHandle): void;
	controlRemoved(control: BrnPaginationControlHandle): void;
	focusEntered(control: BrnPaginationControlHandle): void;
	focusBlurred(control: BrnPaginationControlHandle): void;
}

export interface BrnPaginationControlRole {
	readonly blocked: Signal<boolean>;
	readonly selected: Signal<boolean>;
	activate(cause: Event, ownDisabled: boolean): void;
}

export const BRN_PAGINATION = new InjectionToken<BrnPaginationRef>('BrnPagination');

export const BRN_PAGINATION_CONTROL_ROLE = new InjectionToken<BrnPaginationControlRole>('BrnPaginationControlRole');

export const BRN_PAGINATION_CONTROL: Omit<BrnFormControlOptions<number>, 'idPrefix'> = {
	empty: BRN_PAGINATION_FIRST_PAGE,
	equalProposal: 'refused',
	parse: brnParsePage,
	equal: (a, b) => a === b,
};
