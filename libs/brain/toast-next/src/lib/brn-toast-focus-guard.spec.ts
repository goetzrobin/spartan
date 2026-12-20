import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { renderToastHost, type ToastTest, useToastClock } from './brn-toast-testing.test';

const FRAME = 20;

function byTestId(test: ToastTest, id: string): HTMLElement {
	const element = test.byTestId(id);
	if (element === null) throw new Error(`no ${id}`);
	return element;
}

async function enterByF6(test: ToastTest): Promise<void> {
	await userEvent.keyboard('{F6}');
	await test.settle();
}

function focusFromViewport(test: ToastTest): void {
	byTestId(test, 'leading-guard').dispatchEvent(new FocusEvent('focus', { relatedTarget: byTestId(test, 'viewport') }));
}

describe('BrnToast focus guards', () => {
	beforeEach(() => {
		useToastClock();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('focuses first toast upon tab after viewport is focused [toast-183]', async () => {
		const test = await renderToastHost();
		byTestId(test, 'outside').focus();
		test.provider.add({ title: 'title' });
		await test.settle();
		await enterByF6(test);
		await userEvent.keyboard('{Tab}');
		await test.settle();
		expect(byTestId(test, 'root')).toHaveFocus();
	});

	it('keeps timers paused on F6 after the outer focus guard returned focus to the page [toast-220]', async () => {
		const test = await renderToastHost();
		const origin = byTestId(test, 'outside');
		test.provider.add({ title: 'title' });
		await test.settle();
		origin.focus();
		await enterByF6(test);
		expect(byTestId(test, 'viewport')).toHaveFocus();
		origin.focus();
		await test.settle();
		expect(byTestId(test, 'outer-guard')).toHaveAttribute('tabindex', '0');
		expect(byTestId(test, 'outer-guard')).not.toHaveAttribute('hidden');
		byTestId(test, 'outer-guard').focus();
		await test.settle();
		expect(origin).toHaveFocus();
		await enterByF6(test);
		expect(byTestId(test, 'viewport')).toHaveFocus();
		expect(byTestId(test, 'viewport')).toHaveAttribute('data-expanded');
		await test.tick(5001);
		await test.tick(FRAME);
		expect(test.byTestId('root')).not.toBe(null);
	});

	it('resumes timers after tabbing past the last toast when the F6 origin was disabled [toast-221]', async () => {
		const test = await renderToastHost();
		const origin = byTestId(test, 'outside') as HTMLButtonElement;
		test.provider.add({ title: 'title' });
		await test.settle();
		origin.focus();
		await enterByF6(test);
		expect(byTestId(test, 'viewport')).toHaveAttribute('data-expanded');
		byTestId(test, 'root').focus();
		origin.disabled = true;
		byTestId(test, 'trailing-guard').focus();
		await test.settle();
		document.body.focus();
		const other = document.createElement('button');
		document.body.appendChild(other);
		other.focus();
		await test.settle();
		expect(byTestId(test, 'viewport')).not.toHaveAttribute('data-expanded');
		await test.tick(5001);
		await test.tick(FRAME);
		expect(test.byTestId('root')).toBe(null);
		other.remove();
	});

	describe('focus management', () => {
		it('skips toasts animating out when tabbing into the viewport [toast-226]', async () => {
			const test = await renderToastHost();
			byTestId(test, 'outside').focus();
			test.provider.add({ title: 'oldest' });
			test.provider.add({ title: 'newest' });
			await test.settle();
			const [newest, survivor] = test.allByTestId('root');
			const closeButton = newest?.querySelector<HTMLElement>('[aria-label="close-press"]');
			closeButton?.click();
			await test.settle();
			await enterByF6(test);
			focusFromViewport(test);
			await test.settle();
			expect(survivor).toHaveFocus();
			expect(newest).not.toHaveFocus();
		});

		it('returns focus when no toast can receive focus [toast-227]', async () => {
			const test = await renderToastHost((host) => {
				host.limit.set(0);
			});
			const button = byTestId(test, 'outside');
			button.focus();
			test.provider.add({ title: 'title' });
			await test.settle();
			await enterByF6(test);
			expect(byTestId(test, 'viewport')).toHaveFocus();
			focusFromViewport(test);
			await test.settle();
			expect(button).toHaveFocus();
		});

		it('returns focus to the trigger when every toast is closed [toast-228]', async () => {
			const test = await renderToastHost((host) => {
				host.timeout.set(0);
			});
			const button = byTestId(test, 'outside');
			button.focus();
			test.provider.add({ title: 'title' });
			await test.settle();
			await enterByF6(test);
			focusFromViewport(test);
			await test.settle();
			expect(byTestId(test, 'root')).toHaveFocus();
			test.provider.close();
			await test.settle();
			expect(button).toHaveFocus();
		});

		it('moves focus past toasts animating out when one is closed [toast-229]', async () => {
			const test = await renderToastHost((host) => {
				host.timeout.set(0);
			});
			const button = byTestId(test, 'outside');
			button.focus();
			test.provider.add({ title: 'oldest' });
			test.provider.add({ id: 'middle', title: 'middle' });
			test.provider.add({ id: 'newest', title: 'newest' });
			await test.settle();
			const [newest, middle, oldest] = test.allByTestId('root');
			expect(middle).toHaveTextContent('middle');
			await enterByF6(test);
			focusFromViewport(test);
			await test.settle();
			expect(newest).toHaveFocus();
			test.provider.close('middle');
			test.provider.close('newest');
			await test.settle();
			expect(middle).toHaveAttribute('data-ending-style');
			expect(oldest).toHaveFocus();
		});
	});
});
