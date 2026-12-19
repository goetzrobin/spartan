import type { BrnActivationDirection } from '@spartan-ng/brain/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToastHost, type ToastTest, useToastClock } from './brn-toast-testing.test';

const FRAME = 20;

function pointer(element: Element, type: string, x: number, y: number, button = 0): void {
	element.dispatchEvent(
		new PointerEvent(type, { clientX: x, clientY: y, button, pointerId: 1, bubbles: true, cancelable: true }),
	);
}

function touch(element: Element, type: string, y: number): void {
	element.dispatchEvent(
		new PointerEvent(type, { clientX: 100, clientY: y, button: 0, pointerId: 1, pointerType: 'touch', bubbles: true }),
	);
}

function simulateSwipe(element: HTMLElement, startX: number, startY: number, endX: number, endY: number): void {
	pointer(element, 'pointerdown', startX, startY);
	pointer(element, 'pointermove', startX + Math.sign(endX - startX), startY + Math.sign(endY - startY));
	pointer(element, 'pointermove', endX, endY);
	pointer(element, 'pointerup', endX, endY);
}

async function withSwipe(directions: BrnActivationDirection | readonly BrnActivationDirection[]): Promise<ToastTest> {
	const test = await renderToastHost((host) => {
		host.swipeDirection.set(directions);
	});
	test.provider.add({ title: 'Swipe me', timeout: 0 });
	await test.settle();
	return test;
}

function root(test: ToastTest): HTMLElement {
	const element = test.byTestId('root');
	if (element === null) throw new Error('no toast root');
	return element;
}

