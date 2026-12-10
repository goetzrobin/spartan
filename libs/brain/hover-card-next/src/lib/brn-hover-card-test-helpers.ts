import type { ComponentFixture } from '@angular/core/testing';

export function find(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

export function get(id: string): HTMLElement {
	const element = find(id);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

export const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export async function settle(fixture: ComponentFixture<unknown>, ms = 0): Promise<void> {
	if (ms > 0) await wait(ms);
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) =>
			requestAnimationFrame(() => {
				resolve();
			}),
		);
	}
}

export function pointer(
	type: string,
	target: Element,
	relatedTarget: Element | null = null,
	pointerType = 'mouse',
	at: Pick<PointerEventInit, 'clientX' | 'clientY'> = {},
): void {
	target.dispatchEvent(new PointerEvent(type, { pointerType, relatedTarget, ...at }));
}

export function moveOver(target: Element | Document): void {
	const rect = target instanceof Element ? target.getBoundingClientRect() : { left: 3000, top: 3000 };
	target.dispatchEvent(
		new PointerEvent('pointermove', {
			pointerType: 'mouse',
			bubbles: true,
			clientX: rect.left + 1,
			clientY: rect.top + 1,
		}),
	);
}

export function isOpen(id: string): boolean {
	return find(id)?.hasAttribute('data-open') === true;
}
