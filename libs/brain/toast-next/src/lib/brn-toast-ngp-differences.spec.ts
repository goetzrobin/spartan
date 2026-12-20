import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { renderToastHost, type ToastTest, useToastClock } from './brn-toast-testing.test';
import { brnToastRemaining } from './model/brn-toast-timers';

const FRAME = 20;

function byTestId(test: ToastTest, id: string, index = 0): HTMLElement {
	const found = test.allByTestId(id)[index];
	if (found === undefined) throw new Error(`no element with the test id ${id}`);
	return found;
}

function pointer(element: Element, type: string, pointerType: string, x = 0): void {
	element.dispatchEvent(
		new PointerEvent(type, { clientX: x, clientY: 0, button: 0, pointerId: 1, pointerType, bubbles: true }),
	);
}

describe('BrnToast where Base UI differs from the ng-primitives toast tests', () => {
	beforeEach(() => {
		useToastClock();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('announces a high priority toast as an alert while the viewport stays a polite region [ngtoast-4]', async () => {
		const test = await renderToastHost();
		test.provider.add({ title: 'Urgent', description: 'Act now', priority: 'high', timeout: 0 });
		await test.settle();

		const viewport = byTestId(test, 'viewport');
		expect(viewport).toHaveAttribute('aria-live', 'polite');
		expect(viewport).toHaveAttribute('role', 'region');
		const alert = test.fixture.nativeElement.querySelector('[role="alert"]');
		expect(alert).not.toBe(null);
		expect(alert).toHaveTextContent('Urgent');
		expect(byTestId(test, 'root')).toHaveAttribute('role', 'alertdialog');
	});

	it('exposes the viewport as a polite live region with the region role [ngtoast-5]', async () => {
		const test = await renderToastHost();
		test.provider.add({ title: 'A', description: 'B', timeout: 0 });
		await test.settle();

		const viewport = byTestId(test, 'viewport');
		expect(viewport).toHaveAttribute('aria-live', 'polite');
		expect(viewport).toHaveAttribute('role', 'region');
		expect(viewport).not.toHaveAttribute('role', 'status');
		expect(byTestId(test, 'root')).toHaveAttribute('role', 'dialog');
	});

	it('keeps the tab stop of every toast while the window takes focus away [ngtoast-30]', async () => {
		const test = await renderToastHost();
		test.provider.add({ title: 'older', timeout: 0 });
		await test.settle();
		const newer = test.provider.add({ title: 'newer', timeout: 0 });
		await test.settle();
		byTestId(test, 'action', 0).focus();
		test.provider.close(newer);
		await test.tick(FRAME);
		const older = byTestId(test, 'root', 0);
		expect(document.activeElement).toBe(older);

		older.dispatchEvent(new FocusEvent('blur'));

		expect(older).toHaveAttribute('tabindex', '0');
	});

	it('keeps the tab stop of a toast after it loses focus [ngtoast-31]', async () => {
		const test = await renderToastHost();
		test.provider.add({ title: 'older', timeout: 0 });
		await test.settle();
		const newer = test.provider.add({ title: 'newer', timeout: 0 });
		await test.settle();
		byTestId(test, 'action', 0).focus();
		test.provider.close(newer);
		await test.tick(FRAME);
		const older = byTestId(test, 'root', 0);
		expect(older).toHaveAttribute('tabindex', '0');

		byTestId(test, 'outside').focus();

		expect(older).toHaveAttribute('tabindex', '0');
	});

	it('disables swiping through the swipe directions of the root [ngtoast-62]', async () => {
		const test = await renderToastHost((host) => {
			host.swipeDirection.set([]);
		});
		test.provider.add({ title: 'A', timeout: 0 });
		await test.settle();
		const root = byTestId(test, 'root');

		pointer(root, 'pointerdown', 'mouse');
		pointer(root, 'pointermove', 'mouse', 1);
		pointer(root, 'pointermove', 'mouse', 60);
		await test.settle();

		expect(root).not.toHaveAttribute('data-swiping');
		pointer(root, 'pointerup', 'mouse', 60);
		await test.tick(FRAME);
		expect(test.allByTestId('root')).toHaveLength(1);
	});

	it('pauses the timer from a press on the toast until the pointer leaves the viewport, not until release [ngtoast-86]', async () => {
		const corner = document.body.appendChild(document.createElement('div'));
		corner.style.cssText = 'position: fixed; right: 0; bottom: 0; width: 4px; height: 4px;';
		await userEvent.hover(corner);
		corner.remove();
		const test = await renderToastHost();
		test.provider.add({ title: 'A', timeout: 40 });
		await test.settle();
		const root = byTestId(test, 'root');

		pointer(root, 'pointerdown', 'mouse');
		await test.tick(90);
		expect(root).not.toHaveAttribute('data-ending-style');

		pointer(root, 'pointerup', 'mouse');
		await test.tick(90);
		expect(root).not.toHaveAttribute('data-ending-style');

		byTestId(test, 'viewport').dispatchEvent(new MouseEvent('mouseleave'));
		await test.tick(39);
		expect(root).not.toHaveAttribute('data-ending-style');
		await test.tick(1);
		expect(root).toHaveAttribute('data-ending-style');
	});

	it('replaces the data passed to add() with the data of an update [ngtoast-103]', async () => {
		const test = await renderToastHost();
		const id = test.provider.add({ title: 'First', data: { label: 'First' }, timeout: 0 });
		await test.settle();

		test.provider.update(id, { title: 'Second', data: { label: 'Second' } });
		await test.settle();

		expect(test.provider.toasts()[0]?.content.data).toEqual({ label: 'Second' });
		expect(byTestId(test, 'title')).toHaveTextContent('Second');
		expect(JSON.stringify(test.provider.toasts())).not.toContain('First');
	});

	it('keeps the running timer when an update changes only the content [ngtoast-107]', async () => {
		const test = await renderToastHost();
		const id = test.provider.add({ title: 'A', timeout: 300 });
		await test.settle();

		await test.tick(200);
		test.provider.update(id, { title: 'B' });
		await test.settle();
		expect(byTestId(test, 'title')).toHaveTextContent('B');

		await test.tick(99);
		expect(test.allByTestId('root')).toHaveLength(1);
		expect(byTestId(test, 'root')).not.toHaveAttribute('data-ending-style');
		await test.tick(1);
		expect(byTestId(test, 'root')).toHaveAttribute('data-ending-style');
		await test.tick(FRAME);
		expect(test.allByTestId('root')).toHaveLength(0);
	});

	it('reports the time remaining of a running toast [ngtoast-85]', async () => {
		const test = await renderToastHost();
		test.provider.add({ title: 'A', timeout: 3000 });
		await test.settle();
		const remaining = () => {
			const timer = test.provider.toasts()[0]?.timer;
			return timer === undefined ? -1 : brnToastRemaining(timer, test.provider.now());
		};

		const before = remaining();
		await test.tick(50);

		expect(remaining()).toBeLessThan(before);
		expect(remaining()).toBeGreaterThan(0);
	});
});
