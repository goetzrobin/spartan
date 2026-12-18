import { computed, DestroyRef, Directive, ElementRef, inject, type OnInit, untracked } from '@angular/core';
import { brnScrollAreaPointerOf } from './brn-scroll-area-dom';
import { injectBrnScrollArea, injectBrnScrollAreaScrollbar } from './brn-scroll-area-token';
import { brnScrollAreaPlacement } from './model/brn-scroll-area-derived';

@Directive({
	selector: '[brnScrollAreaThumb],brn-scroll-area-thumb',
	exportAs: 'brnScrollAreaThumb',
	host: {
		'[attr.data-orientation]': '_scrollbar.settings.orientation()',
		'[attr.data-scrolling]': '_scrollbar.scrolling() ? "" : null',
		'[style.visibility]': '_root.measured() ? null : "hidden"',
		'[style.height]': '_vertical() ? "var(--scroll-area-thumb-height)" : null',
		'[style.width]': '_vertical() ? null : "var(--scroll-area-thumb-width)"',
		'[style.--scroll-area-thumb-height]': '_vertical() ? _shrunk() : null',
		'[style.--scroll-area-thumb-width]': '_vertical() ? null : _shrunk()',
		'[style.transform]': '_transform()',
		'(pointerdown)': '_pressed($event)',
		'(pointermove)': '_moved($event)',
		'(pointerup)': '_released($event)',
		'(pointercancel)': '_cancelled($event)',
		'(gotpointercapture)': '_captureGained($event)',
		'(lostpointercapture)': '_captureLost($event)',
	},
})
export class BrnScrollAreaThumb implements OnInit {
	protected readonly _root = injectBrnScrollArea('Thumb');
	protected readonly _scrollbar = injectBrnScrollAreaScrollbar();
	private readonly _destroyRef = inject(DestroyRef);
	public readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

	protected readonly _vertical = computed(() => this._scrollbar.settings.orientation() === 'vertical');
	private readonly _placement = computed(() =>
		brnScrollAreaPlacement(this._root.machine(), this._scrollbar.settings.orientation()),
	);
	protected readonly _shrunk = computed(() => {
		const placement = this._placement();
		return placement.kind === 'placed' && placement.shrunk !== null ? `${placement.shrunk}px` : null;
	});
	protected readonly _transform = computed(() => {
		const placement = this._placement();
		if (placement.kind === 'unplaced') return null;
		return this._vertical() ? `translate3d(0,${placement.translate}px,0)` : `translate3d(${placement.translate}px,0,0)`;
	});

	constructor() {
		this._destroyRef.onDestroy(() => {
			this._root.send({ type: 'thumb-detached', part: this.element });
		});
	}

	ngOnInit(): void {
		this._root.send({
			type: 'thumb-attached',
			orientation: untracked(() => this._scrollbar.settings.orientation()),
			part: this.element,
			scrollbar: this._scrollbar.element,
		});
	}

	protected _pressed(event: PointerEvent): void {
		this._root.send({
			type: 'thumb-pressed',
			orientation: untracked(() => this._scrollbar.settings.orientation()),
			pointer: brnScrollAreaPointerOf(event),
			measurement: this._root.measure(),
		});
	}

	protected _moved(event: PointerEvent): void {
		if (untracked(() => this._root.machine()).kind !== 'dragging') return;
		this._root.send({
			type: 'thumb-moved',
			pointer: brnScrollAreaPointerOf(event),
			measurement: this._root.measure(),
			source: event,
		});
	}

	protected _released(event: PointerEvent): void {
		this._root.send({ type: 'pointer-released', pointerId: event.pointerId });
	}

	protected _cancelled(event: PointerEvent): void {
		this._root.send({ type: 'pointer-cancelled', pointerId: event.pointerId });
	}

	protected _captureGained(event: PointerEvent): void {
		this._root.send({ type: 'capture-gained', thumb: this.element, pointerId: event.pointerId });
	}

	protected _captureLost(event: PointerEvent): void {
		this._root.send({ type: 'capture-lost', thumb: this.element, pointerId: event.pointerId });
	}
}
