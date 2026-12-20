import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { renderToastHost, type ToastTest, useToastClock } from './brn-toast-testing.test';

const FRAME = 20;

function closeButton(test: ToastTest, index = 0): HTMLElement {
	const button = (test.fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>(
		'[aria-label="close-press"]',
	)[index];
	if (button === undefined) throw new Error('no close button');
	return button;
}

function viewport(test: ToastTest): HTMLElement {
	const element = test.byTestId('viewport');
	if (element === null) throw new Error('no viewport');
	return element;
}

describe('BrnToast parts', () => {
	beforeEach(() => {
		useToastClock();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('adds aria-labelledby to the root element [toast-164]', async () => {
		const test = await renderToastHost();
		test.provider.add({ title: 'title', description: 'description' });
		await test.settle();
		expect(test.byTestId('root')).toHaveAttribute('aria-labelledby', test.byTestId('title')?.id);
	});

	it('adds aria-describedby to the root element [toast-164]', async () => {
		const test = await renderToastHost();
		test.provider.add({ title: 'title', description: 'description' });
		await test.settle();
		expect(test.byTestId('root')).toHaveAttribute('aria-describedby', test.byTestId('description')?.id);
	});

	it('closes the toast when clicked [toast-12]', async () => {
		const test = await renderToastHost();
		test.provider.add({ title: 'title' });
		await test.settle();
		expect(test.byTestId('title')).not.toBe(null);
		closeButton(test).click();
		await test.tick(FRAME);
		expect(test.byTestId('title')).toBe(null);
	});

	it('closes when pressing escape [toast-58]', async () => {
		const test = await renderToastHost();
		test.provider.add({ title: 'title' });
		await test.settle();
		test.byTestId('root')?.focus();
		test.byTestId('root')?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
		await test.tick(FRAME);
		expect(test.byTestId('root')).toBe(null);
	});

	it('hides the close button from assistive technology until the viewport expands', async () => {
		const test = await renderToastHost();
		test.provider.add({ title: 'title' });
		await test.settle();
		expect(closeButton(test)).toHaveAttribute('aria-hidden', 'true');
		viewport(test).dispatchEvent(new MouseEvent('mouseenter'));
		await test.settle();
		expect(closeButton(test)).not.toHaveAttribute('aria-hidden');
		viewport(test).dispatchEvent(new MouseEvent('mouseleave'));
		await test.settle();
		expect(closeButton(test)).toHaveAttribute('aria-hidden', 'true');
	});

	it('keeps the close button exposed to assistive technology while it has focus', async () => {
		const test = await renderToastHost();
		test.provider.add({ title: 'title' });
		await test.settle();
		const withoutRing: FocusOptions & { readonly focusVisible: boolean } = { focusVisible: false };
		closeButton(test).focus(withoutRing);
		await test.settle();
		expect(closeButton(test)).toHaveFocus();
		expect(closeButton(test).matches(':focus-visible')).toBe(false);
		expect(viewport(test)).not.toHaveAttribute('data-expanded');
		expect(closeButton(test)).not.toHaveAttribute('aria-hidden');
		closeButton(test).blur();
		await test.settle();
		expect(closeButton(test)).toHaveAttribute('aria-hidden', 'true');
	});

	it('marks content behind the frontmost toast with data-behind [toast-14]', async () => {
		const test = await renderToastHost();
		test.provider.add({ title: 'toast 1' });
		test.provider.add({ title: 'toast 2' });
		await test.settle();
		const [front, back] = test.allByTestId('content');
		expect(front).not.toHaveAttribute('data-behind');
		expect(back).toHaveAttribute('data-behind');
	});

	it('reflects the expanded state when the viewport is hovered [toast-15]', async () => {
		const test = await renderToastHost();
		test.provider.add({ title: 'title' });
		await test.settle();
		const content = test.byTestId('content');
		expect(content).not.toHaveAttribute('data-expanded');
		viewport(test).dispatchEvent(new MouseEvent('mouseenter'));
		await test.settle();
		expect(content).toHaveAttribute('data-expanded');
	});

	it('sets the vertical offset CSS variable [toast-49]', async () => {
		const test = await renderToastHost();
		test.provider.add({ title: 'title' });
		await test.settle();
		expect(test.byTestId('root')?.style.getPropertyValue('--toast-offset-y')).not.toBe('');
	});

	it('sets the measured frontmost toast height CSS variable [toast-179]', async () => {
		const test = await renderToastHost();
		test.provider.add({ title: 'title' });
		await test.tick(FRAME);
		expect(viewport(test).style.getPropertyValue('--toast-frontmost-height')).not.toBe('');
	});

	it('marks toasts as limited when the limit is exceeded [toast-152]', async () => {
		const test = await renderToastHost((host) => {
			host.limit.set(2);
		});
		test.provider.add({ id: 't1', title: 't1' });
		await test.settle();
		const toast1 = test.byTestId('root');
		expect(toast1).not.toHaveAttribute('data-limited');
		test.provider.add({ id: 't2', title: 't2' });
		await test.settle();
		expect(test.allByTestId('root')[0]).not.toHaveAttribute('data-limited');
		test.provider.add({ id: 't3', title: 't3' });
		await test.settle();
		expect(test.allByTestId('root')[0]).not.toHaveAttribute('data-limited');
		expect(toast1).toHaveAttribute('data-limited');
	});

	it('calls onClose when the toast auto-dismisses [toast-127]', async () => {
		const test = await renderToastHost();
		const onClose = vi.fn();
		test.provider.add({ title: 'title', onClose });
		await test.settle();
		expect(onClose.mock.calls.length).toBe(0);
		await test.tick(5000);
		expect(onClose.mock.calls.length).toBe(1);
	});

	it('calls onRemove when the toast is removed [toast-128]', async () => {
		const test = await renderToastHost();
		const onRemove = vi.fn();
		test.provider.add({ title: 'title', onRemove });
		await test.settle();
		closeButton(test).click();
		await test.settle();
		expect(onRemove).not.toHaveBeenCalled();
		await test.tick(FRAME);
		expect(onRemove).toHaveBeenCalledTimes(1);
	});

	it('applies correct ARIA attributes for high priority toasts [toast-129]', async () => {
		const test = await renderToastHost();
		const id = test.provider.add({ title: 'high priority', priority: 'high' });
		await test.settle();
		const highRoot = test.byTestId('root');
		expect(highRoot?.getAttribute('role')).toBe('alertdialog');
		expect(highRoot?.getAttribute('aria-modal')).toBe('false');
		const alert = (test.fixture.nativeElement as HTMLElement).querySelector('[role="alert"]');
		expect(alert).not.toBe(null);
		expect(alert?.getAttribute('aria-atomic')).toBe('true');
		test.provider.close(id);
		await test.settle();
		expect((test.fixture.nativeElement as HTMLElement).querySelector('[role="alert"]')).toBe(null);
	});

	it('hides the announcer and the focus guards with one visually hidden style', async () => {
		const test = await renderToastHost();
		const host = test.fixture.nativeElement as HTMLElement;
		const hidden = [
			host.querySelector<HTMLElement>('brn-toast-announcer'),
			test.byTestId('outer-guard'),
			test.byTestId('leading-guard'),
		];
		for (const element of hidden) {
			expect(element?.style.position).toBe('fixed');
			expect(element?.style.top).toBe('-1px');
			expect(element?.style.left).toBe('0px');
			expect(element?.style.margin).toBe('0px');
			expect(element?.style.clipPath).toBe('inset(50%)');
			expect(element?.style.width).toBe('1px');
			expect(element?.style.height).toBe('1px');
		}
	});

	describe('pausing', () => {
		it('pauses timers when hovering [toast-204]', async () => {
			const test = await renderToastHost();
			test.provider.add({ title: 'title' });
			await test.settle();
			test.byTestId('root')?.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
			viewport(test).dispatchEvent(new MouseEvent('mouseenter'));
			await test.tick(5000);
			await test.tick(FRAME);
			expect(test.byTestId('root')).not.toBe(null);
			expect(test.byTestId('root')).not.toHaveAttribute('data-ending-style');
		});

		it('resumes timers when not hovering [toast-205]', async () => {
			const test = await renderToastHost();
			test.provider.add({ title: 'title' });
			await test.settle();
			viewport(test).dispatchEvent(new MouseEvent('mouseenter'));
			await test.tick(5000);
			viewport(test).dispatchEvent(new MouseEvent('mouseleave'));
			await test.tick(4999);
			expect(test.byTestId('root')).not.toBe(null);
			await test.tick(1);
			await test.tick(FRAME);
			expect(test.byTestId('root')).toBe(null);
		});

		it('pauses timers when the viewport is focused [toast-206]', async () => {
			const test = await renderToastHost();
			test.byTestId('outside')?.focus();
			test.provider.add({ title: 'title' });
			await test.settle();
			await userEvent.keyboard('{F6}');
			await test.settle();
			expect(viewport(test)).toHaveFocus();
			await test.tick(5000);
			await test.tick(FRAME);
			expect(test.byTestId('root')).not.toBe(null);
			expect(test.byTestId('root')).not.toHaveAttribute('data-ending-style');
		});

		it('resumes timers when the viewport is blurred [toast-219]', async () => {
			const test = await renderToastHost();
			const button = test.byTestId('outside');
			button?.focus();
			test.provider.add({ title: 'title' });
			await test.settle();
			await userEvent.keyboard('{F6}');
			await test.settle();
			button?.focus();
			await test.tick(5000);
			await test.tick(FRAME);
			expect(test.byTestId('root')).toBe(null);
		});

		it('resumes timers when the window regains focus [toast-222]', async () => {
			const test = await renderToastHost();
			test.provider.add({ title: 'title' });
			await test.settle();
			window.dispatchEvent(new FocusEvent('blur'));
			await test.tick(6000);
			await test.tick(FRAME);
			expect(test.byTestId('root')).not.toBe(null);
			window.dispatchEvent(new FocusEvent('focus'));
			await test.tick(5000);
			await test.tick(FRAME);
			expect(test.byTestId('root')).toBe(null);
		});
	});
});
