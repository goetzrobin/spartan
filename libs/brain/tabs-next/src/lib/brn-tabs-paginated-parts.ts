import { computed, DestroyRef, Directive, ElementRef, inject, input } from '@angular/core';
import { BrnTabsPaginatedList } from './brn-tabs-paginated-list';
import { brnListenPassively } from './brn-tabs-paging-dom';
import type { BrnTabsScrollDirection } from './model/brn-tabs-paging-model';

@Directive({
	selector: '[brnTabsPaginatedViewport]',
	host: { 'data-brn-tabs-viewport': '' },
})
export class BrnTabsPaginatedViewport {}

@Directive({
	selector: '[brnTabsPaginatedTrack]',
	host: { '[style.transform]': '_transform()' },
})
export class BrnTabsPaginatedTrack {
	private readonly _list = inject(BrnTabsPaginatedList);
	protected readonly _transform = computed(() =>
		this._list.disablePagination() ? null : `translateX(${this._list.offset()}px)`,
	);
}

@Directive({
	selector: '[brnTabsPaginatedContent]',
	host: { 'data-brn-tabs-content': '' },
})
export class BrnTabsPaginatedContent {}

@Directive({
	selector: 'button[brnTabsPaginator]',
	exportAs: 'brnTabsPaginator',
	host: {
		type: 'button',
		'aria-hidden': 'true',
		tabindex: '-1',
		'[attr.data-pagination]': 'toward() === "before" ? "previous" : "next"',
		'[attr.disabled]': '_disabled() ? "" : null',
		'[attr.data-shown]': '_list.showPaginationControls() ? "" : null',
		'(click)': '_list.page(toward())',
		'(mousedown)': '_list.startScrolling(toward(), $event.button === 0)',
		'(touchend)': '_list.stopScrolling()',
	},
})
export class BrnTabsPaginator {
	protected readonly _list = inject(BrnTabsPaginatedList);

	public readonly toward = input.required<BrnTabsScrollDirection>({ alias: 'brnTabsPaginator' });

	protected readonly _disabled = computed(() =>
		this.toward() === 'before' ? this._list.disableScrollBefore() : this._list.disableScrollAfter(),
	);

	constructor() {
		brnListenPassively(
			inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
			'touchstart',
			inject(DestroyRef),
			() => {
				this._list.startScrolling(this.toward(), true);
			},
		);
	}
}
