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

interface Anchor {
	readonly x: number;
	readonly y: number;
}

let anchor: { readonly target: Element; readonly at: Anchor } | null = null;

function centreOf(target: Element): Anchor {
	const rect = target.getBoundingClientRect();
	return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

function anchorFor(type: string, target: Element, init: PointerInit): Anchor {
	const centre = centreOf(target);
	if (type === 'pointerdown' || anchor === null || anchor.target !== target) {
		anchor = { target, at: { x: centre.x - (init.x ?? 0), y: centre.y - (init.y ?? 0) } };
	}
	return anchor.at;
}

export function pointer(type: string, target: Element, init: PointerInit = {}): PointerEvent {
	const origin = anchorFor(type, target, init);
	const centre = centreOf(target);
	const event = new PointerEvent(type, {
		bubbles: true,
		cancelable: true,
		clientX: init.x === undefined ? centre.x : origin.x + init.x,
		clientY: init.y === undefined ? centre.y : origin.y + init.y,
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
