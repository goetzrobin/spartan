import { ChangeDetectionStrategy, Component, input, inputBinding } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnPopoverImports } from '../index';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<input data-testid="outside-before" />
		<div brnPopover [modal]="modal()">
			<button brnPopoverTrigger>Open</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="popup">
				<input data-testid="inside-1" />
				<input data-testid="inside-2" />
				<button brnPopoverClose>Close</button>
			</div>
		</div>
		<input data-testid="outside-target" />
		<div aria-live="polite" data-testid="live-region"></div>
	`,
})
class FocusHost {
	public readonly modal = input.required<boolean>();
}

function find(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

function get(id: string): HTMLElement {
	const element = find(id);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

function trigger(): HTMLElement {
	const button = Array.from(document.querySelectorAll<HTMLElement>('button')).find(
		(element) => element.textContent?.trim() === 'Open',
	);
	if (button === undefined) throw new Error('no Open button');
	return button;
}

function close(): HTMLElement {
	const button = get('popup').querySelector<HTMLElement>('button');
	if (button === null) throw new Error('no Close button');
	return button;
}

function hiddenFromAssistiveTechnology(element: Element): boolean {
	for (let node: Element | null = element; node !== null; node = node.parentElement) {
		if (node.getAttribute('aria-hidden') === 'true' || node.hasAttribute('inert')) return true;
	}
	return false;
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

async function until(fixture: ComponentFixture<unknown>, done: () => boolean): Promise<void> {
	for (let attempt = 0; attempt < 40 && !done(); attempt++) {
		await new Promise((resolve) => setTimeout(resolve, 25));
		await settle(fixture);
	}
	expect(done()).toBe(true);
}

describe.each(brnChangeDetectionModes)('BrnPopover popup focus conformance (%s)', (_mode, providers) => {
	describe.each([false, true])('modal: %s', (modal) => {
		let fixture: ComponentFixture<FocusHost>;

		beforeEach(async () => {
			TestBed.configureTestingModule({ providers });
			fixture = TestBed.createComponent(FocusHost, { bindings: [inputBinding('modal', () => modal)] });
			await settle(fixture);
		});

		afterEach(() => {
			fixture.destroy();
		});

		async function open(): Promise<void> {
			await userEvent.click(trigger());
			await until(fixture, () => find('popup') !== null);
		}

		describe('prop: initialFocus', () => {
			it('focuses the first focusable element by default [focus-conformance-2]', async () => {
				await open();

				await until(fixture, () => document.activeElement === get('inside-1'));
			});
		});

		describe('prop: finalFocus', () => {
			it('focuses the trigger by default [focus-conformance-14]', async () => {
				await open();

				await userEvent.click(close());

				await until(fixture, () => document.activeElement === trigger());
			});
		});

		describe('Tab order', () => {
			if (modal) {
				it('wraps focus within the popup on Tab and Shift+Tab [focus-conformance-25]', async () => {
					await open();

					close().focus();
					await userEvent.keyboard('{Tab}');
					expect(document.activeElement).toBe(get('inside-1'));

					await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
					expect(document.activeElement).toBe(close());
				});

				it('hides the content outside the popup from assistive technology while open [focus-conformance-26]', async () => {
					const outside = get('outside-target');
					expect(hiddenFromAssistiveTechnology(outside)).toBe(false);

					await open();
					expect(hiddenFromAssistiveTechnology(outside)).toBe(true);

					await userEvent.keyboard('{Escape}');
					await until(fixture, () => find('popup') === null);
					expect(hiddenFromAssistiveTechnology(outside)).toBe(false);
				});

				it('keeps live regions outside the popup exposed to assistive technology while open [focus-conformance-27]', async () => {
					await open();

					expect(hiddenFromAssistiveTechnology(get('outside-target'))).toBe(true);
					expect(hiddenFromAssistiveTechnology(get('live-region'))).toBe(false);
				});
			} else {
				it('keeps the content outside the popup exposed to assistive technology while open [focus-conformance-28]', async () => {
					await open();

					expect(hiddenFromAssistiveTechnology(get('outside-target'))).toBe(false);
				});

				it('keeps the popup content exposed to assistive technology while open [focus-conformance-29]', async () => {
					await open();

					expect(hiddenFromAssistiveTechnology(get('popup'))).toBe(false);
					expect(hiddenFromAssistiveTechnology(get('inside-1'))).toBe(false);
					expect(hiddenFromAssistiveTechnology(close())).toBe(false);
				});

				it('moves focus from the trigger into the popup on Tab [focus-conformance-30]', async () => {
					await open();

					trigger().focus();
					await userEvent.keyboard('{Tab}');

					expect(document.activeElement).toBe(get('inside-1'));
				});

				it('moves focus from the start of the popup back to the trigger on Shift+Tab [focus-conformance-31]', async () => {
					await open();

					get('inside-1').focus();
					await userEvent.keyboard('{Shift>}{Tab}{/Shift}');

					expect(document.activeElement).toBe(trigger());
				});

				it('closes and moves focus from the end of the popup to the element after the trigger on Tab [focus-conformance-32]', async () => {
					await open();

					close().focus();
					expect(document.activeElement).toBe(close());
					await userEvent.keyboard('{Tab}');

					expect(document.activeElement).toBe(get('outside-target'));
					await until(fixture, () => find('popup') === null);
				});
			}
		});
	});
});