describe('BrnToast swipe', () => {
	beforeEach(() => {
		useToastClock();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('does not start a swipe from a non-primary pointer button [toast-72]', async () => {
		const test = await withSwipe('right');
		const toastElement = root(test);
		pointer(toastElement, 'pointerdown', 100, 100, 2);
		await test.settle();
		expect(toastElement).not.toHaveAttribute('data-swiping');
		pointer(toastElement, 'pointermove', 200, 100);
		pointer(toastElement, 'pointerup', 200, 100);
		await test.tick(FRAME);
		expect(test.byTestId('root')).not.toBe(null);
	});

	it('applies [data-swiping] attribute when swiping [toast-73]', async () => {
		const test = await withSwipe('down');
		const toastElement = root(test);
		pointer(toastElement, 'pointerdown', 100, 100);
		await test.settle();
		expect(toastElement.getAttribute('data-swiping')).toBe('');
	});

	it('dismisses toast when swiped down with downward swipe direction [toast-74]', async () => {
		const test = await withSwipe('down');
		simulateSwipe(root(test), 100, 100, 100, 150);
		await test.tick(FRAME);
		expect(test.byTestId('root')).toBe(null);
	});

	it('dismisses toast when swiped left with leftward swipe direction [toast-75]', async () => {
		const test = await withSwipe('left');
		simulateSwipe(root(test), 100, 100, 50, 100);
		await test.tick(FRAME);
		expect(test.byTestId('root')).toBe(null);
	});

	it('dismisses toast when swiped right with rightward swipe direction [toast-76]', async () => {
		const test = await withSwipe('right');
		simulateSwipe(root(test), 100, 100, 150, 100);
		await test.tick(FRAME);
		expect(test.byTestId('root')).toBe(null);
	});

	it('allows swiping in multiple directions when specified [toast-77]', async () => {
		const test = await withSwipe(['up', 'right']);
		simulateSwipe(root(test), 100, 100, 100, 50);
		await test.tick(FRAME);
		expect(test.byTestId('root')).toBe(null);
		test.provider.add({ title: 'Swipe me again', timeout: 0 });
		await test.settle();
		simulateSwipe(root(test), 100, 100, 150, 100);
		await test.tick(FRAME);
		expect(test.byTestId('root')).toBe(null);
	});

	it('does not dismiss when swiped in non-specified direction [toast-78]', async () => {
		const test = await withSwipe('up');
		simulateSwipe(root(test), 100, 100, 150, 100);
		await test.tick(FRAME);
		expect(test.byTestId('root')).not.toBe(null);
		simulateSwipe(root(test), 100, 100, 100, 150);
		await test.tick(FRAME);
		expect(test.byTestId('root')).not.toBe(null);
	});

	it('does not dismiss when swipe distance is below threshold [toast-79]', async () => {
		const test = await withSwipe('up');
		simulateSwipe(root(test), 100, 100, 100, 95);
		await test.tick(FRAME);
		expect(test.byTestId('root')).not.toBe(null);
	});

	it('does not start swiping from elements with the data-base-ui-swipe-ignore attribute [toast-81]', async () => {
		const test = await withSwipe('right');
		const ignoreTarget = test.byTestId('title');
		ignoreTarget?.setAttribute('data-base-ui-swipe-ignore', '');
		if (ignoreTarget === null) throw new Error('no title');
		pointer(ignoreTarget, 'pointerdown', 100, 100);
		await test.settle();
		expect(root(test)).not.toHaveAttribute('data-swiping');
	});

	it('does not start swiping from elements with the legacy data-swipe-ignore attribute [toast-82]', async () => {
		const test = await withSwipe('right');
		const ignoreTarget = test.byTestId('title');
		ignoreTarget?.setAttribute('data-swipe-ignore', '');
		if (ignoreTarget === null) throw new Error('no title');
		pointer(ignoreTarget, 'pointerdown', 100, 100);
		await test.settle();
		expect(root(test)).not.toHaveAttribute('data-swiping');
	});

	it('clears swipe state when re-adding a swipe-dismissed toast [toast-55]', async () => {
		const test = await renderToastHost((host) => {
			host.swipeDirection.set('right');
		});
		test.provider.add({ id: 'save', title: 'Saved', timeout: 0 });
		await test.settle();
		const toastRoot = root(test);
		simulateSwipe(toastRoot, 100, 100, 160, 100);
		await test.settle();
		expect(toastRoot).toHaveAttribute('data-ending-style');
		expect(toastRoot).toHaveAttribute('data-swipe-direction', 'right');
		test.provider.add({ id: 'save', title: 'Saved', timeout: 0 });
		await test.settle();
		expect(test.byTestId('root')).toBe(toastRoot);
		await test.tick(FRAME);
		expect(toastRoot).not.toHaveAttribute('data-starting-style');
		expect(toastRoot).not.toHaveAttribute('data-swipe-direction');
		expect(toastRoot.style.getPropertyValue('--toast-swipe-movement-x')).toBe('0px');
		expect(toastRoot.style.getPropertyValue('--toast-swipe-movement-y')).toBe('0px');
	});

	it('prevents native touchmove only during an active touch swipe [toast-80]', async () => {
		const toastRoot = root(await withSwipe('up'));
		const touchmove = () => {
			const event = new Event('touchmove', { bubbles: true, cancelable: true });
			toastRoot.dispatchEvent(event);
			return event.defaultPrevented;
		};
		expect(touchmove()).toBe(false);
		touch(toastRoot, 'pointerdown', 100);
		expect(touchmove()).toBe(true);
		touch(toastRoot, 'pointercancel', 100);
		expect(touchmove()).toBe(false);
	});

	describe('touch', () => {
		async function touchStarted(): Promise<{ test: ToastTest; viewport: HTMLElement; toastRoot: HTMLElement }> {
			const test = await renderToastHost();
			test.provider.add({ title: 'title', timeout: 0 });
			await test.settle();
			const toastRoot = root(test);
			const viewport = test.byTestId('viewport');
			if (viewport === null) throw new Error('no viewport');
			touch(toastRoot, 'pointerdown', 100);
			touch(toastRoot, 'pointermove', 120);
			await test.settle();
			return { test, viewport, toastRoot };
		}

		it('keeps expanded during an active touch swipe even if mouseleave fires [toast-201]', async () => {
			const { test, viewport, toastRoot } = await touchStarted();
			expect(viewport).toHaveAttribute('data-expanded');
			viewport.dispatchEvent(new MouseEvent('mouseleave'));
			await test.settle();
			expect(viewport).toHaveAttribute('data-expanded');
			touch(toastRoot, 'pointerup', 120);
			await test.settle();
			expect(viewport).not.toHaveAttribute('data-expanded');
		});

		it('keeps expanded when a touch swipe is canceled without leaving the viewport [toast-202]', async () => {
			const { test, viewport, toastRoot } = await touchStarted();
			expect(toastRoot).toHaveAttribute('data-swiping');
			expect(viewport).toHaveAttribute('data-expanded');
			touch(toastRoot, 'pointercancel', 120);
			await test.settle();
			expect(toastRoot).not.toHaveAttribute('data-swiping');
			expect(viewport).toHaveAttribute('data-expanded');
		});

		it('collapses after a touch swipe is canceled if mouseleave already fired [toast-203]', async () => {
			const { test, viewport, toastRoot } = await touchStarted();
			viewport.dispatchEvent(new MouseEvent('mouseleave'));
			await test.settle();
			expect(viewport).toHaveAttribute('data-expanded');
			touch(toastRoot, 'pointercancel', 120);
			await test.settle();
			expect(viewport).not.toHaveAttribute('data-expanded');
		});

		it('collapses when a touch that left the viewport ends outside it', async () => {
			const { test, viewport } = await touchStarted();
			viewport.dispatchEvent(new MouseEvent('mouseleave'));
			await test.settle();
			expect(viewport).toHaveAttribute('data-expanded');
			touch(document.body, 'pointerup', 400);
			await test.settle();
			expect(viewport).not.toHaveAttribute('data-expanded');
		});

		it('collapses when a touch that left the viewport is canceled outside it', async () => {
			const { test, viewport } = await touchStarted();
			viewport.dispatchEvent(new MouseEvent('mouseleave'));
			await test.settle();
			touch(document.body, 'pointercancel', 400);
			await test.settle();
			expect(viewport).not.toHaveAttribute('data-expanded');
		});
	});
});
