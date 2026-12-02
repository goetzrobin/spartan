import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { DocsDialog } from './docs-dialog';

describe('DocsDialog', () => {
	beforeEach(() => {
		// jsdom does not implement the scrolling used by command items.
		Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
			configurable: true,
			value: vi.fn(),
		});
	});

	afterEach(() => {
		Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView');
	});

	it('opens the search dialog from the mobile search button', async () => {
		TestBed.configureTestingModule({ imports: [DocsDialog], providers: [provideRouter([])] });
		const fixture = TestBed.createComponent(DocsDialog);
		await fixture.whenStable();

		const host: HTMLElement = fixture.nativeElement;
		const trigger = host.querySelector<HTMLButtonElement>('button[aria-label="Search documentation"]');
		expect(trigger).not.toBeNull();
		expect(document.querySelector('[role="dialog"]')).toBeNull();
		trigger?.click();
		await fixture.whenStable();

		const dialog = document.querySelector('[role="dialog"]');
		expect(dialog?.querySelector('h2')?.textContent).toBe('Search documentation');
	});
});
