import { DOCUMENT } from '@angular/common';
import {
	DestroyRef,
	Directive,
	ElementRef,
	type OnChanges,
	type OnDestroy,
	type OnInit,
	type SimpleChanges,
	booleanAttribute,
	computed,
	inject,
	input,
} from '@angular/core';
import { brnMs, brnPrimaryButtonHeld } from '@spartan-ng/brain/core';
import {
	BrnPopover,
	BrnPopoverIds,
	BrnPopoverTriggerCell,
	type BrnTriggerPress,
	toBrnTriggerId,
} from '@spartan-ng/brain/popover-next';
import {
	brnDrawerCapturePointer,
	brnDrawerPointerSample,
	brnDrawerPointerSource,
	brnDrawerReleaseClick,
	brnDrawerTouchSample,
	brnDrawerTouchSource,
} from './brn-drawer-dom';
import {
	brnDrawerSwipeAreaCrossTarget,
	brnDrawerSwipeAreaOverControl,
	brnDrawerSwipeAreaScroller,
} from './brn-drawer-swipe-area-dom';
import { injectBrnDrawerRoot } from './brn-drawer-token';
import type { BrnDrawerSwipeDirection, BrnDrawerSwipeSource } from './model/brn-drawer-model';
import type { BrnDrawerSwipeAreaCommand } from './model/brn-drawer-swipe-area';
import {
	type BrnDrawerPointerInput,
	brnDrawerOppositeDirection,
	brnDrawerPointerInput,
	brnDrawerSwipeAreaCaptures,
	brnDrawerSwipeAreaEnabled,
	brnDrawerSwipeAreaSwiping,
} from './model/brn-drawer-swipe-area-derived';

export function brnRunDrawerSwipeAreaCommand(command: BrnDrawerSwipeAreaCommand, popover: BrnPopover): void {
	switch (command.type) {
		case 'guard-swipe-started': {
			popover.behavior.guardSwipe({ type: 'swipe-started', source: command.area });
			return;
		}
		case 'guard-swipe-finished': {
			popover.behavior.guardSwipe({ type: 'swipe-finished', source: command.area });
			return;
		}
		case 'open-drawer': {
			popover.send({ type: 'swipe-open', trigger: command.trigger, input: command.input });
			return;
		}
		case 'close-drawer': {
			popover.send({ type: 'swipe-dismiss' });
			return;
		}
	}
}

export function brnDrawerGuardReleaseClicks(popover: BrnPopover): void {
	const view = inject(DOCUMENT).defaultView;
	const pressed = () => {
		popover.behavior.guardSwipe({ type: 'pointer-pressed' });
	};
	const clicked = (event: MouseEvent) => {
		popover.behavior.guardSwipe({ type: 'clicked', release: brnDrawerReleaseClick(event) });
	};
	view?.addEventListener('pointerdown', pressed, true);
	view?.addEventListener('click', clicked, true);
	inject(DestroyRef).onDestroy(() => {
		view?.removeEventListener('pointerdown', pressed, true);
		view?.removeEventListener('click', clicked, true);
	});
}

@Directive({
	selector: '[brnDrawerSwipeArea]',
	exportAs: 'brnDrawerSwipeArea',
	host: {
		role: 'presentation',
		'aria-hidden': 'true',
		'[attr.id]': '_triggerId()',
		'[attr.data-open]': '_popover.isOpen() ? "" : null',
		'[attr.data-closed]': '_popover.isOpen() ? null : ""',
		'[attr.data-swiping]': '_swiping() ? "" : null',
		'[attr.data-swipe-direction]': '_direction()',
		'[attr.data-disabled]': 'disabled() ? "" : null',
		'[style.pointer-events]': '_enabled() ? null : "none"',
		'[style.touch-action]': '_horizontal() ? "pan-y" : "pan-x"',
		'(pointerdown)': '_pointerDown($event)',
		'(pointermove)': '_pointerMove($event)',
		'(pointerup)': '_pointerUp($event)',
		'(pointercancel)': '_pointerCancel($event)',
		'(touchstart)': '_touchStart($event)',
		'(touchmove)': '_touchMove($event)',
		'(touchend)': '_touchEnd($event)',
		'(touchcancel)': '_touchCancel($event)',
	},
})
export class BrnDrawerSwipeArea implements OnChanges, OnInit, OnDestroy {
	public readonly id = input<string | undefined>(undefined);
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly swipeDirection = input<BrnDrawerSwipeDirection | undefined>(undefined);

	protected readonly _drawer = injectBrnDrawerRoot('SwipeArea');
	protected readonly _popover = inject(BrnPopover);
	private readonly _element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _generatedId = inject(BrnPopoverIds).next('swipe-area');
	private readonly _requestedId = computed(() => toBrnTriggerId(this.id() ?? this._generatedId));
	private readonly _cell = new BrnPopoverTriggerCell({
		element: this._element,
		disabled: () => this.disabled(),
		payload: () => undefined,
		closeDelay: () => 0,
		press: (): BrnTriggerPress => 'ignored',
	});

	protected readonly _triggerId = computed(() => this._cell.id() ?? this._requestedId());
	protected readonly _direction = computed(
		() => this.swipeDirection() ?? brnDrawerOppositeDirection(this._drawer.swipeDirection()),
	);
	protected readonly _horizontal = computed(() => this._direction() === 'left' || this._direction() === 'right');
	protected readonly _swiping = computed(() =>
		brnDrawerSwipeAreaSwiping(this._drawer.swipeAreaState(), this._generatedId),
	);
	protected readonly _enabled = computed(() =>
		brnDrawerSwipeAreaEnabled(this.disabled(), this._popover.isOpen(), this._swiping()),
	);

