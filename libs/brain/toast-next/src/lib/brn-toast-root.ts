import { afterNextRender, computed, Directive, ElementRef, inject, input } from '@angular/core';
import { type BrnActivationDirection, brnProgram } from '@spartan-ng/brain/core';
import { injectBrnToastProvider } from './brn-toast-provider';
import {
	BRN_TOAST_SWIPE_IGNORE_SELECTOR,
	brnToastElementTransform,
	brnToastNaturalHeight,
} from './brn-toast-swipe-dom';
import { brnToastAnchored } from './model/brn-toast-anchoring';
import { brnToastDuration, brnToastPaused } from './model/brn-toast-countdown';
import { brnToastCloseHidden, brnToastPlacementOf, brnToastStackIndex } from './model/brn-toast-derived';
import {
	BRN_TOAST_NO_LABELS,
	brnToastLabelId,
	type BrnToastLabelPart,
	brnToastLabelPartRendered,
	type BrnToastLabelsEvent,
	type BrnToastLabelsState,
	brnToastLabelsUpdate,
} from './model/brn-toast-labels';
import type { BrnToastEntry } from './model/brn-toast-model';
import type { BrnToastSwipeEvent } from './model/brn-toast-swipe';
import { brnToastSwipeDirection, brnToastSwipeMovement, brnToastSwipeTransform } from './model/brn-toast-swipe-derived';
import { brnToastPoint } from './model/brn-toast-swipe-geometry';

export type BrnToastSwipeDirections = BrnActivationDirection | readonly BrnActivationDirection[];

@Directive({
	selector: '[brnToastRoot],brn-toast-root',
	exportAs: 'brnToastRoot',
	host: {
		tabindex: '0',
		'aria-modal': 'false',
		'[attr.role]': '_entry().content.priority === "high" ? "alertdialog" : "dialog"',
		'[attr.aria-hidden]': '_entry().content.priority === "high" && !_provider.focused() ? "true" : null',
		'[attr.aria-labelledby]': 'titleId()',
		'[attr.aria-describedby]': 'descriptionId()',
		'[attr.data-brn-toast-owner]': '_provider.ownerId',
		'[attr.data-brn-toast-id]': '_entry().id',
		'[attr.data-type]': '_entry().content.type',
		'[attr.data-expanded]': 'expanded() ? "" : null',
		'[attr.data-limited]': '_placement().limited ? "" : null',
		'[attr.data-starting-style]': '_entry().phase === "starting" ? "" : null',
		'[attr.data-ending-style]': '_entry().phase === "ending" ? "" : null',
		'[attr.data-swiping]': '_swipeState().kind === "tracking" ? "" : null',
		'[attr.data-swipe-direction]': '_swipeDirection()',
		'[inert]': '_placement().limited',
		'[style.transition]': '_swipeState().kind === "tracking" ? "none" : null',
		'[style.transform]': '_swipeTransform()',
		'[style.--toast-swipe-movement-x]': '_movement().x + "px"',
		'[style.--toast-swipe-movement-y]': '_movement().y + "px"',
		'[style.--toast-index]': '_index()',
		'[style.--toast-offset-y]': '_placement().offsetY + "px"',
		'[style.--toast-height]': '_entry().height > 0 ? _entry().height + "px" : null',
		'[style.--toast-duration]': '_duration()',
		'[attr.data-paused]': '_paused() ? "" : null',
		'(pointerdown)': '_pointerDown($event)',
		'(pointermove)': '_pointerMove($event)',
		'(pointerup)': '_pointerEnd($event, "pointer-released")',
		'(pointercancel)': '_pointerEnd($event, "pointer-cancelled")',
		'(document:pointerup)': '_pointerEnd($event, "pointer-released")',
		'(document:pointercancel)': '_pointerEnd($event, "pointer-cancelled")',
		'(touchmove)': '_touchMove($event)',
		'(keydown)': '_keydown($event)',
	},
})
export class BrnToastRoot<Data = unknown> {
	protected readonly _provider = injectBrnToastProvider<Data>('BrnToastRoot');
	private readonly _element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

	public readonly toast = input.required<BrnToastEntry<Data>>();

	private readonly _labels = brnProgram<BrnToastLabelsState, BrnToastLabelsEvent, never, null>({
		initial: BRN_TOAST_NO_LABELS,
		update: (state, event) => ({ state: brnToastLabelsUpdate(state, event), commands: [], result: null }),
		run: () => undefined,
	});
	public readonly swipeDirection = input<BrnToastSwipeDirections>(['down', 'right']);

