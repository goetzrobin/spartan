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

function open(test: ToastTest): HTMLElement[] {
	return test.allByTestId('root').filter((root) => !root.hasAttribute('data-ending-style'));
}

describe('BrnToast provider, after the ng-primitives toast manager tests', () => {
	beforeEach(() => {
		useToastClock();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('removes the toast after the configured duration [ngtoast-53]', async () => {
		const test = await renderToastHost((host) => {
			host.timeout.set(50);
		});
		test.provider.add({ title: 'A' });
		await test.settle();
		expect(test.allByTestId('root').length).toBe(1);
		await test.tick(50);
		await test.tick(FRAME);
		expect(test.allByTestId('root').length).toBe(0);
	});

	it('lets a per-call duration override the configured duration [ngtoast-54]', async () => {
		const test = await renderToastHost((host) => {
			host.timeout.set(60_000);
		});
		test.provider.add({ title: 'A', timeout: 50 });
		await test.settle();
		expect(test.allByTestId('root').length).toBe(1);
		await test.tick(50);
		await test.tick(FRAME);
		expect(test.allByTestId('root').length).toBe(0);
	});

	it('does not auto-dismiss while the container is hovered and resumes on leave [ngtoast-55]', async () => {
		const test = await renderToastHost((host) => {
			host.timeout.set(60);
		});
		test.provider.add({ title: 'A' });
		await test.settle();
		expect(test.allByTestId('root').length).toBe(1);
		element(test, 'viewport').dispatchEvent(new MouseEvent('mouseenter'));
		await test.settle();
		await test.tick(200);
		expect(open(test).length).toBe(1);
		element(test, 'viewport').dispatchEvent(new MouseEvent('mouseleave'));
		await test.tick(60);
		await test.tick(FRAME);
		expect(test.allByTestId('root').length).toBe(0);
	});

	it('marks toasts beyond maxToasts as not visible [ngtoast-56]', async () => {
		const test = await renderToastHost((host) => {
			host.limit.set(2);
		});
		test.provider.add({ title: 'First', timeout: 0 });
		test.provider.add({ title: 'Second', timeout: 0 });
		test.provider.add({ title: 'Third', timeout: 0 });
		await test.settle();
		expect(test.allByTestId('root').length).toBe(3);
		expect(rootWithTitle(test, 'Third')).not.toHaveAttribute('data-limited');
		expect(rootWithTitle(test, 'Second')).not.toHaveAttribute('data-limited');
		expect(rootWithTitle(test, 'First')).toHaveAttribute('data-limited');
	});

	it('exposes the stack index, offset and front toast height as custom properties [ngtoast-57]', async () => {
		const test = await renderToastHost();
		test.provider.add({ title: 'Back', timeout: 0 });
		test.provider.add({ title: 'Front', timeout: 0 });
		await test.tick(FRAME);
		const front = rootWithTitle(test, 'Front');
		const back = rootWithTitle(test, 'Back');
		expect(front.style.getPropertyValue('--toast-index')).toBe('0');
		expect(back.style.getPropertyValue('--toast-index')).toBe('1');
		expect(front.style.getPropertyValue('--toast-offset-y')).toBe('0px');
		expect(back.style.getPropertyValue('--toast-offset-y')).toBe(front.style.getPropertyValue('--toast-height'));
		expect(element(test, 'viewport').style.getPropertyValue('--toast-frontmost-height')).toBe(
			front.style.getPropertyValue('--toast-height'),
		);
	});

	it('collapses the placement once its last toast is dismissed while hovered [ngtoast-58]', async () => {
		const test = await renderToastHost();
		test.provider.add({ title: 'A', timeout: 0 });
		await test.settle();
		element(test, 'viewport').dispatchEvent(new MouseEvent('mouseenter'));
		await test.settle();
		expect(element(test, 'root')).toHaveAttribute('data-expanded');
		element(test, 'viewport').querySelector<HTMLElement>('[aria-label="close-press"]')?.click();
		await test.tick(FRAME);
		expect(test.allByTestId('root').length).toBe(0);
		test.provider.add({ title: 'B', timeout: 0 });
		await test.settle();
		expect(rootWithTitle(test, 'B')).not.toHaveAttribute('data-expanded');
	});

	it('marks a shown toast with data-enter [ngtoast-59]', async () => {
		const test = await renderToastHost();
		test.provider.add({ title: 'A', timeout: 0 });
		await test.settle();
		expect(element(test, 'root')).toHaveAttribute('data-starting-style');
	});

	it('exposes the raw swipe distance and direction while swiping left [ngtoast-61]', async () => {
		const test = await renderToastHost((host) => {
			host.swipeDirection.set('left');
		});
		test.provider.add({ title: 'A', timeout: 0 });
		await test.settle();
		const toast = element(test, 'root');
		pointer(toast, 'pointerdown', 0, 0);
		pointer(toast, 'pointermove', 0, 0);
		pointer(toast, 'pointermove', -30, 0);
		await test.settle();
		expect(toast).toHaveAttribute('data-swiping');
		expect(toast).toHaveAttribute('data-swipe-direction', 'left');
		expect(toast.style.getPropertyValue('--toast-swipe-movement-x')).toBe('-30px');
	});

	it('does not start a swipe when the pointer goes down on an interactive child [ngtoast-63]', async () => {
		const test = await renderToastHost();
		test.provider.add({ title: 'A', timeout: 0 });
		await test.settle();
		const toast = element(test, 'root');
		const close = toast.querySelector<HTMLElement>('[aria-label="close-press"]');
		if (close === null) throw new Error('no close button');
		pointer(close, 'pointerdown', 0, 0);
		pointer(close, 'pointermove', 1, 0);
		pointer(close, 'pointermove', 60, 0);
		await test.tick(50);
		expect(toast).not.toHaveAttribute('data-swiping');
	});

	it('dismisses the toast after the duration elapses [ngtoast-82]', async () => {
		const test = await renderToastHost();
		test.provider.add({ title: 'A', timeout: 30 });
		await test.settle();
		await test.tick(30);
		expect(element(test, 'root')).toHaveAttribute('data-ending-style');
	});

	it('does not auto-dismiss when persistent [ngtoast-83]', async () => {
		const test = await renderToastHost();
		test.provider.add({ title: 'A', timeout: 0 });
		await test.settle();
		await test.tick(80);
		expect(open(test).length).toBe(1);
	});

	it('pauses the timer while expanded and resumes when collapsed [ngtoast-84]', async () => {
		const test = await renderToastHost();
		element(test, 'viewport').dispatchEvent(new MouseEvent('mouseenter'));
		test.provider.add({ title: 'A', timeout: 30 });
		await test.settle();
		expect(element(test, 'root')).toHaveAttribute('data-expanded');
		await test.tick(80);
		expect(open(test).length).toBe(1);
		element(test, 'viewport').dispatchEvent(new MouseEvent('mouseleave'));
		await test.tick(30);
		expect(open(test).length).toBe(0);
	});
});
