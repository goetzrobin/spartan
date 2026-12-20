import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToastHost, useToastClock } from './brn-toast-testing.test';

describe('BrnToastRoot countdown attributes', () => {
	beforeEach(() => {
		useToastClock();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('exposes the duration as a custom property [ngtoast-71]', async () => {
		const toast = await renderToastHost();
		toast.provider.add({ title: 'A', timeout: 4000 });
		await toast.settle();

		expect(toast.byTestId('root')?.style.getPropertyValue('--toast-duration')).toBe('4000ms');
	});

	it('takes the duration from the provider when the toast sets none', async () => {
		const toast = await renderToastHost((host) => host.timeout.set(3000));
		toast.provider.add({ title: 'A' });
		await toast.settle();

		expect(toast.byTestId('root')?.style.getPropertyValue('--toast-duration')).toBe('3000ms');
	});

	it('sets data-paused while expanded [ngtoast-72]', async () => {
		const toast = await renderToastHost();
		toast.provider.add({ title: 'A' });
		await toast.settle();
		const root = () => toast.byTestId('root');

		expect(root()?.hasAttribute('data-paused')).toBe(false);

		toast.byTestId('viewport')?.dispatchEvent(new MouseEvent('mouseenter'));
		await toast.settle();

		expect(root()?.hasAttribute('data-expanded')).toBe(true);
		expect(root()?.hasAttribute('data-paused')).toBe(true);

		toast.byTestId('viewport')?.dispatchEvent(new MouseEvent('mouseleave'));
		await toast.settle();

		expect(root()?.hasAttribute('data-paused')).toBe(false);
	});

	it('sets data-paused on persistent toasts [ngtoast-73]', async () => {
		const toast = await renderToastHost();
		toast.provider.add({ title: 'A', timeout: 0 });
		await toast.settle();

		expect(toast.byTestId('root')?.hasAttribute('data-paused')).toBe(true);
		expect(toast.byTestId('root')?.style.getPropertyValue('--toast-duration')).toBe('');
	});

	it('keeps data-paused off a running toast and keeps the duration while paused', async () => {
		const toast = await renderToastHost();
		toast.provider.add({ title: 'A', timeout: 4000 });
		await toast.settle();
		await toast.tick(1000);

		expect(toast.byTestId('root')?.hasAttribute('data-paused')).toBe(false);

		toast.byTestId('viewport')?.dispatchEvent(new MouseEvent('mouseenter'));
		await toast.settle();

		expect(toast.byTestId('root')?.style.getPropertyValue('--toast-duration')).toBe('4000ms');
	});
});