	ngOnChanges(changes: SimpleChanges<BrnDrawerSwipeArea>): void {
		if (changes.id !== undefined && !changes.id.firstChange) {
			this._cell.rename(this._requestedId());
		}
		if (changes.disabled !== undefined && !changes.disabled.firstChange && this.disabled()) {
			this._drawer.sendSwipeArea({ type: 'area-disabled', area: this._generatedId });
		}
	}

	ngOnInit(): void {
		this._cell.register(this._popover.owner(), this._requestedId());
	}

	ngOnDestroy(): void {
		this._drawer.sendSwipeArea({ type: 'area-disabled', area: this._generatedId });
		this._popover.behavior.guardSwipe({ type: 'guard-removed', source: this._generatedId });
		this._cell.unregister();
	}

	protected _pointerDown(event: PointerEvent): void {
		if (event.pointerType === 'touch' || event.button !== 0 || !this._enabled()) return;
		if (event.defaultPrevented) return;
		if (event.cancelable) event.preventDefault();
		this._press(brnDrawerPointerSource(event), brnDrawerPointerInput(event.pointerType), event);
		this._capture(event);
	}

	protected _pointerMove(event: PointerEvent): void {
		if (event.pointerType === 'touch') return;
		const source = brnDrawerPointerSource(event);
		if (event.buttons === 0) {
			this._drawer.sendSwipeArea({ type: 'area-moved-unpressed', source, pointer: brnDrawerPointerSample(event) });
		} else if (!brnPrimaryButtonHeld(event.buttons)) {
			this._drawer.sendSwipeArea({ type: 'area-moved-other-button', source });
		} else {
			this._drawer.sendSwipeArea({
				type: 'area-moved',
				source,
				pointer: brnDrawerPointerSample(event),
				overControl: brnDrawerSwipeAreaOverControl(event, event, this._element),
				defaultPrevented: event.defaultPrevented,
				scrollEdge: { kind: 'not-observed' },
			});
			this._capture(event);
		}
	}

	protected _pointerUp(event: PointerEvent): void {
		if (event.pointerType === 'touch') return;
		this._drawer.sendSwipeArea({
			type: 'area-released',
			source: brnDrawerPointerSource(event),
			time: brnMs(event.timeStamp),
		});
	}

	protected _pointerCancel(event: PointerEvent): void {
		if (event.pointerType === 'touch') return;
		this._drawer.sendSwipeArea({
			type: 'area-cancelled',
			source: brnDrawerPointerSource(event),
			time: brnMs(event.timeStamp),
		});
	}

	protected _touchStart(event: TouchEvent): void {
		const touch = event.touches.item(0);
		if (touch === null || !this._enabled() || event.defaultPrevented) return;
		const trigger = this._cell.id();
		if (trigger === null) return;
		this._drawer.sendSwipeArea({
			type: 'area-pressed',
			area: this._generatedId,
			trigger,
			source: brnDrawerTouchSource(touch),
			input: 'touch',
			direction: this._direction(),
			pointer: brnDrawerTouchSample(touch, event),
			overControl: brnDrawerSwipeAreaOverControl(event, touch, this._element),
			scroller: {
				kind: 'observed',
				overflowing: brnDrawerSwipeAreaScroller(event, this._direction()).overflowing,
				crossAxisTarget: brnDrawerSwipeAreaCrossTarget(event, touch, this._element, this._direction()),
			},
		});
	}

	protected _touchMove(event: TouchEvent): void {
		const touch = event.touches.item(0);
		if (touch === null || event.touches.length > 1) return;
		const { atScrollEdge } = brnDrawerSwipeAreaScroller(event, this._direction());
		this._drawer.sendSwipeArea({
			type: 'area-moved',
			source: brnDrawerTouchSource(touch),
			pointer: brnDrawerTouchSample(touch, event),
			overControl: brnDrawerSwipeAreaOverControl(event, touch, this._element),
			defaultPrevented: event.defaultPrevented,
			scrollEdge: { kind: 'observed', atScrollEdge },
		});
	}

	protected _touchEnd(event: TouchEvent): void {
		const touch = event.changedTouches.item(0);
		if (touch === null) return;
		this._drawer.sendSwipeArea({
			type: 'area-released',
			source: brnDrawerTouchSource(touch),
			time: brnMs(event.timeStamp),
		});
	}

	protected _touchCancel(event: TouchEvent): void {
		const touch = event.changedTouches.item(0);
		if (touch === null) return;
		this._drawer.sendSwipeArea({
			type: 'area-cancelled',
			source: brnDrawerTouchSource(touch),
			time: brnMs(event.timeStamp),
		});
	}

	private _capture(event: PointerEvent): void {
		const state = this._drawer.swipeAreaState();
		if (!brnDrawerSwipeAreaCaptures(state, this._generatedId, brnDrawerPointerSource(event))) return;
		brnDrawerCapturePointer(this._element, event.pointerId);
	}

	private _press(source: BrnDrawerSwipeSource, input: BrnDrawerPointerInput, event: PointerEvent) {
		const trigger = this._cell.id();
		if (trigger === null) return;
		this._drawer.sendSwipeArea({
			type: 'area-pressed',
			area: this._generatedId,
			trigger,
			source,
			input,
			direction: this._direction(),
			pointer: brnDrawerPointerSample(event),
			overControl: brnDrawerSwipeAreaOverControl(event, event, this._element),
			scroller: { kind: 'not-observed' },
		});
	}
}
