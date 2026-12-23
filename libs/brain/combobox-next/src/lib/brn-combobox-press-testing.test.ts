import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';

export function reasons(changes: readonly BrnPopoverChangeDetails[]): { open: boolean; reason: string }[] {
	return changes.map(({ open, reason }) => ({ open, reason }));
}

export function escapeOn(init: KeyboardEventInit = {}): KeyboardEvent {
	return new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true, ...init });
}

export function focusedTarget(): Element {
	return document.activeElement ?? document.body;
}

export function pressEscape(): boolean {
	return focusedTarget().dispatchEvent(escapeOn());
}

export function fire(target: Element, type: string, init: PointerEventInit = {}): boolean {
	const options = { bubbles: true, cancelable: true, composed: true, ...init };
	return target.dispatchEvent(
		type.startsWith('pointer') ? new PointerEvent(type, options) : new MouseEvent(type, options),
	);
}

export function pressMouse(target: Element, pointerType: 'mouse' | 'pen' = 'mouse'): void {
	fire(target, 'pointerdown', { pointerType, button: 0 });
	fire(target, 'mousedown', { button: 0 });
}

export function clickMouse(target: Element): void {
	pressMouse(target);
	fire(target, 'pointerup', { pointerType: 'mouse' });
	fire(target, 'mouseup');
	fire(target, 'click', { detail: 1 });
}

function touchAt(target: Element, clientX: number): Touch {
	return new Touch({ identifier: 1, target, clientX, clientY: 0 });
}

function touch(target: Element, type: string, point: Touch, active: boolean): boolean {
	return target.dispatchEvent(
		new TouchEvent(type, {
			bubbles: true,
			cancelable: true,
			composed: true,
			touches: active ? [point] : [],
			changedTouches: [point],
		}),
	);
}

export function startTouch(target: Element): void {
	touch(target, 'touchstart', touchAt(target, 0), true);
}

export function moveTouch(target: Element, distance: number): boolean {
	return touch(target, 'touchmove', touchAt(target, distance), true);
}

export function cancelTouch(target: Element, distance: number): void {
	fire(target, 'pointercancel', { pointerType: 'touch' });
	touch(target, 'touchcancel', touchAt(target, distance), false);
}

export function touchBeforeClick(target: Element): void {
	fire(target, 'pointerdown', { pointerType: 'touch', button: 0 });
	startTouch(target);
	fire(target, 'pointerup', { pointerType: 'touch' });
	touch(target, 'touchend', touchAt(target, 0), false);
	fire(target, 'mousedown');
	fire(target, 'mouseup');
}

export function clickOfTouch(target: Element): void {
	target.dispatchEvent(
		new PointerEvent('click', { bubbles: true, cancelable: true, composed: true, pointerType: 'touch', detail: 1 }),
	);
}
