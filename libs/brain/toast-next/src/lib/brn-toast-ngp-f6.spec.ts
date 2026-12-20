import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToastHost, type ToastTest, useToastClock } from './brn-toast-testing.test';

const FRAME = 20;

function byTestId(test: ToastTest, id: string): HTMLElement {
	const found = test.byTestId(id);
	if (found === null) throw new Error(`no element with the test id ${id}`);
	return found;
}

function pressKey(key: string): KeyboardEvent {
	const target = document.activeElement ?? document.body;
	const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
	target.dispatchEvent(event);
	return event;
}

async function showToast(): Promise<{ readonly test: ToastTest; readonly id: string }> {
	const test = await renderToastHost();
	const id = test.provider.add({ title: 'toast', timeout: 0 });
	await test.settle();
	return { test, id };
}

async function close(test: ToastTest, id: string): Promise<void> {
	test.provider.close(id);
	await test.tick(FRAME);
}

function blurActive(): void {
	const active = document.activeElement;
	if (active instanceof HTMLElement) active.blur();
}

describe('BrnToast F6 round trips, after the ng-primitives toast tests', () => {
	beforeEach(() => {
		useToastClock();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('moves focus to the toasts on F6 and back on F6 again [ngtoast-10]', async () => {
		const { test } = await showToast();
		const outside = byTestId(test, 'outside');
		outside.focus();

		const event = pressKey('F6');

		expect(event.defaultPrevented).toBe(true);
		expect(document.activeElement).toBe(byTestId(test, 'viewport'));

		pressKey('F6');

		expect(document.activeElement).toBe(outside);
	});

	it('does nothing on F6 once every toast is dismissed [ngtoast-11]', async () => {
		const { test, id } = await showToast();
		await close(test, id);
		const outside = byTestId(test, 'outside');
		outside.focus();

		const event = pressKey('F6');

		expect(event.defaultPrevented).toBe(false);
		expect(document.activeElement).toBe(outside);
	});

	it('lets F6 through when the toasts were reached with Tab [ngtoast-12]', async () => {
		const { test } = await showToast();
		const action = byTestId(test, 'action');
		action.focus();

		const event = pressKey('F6');

		expect(event.defaultPrevented).toBe(false);
		expect(document.activeElement).toBe(action);
	});

	describe('when nothing had focus before F6', () => {
		async function f6FromNothing(): Promise<{ readonly test: ToastTest; readonly id: string }> {
			const shown = await showToast();
			blurActive();
			pressKey('F6');
			expect(document.activeElement).toBe(byTestId(shown.test, 'viewport'));
			return shown;
		}

		it('leaves the toasts on F6 again [ngtoast-14]', async () => {
			await f6FromNothing();

			pressKey('F6');

			expect(document.activeElement).toBe(document.body);
		});

		it('leaves the toasts when the last toast leaves the focused region [ngtoast-16]', async () => {
			const { test, id } = await f6FromNothing();

			await close(test, id);

			expect(document.activeElement).toBe(document.body);
		});
	});

	it('forgets where a clicked toast was entered from once focus leaves the toasts [ngtoast-17]', async () => {
		const test = await renderToastHost();
		byTestId(test, 'outside').focus();
		const id = test.provider.add({ title: 'toast', timeout: 0 });
		await test.settle();
		const action = byTestId(test, 'action');
		action.focus();
		byTestId(test, 'outside').focus();
		blurActive();
		action.focus();

		await close(test, id);

		expect(document.activeElement).toBe(document.body);
	});

	it('forgets the saved element when focus moves to the page while the window is in the background [ngtoast-18]', async () => {
		const { test } = await showToast();
		byTestId(test, 'outside').focus();
		pressKey('F6');
		expect(document.activeElement).toBe(byTestId(test, 'viewport'));

		const hasFocus = vi.spyOn(document, 'hasFocus').mockReturnValue(false);
		byTestId(test, 'outside').focus();
		hasFocus.mockRestore();
		blurActive();
		pressKey('F6');
		expect(document.activeElement).toBe(byTestId(test, 'viewport'));

		pressKey('F6');

		expect(document.activeElement).toBe(document.body);
	});

	describe('when the focused toast is dismissed', () => {
		async function dismissFocusedToast(): Promise<ToastTest> {
			const { test, id } = await showToast();
			byTestId(test, 'outside').focus();
			pressKey('F6');
			byTestId(test, 'action').focus();

			await close(test, id);
			return test;
		}

		async function expectSavedElementForgotten(test: ToastTest): Promise<void> {
			test.provider.add({ title: 'next', timeout: 0 });
			await test.settle();
			const action = byTestId(test, 'action');
			action.focus();

			const event = pressKey('F6');

			expect(event.defaultPrevented).toBe(false);
			expect(document.activeElement).toBe(action);
		}

		it('returns focus to where F6 came from [ngtoast-20]', async () => {
			const test = await dismissFocusedToast();

			expect(document.activeElement).toBe(byTestId(test, 'outside'));
			await expectSavedElementForgotten(test);
		});

		it('returns focus even where removing an element fires no focusout [ngtoast-21]', async () => {
			const swallow = (event: Event) => {
				event.stopPropagation();
			};
			window.addEventListener('focusout', swallow, { capture: true });
			try {
				const test = await dismissFocusedToast();

				expect(document.activeElement).toBe(byTestId(test, 'outside'));
				await expectSavedElementForgotten(test);
			} finally {
				window.removeEventListener('focusout', swallow, { capture: true });
			}
		});
	});
});
