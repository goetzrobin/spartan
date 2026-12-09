import { computed, Directive, forwardRef, inject } from '@angular/core';
import { BrnPaginationControl } from './brn-pagination-control';
import { BRN_PAGINATION, BRN_PAGINATION_CONTROL_ROLE, type BrnPaginationControlRole } from './brn-pagination-token';
import { brnPaginationMark } from './model/brn-pagination-views';

@Directive({
	selector: '[brnPaginationFirst]',
	exportAs: 'brnPaginationFirst',
	providers: [{ provide: BRN_PAGINATION_CONTROL_ROLE, useExisting: forwardRef(() => BrnPaginationFirst) }],
	hostDirectives: [{ directive: BrnPaginationControl, inputs: ['disabled'] }],
	host: { '[attr.data-first-page]': '_firstPageMark()' },
})
export class BrnPaginationFirst implements BrnPaginationControlRole {
	private readonly _pagination = inject(BRN_PAGINATION);

	public readonly blocked = this._pagination.firstPage;
	public readonly selected = computed(() => false);
	protected readonly _firstPageMark = computed(() => brnPaginationMark(this.blocked()));

	public activate(cause: Event, ownDisabled: boolean): void {
		this._pagination.requestEdge('first', cause, ownDisabled);
	}
}

@Directive({
	selector: '[brnPaginationPrevious]',
	exportAs: 'brnPaginationPrevious',
	providers: [{ provide: BRN_PAGINATION_CONTROL_ROLE, useExisting: forwardRef(() => BrnPaginationPrevious) }],
	hostDirectives: [{ directive: BrnPaginationControl, inputs: ['disabled'] }],
	host: { '[attr.data-first-page]': '_firstPageMark()' },
})
export class BrnPaginationPrevious implements BrnPaginationControlRole {
	private readonly _pagination = inject(BRN_PAGINATION);

	public readonly blocked = this._pagination.firstPage;
	public readonly selected = computed(() => false);
	protected readonly _firstPageMark = computed(() => brnPaginationMark(this.blocked()));

	public activate(cause: Event, ownDisabled: boolean): void {
		this._pagination.requestEdge('previous', cause, ownDisabled);
	}
}

@Directive({
	selector: '[brnPaginationNext]',
	exportAs: 'brnPaginationNext',
	providers: [{ provide: BRN_PAGINATION_CONTROL_ROLE, useExisting: forwardRef(() => BrnPaginationNext) }],
	hostDirectives: [{ directive: BrnPaginationControl, inputs: ['disabled'] }],
	host: { '[attr.data-last-page]': '_lastPageMark()' },
})
export class BrnPaginationNext implements BrnPaginationControlRole {
	private readonly _pagination = inject(BRN_PAGINATION);

	public readonly blocked = this._pagination.lastPage;
	public readonly selected = computed(() => false);
	protected readonly _lastPageMark = computed(() => brnPaginationMark(this.blocked()));

	public activate(cause: Event, ownDisabled: boolean): void {
		this._pagination.requestEdge('next', cause, ownDisabled);
	}
}

@Directive({
	selector: '[brnPaginationLast]',
	exportAs: 'brnPaginationLast',
	providers: [{ provide: BRN_PAGINATION_CONTROL_ROLE, useExisting: forwardRef(() => BrnPaginationLast) }],
	hostDirectives: [{ directive: BrnPaginationControl, inputs: ['disabled'] }],
	host: { '[attr.data-last-page]': '_lastPageMark()' },
})
export class BrnPaginationLast implements BrnPaginationControlRole {
	private readonly _pagination = inject(BRN_PAGINATION);

	public readonly blocked = this._pagination.lastPage;
	public readonly selected = computed(() => false);
	protected readonly _lastPageMark = computed(() => brnPaginationMark(this.blocked()));

	public activate(cause: Event, ownDisabled: boolean): void {
		this._pagination.requestEdge('last', cause, ownDisabled);
	}
}
