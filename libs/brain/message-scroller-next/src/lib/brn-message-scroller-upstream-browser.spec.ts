import { fireEvent } from '@testing-library/angular';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { type FixtureMessage, settle, setup, type SetupOverrides } from './brn-message-scroller-testing.test';

function rows(count: number, prefix = 'm'): FixtureMessage[] {
	return Array.from({ length: count }, (_, index) => ({ id: `${prefix}${index}`, height: 80 }));
}

function browser(overrides: SetupOverrides) {
	return setup({ autoScroll: false, viewportHeight: 200, ...overrides });
}

type View = Awaited<ReturnType<typeof browser>>;

function offsetOf(view: View, id: string): number {
	return view.getByTestId(`item-${id}`).getBoundingClientRect().top - view.viewport.getBoundingClientRect().top;
}

function distanceToBottom(view: View): number {
	return view.viewport.scrollHeight - view.viewport.clientHeight - view.viewport.scrollTop;
}

function spacerOf(view: View): HTMLElement | null {
	return view.content.querySelector<HTMLElement>('[data-message-scroller-spacer]');
}

describe('BrnMessageScroller against the shadcn browser tests', () => {
	it('keeps the visible message in place when older messages are prepended [msc-69]', async () => {
		const initial = rows(8);
		const view = await browser({ messages: initial });
		view.viewport.scrollTop = 240;
		await settle(view);
		const before = offsetOf(view, 'm3');

		view.host.messages.set([...rows(3, 'o'), ...initial]);
		await settle(view);

		expect(Math.abs(offsetOf(view, 'm3') - before)).toBeLessThanOrEqual(1);
	});

	it('opens at the bottom by default [msc-70]', async () => {
		const view = await browser({ messages: rows(8) });

		expect(distanceToBottom(view)).toBeLessThanOrEqual(1);
	});

	it('keeps auto-scroll pinned when the final message grows [msc-71]', async () => {
		const initial = rows(6);
		const view = await browser({ autoScroll: true, messages: initial });
		expect(distanceToBottom(view)).toBeLessThanOrEqual(1);

		view.host.messages.set(initial.map((row, index) => (index === 5 ? { ...row, height: 240 } : row)));
		await settle(view);

		expect(distanceToBottom(view)).toBeLessThanOrEqual(1);
	});

	it('keeps the end pinned when bulk appending anchored turns with autoScroll [msc-72]', async () => {
		const initial = rows(6);
		const view = await browser({ autoScroll: true, messages: initial });
		expect(distanceToBottom(view)).toBeLessThanOrEqual(1);

		view.host.messages.set([
			...initial,
			{ id: 'new-user-1', height: 80, anchor: true },
			{ id: 'new-assistant-1', height: 80 },
			{ id: 'new-user-2', height: 80, anchor: true },
			{ id: 'new-assistant-2', height: 80 },
		]);
		await settle(view);

		expect(distanceToBottom(view)).toBeLessThanOrEqual(1);
	});

	it('does not yank an anchored turn to the bottom on placement with autoScroll [msc-73]', async () => {
		const initial = rows(6);
		const view = await browser({ autoScroll: true, messages: initial });
		expect(distanceToBottom(view)).toBeLessThanOrEqual(1);

		view.host.messages.set([
			...initial,
			{ id: 'new-user', height: 80, anchor: true },
			{ id: 'new-assistant', height: 20 },
		]);
		await settle(view);

		expect(offsetOf(view, 'new-user')).toBeLessThanOrEqual(65);
		expect(spacerOf(view)?.hidden).toBe(false);
	});

	it('drains a released spacer after a manual scroll during an anchored stream [msc-74]', async () => {
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
		onTestFinished(() => {
			vi.useRealTimers();
		});
		const initial = rows(6);
		const user = { id: 'new-user', height: 80, anchor: true };
		const view = await browser({ autoScroll: true, messages: initial });
		view.host.messages.set([...initial, user, { id: 'new-assistant', height: 20 }]);
		await settle(view);
		expect(offsetOf(view, 'new-user')).toBeLessThanOrEqual(65);

		fireEvent.wheel(view.viewport, { deltaY: 20 });
		view.viewport.scrollTop += 20;
		await settle(view);
		expect(view.getByTestId('root').hasAttribute('data-autoscrolling')).toBe(true);
		const scrollTopAfterRelease = view.viewport.scrollTop;

		view.host.messages.set([...initial, user, { id: 'new-assistant', height: 200 }]);
		await settle(view);
		expect(view.viewport.scrollTop).toBe(scrollTopAfterRelease);

		view.viewport.scrollTop = view.viewport.scrollHeight;
		await settle(view);
		expect(distanceToBottom(view)).toBeLessThanOrEqual(1);
	});

	it('does not keep the end pinned when appending after the default bottom open [msc-75]', async () => {
		const initial = rows(6);
		const view = await browser({ messages: initial });
		const scrollTop = view.viewport.scrollTop;
		expect(distanceToBottom(view)).toBeLessThanOrEqual(1);

		view.host.messages.set([...initial, { id: 'new', height: 80 }]);
		await settle(view);

		expect(view.viewport.scrollTop).toBe(scrollTop);
		expect(distanceToBottom(view)).toBeGreaterThan(0);
	});

	it('scroll button moves the viewport to the end [msc-76]', async () => {
		const view = await browser({ defaultScrollPosition: 'start', messages: rows(8) });
		expect(view.viewport.scrollTop).toBe(0);
		expect(distanceToBottom(view)).toBeGreaterThan(0);

		view.getByTestId('scroll-end').click();
		await vi.waitFor(() => {
			expect(distanceToBottom(view)).toBeLessThanOrEqual(1);
		});
	});

	it('restores the last scroll anchor when the final turn overflows [msc-77]', async () => {
		const view = await browser({
			defaultScrollPosition: 'last-anchor',
			scrollPreviousItemPeek: 0,
			messages: [...rows(2), { id: 'last-user', height: 80, anchor: true }, { id: 'last-assistant', height: 360 }],
		});

		expect(offsetOf(view, 'last-user')).toBeLessThanOrEqual(1);
		expect(distanceToBottom(view)).toBeGreaterThan(0);
	});

	it('falls back to the end when the last anchored turn fits [msc-78]', async () => {
		const view = await browser({
			defaultScrollPosition: 'last-anchor',
			scrollPreviousItemPeek: 0,
			messages: [...rows(5), { id: 'last-user', height: 80, anchor: true }, { id: 'last-assistant', height: 80 }],
		});

		expect(distanceToBottom(view)).toBeLessThanOrEqual(1);
	});

	it('scrolls to a mounted message by id [msc-79]', async () => {
		const view = await browser({ defaultScrollPosition: 'start', messages: rows(8) });

		view.scroller.scrollToMessage('m5', { align: 'start', behavior: 'auto' });
		await settle(view);

		expect(offsetOf(view, 'm5')).toBeLessThanOrEqual(1);
	});

	it('preserves a scrolled-to turn across a prepend (command-path anchor) [msc-80]', async () => {
		const initial = rows(12);
		const view = await browser({ defaultScrollPosition: 'start', messages: initial });
		view.scroller.scrollToMessage('m5', { align: 'start', behavior: 'auto' });
		await settle(view);
		const before = offsetOf(view, 'm5');
		expect(before).toBeLessThanOrEqual(1);

		view.host.messages.set([...rows(3, 'o'), ...initial]);
		await settle(view);

		expect(Math.abs(offsetOf(view, 'm5') - before)).toBeLessThanOrEqual(1);
	});

	it('user scroll intent cancels follow-bottom [msc-81]', async () => {
		const initial = rows(8);
		const view = await browser({ autoScroll: true, messages: initial });
		expect(distanceToBottom(view)).toBeLessThanOrEqual(1);

		fireEvent.wheel(view.viewport, { deltaY: -80 });
		view.viewport.scrollTop = 0;
		await settle(view);
		expect(view.viewport.scrollTop).toBe(0);

		view.host.messages.set([...initial, { id: 'new', height: 80 }]);
		await settle(view);

		expect(view.viewport.scrollTop).toBe(0);
		expect(distanceToBottom(view)).toBeGreaterThan(0);
	});
});
