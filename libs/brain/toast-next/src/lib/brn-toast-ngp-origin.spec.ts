import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { renderToastHost, type ToastTest, useToastClock } from './brn-toast-testing.test';

const FRAME = 20;

function byTestId(test: ToastTest, id: string, index = 0): HTMLElement {
	const found = test.allByTestId(id)[index];
	if (found === undefined) throw new Error(`no element with the test id ${id}`);
	return found;
}

function pressKey(key: string, init: KeyboardEventInit = {}): KeyboardEvent {
	const target = document.activeElement ?? document.body;
	const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
	target.dispatchEvent(event);
	return event;
}

function blurActive(): void {
	const active = document.activeElement;
	if (active instanceof HTMLElement) active.blur();
}

async function showToasts(count: number): Promise<{ readonly test: ToastTest; readonly ids: readonly string[] }> {
	const test = await renderToastHost();
	const ids: string[] = [];
	for (let index = 0; index < count; index++) {
		ids.push(test.provider.add({ title: `toast ${index}`, timeout: 0 }));
		await test.settle();
	}
	return { test, ids };
}

async function close(test: ToastTest, id: string | undefined): Promise<void> {
	if (id === undefined) throw new Error('no toast to close');
	test.provider.close(id);
	await test.tick(FRAME);
}

function pointer(element: Element, type: string, x: number, init: PointerEventInit = {}): void {
	element.dispatchEvent(
		new PointerEvent(type, { clientX: x, clientY: 0, button: 0, pointerId: 1, bubbles: true, ...init }),
	);
}

describe('BrnToast focus origins, after the ng-primitives toast keyboard tests', () => {
	beforeEach(() => {
		useToastClock();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('keeps the saved element until F6 returns to it, after focus left the toasts another way [ngtoast-13]', async () => {
		const { test } = await showToasts(1);
		const outside = byTestId(test, 'outside');
		outside.focus();
		pressKey('F6');
		expect(document.activeElement).toBe(byTestId(test, 'viewport'));

		blurActive();
		outside.focus();
		byTestId(test, 'action').focus();

		const event = pressKey('F6');

		expect(event.defaultPrevented).toBe(true);
		expect(document.activeElement).toBe(outside);
		byTestId(test, 'action').focus();
		expect(pressKey('F6').defaultPrevented).toBe(false);
	});

	it('keeps focus on the toasts on Escape when nothing had focus before F6 [ngtoast-15]', async () => {
		const { test } = await showToasts(1);
		blurActive();
		pressKey('F6');
		expect(document.activeElement).toBe(byTestId(test, 'viewport'));

		const event = pressKey('Escape');
		await test.settle();

		expect(event.defaultPrevented).toBe(false);
		expect(document.activeElement).toBe(byTestId(test, 'viewport'));
		expect(test.allByTestId('root')).toHaveLength(1);
	});

	it('keeps the saved element when the window loses focus [ngtoast-19]', async () => {
		const { test } = await showToasts(1);
		const outside = byTestId(test, 'outside');
		outside.focus();
		pressKey('F6');
		const viewport = byTestId(test, 'viewport');
		expect(document.activeElement).toBe(viewport);

		const hasFocus = vi.spyOn(document, 'hasFocus').mockReturnValue(false);
		viewport.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
		hasFocus.mockRestore();
		viewport.dispatchEvent(new FocusEvent('focusin', { bubbles: true, relatedTarget: null }));

		const event = pressKey('F6');

		expect(event.defaultPrevented).toBe(true);
		expect(document.activeElement).toBe(outside);
	});

	it('moves focus from a region that still shows toasts to the next toast [ngtoast-34]', async () => {
		const { test, ids } = await showToasts(2);
		byTestId(test, 'outside').focus();
		pressKey('F6');
		expect(document.activeElement).toBe(byTestId(test, 'viewport'));
		const newer = byTestId(test, 'root', 0);

		await close(test, ids[0]);

		expect(test.allByTestId('root')).toEqual([newer]);
		expect(document.activeElement).toBe(newer);
	});

	it('keeps F6 an F6 round trip after moving to the next toast [ngtoast-26]', async () => {
		const { test, ids } = await showToasts(2);
		byTestId(test, 'outside').focus();
		byTestId(test, 'action', 0).focus();
		await close(test, ids[1]);
		const older = byTestId(test, 'root', 0);
		expect(document.activeElement).toBe(older);

		expect(pressKey('F6').defaultPrevented).toBe(false);
		expect(document.activeElement).toBe(older);
	});

	it('moves keyboard focus to the next toast after a swipe [ngtoast-36]', async () => {
		const { test } = await showToasts(2);
		const outside = byTestId(test, 'outside');
		outside.focus();
		await userEvent.keyboard('{Tab}{Tab}{Tab}');
		const newer = byTestId(test, 'root', 0);
		const older = byTestId(test, 'root', 1);
		expect(newer.contains(document.activeElement)).toBe(true);

		pointer(newer, 'pointerdown', 0);
		pointer(newer, 'pointermove', 1);
		pointer(newer, 'pointermove', 200);
		pointer(newer, 'pointerup', 200);
		await test.tick(FRAME);

		expect(test.allByTestId('root')).toEqual([older]);
		expect(document.activeElement).toBe(older);
		expect(document.activeElement).not.toBe(outside);
	});

	it('returns focus to the page after a pointer close rather than to the next toast [ngtoast-37]', async () => {
		const { test, ids } = await showToasts(2);
		const outside = byTestId(test, 'outside');
		outside.focus();
		const newerAction = byTestId(test, 'action', 0);
		await userEvent.click(newerAction);
		await test.settle();
		expect(document.activeElement).toBe(newerAction);

		await close(test, ids[1]);

		expect(document.activeElement).toBe(outside);
	});

	it('leaves Escape to an input method that is composing [ngtoast-38]', async () => {
		const { test } = await showToasts(1);
		byTestId(test, 'outside').focus();
		pressKey('F6');

		const event = pressKey('Escape', { isComposing: true });

		expect(event.defaultPrevented).toBe(false);
		expect(document.activeElement).toBe(byTestId(test, 'viewport'));
	});

	it('lets focus fall to the page once no toast is left after toasts reached with Tab close [ngtoast-25]', async () => {
		const { test, ids } = await showToasts(2);
		const outside = byTestId(test, 'outside');
		outside.focus();
		await userEvent.keyboard('{Tab}{Tab}{Tab}');
		expect(byTestId(test, 'root', 0).contains(document.activeElement)).toBe(true);

		await close(test, ids[1]);
		expect(document.activeElement).toBe(byTestId(test, 'root', 0));
		await close(test, ids[0]);

		expect(test.allByTestId('root')).toHaveLength(0);
		expect(document.activeElement).toBe(document.body);
	});
});