	protected readonly _entry = computed(
		() => this._provider.toasts().find((entry) => entry.id === this.toast().id) ?? this.toast(),
	);
	protected readonly _placement = computed(() => brnToastPlacementOf(this._provider.placements(), this._entry().id));
	public readonly expanded = this._provider.expanded;
	public readonly id = computed(() => this._entry().id);
	public readonly closeHidden = computed(() => brnToastCloseHidden(this.expanded(), this._entry()));
	public readonly visibleIndex = computed(() => this._placement().visibleIndex);
	public readonly baseId = computed(() => `${this._provider.ownerId}-${this._entry().id}`);
	public readonly titleId = computed(() => this._labelId('title'));
	public readonly descriptionId = computed(() => this._labelId('description'));
	public readonly type = computed(() => this._entry().content.type);
	public readonly actionProps = computed(() => this._entry().content.actionProps);
	public readonly directions = computed<readonly BrnActivationDirection[]>(() => {
		if (brnToastAnchored(this._entry().content.positionerProps)) return [];
		const directions = this.swipeDirection();
		return typeof directions === 'string' ? [directions] : directions;
	});

	protected readonly _swipeState = computed(() => this._entry().swipe);
	protected readonly _swipeDirection = computed(() => brnToastSwipeDirection(this._swipeState()));
	protected readonly _swipeTransform = computed(() => brnToastSwipeTransform(this._swipeState()));
	protected readonly _movement = computed(() => brnToastSwipeMovement(this._swipeState()));
	protected readonly _index = computed(() => brnToastStackIndex(this._entry(), this._placement()));
	protected readonly _duration = computed(() => {
		const duration = brnToastDuration(this._entry());
		return duration === null ? null : `${duration}ms`;
	});
	protected readonly _paused = computed(() => brnToastPaused(this._entry()));

	constructor() {
		afterNextRender(() => {
			this.measure();
		});
	}

	public labelPartChanged(event: BrnToastLabelsEvent): void {
		this._labels.send(event);
	}

	private _labelId(part: BrnToastLabelPart): string | null {
		return brnToastLabelId(this._labels.state(), part, this.labelText(part));
	}

	public labelPartRendered(part: BrnToastLabelPart, id: string): boolean {
		return brnToastLabelPartRendered(this._labels.state(), part, id, this.labelText(part));
	}

	public labelText(part: BrnToastLabelPart): string | null {
		return this._entry().content[part];
	}

	public close(): void {
		this._provider.send({ type: 'toast-closed', id: this._entry().id, at: this._provider.now() });
	}

	public measure(): void {
		this._provider.send({ type: 'toast-measured', id: this._entry().id, height: brnToastNaturalHeight(this._element) });
	}

	protected _pointerDown(event: PointerEvent): void {
		if (event.button !== 0 || this.directions().length === 0) return;
		if (event.target instanceof Element && event.target.closest(BRN_TOAST_SWIPE_IGNORE_SELECTOR) !== null) return;
		this._swiped({
			type: 'pointer-pressed',
			pointerId: event.pointerId,
			point: brnToastPoint(event.clientX, event.clientY),
			transform: brnToastElementTransform(this._element),
		});
		if (typeof this._element.setPointerCapture === 'function') this._element.setPointerCapture(event.pointerId);
	}

	protected _pointerMove(event: PointerEvent): void {
		const state = this._swipeState();
		if (state.kind !== 'tracking' || state.pointerId !== event.pointerId) return;
		event.preventDefault();
		this._swiped({
			type: 'pointer-moved',
			pointerId: event.pointerId,
			point: brnToastPoint(event.clientX, event.clientY),
			movement: brnToastPoint(event.movementX, event.movementY),
		});
	}

	protected _pointerEnd(event: PointerEvent, type: 'pointer-released' | 'pointer-cancelled'): void {
		if (this._swipeState().kind !== 'tracking') return;
		this._swiped({ type, pointerId: event.pointerId });
	}

	private _swiped(swipe: BrnToastSwipeEvent): void {
		this._provider.send({
			type: 'toast-swiped',
			id: this._entry().id,
			swipe,
			directions: this.directions(),
			at: this._provider.now(),
		});
	}

	protected _touchMove(event: TouchEvent): void {
		if (this._swipeState().kind === 'tracking') event.preventDefault();
	}

	protected _keydown(event: KeyboardEvent): void {
		if (event.key !== 'Escape' || !this._element.contains(this._element.ownerDocument.activeElement)) return;
		this.close();
	}
}

export function injectBrnToastRoot<Data = unknown>(part: string): BrnToastRoot<Data> {
	const root = inject<BrnToastRoot<Data>>(BrnToastRoot, { optional: true });
	if (root === null) {
		throw new Error(
			`${part}: it is not inside a toast root. ` +
				'A toast part reads its toast from the nearest BrnToastRoot. ' +
				'Fix: put the part inside an element with `brnToastRoot`.',
		);
	}
	return root;
}
