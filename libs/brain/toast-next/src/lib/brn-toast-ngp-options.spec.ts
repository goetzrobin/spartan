import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToastHost, type ToastTest, useToastClock } from './brn-toast-testing.test';

function root(test: ToastTest, title: string): HTMLElement | null {
	return test.allByTestId('root').find((toast) => toast.textContent.includes(title)) ?? null;
}

describe('BrnToast without the ng-primitives sequential mode and gap', () => {
	beforeEach(() => {
		useToastClock();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('sets data-paused on background toasts in sequential mode [ngtoast-74]', async () => {
		const test = await renderToastHost();
		test.provider.add({ title: 'Back' });
		await test.settle();
		expect(root(test, 'Back')).not.toHaveAttribute('data-paused');

		test.provider.add({ title: 'Front' });
		await test.settle();

		expect(root(test, 'Back')).not.toHaveAttribute('data-paused');
		expect(root(test, 'Front')).not.toHaveAttribute('data-paused');
	});

	it('keeps a toast behind the front one paused with sequential [ngtoast-111]', async () => {
		const test = await renderToastHost();
		const id = test.provider.add({ title: 'Back', timeout: 60_000 });
		test.provider.add({ title: 'Front', timeout: 60_000 });
		await test.settle();

		test.provider.update(id, { timeout: 50 });
		await test.tick(250);

		expect(root(test, 'Back')).toBeNull();
		expect(root(test, 'Front')).not.toBeNull();
	});

	it('exposes the configured gap as a custom property [ngtoast-75]', async () => {
		const test = await renderToastHost();
		test.provider.add({ title: 'A' });
		await test.settle();

		const toast = root(test, 'A');
		expect(toast?.style.getPropertyValue('--toast-index')).toBe('0');
		expect(toast?.style.getPropertyValue('--toast-gap')).toBe('');
		expect(test.byTestId('viewport')?.style.getPropertyValue('--toast-gap')).toBe('');
	});
});
