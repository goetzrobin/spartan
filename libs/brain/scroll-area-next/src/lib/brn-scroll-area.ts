import {
	computed,
	CSP_NONCE,
	DestroyRef,
	Directive,
	DOCUMENT,
	ElementRef,
	inject,
	Injector,
	input,
	NgZone,
	untracked,
} from '@angular/core';
import { BrnIds, brnProgram, BrnTimeExecutor } from '@spartan-ng/brain/core';
import {
	brnInstallScrollAreaStyles,
	brnMeasureScrollArea,
	brnScrollAreaPointerTypeOf,
	brnScrollAreaViewportRendered,
} from './brn-scroll-area-dom';
import {
	brnRunScrollAreaCommand,
	type BrnScrollAreaRunTarget,
	type BrnScrollAreaTimeCommand,
	brnScrollAreaTimeEnded,
} from './brn-scroll-area-runner';
import {
	BRN_SCROLL_AREA_ANIMATIONS_DELAY,
	BRN_SCROLL_AREA_MIN_THUMB_SIZE,
	BRN_SCROLL_AREA_SCROLL_END_DELAY,
	BRN_SCROLL_AREA_SCROLL_TIMEOUT,
	type BrnScrollAreaEffect,
	type BrnScrollAreaMachine,
	type BrnScrollAreaMessage,
	type BrnScrollAreaOutcome,
	type BrnScrollAreaOverflowEdgeThreshold,
	brnScrollAreaOverflowEdgeThreshold,
	brnScrollAreaThreshold,
	injectBrnScrollAreaConfig,
	provideBrnScrollArea,
} from './brn-scroll-area-token';
import {
	brnScrollAreaAnyScrolling,
	brnScrollAreaCornerSize,
	brnScrollAreaEdges,
	brnScrollAreaHidden,
	brnScrollAreaHovering,
	brnScrollAreaMeasuredOnce,
	brnScrollAreaScrolling,
} from './model/brn-scroll-area-derived';
import { brnInitialScrollAreaState, type BrnScrollAreaContext } from './model/brn-scroll-area-model';
import type { BrnScrollAreaMeasurement, BrnScrollAreaReading } from './model/brn-scroll-area-probe';
import { nextBrnScrollAreaState } from './model/brn-scroll-area-steps';

@Directive({
	selector: '[brnScrollArea],brn-scroll-area',
	exportAs: 'brnScrollArea',
	providers: [provideBrnScrollArea(BrnScrollArea)],
	host: {
		role: 'presentation',
		'[style.position]': '"relative"',
		'[style.--scroll-area-corner-height]': 'cornerSize().height + "px"',
		'[style.--scroll-area-corner-width]': 'cornerSize().width + "px"',
		'[attr.data-scrolling]': 'scrolling() ? "" : null',
		'[attr.data-has-overflow-x]': 'hidden().horizontal ? null : ""',
		'[attr.data-has-overflow-y]': 'hidden().vertical ? null : ""',
		'[attr.data-overflow-x-start]': 'edges().xStart ? "" : null',
		'[attr.data-overflow-x-end]': 'edges().xEnd ? "" : null',
		'[attr.data-overflow-y-start]': 'edges().yStart ? "" : null',
		'[attr.data-overflow-y-end]': 'edges().yEnd ? "" : null',
		'(pointerenter)': '_pointerMoved($event)',
		'(pointermove)': '_pointerMoved($event)',
		'(pointerdown)': '_pointerPressed($event)',
		'(pointerleave)': '_pointerLeft()',
	},
})
export class BrnScrollArea {
	private readonly _destroyRef = inject(DestroyRef);
	protected readonly _teardown = this._destroyRef.onDestroy(() => this._program.send({ type: 'destroyed' }));
	private readonly _injector = inject(Injector);
	private readonly _config = injectBrnScrollAreaConfig();
	public readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	public readonly rootId = inject(BrnIds).next('brn-scroll-area-');
	private readonly _time = new BrnTimeExecutor<BrnScrollAreaTimeCommand>({
		destroyRef: this._destroyRef,
		zone: inject(NgZone),
		finished: (ended) => {
			brnScrollAreaTimeEnded(ended, this._target);
		},
	});

	public readonly overflowEdgeThreshold = input<BrnScrollAreaOverflowEdgeThreshold | undefined, unknown>(undefined, {
		transform: brnScrollAreaOverflowEdgeThreshold,
	});

	private readonly _threshold = computed(() =>
		brnScrollAreaThreshold(this.overflowEdgeThreshold() ?? this._config.overflowEdgeThreshold),
	);

	private readonly _program = brnProgram<BrnScrollAreaMachine, BrnScrollAreaMessage, BrnScrollAreaEffect, null>({
		initial: brnInitialScrollAreaState(),
		update: (state, event) => ({
			...nextBrnScrollAreaState(
				state,
				event,
				untracked(() => this._context()),
			),
			result: null,
		}),
		run: (command) => {
			brnRunScrollAreaCommand(command, this._target);
		},
	});
	public readonly machine = this._program.state;
	public readonly send: (event: BrnScrollAreaMessage) => BrnScrollAreaOutcome = this._program.send;

	private readonly _target: BrnScrollAreaRunTarget = {
		injector: this._injector,
		destroyRef: this._destroyRef,
		time: this._time,
		measure: () => this.measure(),
		read: () => this.read(),
		send: (event) => {
			this._program.send(event);
		},
	};

	public readonly scrolling = computed(() => brnScrollAreaAnyScrolling(this.machine()));
	public readonly scrollingX = computed(() => brnScrollAreaScrolling(this.machine(), 'horizontal'));
	public readonly scrollingY = computed(() => brnScrollAreaScrolling(this.machine(), 'vertical'));
	public readonly hidden = computed(() => brnScrollAreaHidden(this.machine()));
	public readonly edges = computed(() => brnScrollAreaEdges(this.machine(), this._threshold()));
	public readonly hovering = computed(() => brnScrollAreaHovering(this.machine()));
	public readonly measured = computed(() => brnScrollAreaMeasuredOnce(this.machine()));
	public readonly cornerSize = computed(() => brnScrollAreaCornerSize(this.machine()));

	constructor() {
		brnInstallScrollAreaStyles(inject(DOCUMENT), inject(CSP_NONCE, { optional: true }));
	}

	public read(): BrnScrollAreaReading {
		const rendered = brnScrollAreaViewportRendered(untracked(() => this.machine()));
		return rendered ? { kind: 'rendered', ...this.measure() } : { kind: 'unrendered' };
	}

	public measure(): BrnScrollAreaMeasurement {
		return brnMeasureScrollArea(
			untracked(() => this.machine()),
			this.element,
		);
	}

	protected _pointerMoved(event: PointerEvent): void {
		const inside = event.target instanceof Node && this.element.contains(event.target);
		this._program.send({ type: 'pointer-moved', pointerType: brnScrollAreaPointerTypeOf(event), inside });
	}

	protected _pointerPressed(event: PointerEvent): void {
		this._program.send({ type: 'pointer-pressed', pointerType: brnScrollAreaPointerTypeOf(event) });
	}

	protected _pointerLeft(): void {
		this._program.send({ type: 'pointer-left' });
	}

	private _context(): BrnScrollAreaContext {
		return {
			scrollTimeout: BRN_SCROLL_AREA_SCROLL_TIMEOUT,
			scrollEndDelay: BRN_SCROLL_AREA_SCROLL_END_DELAY,
			animationsDelay: BRN_SCROLL_AREA_ANIMATIONS_DELAY,
			minThumbSize: BRN_SCROLL_AREA_MIN_THUMB_SIZE,
		};
	}
}
