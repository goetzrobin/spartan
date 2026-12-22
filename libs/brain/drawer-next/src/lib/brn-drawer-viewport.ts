import { DestroyRef, Directive, ElementRef, inject } from '@angular/core';
import { brnMs, brnPrimaryButtonHeld, brnPx } from '@spartan-ng/brain/core';
import { BrnDialogViewport } from '@spartan-ng/brain/dialog-next';
import { BrnPopover, brnDecisionAwaitsOpenInput, brnDecisionCloses } from '@spartan-ng/brain/popover-next';
import {
	brnDrawerClearsSelection,
	brnDrawerPointerSample,
	brnDrawerPointerSource,
	brnDrawerPointerStartsSwipe,
	brnDrawerPointerType,
	brnDrawerTouchSample,
	brnDrawerTouchSource,
	brnDrawerTouchTarget,
} from './brn-drawer-dom';
import { BRN_DRAWER_KEYBOARD_OBSERVED, injectBrnDrawerOwnKeyboard } from './brn-drawer-keyboard-part';
import { brnDrawerKeyboardTap } from './brn-drawer-keyboard-tap';
import { injectBrnDrawerRoot } from './brn-drawer-token';
import type { BrnDrawerSwipeCloseAnswer } from './model/brn-drawer-model';

export function brnDrawerSwipeDismiss(popover: BrnPopover): BrnDrawerSwipeCloseAnswer {
	const decision = popover.send({ type: 'swipe-dismiss' });
	if (!brnDecisionCloses(decision)) return 'refused';
	return brnDecisionAwaitsOpenInput(decision) ? 'waiting' : 'closing';
}

@Directive({
	host: {
		'(pointerdown)': '_pointerDown($event)',
		'(pointermove)': '_pointerMove($event)',
		'(pointerup)': '_pointerUp($event)',
		'(pointercancel)': '_pointerCancel($event)',
		'(touchstart)': '_touchStart($event)',
		'(touchend)': '_touchEnd($event)',
		'(touchcancel)': '_touchCancel($event)',
	},
})
export class BrnDrawerSwipeEvents {
	private readonly _drawer = injectBrnDrawerRoot('Viewport');
	private readonly _popover = inject(BrnPopover);
	private readonly _element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _keyboard = injectBrnDrawerOwnKeyboard(this._drawer);

	protected _pointerDown(event: PointerEvent): void {
		this._drawer.sendTouch({ type: 'pointer-pressed', pointerType: brnDrawerPointerType(event) });
		const popup = this._popover.parts.content();
		if (event.pointerType === 'touch' || popup === null) return;
		if (!brnDrawerPointerStartsSwipe(event, popup, this._drawer.swipeDirection())) return;
		brnDrawerClearsSelection(popup);
		this._drawer.send({
			type: 'swipe-pressed',
			baseline: 'first-move',
			source: brnDrawerPointerSource(event),
			pointer: brnDrawerPointerSample(event),
		});
	}

	protected _pointerMove(event: PointerEvent): void {
		if (event.pointerType === 'touch') return;
		if (event.buttons !== 0 && !brnPrimaryButtonHeld(event.buttons)) {
			this._drawer.send({ type: 'swipe-moved-other-button', source: brnDrawerPointerSource(event) });
			return;
		}
		this._drawer.send({
			type: brnPrimaryButtonHeld(event.buttons) ? 'swipe-moved' : 'swipe-moved-unpressed',
			source: brnDrawerPointerSource(event),
			pointer: brnDrawerPointerSample(event),
		});
	}

	protected _pointerUp(event: PointerEvent): void {
		this._drawer.sendTouch({ type: 'pointer-ended' });
		if (event.pointerType === 'touch') return;
		this._drawer.send({
			type: 'swipe-released',
			source: brnDrawerPointerSource(event),
			time: brnMs(event.timeStamp),
		});
	}

	protected _pointerCancel(event: PointerEvent): void {
		this._drawer.sendTouch({ type: 'pointer-ended' });
		if (event.pointerType === 'touch') return;
		this._drawer.send({
			type: 'swipe-pointer-cancelled',
			source: brnDrawerPointerSource(event),
			time: brnMs(event.timeStamp),
		});
	}

	protected _touchStart(event: TouchEvent): void {
		const popup = this._popover.parts.content();
		const touch = event.touches[0];
		if (touch !== undefined && event.touches.length === 1)
			this._keyboard?.[BRN_DRAWER_KEYBOARD_OBSERVED]({
				type: 'touch-started',
				x: brnPx(touch.clientX),
				y: brnPx(touch.clientY),
			});
		if (popup === null || touch === undefined || event.touches.length > 1) return;
		this._drawer.sendTouch({
			type: 'touch-started',
			source: brnDrawerTouchSource(touch),
			sample: brnDrawerTouchSample(touch, event),
			target: brnDrawerTouchTarget(event, touch, this._element, popup, this._drawer.swipeDirection()),
		});
	}

	protected _touchEnd(event: TouchEvent): void {
		if (
			this._keyboard?.[BRN_DRAWER_KEYBOARD_OBSERVED]({
				type: 'touch-ended',
				tap: brnDrawerKeyboardTap(event, this._element),
			}) === true
		) {
			event.preventDefault();
		}
		const touch = event.changedTouches.item(0);
		if (touch === null) return;
		this._drawer.sendTouch({
			type: 'touch-ended',
			source: brnDrawerTouchSource(touch),
			time: brnMs(event.timeStamp),
		});
	}

	protected _touchCancel(event: TouchEvent): void {
		this._keyboard?.[BRN_DRAWER_KEYBOARD_OBSERVED]({ type: 'touch-cancelled' });
		const touch = event.changedTouches.item(0);
		if (touch === null) return;
		this._drawer.sendTouch({
			type: 'touch-cancelled',
			source: brnDrawerTouchSource(touch),
			time: brnMs(event.timeStamp),
		});
	}
}

@Directive({
	selector: '[brnDrawerViewport]',
	exportAs: 'brnDrawerViewport',
	hostDirectives: [BrnDialogViewport, BrnDrawerSwipeEvents],
})
export class BrnDrawerViewport {
	public readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _keyboard = injectBrnDrawerOwnKeyboard(injectBrnDrawerRoot('Viewport'));

	constructor() {
		this._keyboard?.[BRN_DRAWER_KEYBOARD_OBSERVED]({ type: 'viewport-attached', root: this.element });
		inject(DestroyRef).onDestroy(() => {
			this._keyboard?.[BRN_DRAWER_KEYBOARD_OBSERVED]({ type: 'viewport-detached' });
		});
	}
}
