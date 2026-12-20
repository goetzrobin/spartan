import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BrnToastPromiseOptions } from './brn-toast-options';
import { renderToastHost, type ToastTest, useToastClock } from './brn-toast-testing.test';

const FRAME = 20;

function settleAfter<Value>(
	ms: number,
	outcome: { readonly value: Value } | { readonly error: Error },
): Promise<Value> {
	return new Promise<Value>((resolve, reject) => {
		setTimeout(() => {
			if ('value' in outcome) resolve(outcome.value);
			else reject(outcome.error);
		}, ms);
	});
}

function show<Value>(test: ToastTest, promise: Promise<Value>, options: BrnToastPromiseOptions<Value, unknown>): void {
	test.provider.promise(promise, options).catch(() => undefined);
}

async function tick(test: ToastTest, ms: number): Promise<void> {
	await test.tick(ms);
	await test.tick(FRAME);
}

function text(test: ToastTest, id: string): string {
	return test.byTestId(id)?.textContent ?? '';
}

describe('BrnToast provider promise', () => {
	beforeEach(() => {
		useToastClock();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	const plain = { loading: 'loading', success: 'success', error: 'error' } as const;

	it('displays success state as description after promise resolves [toast-130]', async () => {
		const test = await renderToastHost();
		show(test, settleAfter(1000, { value: 'success' }), plain);
		await test.settle();
		expect(text(test, 'description')).toBe('loading');
		await test.tick(1000);
		expect(text(test, 'description')).toBe('success');
	});

	it('displays error state as description after promise rejects [toast-131]', async () => {
		const test = await renderToastHost();
		show(test, settleAfter(1000, { error: new Error('error') }), plain);
		await test.settle();
		expect(text(test, 'description')).toBe('loading');
		await test.tick(1000);
		expect(text(test, 'description')).toBe('error');
	});

	it('passes data when success is a function [toast-132]', async () => {
		const test = await renderToastHost();
		show(test, settleAfter(1000, { value: 'test success' }), {
			loading: 'loading',
			success: (data) => `${data}`,
			error: 'error',
		});
		await test.settle();
		expect(text(test, 'description')).toBe('loading');
		await test.tick(1000);
		expect(text(test, 'description')).toBe('test success');
	});

	it('accepts a function that returns full options for the success state [toast-133]', async () => {
		const test = await renderToastHost();
		show(test, settleAfter(1000, { value: 'everything' }), {
			loading: 'loading',
			success: (data) => ({ title: `saved ${data}`, description: 'done', timeout: 2000 }),
			error: 'error',
		});
		await test.tick(1000);
		expect(text(test, 'title')).toBe('saved everything');
		expect(text(test, 'description')).toBe('done');
		await test.tick(1999);
		expect(test.byTestId('root')).not.toBe(null);
		await tick(test, 2);
		expect(test.byTestId('root')).toBe(null);
	});

	it('passes data when error is a function [toast-134]', async () => {
		const test = await renderToastHost();
		show(test, settleAfter(1000, { error: new Error('test error') }), {
			loading: 'loading',
			success: 'success',
			error: (error) => (error instanceof Error ? error.message : 'unknown'),
		});
		await test.settle();
		await test.tick(1000);
		expect(text(test, 'description')).toBe('test error');
	});

	it('supports custom options [toast-135]', async () => {
		const test = await renderToastHost();
		show(test, settleAfter(1000, { value: 'success' }), {
			loading: { title: 'loading title', description: 'loading description' },
			success: 'success',
			error: 'error',
		});
		await test.settle();
		expect(text(test, 'title')).toBe('loading title');
		expect(text(test, 'description')).toBe('loading description');
	});

	it('does not reopen a dismissed promise toast when it resolves [toast-136]', async () => {
		const test = await renderToastHost();
		show(test, settleAfter(1000, { value: 'success' }), plain);
		await test.settle();
		expect(text(test, 'description')).toBe('loading');
		test.byTestId('root')?.querySelector<HTMLElement>('[aria-label="close-press"]')?.click();
		await tick(test, 1000);
		expect(test.byTestId('root')).toBe(null);
	});

	describe('timeout handling', () => {
		it('auto-dismisses success toast after default timeout when promise resolves [toast-137]', async () => {
			const test = await renderToastHost();
			show(test, settleAfter(1000, { value: 'success' }), plain);
			await test.settle();
			expect(text(test, 'description')).toBe('loading');
			await test.tick(1000);
			expect(text(test, 'description')).toBe('success');
			await tick(test, 5000);
			expect(test.byTestId('root')).toBe(null);
		});

		it('auto-dismisses error toast after default timeout when promise rejects [toast-138]', async () => {
			const test = await renderToastHost();
			show(test, settleAfter(1000, { error: new Error('error') }), plain);
			await test.settle();
			expect(text(test, 'description')).toBe('loading');
			await test.tick(1000);
			expect(text(test, 'description')).toBe('error');
			await tick(test, 5000);
			expect(test.byTestId('root')).toBe(null);
		});

		it('uses custom timeout from success options when promise resolves [toast-139]', async () => {
			const test = await renderToastHost();
			show(test, settleAfter(1000, { value: 'success' }), {
				loading: 'loading',
				success: { description: 'success', timeout: 2000 },
				error: 'error',
			});
			await test.tick(1000);
			expect(text(test, 'description')).toBe('success');
			await tick(test, 1000);
			expect(test.byTestId('root')).not.toBe(null);
			await tick(test, 1000);
			expect(test.byTestId('root')).toBe(null);
		});

		it('uses custom timeout from error options when promise rejects [toast-140]', async () => {
			const test = await renderToastHost();
			show(test, settleAfter(1000, { error: new Error('error') }), {
				loading: 'loading',
				success: 'success',
				error: { description: 'error', timeout: 3000 },
			});
			await test.tick(1000);
			expect(text(test, 'description')).toBe('error');
			await tick(test, 2000);
			expect(test.byTestId('root')).not.toBe(null);
			await tick(test, 1000);
			expect(test.byTestId('root')).toBe(null);
		});

		it('uses provider timeout when no custom timeout is specified [toast-141]', async () => {
			const test = await renderToastHost((host) => {
				host.timeout.set(1000);
			});
			show(test, settleAfter(1000, { value: 'success' }), plain);
			await test.tick(1000);
			expect(text(test, 'description')).toBe('success');
			await tick(test, 1000);
			expect(test.byTestId('root')).toBe(null);
		});

		it('does not inherit a loading timeout when success does not specify one [toast-142]', async () => {
			const test = await renderToastHost();
			show(test, settleAfter(1000, { value: 'success' }), {
				loading: { description: 'loading', timeout: 0 },
				success: 'success',
				error: 'error',
			});
			await test.settle();
			expect(text(test, 'description')).toBe('loading');
			await test.tick(1000);
			expect(text(test, 'description')).toBe('success');
			await tick(test, 5000);
			expect(test.byTestId('root')).toBe(null);
		});

		it('does not auto-dismiss when timeout is set to 0 [toast-143]', async () => {
			const test = await renderToastHost();
			show(test, settleAfter(1000, { value: 'success' }), {
				loading: 'loading',
				success: { description: 'success', timeout: 0 },
				error: 'error',
			});
			await test.tick(1000);
			expect(text(test, 'description')).toBe('success');
			await tick(test, 10000);
			expect(test.byTestId('root')).not.toBe(null);
		});

		it('pauses timers when hovering over toast [toast-144]', async () => {
			const test = await renderToastHost();
			show(test, settleAfter(1000, { value: 'success' }), {
				loading: 'loading',
				success: { description: 'success', timeout: 3000 },
				error: 'error',
			});
			await test.tick(1000);
			expect(text(test, 'description')).toBe('success');
			await test.tick(1000);
			const viewport = test.byTestId('viewport');
			if (viewport === null) throw new Error('no viewport');
			viewport.dispatchEvent(new MouseEvent('mouseenter'));
			await tick(test, 5000);
			expect(test.byTestId('root')).not.toBe(null);
			viewport.dispatchEvent(new MouseEvent('mouseleave'));
			await tick(test, 2000);
			expect(test.byTestId('root')).toBe(null);
		});
	});

	describe('update', () => {
		it('updates the toast [toast-145]', async () => {
			const test = await renderToastHost();
			const id = test.provider.add({ title: 'test' });
			await test.settle();
			expect(text(test, 'title')).toBe('test');
			test.provider.update(id, { title: 'updated' });
			await test.settle();
			expect(text(test, 'title')).toBe('updated');
		});

		it('increments updateKey when updating a toast [toast-146]', async () => {
			const test = await renderToastHost();
			const id = test.provider.add({ title: 'Draft', timeout: 0 });
			await test.settle();
			expect(test.provider.toasts()[0]?.updateKey).toBe(0);
			test.provider.update(id, { title: 'Draft synced' });
			await test.settle();
			expect(test.provider.toasts()[0]?.updateKey).toBe(1);
		});

		it('auto-dismisses when timeout changes from 0 to a positive value [toast-147]', async () => {
			const test = await renderToastHost();
			const id = test.provider.add({ title: 'test', timeout: 0 });
			await test.settle();
			expect(test.byTestId('root')).not.toBe(null);
			test.provider.update(id, { timeout: 1000 });
			await tick(test, 1000);
			expect(test.byTestId('root')).toBe(null);
		});

		it('schedules a timer when updating a loading toast to a non-loading type [toast-148]', async () => {
			const test = await renderToastHost();
			const id = test.provider.add({ title: 'loading', type: 'loading' });
			await test.settle();
			expect(text(test, 'title')).toBe('loading');
			test.provider.update(id, { title: 'success', type: 'success', timeout: 1000 });
			await test.settle();
			expect(text(test, 'title')).toBe('success');
			await tick(test, 1000);
			expect(test.byTestId('root')).toBe(null);
		});
	});
});
