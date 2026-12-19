import type { BrnActivationDirection } from '@spartan-ng/brain/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToastHost, type ToastTest, useToastClock } from './brn-toast-testing.test';

const FRAME = 20;

interface Move {
	readonly x: number;
	readonly y: number;
	readonly movementX?: number;
	readonly movementY?: number;
}

function pointer(target: Element | Document, type: string, move: Move): void {
	target.dispatchEvent(
		new PointerEvent(type, {
			clientX: move.x,
			clientY: move.y,
			movementX: move.movementX ?? 0,
			movementY: move.movementY ?? 0,
			button: 0,
			pointerId: 1,
			bubbles: true,
			cancelable: true,
		}),
	);
}

function simulateSwipe(
	element: HTMLElement,
	start: Move,
	end: Move,
	release: { readonly target: HTMLElement | Document; readonly type: 'pointerup' | 'pointercancel' } = {
		target: element,
		type: 'pointerup',
	},
): void {
	pointer(element, 'pointerdown', start);
	pointer(element, 'pointermove', { x: start.x + Math.sign(end.x - start.x), y: start.y + Math.sign(end.y - start.y) });
	pointer(element, 'pointermove', end);
	pointer(release.target, release.type, end);
}

async function withSwipe(directions?: BrnActivationDirection | readonly BrnActivationDirection[]): Promise<ToastTest> {
	const test = await renderToastHost((host) => {
		if (directions !== undefined) host.swipeDirection.set(directions);
	});
	await add(test);
	return test;
}

async function add(test: ToastTest): Promise<void> {
	test.provider.add({ title: 'Swipe me', timeout: 0 });
	await test.settle();
}

function root(test: ToastTest): HTMLElement {
	const element = test.byTestId('root');
	if (element === null) throw new Error('no toast root');
	return element;
}

async function dismissed(test: ToastTest): Promise<boolean> {
	await test.tick(FRAME);
	return test.byTestId('root') === null;
}

function expectNoDrag(element: HTMLElement): void {
	expect(element).not.toHaveAttribute('data-swiping');
	expect(element).not.toHaveAttribute('data-swipe-direction');
	expect(element.style.getPropertyValue('--toast-swipe-movement-x')).toBe('0px');
	expect(element.style.getPropertyValue('--toast-swipe-movement-y')).toBe('0px');
	expect(element.style.transition).toBe('');
	expect(element.style.transform).toBe('');
}

