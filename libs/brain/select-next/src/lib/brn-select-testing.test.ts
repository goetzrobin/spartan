import type { ComponentFixture } from '@angular/core/testing';

export function find(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

export function get(id: string): HTMLElement {
	const element = find(id);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

export function accessible(role: string): HTMLElement | null {
	const found = Array.from(document.querySelectorAll<HTMLElement>(`[role="${role}"]`));
	return found.find((element) => element.checkVisibility()) ?? null;
}

export const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const UNTIL_TIMEOUT_MS = 3000;
const UNTIL_INTERVAL_MS = 10;

export async function until(fixture: ComponentFixture<unknown>, check: () => void): Promise<void> {
	const deadline = Date.now() + UNTIL_TIMEOUT_MS;
	for (;;) {
		fixture.detectChanges();
		await fixture.whenStable();
		try {
			check();
			return;
		} catch (error) {
			if (Date.now() >= deadline) throw error;
		}
		await wait(UNTIL_INTERVAL_MS);
	}
}

export async function settle(fixture: ComponentFixture<unknown>, ms = 0): Promise<void> {
	if (ms > 0) await wait(ms);
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => {
			requestAnimationFrame(() => {
				resolve();
			});
		});
	}
}

export function centre(element: Element): { x: number; y: number } {
	const box = element.getBoundingClientRect();
	return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
}

export function pointer(
	type: string,
	target: Element,
	at = centre(target),
	relatedTarget: Element | null = null,
): void {
	target.dispatchEvent(
		new PointerEvent(type, {
			pointerType: 'mouse',
			clientX: at.x,
			clientY: at.y,
			relatedTarget,
			movementX: type === 'pointermove' ? 1 : 0,
			movementY: type === 'pointermove' ? 1 : 0,
			bubbles: type === 'pointermove' || type === 'pointerdown',
		}),
	);
}

export function hover(target: Element, from: Element | null = null): void {
	if (from !== null) pointer('pointerleave', from, centre(target), target);
	pointer('pointerenter', target, centre(target), from);
	pointer('pointermove', target);
}

export function focused(): string | null {
	return document.activeElement?.getAttribute('data-testid') ?? null;
}
