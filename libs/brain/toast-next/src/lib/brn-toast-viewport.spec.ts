import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToastHost, type ToastTest, useToastClock } from './brn-toast-testing.test';

const FRAME = 20;

function viewport(test: ToastTest): HTMLElement {
	const element = test.byTestId('viewport');
	if (element === null) throw new Error('no viewport');
	return element;
}

function windowEvent(type: 'blur' | 'focus'): void {
	window.dispatchEvent(new FocusEvent(type));
}

function touchDown(target: Element, pointerType: 'touch' | 'mouse' = 'touch'): void {
	target.dispatchEvent(new PointerEvent('pointerdown', { pointerType, pointerId: 1, bubbles: true }));
}

function touchUp(target: Element, type: 'pointerup' | 'pointercancel' = 'pointerup'): void {
	target.dispatchEvent(new PointerEvent(type, { pointerType: 'touch', pointerId: 1, bubbles: true }));
}

async function dismissedAfter(test: ToastTest, ms: number): Promise<boolean> {
	await test.tick(ms);
	await test.tick(FRAME);
	return test.byTestId('root') === null;
}

describe('BrnToast viewport timers', () => {
	beforeEach(() => {
		useToastClock();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('collapses and resumes timers on a touch outside the viewport [toast-212]', async () => {
		const test = await renderToastHost();
		test.provider.add({ title: 'title' });
		await test.settle();
		viewport(test).dispatchEvent(new MouseEvent('mouseenter'));
		await test.settle();
		expect(viewport(test)).toHaveAttribute('data-expanded');
		expect(await dismissedAfter(test, 5001)).toBe(false);
		touchDown(document.body);
		await test.settle();
		expect(viewport(test)).not.toHaveAttribute('data-expanded');
		expect(await dismissedAfter(test, 5001)).toBe(true);
	});

	it('stays expanded on a touch inside the viewport [toast-213]', async () => {
		const test = await renderToastHost();
		test.provider.add({ title: 'title' });
		await test.settle();
		viewport(test).dispatchEvent(new MouseEvent('mouseenter'));
		await test.settle();
		const root = test.byTestId('root');
		if (root === null) throw new Error('no root');
		touchDown(root);
		await test.settle();
		expect(viewport(test)).toHaveAttribute('data-expanded');
		expect(await dismissedAfter(test, 5001)).toBe(false);
	});

	it('ignores a mouse pointerdown outside the viewport [toast-214]', async () => {
		const test = await renderToastHost();
		test.provider.add({ title: 'title' });
		await test.settle();
		viewport(test).dispatchEvent(new MouseEvent('mouseenter'));
		await test.settle();
		touchDown(document.body, 'mouse');
		await test.settle();
		expect(viewport(test)).toHaveAttribute('data-expanded');
		expect(await dismissedAfter(test, 5001)).toBe(false);
	});

	it('keeps a toast added while the window is blurred paused until the window regains focus [toast-215]', async () => {
		const test = await renderToastHost();
		windowEvent('blur');
		test.provider.add({ title: 'title' });
		await test.settle();
		expect(await dismissedAfter(test, 5001)).toBe(false);
		windowEvent('focus');
		expect(await dismissedAfter(test, 5001)).toBe(true);
	});

	it('keeps timers paused when the window blurs again before its focus settles [toast-216]', async () => {
		const test = await renderToastHost();
		test.provider.add({ title: 'title' });
		await test.settle();
		windowEvent('blur');
		await test.settle();
		windowEvent('focus');
		windowEvent('blur');
		expect(await dismissedAfter(test, 5001)).toBe(false);
		windowEvent('focus');
		expect(await dismissedAfter(test, 5001)).toBe(true);
	});

	it('runs the timer of a toast added after the window regained focus while empty [toast-217]', async () => {
		const test = await renderToastHost();
		test.provider.add({ id: 'manual', title: 'manual', timeout: 0 });
		await test.settle();
		windowEvent('blur');
		test.provider.close('manual');
		await test.tick(100);
		await test.tick(FRAME);
		expect(test.byTestId('root')).toBe(null);
		windowEvent('focus');
		await test.tick(1);
		test.provider.add({ title: 'title' });
		await test.settle();
		expect(await dismissedAfter(test, 5001)).toBe(true);
	});

	it('keeps timers paused on mouseleave while the window is blurred [toast-223]', async () => {
		const test = await renderToastHost();
		test.provider.add({ title: 'title' });
		await test.settle();
		viewport(test).dispatchEvent(new MouseEvent('mouseenter'));
		windowEvent('blur');
		viewport(test).dispatchEvent(new MouseEvent('mouseleave'));
		await test.settle();
		expect(await dismissedAfter(test, 5001)).toBe(false);
		windowEvent('focus');
		expect(await dismissedAfter(test, 5001)).toBe(true);
	});
});

describe('BrnToast viewport touch release', () => {
	beforeEach(() => {
		useToastClock();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	async function hoveredAndTouched(): Promise<ToastTest> {
		const test = await renderToastHost();
		test.provider.add({ title: 'title' });
		await test.settle();
		const root = test.byTestId('root');
		if (root === null) throw new Error('no root');
		viewport(test).dispatchEvent(new MouseEvent('mouseenter'));
		touchDown(root);
		viewport(test).dispatchEvent(new MouseEvent('mouseleave'));
		await test.settle();
		return test;
	}

	it('keeps the stack expanded after mouseleave while a touch is still pressed', async () => {
		const test = await hoveredAndTouched();
		expect(viewport(test)).toHaveAttribute('data-expanded');
		expect(await dismissedAfter(test, 5001)).toBe(false);
	});

	it('collapses a deferred mouseleave once the touch is released outside the viewport', async () => {
		const test = await hoveredAndTouched();
		touchUp(document.body);
		await test.settle();
		expect(viewport(test)).not.toHaveAttribute('data-expanded');
		expect(await dismissedAfter(test, 5001)).toBe(true);
	});

	it('collapses a deferred mouseleave once the touch is cancelled', async () => {
		const test = await hoveredAndTouched();
		touchUp(document.body, 'pointercancel');
		await test.settle();
		expect(viewport(test)).not.toHaveAttribute('data-expanded');
	});

	it('reports a touch released on a toast once', async () => {
		const test = await hoveredAndTouched();
		const root = test.byTestId('root');
		if (root === null) throw new Error('no root');
		const send = vi.spyOn(test.provider, 'send');
		touchUp(root);
		await test.settle();
		const released = send.mock.calls.filter(([event]) => event.type === 'touch-released');
		expect(released).toHaveLength(1);
		expect(viewport(test)).not.toHaveAttribute('data-expanded');
	});
});
