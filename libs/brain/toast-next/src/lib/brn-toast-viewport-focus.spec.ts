import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { renderToastHost, type ToastTest, useToastClock } from './brn-toast-testing.test';

function byTestId(test: ToastTest, id: string): HTMLElement {
	const element = test.byTestId(id);
	if (element === null) throw new Error(`no ${id}`);
	return element;
}

async function press(test: ToastTest, keys: string): Promise<void> {
	await userEvent.keyboard(keys);
	await test.settle();
}

async function withToasts(count = 1): Promise<{ readonly test: ToastTest; readonly origin: HTMLElement }> {
	const test = await renderToastHost();
	const origin = byTestId(test, 'outside');
	origin.focus();
	for (let index = 0; index < count; index++) test.provider.add({ title: `title ${index}` });
	await test.settle();
	return { test, origin };
}

function keydown(target: HTMLElement, init: KeyboardEventInit): boolean {
	return target.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }));
}

describe('BrnToast viewport focus return', () => {
	beforeEach(() => {
		useToastClock();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('returns focus to previous element when pressing shift+Tab on first toast [toast-184]', async () => {
		const { test, origin } = await withToasts();
		await press(test, '{F6}');
		await press(test, '{Tab}');
		await press(test, '{Shift>}{Tab}{/Shift}');
		expect(origin).toHaveFocus();
	});

	it('returns focus to previous element when pressing shift+Tab on last toast [toast-185]', async () => {
		const { test, origin } = await withToasts(2);
		await press(test, '{F6}');
		for (let index = 0; index < 7; index++) await press(test, '{Tab}');
		expect(origin).toHaveFocus();
	});

	it('returns focus to previous element when F6 is pressed from inside the viewport [toast-186]', async () => {
		const { test, origin } = await withToasts();
		await press(test, '{F6}');
		await press(test, '{Tab}');
		expect(byTestId(test, 'root')).toHaveFocus();
		await press(test, '{F6}');
		expect(origin).toHaveFocus();
	});

	it('does not restore focus on an F6 press prevented by the consumer [toast-189]', async () => {
		const { test } = await withToasts();
		await press(test, '{F6}');
		const viewport = byTestId(test, 'viewport');
		expect(viewport).toHaveFocus();
		viewport.addEventListener('keydown', (event) => event.preventDefault(), { capture: true });
		await press(test, '{F6}');
		expect(viewport).toHaveFocus();
	});

	it('leaves F6 to the browser when the viewport was entered without F6 [toast-190]', async () => {
		const { test } = await withToasts();
		const root = byTestId(test, 'root');
		root.focus();
		await test.settle();
		expect(keydown(root, { key: 'F6' })).toBe(true);
		expect(root).toHaveFocus();
	});

	it('leaves F6 to the browser when the viewport was entered without F6 after an earlier F6 visit [toast-191]', async () => {
		const { test, origin } = await withToasts();
		await press(test, '{F6}');
		expect(byTestId(test, 'viewport')).toHaveFocus();
		await press(test, '{Shift>}{Tab}{/Shift}');
		expect(origin).toHaveFocus();
		const root = byTestId(test, 'root');
		root.focus();
		await test.settle();
		expect(keydown(root, { key: 'F6' })).toBe(true);
		expect(root).toHaveFocus();
	});

	it('leaves F6 to the browser when the element focused before F6 was removed [toast-192]', async () => {
		const test = await renderToastHost();
		test.provider.add({ title: 'title' });
		await test.settle();
		const origin = document.createElement('button');
		document.body.appendChild(origin);
		try {
			origin.focus();
			await press(test, '{F6}');
			const viewport = byTestId(test, 'viewport');
			expect(viewport).toHaveFocus();
			origin.remove();
			expect(keydown(viewport, { key: 'F6' })).toBe(true);
			expect(viewport).toHaveFocus();
		} finally {
			origin.remove();
		}
	});

	it('ignores F6 while the viewport is empty [toast-193]', async () => {
		const test = await renderToastHost();
		const button = byTestId(test, 'outside');
		button.focus();
		expect(keydown(button, { key: 'F6' })).toBe(true);
		expect(button).toHaveFocus();
	});

	it('returns focus to the body on F6 when nothing had focus before entering [toast-195]', async () => {
		const test = await renderToastHost();
		test.provider.add({ title: 'title' });
		await test.settle();
		expect(document.activeElement).toBe(document.body);
		await press(test, '{F6}');
		await press(test, '{Tab}');
		expect(byTestId(test, 'root')).toHaveFocus();
		await press(test, '{F6}');
		expect(document.activeElement).toBe(document.body);
	});

	it('leaves shift+Tab to the browser on a viewport focused without F6 after an earlier F6 visit [toast-196]', async () => {
		const { test, origin } = await withToasts();
		await press(test, '{F6}');
		await press(test, '{Shift>}{Tab}{/Shift}');
		expect(origin).toHaveFocus();
		const viewport = byTestId(test, 'viewport');
		viewport.focus();
		await test.settle();
		expect(keydown(viewport, { key: 'Tab', shiftKey: true })).toBe(true);
	});
});
