import type { ComponentFixture } from '@angular/core/testing';

export async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
	}
}

export function all<T extends Element = HTMLElement>(selector: string, root: ParentNode = document): T[] {
	return Array.from(root.querySelectorAll<T>(selector));
}

export function one<T extends Element = HTMLElement>(selector: string, root: ParentNode = document): T {
	const element = root.querySelector<T>(selector);
	if (element === null) throw new Error(`no element matches ${selector}`);
	return element;
}

export function inputs(root: ParentNode = document): HTMLInputElement[] {
	return all<HTMLInputElement>('input[type="range"]', root);
}

export function thumbInput(index = 0, root: ParentNode = document): HTMLInputElement {
	const input = inputs(root)[index];
	if (input === undefined) throw new Error(`no thumb input ${index}`);
	return input;
}

export function control(root: ParentNode = document): HTMLElement {
	return one('[data-brn-slider-control]', root);
}

export function thumbs(root: ParentNode = document): HTMLElement[] {
	return all('[data-brn-slider-thumb]', root);
}

export interface PointerInit {
	readonly pointerId?: number;
	readonly pointerType?: string;
	readonly button?: number;
	readonly buttons?: number;
}

export type Axis = 'x' | 'y';

export function pointAt(element: Element, fraction: number, axis: Axis = 'x', rtl = false): { x: number; y: number } {
	const rect = element.getBoundingClientRect();
	if (axis === 'y') return { x: rect.left + rect.width / 2, y: rect.bottom - fraction * rect.height };
	const x = rtl ? rect.right - fraction * rect.width : rect.left + fraction * rect.width;
	return { x, y: rect.top + rect.height / 2 };
}

export function pointer(
	type: string,
	target: EventTarget,
	at: { x: number; y: number },
	init: PointerInit = {},
): PointerEvent {
	const pressing = type === 'pointerdown' || type === 'pointermove';
	const event = new PointerEvent(type, {
		bubbles: true,
		cancelable: true,
		composed: true,
		clientX: at.x,
		clientY: at.y,
		button: init.button ?? (type === 'pointermove' ? -1 : 0),
		buttons: init.buttons ?? (pressing ? 1 : 0),
		pointerId: init.pointerId ?? 1,
		pointerType: init.pointerType ?? 'mouse',
		isPrimary: true,
	});
	target.dispatchEvent(event);
	return event;
}

export function press(
	element: Element,
	fraction: number,
	init: PointerInit = {},
	axis: Axis = 'x',
	rtl = false,
): PointerEvent {
	return pointer('pointerdown', element, pointAt(control(), fraction, axis, rtl), init);
}

export function move(fraction: number, init: PointerInit = {}, axis: Axis = 'x', rtl = false): PointerEvent {
	return pointer('pointermove', control(), pointAt(control(), fraction, axis, rtl), init);
}

export function release(fraction: number, init: PointerInit = {}, axis: Axis = 'x', rtl = false): PointerEvent {
	return pointer('pointerup', control(), pointAt(control(), fraction, axis, rtl), init);
}

export function cancel(fraction: number, init: PointerInit = {}): PointerEvent {
	return pointer('pointercancel', control(), pointAt(control(), fraction), init);
}

export function key(target: Element, name: string, shiftKey = false): KeyboardEvent {
	const event = new KeyboardEvent('keydown', { key: name, shiftKey, bubbles: true, cancelable: true, composed: true });
	target.dispatchEvent(event);
	return event;
}

export function valueNow(index = 0, root: ParentNode = document): number {
	return Number(thumbInput(index, root).getAttribute('aria-valuenow'));
}


export function x(offset: number, root: ParentNode = document): { x: number; y: number } {
	const rect = control(root).getBoundingClientRect();
	return { x: rect.left + offset, y: rect.top + rect.height / 2 };
}

export function y(offset: number, root: ParentNode = document): { x: number; y: number } {
	const rect = control(root).getBoundingClientRect();
	return { x: rect.left + rect.width / 2, y: rect.bottom - offset };
}

export function byTestId<T extends Element = HTMLElement>(id: string, root: ParentNode = document): T {
	return one<T>(`[data-testid="${id}"]`, root);
}
