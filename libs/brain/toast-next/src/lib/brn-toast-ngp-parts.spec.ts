import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToastHost, type ToastTest, useToastClock } from './brn-toast-testing.test';

const FRAME = 20;

function pointer(element: Element, type: string, x: number, y: number, button = 0): void {
	element.dispatchEvent(
		new PointerEvent(type, { clientX: x, clientY: y, button, pointerId: 1, bubbles: true, cancelable: true }),
	);
}

function element(test: ToastTest, id: string, index = 0): HTMLElement {
	const found = test.allByTestId(id)[index];
	if (found === undefined) throw new Error(`no element with the test id ${id}`);
	return found;
}

describe('BrnToast parts, after the ng-primitives toast tests', () => {
	beforeEach(() => {
		useToastClock();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('renders the toast content into a placement container [ngtoast-1]', async () => {
		const test = await renderToastHost();
		test.provider.add({ title: 'Saved', description: 'Your changes were saved.', timeout: 0 });
		await test.settle();
		const viewport = element(test, 'viewport');
		expect(viewport.textContent).toContain('Saved');
		expect(viewport.textContent).toContain('Your changes were saved.');
	});

	it('exposes the container as a polite live region by default [ngtoast-3]', async () => {
		const test = await renderToastHost();
		test.provider.add({ title: 'A', description: 'B', timeout: 0 });
		await test.settle();
		const viewport = element(test, 'viewport');
		expect(viewport).toHaveAttribute('aria-live', 'polite');
		expect(viewport).toHaveAttribute('aria-atomic', 'false');
		expect(viewport).toHaveAttribute('tabindex', '-1');
	});

	it('marks the most recent toast as the front toast [ngtoast-6]', async () => {
		const test = await renderToastHost();
		test.provider.add({ title: 'First', description: '1', timeout: 0 });
		await test.settle();
		test.provider.add({ title: 'Second', description: '2', timeout: 0 });
		await test.settle();
		expect(test.allByTestId('root').length).toBe(2);
		expect(element(test, 'title', 0)).toHaveTextContent('Second');
		expect(element(test, 'content', 0)).not.toHaveAttribute('data-behind');
		expect(element(test, 'content', 1)).toHaveAttribute('data-behind');
	});

	it('removes the toast from the live region when dismissed via its button [ngtoast-7]', async () => {
		const test = await renderToastHost();
		test.provider.add({ title: 'Dismiss me', description: 'B', timeout: 0 });
		await test.settle();
		element(test, 'viewport').querySelector<HTMLElement>('[aria-label="close-press"]')?.click();
		await test.tick(FRAME);
		expect(element(test, 'viewport').querySelector('[data-testid="root"]')).toBe(null);
	});

	it('removes the toast from the live region when dismissed via the manager ref [ngtoast-8]', async () => {
		const test = await renderToastHost();
		const id = test.provider.add({ title: 'Ref dismiss', description: 'B', timeout: 0 });
		await test.settle();
		expect(element(test, 'viewport').querySelector('[data-testid="root"]')).not.toBe(null);
		test.provider.close(id);
		await test.tick(FRAME);
		expect(element(test, 'viewport').querySelector('[data-testid="root"]')).toBe(null);
	});

	it('expands the toast (pausing its timer) while the container is hovered [ngtoast-9]', async () => {
		const test = await renderToastHost();
		test.provider.add({ title: 'Hover me', description: 'B', timeout: 0 });
		await test.settle();
		const toast = element(test, 'root');
		expect(toast).not.toHaveAttribute('data-expanded');
		element(test, 'viewport').dispatchEvent(new MouseEvent('mouseenter'));
		await test.settle();
		expect(toast).toHaveAttribute('data-expanded');
		element(test, 'viewport').dispatchEvent(new MouseEvent('mouseleave'));
		await test.settle();
		expect(toast).not.toHaveAttribute('data-expanded');
	});

	it('is visible by default [ngtoast-68]', async () => {
		const test = await renderToastHost();
		test.provider.add({ title: 'A', timeout: 0 });
		await test.settle();
		expect(element(test, 'root')).not.toHaveAttribute('data-limited');
		expect(element(test, 'root')).not.toHaveAttribute('inert');
	});

	it('is not swiping by default [ngtoast-69]', async () => {
		const test = await renderToastHost();
		test.provider.add({ title: 'A', timeout: 0 });
		await test.settle();
		expect(element(test, 'root')).not.toHaveAttribute('data-swiping');
	});

	it('reflects the expanded signal via data-expanded [ngtoast-70]', async () => {
		const test = await renderToastHost();
		test.provider.add({ title: 'A', timeout: 0 });
		await test.settle();
		expect(element(test, 'root')).not.toHaveAttribute('data-expanded');
		element(test, 'viewport').dispatchEvent(new MouseEvent('mouseenter'));
		await test.settle();
		expect(element(test, 'root')).toHaveAttribute('data-expanded');
	});

	it('updates the swipe amount while dragging [ngtoast-76]', async () => {
		const test = await renderToastHost();
		test.provider.add({ title: 'A', timeout: 0 });
		await test.settle();
		const toast = element(test, 'root');
		pointer(toast, 'pointerdown', 0, 0);
		pointer(toast, 'pointermove', 1, 0);
		pointer(toast, 'pointermove', 40, 0);
		await test.settle();
		expect(toast).toHaveAttribute('data-swiping');
		expect(toast.style.getPropertyValue('--toast-swipe-movement-x')).not.toBe('');
		expect(toast.style.getPropertyValue('--toast-swipe-movement-x')).not.toBe('0px');
	});

	it('locks the swipe direction to the dominant axis [ngtoast-77]', async () => {
		const test = await renderToastHost();
		test.provider.add({ title: 'A', timeout: 0 });
		await test.settle();
		const toast = element(test, 'root');
		pointer(toast, 'pointerdown', 0, 0);
		pointer(toast, 'pointermove', 1, 0);
		pointer(toast, 'pointermove', 40, 5);
		await test.settle();
		expect(toast).toHaveAttribute('data-swipe-direction', 'right');
	});

	it('does not respond to pointermove before a pointerdown [ngtoast-78]', async () => {
		const test = await renderToastHost();
		test.provider.add({ title: 'A', timeout: 0 });
		await test.settle();
		const toast = element(test, 'root');
		pointer(toast, 'pointermove', 40, 0);
		await test.settle();
		expect(toast).not.toHaveAttribute('data-swiping');
	});

	it('ignores right-click as a swipe start [ngtoast-79]', async () => {
		const test = await renderToastHost();
		test.provider.add({ title: 'A', timeout: 0 });
		await test.settle();
		const toast = element(test, 'root');
		pointer(toast, 'pointerdown', 0, 0, 2);
		pointer(toast, 'pointermove', 60, 0);
		await test.settle();
		expect(toast).not.toHaveAttribute('data-swiping');
	});

	it('does not swipe when the toast is not dismissible [ngtoast-80]', async () => {
		const test = await renderToastHost((host) => {
			host.swipeDirection.set([]);
		});
		test.provider.add({ title: 'A', timeout: 0 });
		await test.settle();
		const toast = element(test, 'root');
		pointer(toast, 'pointerdown', 0, 0);
		pointer(toast, 'pointermove', 60, 0);
		await test.settle();
		expect(toast).not.toHaveAttribute('data-swiping');
	});

	it('dismisses the toast once swiped past the threshold [ngtoast-81]', async () => {
		const test = await renderToastHost((host) => {
			host.swipeDirection.set(['left', 'right', 'up', 'down']);
		});
		test.provider.add({ title: 'A', timeout: 0 });
		await test.settle();
		const toast = element(test, 'root');
		pointer(toast, 'pointerdown', 0, 0);
		pointer(toast, 'pointermove', 1, 0);
		pointer(toast, 'pointermove', 200, 0);
		pointer(toast, 'pointerup', 200, 0);
		await test.settle();
		expect(toast).toHaveAttribute('data-ending-style');
		await test.tick(FRAME);
		expect(test.byTestId('root')).toBe(null);
	});
});
