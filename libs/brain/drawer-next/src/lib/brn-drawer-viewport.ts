import { Directive, ElementRef, inject } from '@angular/core';
import { BrnDialogViewport } from '@spartan-ng/brain/dialog-next';
import { BrnPopover, brnDecisionAwaitsOpenInput, brnDecisionCloses } from '@spartan-ng/brain/popover-next';
import {
	brnDrawerClearsSelection,
	brnDrawerPointerSample,
	brnDrawerPointerSource,
	brnDrawerPointerStartsSwipe,
	brnDrawerTouchSample,
	brnDrawerTouchSource,
	brnDrawerTouchStartsSwipe,
} from './brn-drawer-dom';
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
		'(touchmove)': '_touchMove($event)',
		'(touchend)': '_touchEnd($event)',
		'(touchcancel)': '_touchCancel($event)',
	},
})
export class BrnDrawerSwipeEvents {
	private readonly _drawer = injectBrnDrawerRoot('Viewport');
	private readonly _popover = inject(BrnPopover);

	protected _pointerDown(event: PointerEvent): void {
		const popup = this._popover.parts.content();
		if (event.pointerType === 'touch' || popup === null) return;
		if (!brnDrawerPointerStartsSwipe(event, popup, this._drawer.swipeDirection())) return;
		brnDrawerClearsSelection(popup);
		this._drawer.send({
			type: 'swipe-pressed',
			source: brnDrawerPointerSource(event),
			pointer: brnDrawerPointerSample(event),
		});
	}

	protected _pointerMove(event: PointerEvent): void {
		if (event.pointerType === 'touch') return;
		if (event.buttons !== 0 && event.buttons % 2 === 0) {
			this._drawer.send({ type: 'swipe-moved-other-button', source: brnDrawerPointerSource(event) });
			return;
		}
		this._drawer.send({
			type: 'swipe-moved',
			source: brnDrawerPointerSource(event),
			pointer: brnDrawerPointerSample(event),
		});
	}

	protected _pointerUp(event: PointerEvent): void {
		if (event.pointerType === 'touch') return;
		this._drawer.send({
			type: 'swipe-released',
			source: brnDrawerPointerSource(event),
			pointer: brnDrawerPointerSample(event),
		});
	}

	protected _pointerCancel(event: PointerEvent): void {
		if (event.pointerType === 'touch') return;
		this._drawer.send({ type: 'swipe-cancelled', source: brnDrawerPointerSource(event) });
	}

	protected _touchStart(event: TouchEvent): void {
		const popup = this._popover.parts.content();
		const touch = event.touches.item(0);
		if (popup === null || touch === null || event.touches.length > 1) return;
		if (!brnDrawerTouchStartsSwipe(event, touch, popup, this._drawer.swipeDirection())) return;
		this._drawer.send({
			type: 'swipe-pressed',
			source: brnDrawerTouchSource(touch),
			pointer: brnDrawerTouchSample(touch, event),
		});
	}

	protected _touchMove(event: TouchEvent): void {
		const touch = event.touches.item(0);
		if (touch === null || event.touches.length > 1) return;
		this._drawer.send({
			type: 'swipe-moved',
			source: brnDrawerTouchSource(touch),
			pointer: brnDrawerTouchSample(touch, event),
		});
		if (this._drawer.swiping() && event.cancelable) event.preventDefault();
	}

	protected _touchEnd(event: TouchEvent): void {
		const touch = event.changedTouches.item(0);
		if (touch === null) return;
		this._drawer.send({
			type: 'swipe-released',
			source: brnDrawerTouchSource(touch),
			pointer: brnDrawerTouchSample(touch, event),
		});
	}

	protected _touchCancel(event: TouchEvent): void {
		const touch = event.changedTouches.item(0);
		if (touch === null) return;
		this._drawer.send({ type: 'swipe-cancelled', source: brnDrawerTouchSource(touch) });
	}
}

@Directive({
	selector: '[brnDrawerViewport]',
	exportAs: 'brnDrawerViewport',
	hostDirectives: [BrnDialogViewport, BrnDrawerSwipeEvents],
})
export class BrnDrawerViewport {
	public readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
