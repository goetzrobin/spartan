import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { brnCreateToastManager, type BrnToastManager } from './brn-toast-manager';
import { renderToastHost, type ToastTest, useToastClock } from './brn-toast-testing.test';

const FRAME = 20;

async function withManager(): Promise<{ test: ToastTest; manager: BrnToastManager }> {
	const manager = TestBed.runInInjectionContext(() => brnCreateToastManager());
	const test = await renderToastHost((host) => {
		host.manager.set(manager);
	});
	return { test, manager };
}

describe('BrnToast manager', () => {
	beforeEach(() => {
		useToastClock();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	describe('add', () => {
		it('adds a toast [toast-16]', async () => {
			const { test, manager } = await withManager();
			expect(test.byTestId('title')).toBe(null);
			manager.add({ title: 'title' });
			await test.settle();
			expect(test.byTestId('title')).not.toBe(null);
			await test.tick(5000);
			await test.tick(FRAME);
			expect(test.byTestId('title')).toBe(null);
		});

		it('returns a toast id [toast-17]', () => {
			const manager = TestBed.runInInjectionContext(() => brnCreateToastManager());
			expect(manager.add({ title: 'title' })).toBeTypeOf('string');
		});

		it('upserts a toast when adding with an existing id [toast-18]', async () => {
			const { test, manager } = await withManager();
			const firstToastId = manager.add({ id: 'save', title: 'Saving…', timeout: 1000 });
			await test.settle();
			expect(test.byTestId('title')).toHaveTextContent('Saving…');
			expect(test.allByTestId('root')).toHaveLength(1);
			await test.tick(900);
			const secondToastId = manager.add({ id: 'save', title: 'Saved', timeout: 1000 });
			await test.settle();
			expect(firstToastId).toBe('save');
			expect(secondToastId).toBe(firstToastId);
			expect(test.byTestId('title')).toHaveTextContent('Saved');
			expect(test.allByTestId('root')).toHaveLength(1);
			await test.tick(200);
			expect(test.byTestId('title')).not.toBe(null);
			await test.tick(800);
			await test.tick(FRAME);
			expect(test.byTestId('title')).toBe(null);
		});
	});

	describe('promise', () => {
		it('adds a toast with the loading state that is updated with the success state [toast-19]', async () => {
			const { test, manager } = await withManager();
			void manager.promise(
				new Promise((resolve) => {
					setTimeout(() => {
						resolve('success');
					}, 1000);
				}),
				{ loading: 'loading', success: 'success', error: 'error' },
			);
			await test.settle();
			expect(test.byTestId('description')).toHaveTextContent('loading');
			await test.tick(1000);
			expect(test.byTestId('description')).toHaveTextContent('success');
		});

		it('does not inherit a loading timeout when success does not specify one [toast-20]', async () => {
			const { test, manager } = await withManager();
			void manager.promise(
				new Promise((resolve) => {
					setTimeout(() => {
						resolve('success');
					}, 1000);
				}),
				{ loading: { description: 'loading', timeout: 0 }, success: { description: 'success' }, error: 'error' },
			);
			await test.settle();
			expect(test.byTestId('description')).toHaveTextContent('loading');
			await test.tick(1000);
			expect(test.byTestId('description')).toHaveTextContent('success');
			await test.tick(5000);
			await test.tick(FRAME);
			expect(test.byTestId('description')).toBe(null);
		});

		it('adds a toast with the loading state that is updated with the error state [toast-21]', async () => {
			const { test, manager } = await withManager();
			manager
				.promise(Promise.reject(new Error('error')), { loading: 'loading', success: 'success', error: 'error' })
				.catch(() => undefined);
			await test.settle();
			expect(test.byTestId('description')).toHaveTextContent('error');
		});

		it('does not reopen a dismissed promise toast when it resolves [toast-22]', async () => {
			const { test, manager } = await withManager();
			const pending = { resolve: (value: string): void => void value };
			const promise = new Promise<string>((resolve) => {
				pending.resolve = resolve;
			});
			void manager.promise(promise, { loading: 'loading', success: 'success', error: 'error' });
			await test.settle();
			expect(test.byTestId('description')).toHaveTextContent('loading');
			(test.fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('[aria-label="close-press"]')?.click();
			pending.resolve('success');
			await test.tick(FRAME);
			expect(test.byTestId('title')).toBe(null);
			expect(test.allByTestId('root')).toHaveLength(0);
		});
	});

	describe('update', () => {
		it('updates a toast [toast-23]', async () => {
			const { test, manager } = await withManager();
			const toastId = manager.add({ title: 'title' });
			manager.update(toastId, { title: 'updated' });
			await test.settle();
			expect(test.byTestId('title')).toHaveTextContent('updated');
		});

		it('derives the update from the current toast when given a function [toast-24]', async () => {
			const { test, manager } = await withManager();
			const updater = vi.fn((toast: { content: { title: string | null; data: unknown } }) => ({
				title: `${toast.content.title} updated`,
				data: { count: (toast.content.data as { count: number }).count + 1 },
			}));
			const toastId = manager.add({ title: 'title', data: { count: 1 } });
			manager.update(toastId, updater);
			await test.settle();
			expect(updater).toHaveBeenCalledTimes(1);
			expect(updater.mock.calls[0]?.[0].content.data).toEqual({ count: 1 });
			expect(test.byTestId('title')).toHaveTextContent('title updated');
		});

		it('resets the auto-dismiss timer when updating with the same timeout value [toast-25]', async () => {
			const { test, manager } = await withManager();
			const toastId = manager.add({ title: 'title', timeout: 1000 });
			await test.settle();
			expect(test.byTestId('title')).not.toBe(null);
			await test.tick(900);
			expect(test.byTestId('title')).not.toBe(null);
			manager.update(toastId, { timeout: 1000 });
			await test.tick(200);
			expect(test.byTestId('title')).not.toBe(null);
			await test.tick(800);
			await test.tick(FRAME);
			expect(test.byTestId('title')).toBe(null);
		});

		it('resets the auto-dismiss timer when updating from 0 to a timeout, then updating with the same timeout again [toast-26]', async () => {
			const { test, manager } = await withManager();
			const toastId = manager.add({ title: 'title', timeout: 0 });
			await test.settle();
			expect(test.byTestId('title')).not.toBe(null);
			manager.update(toastId, { timeout: 1000 });
			await test.tick(900);
			expect(test.byTestId('title')).not.toBe(null);
			manager.update(toastId, { timeout: 1000 });
			await test.tick(200);
			expect(test.byTestId('title')).not.toBe(null);
			await test.tick(800);
			await test.tick(FRAME);
			expect(test.byTestId('title')).toBe(null);
		});

		it('auto-dismisses when updating timeout from 0 to a positive value [toast-27]', async () => {
			const { test, manager } = await withManager();
			const toastId = manager.add({ title: 'title', timeout: 0 });
			await test.settle();
			expect(test.byTestId('title')).not.toBe(null);
			manager.update(toastId, { timeout: 1000 });
			await test.tick(1000);
			await test.tick(FRAME);
			expect(test.byTestId('title')).toBe(null);
		});

		it('schedules a timer when updating a loading toast to a non-loading type [toast-28]', async () => {
			const { test, manager } = await withManager();
			const toastId = manager.add({ title: 'loading', type: 'loading' });
			await test.settle();
			expect(test.byTestId('title')).toHaveTextContent('loading');
			manager.update(toastId, { title: 'success', type: 'success', timeout: 1000 });
			await test.settle();
			expect(test.byTestId('title')).toHaveTextContent('success');
			await test.tick(1000);
			await test.tick(FRAME);
			expect(test.byTestId('title')).toBe(null);
		});

		it('does not clear the auto-dismiss timer when updated twice before a re-render [toast-29]', async () => {
			const { test, manager } = await withManager();
			const toastId = manager.add({ title: 'loading', type: 'loading' });
			await test.settle();
			expect(test.byTestId('title')).toHaveTextContent('loading');
			manager.update(toastId, { type: 'success', timeout: 1000 });
			manager.update(toastId, { title: 'new' });
			await test.settle();
			expect(test.byTestId('title')).toHaveTextContent('new');
			await test.tick(1000);
			await test.tick(FRAME);
			expect(test.byTestId('title')).toBe(null);
		});
	});

	describe('close', () => {
		it('closes a toast [toast-30]', async () => {
			const { test, manager } = await withManager();
			const toastId = manager.add({ title: 'title' });
			await test.settle();
			manager.close(toastId);
			await test.tick(FRAME);
			expect(test.byTestId('title')).toBe(null);
		});

		it('closes all toasts [toast-31]', async () => {
			const { test, manager } = await withManager();
			Array.from({ length: 5 }).forEach(() => manager.add({ title: 'title' }));
			await test.settle();
			expect(test.allByTestId('title')).toHaveLength(5);
			manager.close();
			await test.tick(FRAME);
			expect(test.byTestId('title')).toBe(null);
		});

		it('does not call onClose when closing toasts that are already ending [toast-32]', async () => {
			const { test, manager } = await withManager();
			const onCloseSpy1 = vi.fn(() => {
				manager.close();
			});
			const onCloseSpy2 = vi.fn();
			const toastId1 = manager.add({ title: 'toast 1', onClose: onCloseSpy1 });
			manager.add({ title: 'toast 2', onClose: onCloseSpy2 });
			await test.settle();
			manager.close(toastId1);
			await test.settle();
			expect(onCloseSpy1.mock.calls.length).toBe(1);
			expect(onCloseSpy2.mock.calls.length).toBe(1);
		});
	});
});
