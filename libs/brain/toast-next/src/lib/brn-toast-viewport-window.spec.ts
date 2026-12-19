import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { renderToastHost, type ToastTest, useToastClock } from './brn-toast-testing.test';

const FRAME = 20;

function byTestId(test: ToastTest, id: string): HTMLElement {
	const element = test.byTestId(id);
	if (element === null) throw new Error(`no ${id}`);
	return element;
}

function toast(test: ToastTest, id: string): HTMLElement | null {
	return (test.fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(`[data-brn-toast-id="${id}"]`);
}

function windowEvent(type: 'blur' | 'focus'): void {
	window.dispatchEvent(new FocusEvent(type));
}

function keydown(target: HTMLElement, init: KeyboardEventInit): boolean {
	return target.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }));
}

async function press(test: ToastTest, keys: string): Promise<void> {
	await userEvent.keyboard(keys);
	await test.settle();
}

describe('BrnToast viewport window and focus', () => {
	beforeEach(() => {
		useToastClock();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('runs the timer of a toast added by a window focus listener after the window blurred while empty [toast-218]', async () => {
		const test = await renderToastHost();
		windowEvent('blur');
		await test.settle();
		const addToast = () => test.provider.add({ title: 'title' });
		window.addEventListener('focus', addToast);
		try {
			windowEvent('focus');
			await test.settle();
			expect(test.byTestId('root')).not.toBe(null);
			await test.tick(5001);
			await test.tick(FRAME);
			expect(test.byTestId('root')).toBe(null);
		} finally {
			window.removeEventListener('focus', addToast);
		}
	});

	it('keeps timers paused on viewport blur while the window is blurred [toast-224]', async () => {
		const test = await renderToastHost();
		const button = byTestId(test, 'outside');
		button.focus();
		test.provider.add({ title: 'title' });
		await test.settle();
		keydown(button, { key: 'F6' });
		await test.settle();
		expect(byTestId(test, 'viewport')).toHaveFocus();
		await test.tick(1000);

		windowEvent('blur');
		await test.settle();
		button.focus();
		await test.tick(10000);
		expect(test.byTestId('root')).not.toBe(null);
		windowEvent('focus');
		await test.settle();
	});

	it('collapses a deferred mouseleave after a closing toast is removed while blurred [toast-225]', async () => {
		const test = await renderToastHost();
		test.provider.add({ title: 'first' });
		test.provider.add({ title: 'second' });
		await test.tick(FRAME);
		const viewport = byTestId(test, 'viewport');
		const [newestRoot] = test.allByTestId('root');
		if (newestRoot === undefined) throw new Error('no root');
		const finished: (() => void)[] = [];
		const animationFinished = new Promise<void>((resolve) => {
			finished.push(resolve);
		});
		Object.defineProperty(newestRoot, 'getAnimations', {
			value: () => [{ finished: animationFinished, effect: null }],
			configurable: true,
		});
		viewport.dispatchEvent(new MouseEvent('mouseenter'));
		await test.settle();
		expect(viewport).toHaveAttribute('data-expanded');

		test.provider.close(test.provider.toasts()[0]?.id);
		await test.settle();
		expect(newestRoot).toHaveAttribute('data-ending-style');
		viewport.dispatchEvent(new MouseEvent('mouseleave'));
		windowEvent('blur');
		await test.tick(FRAME);
		for (const finish of finished) finish();
		await test.tick(FRAME);
		expect(test.allByTestId('root')).toHaveLength(1);
		expect(viewport).not.toHaveAttribute('data-expanded');
		windowEvent('focus');
		await test.settle();
	});

	it('leaves focus alone when it is outside the viewport [toast-230]', async () => {
		const test = await renderToastHost((host) => {
			host.timeout.set(0);
		});
		const button = byTestId(test, 'outside');
		button.focus();
		test.provider.add({ title: 'title' });
		test.provider.add({ title: 'title' });
		await test.settle();
		test.provider.close();
		await test.tick(FRAME);
		expect(button).toHaveFocus();
	});

	it('returns focus to the origin when onClose adds an unmounted replacement toast [toast-231]', async () => {
		const test = await renderToastHost((host) => {
			host.timeout.set(0);
		});
		const origin = byTestId(test, 'outside');
		test.provider.add({
			id: 'first',
			title: 'first',
			onClose: () => test.provider.add({ id: 'replacement', title: 'replacement' }),
		});
		origin.focus();
		await test.settle();
		await press(test, '{F6}{Tab}');
		expect(toast(test, 'first')).toHaveFocus();

		await press(test, '{Escape}');
		await test.tick(FRAME);
		expect(toast(test, 'replacement')).not.toBe(null);
		expect(toast(test, 'first')).toBe(null);
		expect(origin).toHaveFocus();
	});

	const disablers: readonly { readonly name: string; readonly disable: (element: HTMLButtonElement) => void }[] = [
		{
			name: 'hidden',
			disable: (element) => {
				element.hidden = true;
			},
		},
		{
			name: 'disabled',
			disable: (element) => {
				element.disabled = true;
			},
		},
		{
			name: 'inert',
			disable: (element) => {
				element.inert = true;
			},
		},
	];
	for (const { name, disable } of disablers) {
		it(`leaves F6 to the browser when its origin becomes ${name} [toast-232]`, async () => {
			const test = await renderToastHost();
			const origin = byTestId(test, 'outside');
			if (!(origin instanceof HTMLButtonElement)) throw new Error('origin is not a button');
			test.provider.add({ title: 'title' });
			origin.focus();
			await test.settle();
			await press(test, '{F6}');
			const viewport = byTestId(test, 'viewport');
			expect(viewport).toHaveFocus();
			disable(origin);
			expect(keydown(viewport, { key: 'F6' })).toBe(true);
		});
	}

	it('moves focus to a visible toast when the next one was limited [toast-235]', async () => {
		const test = await renderToastHost((host) => {
			host.limit.set(2);
			host.timeout.set(0);
		});
		test.provider.add({ id: 'oldest', title: 'oldest' });
		test.provider.add({ id: 'middle', title: 'middle' });
		test.provider.add({ id: 'newest', title: 'newest' });
		await test.tick(FRAME);
		const middle = toast(test, 'middle');
		expect(toast(test, 'oldest')).toHaveAttribute('inert');
		await press(test, '{F6}');
		expect(byTestId(test, 'viewport')).toHaveFocus();
		middle?.focus();
		expect(middle).toHaveFocus();
		expect(middle?.matches(':focus-visible')).toBe(true);

		await press(test, '{Escape}');
		await test.tick(FRAME);
		expect(middle?.isConnected).toBe(false);
		expect(toast(test, 'newest')).toHaveFocus();
	});

	it('moves focus to a toast that stays open when onClose closes another [toast-236]', async () => {
		const test = await renderToastHost((host) => {
			host.timeout.set(0);
		});
		test.provider.add({ id: 'oldest', title: 'oldest' });
		test.provider.add({ id: 'middle', title: 'middle', onClose: () => test.provider.close('oldest') });
		test.provider.add({ id: 'newest', title: 'newest' });
		await test.tick(FRAME);
		const middle = toast(test, 'middle');
		const oldest = toast(test, 'oldest');
		await press(test, '{F6}');
		middle?.focus();
		expect(middle?.matches(':focus-visible')).toBe(true);

		await press(test, '{Escape}');
		await test.tick(FRAME);
		expect(middle?.isConnected).toBe(false);
		expect(oldest?.isConnected).toBe(false);
		expect(toast(test, 'newest')).toHaveFocus();
	});

	it('moves focus to the next toast when the closed toast adds one in onClose [toast-237]', async () => {
		const test = await renderToastHost((host) => {
			host.timeout.set(0);
		});
		test.provider.add({ id: 'oldest', title: 'oldest' });
		test.provider.add({
			id: 'middle',
			title: 'middle',
			onClose: () => test.provider.add({ id: 'added', title: 'added' }),
		});
		test.provider.add({ id: 'newest', title: 'newest' });
		await test.tick(FRAME);
		const middle = toast(test, 'middle');
		await press(test, '{F6}');
		middle?.focus();
		expect(middle?.matches(':focus-visible')).toBe(true);

		await press(test, '{Escape}');
		await test.tick(FRAME);
		expect(middle?.isConnected).toBe(false);
		expect(toast(test, 'added')).not.toBe(null);
		expect(toast(test, 'oldest')).toHaveFocus();
	});
});
