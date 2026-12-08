import type { ComponentFixture } from '@angular/core/testing';

export async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
	}
}

export function all(selector: string): HTMLElement[] {
	return Array.from(document.querySelectorAll<HTMLElement>(selector));
}

export function one(selector: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(selector);
	if (element === null) throw new Error(`no element matches ${selector}`);
	return element;
}

export function sizes(): number[] {
	return all('[data-slot="resizable-panel"]').map((panel) => Number(panel.getAttribute('data-panel-size')));
}

export function handles(): HTMLElement[] {
	return all('[data-slot="resizable-handle"]');
}

export function handle(index = 0): HTMLElement {
	const element = handles()[index];
	if (element === undefined) throw new Error(`no handle ${index}`);
	return element;
}

export interface PointerInit {
	readonly x?: number;
	readonly y?: number;
	readonly button?: number;
	readonly pointerId?: number;
	readonly pointerType?: string;
}

export function pointer(type: string, target: Element, init: PointerInit = {}): PointerEvent {
	const event = new PointerEvent(type, {
		bubbles: true,
		cancelable: true,
		clientX: init.x ?? 0,
		clientY: init.y ?? 0,
		button: init.button ?? 0,
		pointerId: init.pointerId ?? 1,
		pointerType: init.pointerType ?? 'mouse',
	});
	target.dispatchEvent(event);
	return event;
}

export function drag(target: Element, from: number, to: number, axis: 'x' | 'y' = 'x'): void {
	const at = (value: number): PointerInit => (axis === 'x' ? { x: value } : { y: value });
	pointer('pointerdown', target, at(from));
	pointer('pointermove', target, at(to));
	pointer('pointerup', target, at(to));
}

export function press(target: Element, key: string, shiftKey = false): KeyboardEvent {
	const event = new KeyboardEvent('keydown', { key, shiftKey, bubbles: true, cancelable: true });
	target.dispatchEvent(event);
	return event;
}

export function expectClose(actual: readonly number[], expected: readonly number[], digits = 2): void {
	expect(actual).toHaveLength(expected.length);
	expected.forEach((size, index) => expect(actual[index]).toBeCloseTo(size, digits));
}
