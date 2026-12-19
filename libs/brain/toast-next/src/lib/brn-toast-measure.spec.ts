import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToastHost, useToastClock } from './brn-toast-testing.test';

const FRAME = 20;

const LONG_TITLE = Array.from({ length: 40 }, (_, index) => `word${index}`).join(' ');

describe('BrnToast measuring without a root element lookup', () => {
	beforeEach(() => {
		useToastClock();
	});

	afterEach(() => {
		vi.restoreAllMocks();
		vi.useRealTimers();
	});

	it('takes the height from the content observers when the measure command finds no root element', async () => {
		const test = await renderToastHost();
		const lookup = vi.spyOn(test.provider, 'rootElement').mockReturnValue(null);
		test.provider.add({ id: 'a', title: 'short' });
		await test.tick(FRAME);
		expect(test.provider.toasts()[0]?.phase).toBe('open');
		expect(lookup).toHaveBeenCalledWith('a');
		const before = test.provider.toasts()[0]?.height ?? 0;
		expect(before).toBeGreaterThan(0);

		test.provider.update('a', { title: LONG_TITLE });
		await test.settle();

		const root = test.byTestId('root');
		if (root === null) throw new Error('no toast root');
		root.style.height = 'auto';
		const natural = root.offsetHeight;
		root.style.height = '';
		expect(natural).toBeGreaterThan(before);
		await vi.waitFor(() => {
			expect(test.provider.toasts()[0]?.height).toBe(natural);
		});
		expect(test.byTestId('viewport')?.style.getPropertyValue('--toast-frontmost-height')).toBe(`${natural}px`);
	});
});
