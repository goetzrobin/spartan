import { ChangeDetectionStrategy, Component, computed, inject, InjectionToken, signal } from '@angular/core';
import { disabled, form, FormField, max } from '@angular/forms/signals';
import { render } from '@testing-library/angular';
import { BrnPagination } from './brn-pagination';
import { BrnPaginationButton } from './brn-pagination-button';
import {
	BrnPaginationFirst,
	BrnPaginationLast,
	BrnPaginationNext,
	BrnPaginationPrevious,
} from './brn-pagination-edges';

const START_PAGE = new InjectionToken<number>('StartPage');
const MAX_VALID_PAGE = 3;

@Component({
	selector: 'brn-test-pagination',
	imports: [BrnPaginationButton, BrnPaginationFirst, BrnPaginationLast, BrnPaginationNext, BrnPaginationPrevious],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [
		{
			directive: BrnPagination,
			inputs: ['pageCount'],
		},
	],
	template: `
		<button brnPaginationFirst aria-label="First Page">First</button>
		<button brnPaginationPrevious aria-label="Previous Page">Previous</button>
		@for (page of _pages(); track page) {
			<button brnPaginationButton [page]="page" [attr.aria-label]="'Page ' + page">{{ page }}</button>
		}
		<button brnPaginationNext aria-label="Next Page">Next</button>
		<button brnPaginationLast aria-label="Last Page">Last</button>
	`,
})
export class Pagination {
	private readonly _pagination = inject(BrnPagination);
	protected readonly _pages = computed(() =>
		Array.from({ length: this._pagination.pageCount() }, (_, index) => index + 1),
	);
}

@Component({
	imports: [Pagination, FormField],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-test-pagination [formField]="f.page" pageCount="5" />
	`,
})
export class SignalFormsHost {
	public readonly isDisabled = signal(false);
	public readonly model = signal({ page: inject(START_PAGE) });
	public readonly f = form(this.model, (path) => {
		disabled(path.page, () => this.isDisabled());
		max(path.page, MAX_VALID_PAGE);
	});
}

export function renderSignalFormsHost(page = 1) {
	return render(SignalFormsHost, { providers: [{ provide: START_PAGE, useValue: page }] });
}
