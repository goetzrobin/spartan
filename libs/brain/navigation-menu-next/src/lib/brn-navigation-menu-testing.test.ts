import type { ComponentFixture } from '@angular/core/testing';

export function find(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

export function get(id: string): HTMLElement {
	const element = find(id);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

export async function settle(fixture: ComponentFixture<unknown>, ms = 0): Promise<void> {
	if (ms > 0) await new Promise<void>((resolve) => setTimeout(resolve, ms));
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

export function focused(): string | null {
	return document.activeElement?.getAttribute('data-testid') ?? null;
}

export function visible(id: string): boolean {
	return get(id).checkVisibility();
}