describe('BrnToast swipe gestures', () => {
	beforeEach(() => {
		useToastClock();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('closes toast when swiping in the specified direction beyond threshold [toast-61]', async () => {
		const test = await withSwipe('up');
		simulateSwipe(root(test), { x: 100, y: 100 }, { x: 100, y: 55 });
		expect(await dismissed(test)).toBe(true);
	});

	it('locks to a single axis on the first move of a two-axis swipe [toast-62]', async () => {
		const test = await withSwipe(['down', 'right']);
		const element = root(test);
		pointer(element, 'pointerdown', { x: 100, y: 100 });
		pointer(element, 'pointermove', { x: 101, y: 101 });
		pointer(element, 'pointermove', { x: 120, y: 150 });
		await test.settle();
		expect(element.style.getPropertyValue('--toast-swipe-movement-x')).toBe('0px');
		expect(element.style.getPropertyValue('--toast-swipe-movement-y')).not.toBe('0px');
		pointer(element, 'pointerup', { x: 120, y: 150 });
	});

	it('does not close toast when swiping in the specified direction below threshold [toast-63]', async () => {
		const test = await withSwipe('up');
		simulateSwipe(root(test), { x: 100, y: 100 }, { x: 100, y: 90 });
		expect(await dismissed(test)).toBe(false);
	});

	it('does not close toast when swiping in a non-specified direction [toast-64]', async () => {
		const test = await withSwipe('up');
		simulateSwipe(root(test), { x: 100, y: 100 }, { x: 100, y: 150 });
		expect(await dismissed(test)).toBe(false);
	});

	describe('supports multiple swipe directions', () => {
		async function swipesBothWays(
			directions: readonly BrnActivationDirection[],
			first: Move,
			second: Move,
		): Promise<void> {
			const test = await withSwipe(directions);
			simulateSwipe(root(test), { x: 100, y: 100 }, first);
			expect(await dismissed(test)).toBe(true);
			await add(test);
			simulateSwipe(root(test), { x: 100, y: 100 }, second);
			expect(await dismissed(test)).toBe(true);
		}

		it('up + right [toast-65]', async () => {
			await swipesBothWays(['up', 'right'], { x: 150, y: 100 }, { x: 100, y: 50 });
		});

		it('right + left [toast-66]', async () => {
			await swipesBothWays(['right', 'left'], { x: 150, y: 100 }, { x: 50, y: 100 });
		});

		it('up + down [toast-67]', async () => {
			await swipesBothWays(['up', 'down'], { x: 100, y: 50 }, { x: 100, y: 150 });
		});
	});

	it('maps the active swipe direction to its data attribute [toast-48]', async () => {
		const test = await withSwipe(['left']);
		const element = root(test);
		pointer(element, 'pointerdown', { x: 100, y: 100 });
		pointer(element, 'pointermove', { x: 99, y: 100 });
		pointer(element, 'pointermove', { x: 80, y: 100 });
		await test.settle();
		expect(element).toHaveAttribute('data-swipe-direction', 'left');
	});

	it('cancels a vertical swipe when the pointer changes its mind [toast-68]', async () => {
		const test = await withSwipe('up');
		const element = root(test);
		pointer(element, 'pointerdown', { x: 100, y: 100 });
		pointer(element, 'pointermove', { x: 100, y: 99, movementY: -1 });
		pointer(element, 'pointermove', { x: 100, y: 10, movementY: -89 });
		await test.settle();
		expect(element).toHaveAttribute('data-swipe-direction', 'up');
		pointer(element, 'pointermove', { x: 100, y: 50, movementY: 40 });
		pointer(element, 'pointerup', { x: 100, y: 50 });
		await test.settle();
		expect(await dismissed(test)).toBe(false);
		expect(element).not.toHaveAttribute('data-swipe-direction');
		expect(element.style.getPropertyValue('--toast-swipe-movement-y')).toBe('0px');
	});

	it('cancels a horizontal swipe when the pointer changes its mind [toast-69]', async () => {
		const test = await withSwipe('right');
		const element = root(test);
		pointer(element, 'pointerdown', { x: 100, y: 100 });
		pointer(element, 'pointermove', { x: 101, y: 100, movementX: 1 });
		pointer(element, 'pointermove', { x: 190, y: 100, movementX: 89 });
		await test.settle();
		expect(element).toHaveAttribute('data-swipe-direction', 'right');
		pointer(element, 'pointermove', { x: 150, y: 100, movementX: -40 });
		pointer(element, 'pointerup', { x: 150, y: 100 });
		await test.settle();
		expect(await dismissed(test)).toBe(false);
		expect(element).not.toHaveAttribute('data-swipe-direction');
		expect(element.style.getPropertyValue('--toast-swipe-movement-x')).toBe('0px');
	});

	it('locks the gesture to the horizontal axis when it starts sideways [toast-70]', async () => {
		const test = await withSwipe(['down', 'right']);
		const element = root(test);
		pointer(element, 'pointerdown', { x: 100, y: 100 });
		pointer(element, 'pointermove', { x: 100, y: 100 });
		pointer(element, 'pointermove', { x: 95, y: 98 });
		pointer(element, 'pointermove', { x: 90, y: 98 });
		await test.settle();
		expect(element).not.toHaveAttribute('data-swipe-direction');
		pointer(element, 'pointermove', { x: 100, y: 98 });
		await test.settle();
		expect(element).not.toHaveAttribute('data-swipe-direction');
		pointer(element, 'pointermove', { x: 110, y: 220 });
		await test.settle();
		expect(element).toHaveAttribute('data-swipe-direction', 'right');
		pointer(element, 'pointermove', { x: 160, y: 220 });
		pointer(element, 'pointerup', { x: 160, y: 220 });
		expect(await dismissed(test)).toBe(true);
	});

	it('locks the gesture to the vertical axis when it starts upright [toast-71]', async () => {
		const test = await withSwipe(['down', 'right']);
		const element = root(test);
		pointer(element, 'pointerdown', { x: 100, y: 100 });
		pointer(element, 'pointermove', { x: 100, y: 100 });
		pointer(element, 'pointermove', { x: 98, y: 95 });
		pointer(element, 'pointermove', { x: 98, y: 90 });
		await test.settle();
		expect(element).not.toHaveAttribute('data-swipe-direction');
		pointer(element, 'pointermove', { x: 98, y: 100 });
		await test.settle();
		expect(element).not.toHaveAttribute('data-swipe-direction');
		pointer(element, 'pointermove', { x: 220, y: 110 });
		await test.settle();
		expect(element).toHaveAttribute('data-swipe-direction', 'down');
		pointer(element, 'pointermove', { x: 220, y: 160 });
		pointer(element, 'pointerup', { x: 220, y: 160 });
		expect(await dismissed(test)).toBe(true);
	});

	describe('drag behavior regression', () => {
		it('resets drag state after releasing a far swipe even when the release lands on the document [toast-84]', async () => {
			const test = await withSwipe();
			const element = root(test);
			simulateSwipe(element, { x: 300, y: 100 }, { x: -5000, y: 100 }, { target: document, type: 'pointerup' });
			await test.settle();
			expectNoDrag(element);
			simulateSwipe(element, { x: 100, y: 100 }, { x: 150, y: 100 });
			expect(await dismissed(test)).toBe(true);
		});

		it('resets drag state after a document pointercancel [toast-85]', async () => {
			const test = await withSwipe();
			const element = root(test);
			pointer(element, 'pointerdown', { x: 100, y: 100 });
			pointer(element, 'pointermove', { x: 101, y: 100 });
			pointer(element, 'pointermove', { x: 200, y: 100 });
			await test.settle();
			expect(element).toHaveAttribute('data-swiping');
			expect(element).toHaveAttribute('data-swipe-direction', 'right');
			pointer(document, 'pointercancel', { x: 200, y: 100 });
			await test.settle();
			expect(await dismissed(test)).toBe(false);
			expectNoDrag(element);
		});
	});
});
