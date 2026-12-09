import { computed, Directive, forwardRef, inject, input, numberAttribute, untracked } from '@angular/core';
import { BrnPaginationControl } from './brn-pagination-control';
import { BRN_PAGINATION, BRN_PAGINATION_CONTROL_ROLE, type BrnPaginationControlRole } from './brn-pagination-token';
import { brnPaginationMark } from './model/brn-pagination-views';

const CURRENT = 'page';

@Directive({
	selector: '[brnPaginationButton]',
	exportAs: 'brnPaginationButton',
	providers: [{ provide: BRN_PAGINATION_CONTROL_ROLE, useExisting: forwardRef(() => BrnPaginationButton) }],
	hostDirectives: [{ directive: BrnPaginationControl, inputs: ['disabled'] }],
	host: {
		'[attr.aria-current]': '_current()',
		'[attr.data-page]': 'page()',
		'[attr.data-selected]': '_selectedMark()',
	},
})
export class BrnPaginationButton implements BrnPaginationControlRole {
	private readonly _pagination = inject(BRN_PAGINATION);

	public readonly page = input.required<number, unknown>({ transform: (raw) => numberAttribute(raw) });

	public readonly blocked = computed(() => false);
	public readonly selected = computed(() => this.page() === this._pagination.page());
	protected readonly _current = computed(() => (this.selected() ? CURRENT : null));
	protected readonly _selectedMark = computed(() => brnPaginationMark(this.selected()));

	public activate(cause: Event, controlDisabled: boolean): void {
		this._pagination.requestPage(
			untracked(() => this.page()),
			cause,
			controlDisabled,
		);
	}
}
