import { effect } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToastHost, type ToastTest, useToastClock } from './brn-toast-testing.test';

const FRAME = 20;

function pointer(element: Element, type: string, x: number, y: number): void {
	element.dispatchEvent(
		new PointerEvent(type, { clientX: x, clientY: y, button: 0, pointerId: 1, bubbles: true, cancelable: true }),
	);
}

function element(test: ToastTest, id: string, index = 0): HTMLElement {
	const found = test.allByTestId(id)[index];
	if (found === undefined) throw new Error(`no element with the test id ${id}`);
	return found;
}

function rootWithTitle(test: ToastTest, title: string): HTMLElement {
	const found = test
		.allByTestId('root')
		.find((root) => root.querySelector('[data-testid="title"]')?.textContent === title);
	if (found === undefined) throw new Error(`no toast with the title ${title}`);
	return found;
}

describe('BrnToast update, after the ng-primitives toast update tests', () => {
	beforeEach(() => {
		useToastClock();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('shows the new context in the same toast, without adding or removing elements [ngtoast-101]', async () => {
		const test = await renderToastHost();
		const id = test.provider.add({ title: 'Uploading 1 of 3', timeout: 0 });
		await test.tick(FRAME);
		const toast = element(test, 'root');
		test.provider.update(id, { title: 'Uploading 2 of 3' });
		await test.settle();
		expect(element(test, 'viewport').textContent).toContain('Uploading 2 of 3');
		expect(test.allByTestId('root')).toEqual([toast]);
		expect(toast.querySelector('[data-testid="title"]')).toHaveTextContent('Uploading 2 of 3');
	});

	it('keeps the context when an update passes none [ngtoast-104]', async () => {
		const test = await renderToastHost();
		const id = test.provider.add({ title: 'Kept', timeout: 0 });
		await test.tick(FRAME);
		test.provider.update(id, { timeout: 5000 });
		await test.settle();
		expect(test.provider.toasts()[0]?.content.timeout).toBe(5000);
		expect(element(test, 'title')).toHaveTextContent('Kept');
	});

	it('keeps the toast at its place in the pile [ngtoast-105]', async () => {
		const test = await renderToastHost();
		const back = test.provider.add({ title: 'Back', timeout: 0 });
		test.provider.add({ title: 'Front', timeout: 0 });
		await test.tick(FRAME);
		expect(test.allByTestId('root').length).toBe(2);
		const backRoot = rootWithTitle(test, 'Back');
		expect(backRoot.style.getPropertyValue('--toast-index')).toBe('1');
		test.provider.update(back, { title: 'Back, updated' });
		await test.settle();
		expect(backRoot.querySelector('[data-testid="title"]')).toHaveTextContent('Back, updated');
		expect(backRoot.style.getPropertyValue('--toast-index')).toBe('1');
		expect(rootWithTitle(test, 'Front').style.getPropertyValue('--toast-index')).toBe('0');
	});

	it('does not replay the enter animation [ngtoast-106]', async () => {
		const test = await renderToastHost();
		const id = test.provider.add({ title: 'A', timeout: 0 });
		await test.settle();
		const toast = element(test, 'root');
		expect(toast).toHaveAttribute('data-starting-style');
		await test.tick(FRAME);
		expect(toast).not.toHaveAttribute('data-starting-style');
		test.provider.update(id, { title: 'B' });
		await test.settle();
		expect(toast.querySelector('[data-testid="title"]')).toHaveTextContent('B');
		expect(toast).not.toHaveAttribute('data-starting-style');
		expect(toast.isConnected).toBe(true);
	});

	it('restarts the timer with the new duration [ngtoast-108]', async () => {
		const test = await renderToastHost();
		const id = test.provider.add({ title: 'A' });
		await test.tick(FRAME);
		test.provider.update(id, { timeout: 50 });
		await test.settle();
		await test.tick(49);
		expect(element(test, 'root')).not.toHaveAttribute('data-ending-style');
		await test.tick(1);
		expect(element(test, 'root')).toHaveAttribute('data-ending-style');
	});

	it('stops the timer when the toast becomes persistent, and starts it when it stops being [ngtoast-109]', async () => {
		const test = await renderToastHost((host) => {
			host.timeout.set(100);
		});
		const id = test.provider.add({ title: 'A' });
		await test.settle();
		test.provider.update(id, { timeout: 0 });
		await test.tick(300);
		expect(element(test, 'root')).not.toHaveAttribute('data-ending-style');
		test.provider.update(id, { timeout: 50 });
		await test.tick(50);
		expect(element(test, 'root')).toHaveAttribute('data-ending-style');
	});

	it('stays paused while hovered, then runs the new duration in full [ngtoast-110]', async () => {
		const test = await renderToastHost();
		const id = test.provider.add({ title: 'A' });
		await test.settle();
		element(test, 'viewport').dispatchEvent(new MouseEvent('mouseenter'));
		await test.settle();
		test.provider.update(id, { timeout: 50 });
		await test.tick(250);
		expect(element(test, 'root')).not.toHaveAttribute('data-ending-style');
		element(test, 'viewport').dispatchEvent(new MouseEvent('mouseleave'));
		await test.tick(49);
		expect(element(test, 'root')).not.toHaveAttribute('data-ending-style');
		await test.tick(1);
		expect(element(test, 'root')).toHaveAttribute('data-ending-style');
	});

	it('does nothing once the toast is being dismissed [ngtoast-115]', async () => {
		const test = await renderToastHost();
		const id = test.provider.add({ title: 'A', timeout: 0 });
		await test.settle();
		test.provider.close(id);
		await test.settle();
		expect(element(test, 'root')).toHaveAttribute('data-ending-style');
		test.provider.update(id, { title: 'B' });
		await test.settle();
		expect(element(test, 'title')).toHaveTextContent('A');
		expect(test.provider.toasts()[0]?.content.title).toBe('A');
	});

	it('does nothing once the toast is being swiped away [ngtoast-116]', async () => {
		const test = await renderToastHost();
		const id = test.provider.add({ title: 'A', timeout: 0 });
		await test.settle();
		const toast = element(test, 'root');
		pointer(toast, 'pointerdown', 0, 0);
		pointer(toast, 'pointermove', 0, 1);
		pointer(toast, 'pointermove', 0, 200);
		pointer(toast, 'pointerup', 0, 200);
		await test.settle();
		expect(toast).toHaveAttribute('data-ending-style');
		test.provider.update(id, { title: 'B' });
		await test.settle();
		expect(test.provider.toasts()[0]?.content.title).toBe('A');
	});

	it('does not make an effect that calls show() follow the context of the toast [ngtoast-114]', async () => {
		const test = await renderToastHost();
		let id: string | null = null;
		let runs = 0;
		TestBed.runInInjectionContext(() => {
			effect(() => {
				runs++;
				id = test.provider.add({ title: 'First', timeout: 0 });
			});
		});
		TestBed.tick();
		await test.settle();
		expect(test.allByTestId('root').length).toBe(1);
		if (id === null) throw new Error('the effect did not add a toast');

		test.provider.update(id, { title: 'Second' });
		TestBed.tick();
		await test.settle();

		expect(element(test, 'title')).toHaveTextContent('Second');
		expect(runs).toBe(1);
		expect(test.allByTestId('root').length).toBe(1);
	});
});
