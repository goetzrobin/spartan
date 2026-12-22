import {
	computed,
	DestroyRef,
	Directive,
	ElementRef,
	inject,
	input,
	type OnChanges,
	type OnInit,
	untracked,
} from '@angular/core';
import { brnOptionalBoolean, type BrnOrientation, brnPx } from '@spartan-ng/brain/core';
import { brnReadScrollAreaCapture, brnScrollAreaPointerOf } from './brn-scroll-area-dom';
import {
	brnScrollAreaOrientation,
	injectBrnScrollArea,
	injectBrnScrollAreaConfig,
	provideBrnScrollAreaScrollbar,
} from './brn-scroll-area-token';
import {
	brnScrollAreaScrollbarRendered,
	brnScrollAreaThumbSize,
	brnScrollAreaTrackHidden,
} from './model/brn-scroll-area-derived';

@Directive({
	selector: '[brnScrollAreaScrollbar],brn-scroll-area-scrollbar',
	exportAs: 'brnScrollAreaScrollbar',
	providers: [provideBrnScrollAreaScrollbar(BrnScrollAreaScrollbar)],
	host: {
		'aria-hidden': 'true',
		'[attr.data-id]': '_root.rootId + "-scrollbar"',
		'[attr.data-orientation]': 'settings.orientation()',
		'[attr.data-scrolling]': 'scrolling() ? "" : null',
		'[attr.data-hovering]': '_root.hovering() ? "" : null',
		'[attr.data-has-overflow-x]': '_root.hidden().horizontal ? null : ""',
		'[attr.data-has-overflow-y]': '_root.hidden().vertical ? null : ""',
		'[attr.data-overflow-x-start]': '_root.edges().xStart ? "" : null',
		'[attr.data-overflow-x-end]': '_root.edges().xEnd ? "" : null',
		'[attr.data-overflow-y-start]': '_root.edges().yStart ? "" : null',
		'[attr.data-overflow-y-end]': '_root.edges().yEnd ? "" : null',
		'[attr.hidden]': 'rendered() ? null : ""',
		'[style.display]': 'rendered() ? null : "none"',
		'[style.position]': '"absolute"',
		'[style.touch-action]': '"none"',
		'[style.user-select]': '"none"',
		'[style.-webkit-user-select]': '"none"',
		'[style.visibility]': '_hideTrack() ? "hidden" : null',
		'[style.top]': '_vertical() ? "0" : null',
		'[style.bottom]': '_vertical() ? "var(--scroll-area-corner-height)" : "0"',
		'[style.inset-inline-start]': '_vertical() ? null : "0"',
		'[style.inset-inline-end]': '_vertical() ? "0" : "var(--scroll-area-corner-width)"',
		'[style.--scroll-area-thumb-height]': '_vertical() ? _thumbSize().height + "px" : null',
		'[style.--scroll-area-thumb-width]': '_vertical() ? null : _thumbSize().width + "px"',
		'(pointerdown)': '_pressed($event)',
		'(mousedown)': '_mousePressed($event)',
		'(pointerup)': '_released($event)',
		'(pointercancel)': '_cancelled($event)',
		'(wheel)': '_wheeled($event)',
	},
})
export class BrnScrollAreaScrollbar implements OnInit, OnChanges {
	protected readonly _root = injectBrnScrollArea('Scrollbar');
	private readonly _config = injectBrnScrollAreaConfig();
	private readonly _destroyRef = inject(DestroyRef);
	public readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

	public readonly orientation = input<BrnOrientation | undefined, unknown>(undefined, {
		transform: brnScrollAreaOrientation,
	});
	public readonly keepMounted = input<boolean | undefined, unknown>(undefined, { transform: brnOptionalBoolean });

	public readonly settings = {
		orientation: computed(() => this.orientation() ?? this._config.orientation),
		keepMounted: computed(() => this.keepMounted() ?? this._config.keepMounted),
	};

	protected readonly _vertical = computed(() => this.settings.orientation() === 'vertical');
	public readonly scrolling = computed(() => (this._vertical() ? this._root.scrollingY() : this._root.scrollingX()));
	public readonly rendered = computed(() =>
		brnScrollAreaScrollbarRendered(this._root.machine(), this.settings.orientation()),
	);
	protected readonly _hideTrack = computed(() =>
		brnScrollAreaTrackHidden(this._root.machine(), this.settings.orientation()),
	);
	protected readonly _thumbSize = computed(() => brnScrollAreaThumbSize(this._root.machine()));

	constructor() {
		this._destroyRef.onDestroy(() => {
			this._detach();
		});
	}

	ngOnInit(): void {
		this._attach();
	}

	ngOnChanges(): void {
		this._root.send({
			type: 'scrollbar-changed',
			orientation: untracked(() => this.settings.orientation()),
			part: this.element,
			keepMounted: untracked(() => this.settings.keepMounted()),
		});
	}

	protected _pressed(event: PointerEvent): void {
		const thumb = this._thumb();
		const origin = event.composedPath()[0] ?? event.target;
		const onThumb = thumb !== null && origin instanceof Node && thumb.contains(origin);
		const capture = onThumb ? null : brnReadScrollAreaCapture(untracked(() => this._root.machine()));
		if (capture !== null) this._root.send(capture);
		this._root.send({
			type: 'track-pressed',
			orientation: untracked(() => this.settings.orientation()),
			pointer: brnScrollAreaPointerOf(event),
			onThumb,
			measurement: this._root.measure(),
		});
	}

	protected _mousePressed(event: MouseEvent): void {
		this._root.send({ type: 'scrollbar-mouse-pressed', source: event });
	}

	protected _released(event: PointerEvent): void {
		this._root.send({ type: 'pointer-released', pointerId: event.pointerId });
	}

	protected _cancelled(event: PointerEvent): void {
		this._root.send({ type: 'pointer-cancelled', pointerId: event.pointerId });
	}

	protected _wheeled(event: WheelEvent): void {
		const orientation = untracked(() => this.settings.orientation());
		this._root.send({
			type: 'scrollbar-wheeled',
			orientation,
			delta: brnPx(orientation === 'horizontal' ? event.deltaX : event.deltaY),
			ctrlKey: event.ctrlKey,
			measurement: this._root.measure(),
			source: event,
		});
	}

	private _thumb(): HTMLElement | null {
		const state = untracked(() => this._root.machine());
		return state.kind === 'destroyed'
			? null
			: (state.parts.thumbs[untracked(() => this.settings.orientation())]?.part ?? null);
	}

	private _attach(): void {
		const orientation = untracked(() => this.settings.orientation());
		this._root.send({
			type: 'scrollbar-attached',
			orientation,
			part: this.element,
			keepMounted: untracked(() => this.settings.keepMounted()),
		});
	}

	private _detach(): void {
		this._root.send({ type: 'scrollbar-detached', part: this.element });
	}
}
