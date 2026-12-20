import type { ComponentFixture } from '@angular/core/testing';

export function find(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

export function get(id: string): HTMLElement {
	const element = find(id);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

export function input(id = 'input'): HTMLInputElement {
	const element = get(id);
	if (!(element instanceof HTMLInputElement)) throw new Error(`data-testid="${id}" is not an input`);
	return element;
}

export function visibleOptions(): readonly HTMLElement[] {
	return Array.from(document.querySelectorAll<HTMLElement>('[role="option"]')).filter((option) => !option.hidden);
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

export async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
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

export function shownOnPage(element: HTMLElement | null): boolean {
	return element !== null && element.checkVisibility();
}
