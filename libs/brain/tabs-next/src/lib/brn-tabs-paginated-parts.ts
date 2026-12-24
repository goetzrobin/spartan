import { computed, DestroyRef, Directive, ElementRef, inject, input } from '@angular/core';
import { brnDefaultButtonType } from '@spartan-ng/brain/core';
import { brnListenPassively } from './brn-tabs-paging-dom';
import { BRN_TABS_PAGING, type BrnTabsPagingRef } from './brn-tabs-token';
import type { BrnTabsScrollDirection } from './model/brn-tabs-paging-model';
import { brnTabsPagingAtEnd, brnTabsPagingAtStart, brnTabsPagingOffset } from './model/brn-tabs-paging-steps';

function pagingParent(part: string): BrnTabsPagingRef {
	const paging = inject(BRN_TABS_PAGING, { optional: true });
	if (paging === null) {
		throw new Error(
			`BrnTabsPaginatedList: the tabs ${part} must be placed inside an element with brnTabsPaginatedList. ` +
				'It reads its state from that element. ' +
				`Fix: wrap the ${part} in an element with \`brnTabsPaginatedList\`.`,
		);
	}
	return paging;
}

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
	private readonly _paging = pagingParent('paginated track');
	protected readonly _transform = computed(() => {
		const offset = brnTabsPagingOffset(this._paging.state());
		return offset === null ? null : `translateX(${offset}px)`;
	});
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
		'aria-hidden': 'true',
		tabindex: '-1',
		'[attr.data-pagination]': 'toward() === "before" ? "previous" : "next"',
		'[attr.disabled]': '_disabled() ? "" : null',
		'[attr.data-shown]': '_shown() ? "" : null',
		'(click)': '_clicked()',
		'(mousedown)': '_mouseDown($event)',
		'(touchend)': '_touchEnded()',
	},
})
export class BrnTabsPaginator {
	private readonly _paging = pagingParent('paginator');

	public readonly toward = input.required<BrnTabsScrollDirection>({ alias: 'brnTabsPaginator' });

	protected readonly _shown = computed(() => this._paging.state().mode === 'paginated');
	protected readonly _disabled = computed(() =>
		this.toward() === 'before' ? brnTabsPagingAtStart(this._paging.state()) : brnTabsPagingAtEnd(this._paging.state()),
	);

	constructor() {
		brnDefaultButtonType();
		brnListenPassively(
			inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
			'touchstart',
			inject(DestroyRef),
			() => {
				this._paging.send({ type: 'paginator-pressed', toward: this.toward(), primary: true });
			},
		);
	}

	protected _clicked(): void {
		this._paging.send({ type: 'paginator-clicked', toward: this.toward(), metrics: this._paging.metrics() });
	}

	protected _mouseDown(event: MouseEvent): void {
		this._paging.send({ type: 'paginator-pressed', toward: this.toward(), primary: event.button === 0 });
	}

	protected _touchEnded(): void {
		this._paging.send({ type: 'paginator-released' });
	}
}
