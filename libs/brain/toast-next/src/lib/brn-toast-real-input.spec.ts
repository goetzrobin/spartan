import type { BrnActivationDirection } from '@spartan-ng/brain/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cdp, userEvent } from 'vitest/browser';
import { renderToastHost, type ToastTest, useToastClock } from './brn-toast-testing.test';

function element(test: ToastTest, id: string): HTMLElement {
	const found = test.byTestId(id);
	if (found === null) throw new Error(`no element with the test id ${id}`);
	return found;
}

const FRAME = 20;

async function touch(type: 'touchStart' | 'touchMove' | 'touchEnd', points: readonly { x: number; y: number }[]) {
	const frame = window.frameElement?.getBoundingClientRect() ?? { left: 0, top: 0 };
	const scale = frame instanceof DOMRect && window.innerWidth > 0 ? frame.width / window.innerWidth : 1;
	await cdp().send('Input.dispatchTouchEvent', {
		type,
		touchPoints: points.map((point) => ({ x: frame.left + point.x * scale, y: frame.top + point.y * scale, id: 1 })),
	});
}

describe('BrnToast viewport with real browser input', () => {
	beforeEach(() => {
		useToastClock();
	});

	afterEach(async () => {
		vi.useRealTimers();
		await userEvent.hover(document.body, { position: { x: 1, y: 1 }, force: true });
	});

	it('keeps timers paused when a hovered toast is clicked while nothing had focus [toast-233]', async () => {
		const test = await renderToastHost((host) => {
			host.timeout.set(300);
		});
		test.provider.add({ id: 'toast', title: 'title' });
		await test.settle();
		expect(document.activeElement).toBe(document.body);

		await userEvent.click(element(test, 'title'));
		await test.settle();
		expect(element(test, 'root')).toHaveFocus();

		await test.tick(600);
		expect(test.byTestId('root')).not.toBe(null);
		expect(element(test, 'root')).not.toHaveAttribute('data-ending-style');
	});

	it.each([
		['left', -60, 0],
		['right', 60, 0],
		['up', 0, -60],
		['down', 0, 60],
	] as const)('dismisses with a real %s pointer swipe [toast-60]', async (direction, deltaX, deltaY) => {
		const test = await renderToastHost((host) => {
			host.swipeDirection.set(direction satisfies BrnActivationDirection);
		});
		test.provider.add({ title: 'Swipe me', timeout: 0 });
		await test.tick(FRAME);
		const rect = element(test, 'root').getBoundingClientRect();
		const start = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };

		await touch('touchStart', [start]);
		await touch('touchMove', [{ x: start.x + Math.sign(deltaX), y: start.y + Math.sign(deltaY) }]);
		await touch('touchMove', [{ x: start.x + deltaX, y: start.y + deltaY }]);
		await touch('touchEnd', []);
		await test.settle();
		await test.tick(FRAME);

		expect(test.byTestId('root')).toBe(null);
	});
});
