import {
	computed,
	DestroyRef,
	Directive,
	ElementRef,
	inject,
	input,
	numberAttribute,
	type OnChanges,
	type OnInit,
	type SimpleChanges,
} from '@angular/core';
import { BRN_MESSAGE_SCROLLER_SCROLL_KEYS, brnObserveMessageScrollerResize } from './brn-message-scroller-dom';
import { injectBrnMessageScrollerEngine } from './brn-message-scroller-engine';
import { brnMessageScrollerFlag } from './brn-message-scroller-token';
import {
	brnMessageScrollerAutoscrolling,
	brnMessageScrollerPendingScroll,
	brnMessageScrollerScrollable,
	brnMessageScrollerScrollableAttribute,
} from './model/brn-message-scroller-derived';

function optionalTabIndex(value: unknown): number | undefined {
	return value === undefined || value === null || value === '' ? undefined : numberAttribute(value);
}

@Directive({
	selector: '[brnMessageScrollerViewport],brn-message-scroller-viewport',
	exportAs: 'brnMessageScrollerViewport',
	host: {
		role: 'region',
		'[attr.aria-label]': 'ariaLabel() ?? "Messages"',
		'[attr.tabindex]': 'tabIndex() ?? 0',
		'[attr.data-scrollable]': '_scrollable()',
		'[attr.data-autoscrolling]': '_autoscrolling() ? "" : null',
		'[attr.data-pending-scroll]': '_pendingScroll() ? "" : null',
		'(scroll)': '_scrolled()',
		'(wheel)': '_intent()',
		'(touchmove)': '_intent()',
		'(keydown)': '_keyPressed($event)',
	},
})
export class BrnMessageScrollerViewport implements OnInit, OnChanges {
	private readonly _scroller = injectBrnMessageScrollerEngine('Viewport');
	private readonly _destroyRef = inject(DestroyRef);
	public readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

	public readonly preserveScrollOnPrepend = input<boolean | undefined, unknown>(undefined, {
		transform: brnMessageScrollerFlag,
	});
	public readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });
	public readonly tabIndex = input<number | undefined, unknown>(undefined, {
		alias: 'tabindex',
		transform: optionalTabIndex,
	});

	protected readonly _scrollable = computed(() =>
		brnMessageScrollerScrollableAttribute(brnMessageScrollerScrollable(this._scroller.machine())),
	);
	protected readonly _pendingScroll = computed(() => brnMessageScrollerPendingScroll(this._scroller.machine()));
	protected readonly _autoscrolling = computed(() => brnMessageScrollerAutoscrolling(this._scroller.machine()));

	constructor() {
		this._scroller.send({ type: 'viewport-attached', viewport: this.element });
		brnObserveMessageScrollerResize(
			this.element,
			(stop) => this._destroyRef.onDestroy(stop),
			() => {
				this._scroller.send({ type: 'resize-observed' });
			},
		);
		this._destroyRef.onDestroy(() => {
			this._scroller.send({ type: 'viewport-detached', viewport: this.element });
		});
	}

	ngOnInit(): void {
		this._preservationChanged();
	}

	ngOnChanges(changes: SimpleChanges<BrnMessageScrollerViewport>): void {
		const change = changes.preserveScrollOnPrepend;
		if (change !== undefined && !change.firstChange) this._preservationChanged();
	}

	protected _scrolled(): void {
		this._scroller.send({ type: 'scrolled', measurement: this._scroller.measure() });
	}

	protected _intent(): void {
		this._scroller.send({ type: 'scroll-intent' });
	}

	protected _keyPressed(event: KeyboardEvent): void {
		if (BRN_MESSAGE_SCROLLER_SCROLL_KEYS.includes(event.key)) this._intent();
	}

	private _preservationChanged(): void {
		this._scroller.send({ type: 'prepend-preservation-changed', preserve: this.preserveScrollOnPrepend() ?? true });
	}
}
