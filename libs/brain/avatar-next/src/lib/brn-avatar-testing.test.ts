import type { ComponentFixture } from '@angular/core/testing';

export const IMAGE =
	'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
export const OTHER_IMAGE = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';
export const BROKEN_IMAGE = 'data:image/png;base64,invalid';
export const NEVER_FETCHED = '/avatar-that-is-never-fetched.png';
export const FAR_AWAY = 'position: absolute; top: 500000px; left: 0';

export async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
	}
	fixture.detectChanges();
}

export async function mutationsDelivered(fixture: ComponentFixture<unknown>): Promise<void> {
	fixture.detectChanges();
	await new Promise<void>((resolve) => setTimeout(resolve));
	fixture.detectChanges();
}

export function within<T extends HTMLElement = HTMLElement>(fixture: ComponentFixture<unknown>, selector: string): T {
	const element = (fixture.nativeElement as HTMLElement).querySelector<T>(selector);
	if (element === null) throw new Error(`no element matches ${selector}`);
	return element;
}

export function hidden(element: Element): boolean {
	return getComputedStyle(element).visibility === 'hidden';
}

export function statusOf(avatar: Element): string | null {
	return avatar.getAttribute('data-status');
}

export function fire(element: Element, type: 'load' | 'error'): void {
	element.dispatchEvent(new Event(type));
}

export function reportsCompleteImages(naturalWidth: number): void {
	vi.spyOn(HTMLImageElement.prototype, 'complete', 'get').mockReturnValue(true);
	vi.spyOn(HTMLImageElement.prototype, 'naturalWidth', 'get').mockReturnValue(naturalWidth);
}
