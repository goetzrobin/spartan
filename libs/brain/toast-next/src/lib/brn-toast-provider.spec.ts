import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToastHost, type ToastTest, useToastClock } from './brn-toast-testing.test';

const FRAME = 20;

async function openAfter(test: ToastTest, ms: number): Promise<boolean> {
	await test.tick(ms);
	return test.byTestId('root') !== null && !test.byTestId('root')?.hasAttribute('data-ending-style');
}

async function present(test: ToastTest, ms: number): Promise<boolean> {
	await test.tick(ms);
	await test.tick(FRAME);
	return test.byTestId('root') !== null;
}

describe('BrnToast provider', () => {
	beforeEach(() => {
		useToastClock();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	describe('add', () => {
		it('adds a toast to the viewport that auto-dismisses after 5s by default [toast-115]', async () => {
			const test = await renderToastHost();
			test.provider.add({ title: 'test' });
			await test.settle();
			expect(test.byTestId('root')).not.toBe(null);
			expect(await openAfter(test, 4999)).toBe(true);
			expect(await present(test, 2)).toBe(false);
		});

		it('dismisses the toast after the specified timeout [toast-122]', async () => {
			const test = await renderToastHost();
			test.provider.add({ title: 'test', timeout: 1000 });
			await test.settle();
			expect(await openAfter(test, 999)).toBe(true);
			expect(await present(test, 2)).toBe(false);
		});

		it('renders the title [toast-123]', async () => {
			const test = await renderToastHost();
			test.provider.add({ title: 'test' });
			await test.settle();
			expect(test.byTestId('title')).toHaveTextContent('test');
		});

		it('renders the description [toast-124]', async () => {
			const test = await renderToastHost();
			test.provider.add({ description: 'test' });
			await test.settle();
			expect(test.byTestId('description')).toHaveTextContent('test');
		});

		it('renders the type [toast-125]', async () => {
			const test = await renderToastHost();
			test.provider.add({ title: 'test', type: 'success' });
			await test.settle();
			expect(test.byTestId('title')).toHaveTextContent('test');
			expect(test.byTestId('root')).toHaveAttribute('data-type', 'success');
			expect(test.provider.toasts()[0]?.content.type).toBe('success');
		});

		it('calls onClose when the toast is closed [toast-126]', async () => {
			const test = await renderToastHost();
			const onClose = vi.fn();
			const id = test.provider.add({ title: 'test', onClose });
			await test.settle();
			test.provider.close(id);
			await test.settle();
			expect(onClose).toHaveBeenCalledTimes(1);
		});
	});

	describe('close', () => {
		it('closes a toast [toast-149]', async () => {
			const test = await renderToastHost();
			const id = test.provider.add({ title: 'test' });
			await test.settle();
			test.provider.close(id);
			expect(await present(test, 1)).toBe(false);
		});

		it('closes all toasts [toast-150]', async () => {
			const test = await renderToastHost((host) => {
				host.limit.set(5);
			});
			for (let index = 0; index < 5; index++) test.provider.add({ title: `toast ${index}` });
			await test.settle();
			expect(test.allByTestId('root')).toHaveLength(5);
			test.provider.close();
			expect(await present(test, 1)).toBe(false);
		});
	});

	it('applies a changed timeout to toasts added afterwards [toast-151]', async () => {
		const test = await renderToastHost();
		test.fixture.componentInstance.timeout.set(1000);
		await test.settle();
		test.provider.add({ title: 'test' });
		await test.settle();
		expect(await openAfter(test, 999)).toBe(true);
		expect(await present(test, 2)).toBe(false);
	});

	describe('limit', () => {
		it('unmarks toasts as limited when the limit is not exceeded [toast-153]', async () => {
			const test = await renderToastHost((host) => {
				host.limit.set(2);
			});
			test.provider.add({ id: 'toast-1', title: 'one', timeout: 0 });
			await test.settle();
			expect(test.allByTestId('root')[0]).not.toHaveAttribute('data-limited');
			test.provider.add({ id: 'toast-2', title: 'two', timeout: 0 });
			await test.settle();
			expect(test.allByTestId('root')[0]).not.toHaveAttribute('data-limited');
			test.provider.add({ id: 'toast-3', title: 'three', timeout: 0 });
			await test.settle();
			const [toast3, , toast1] = test.allByTestId('root');
			expect(toast3).not.toHaveAttribute('data-limited');
			expect(toast1).toHaveAttribute('data-limited');
			test.provider.close('toast-3');
			await test.settle();
			expect(toast1).not.toHaveAttribute('data-limited');
		});

		it('recomputes limited toasts when the limit prop changes [toast-155]', async () => {
			const test = await renderToastHost((host) => {
				host.limit.set(1);
			});
			test.provider.add({ id: 'toast-1', title: 'one', timeout: 0 });
			test.provider.add({ id: 'toast-2', title: 'two', timeout: 0 });
			await test.settle();
			const [toast2, toast1] = test.allByTestId('root');
			expect(toast2).not.toHaveAttribute('data-limited');
			expect(toast1).toHaveAttribute('data-limited');
			test.fixture.componentInstance.limit.set(2);
			await test.settle();
			expect(toast1).not.toHaveAttribute('data-limited');
			test.fixture.componentInstance.limit.set(1);
			await test.settle();
			expect(toast1).toHaveAttribute('data-limited');
		});
	});
});
