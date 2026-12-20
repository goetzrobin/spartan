import { fireEvent } from '@testing-library/angular';
import { describe, expect, it } from 'vitest';
import { type FixtureMessage, settle, setup, type SetupOverrides } from './brn-message-scroller-testing.test';

const THREE: readonly FixtureMessage[] = [
	{ id: 'message-1', height: 80 },
	{ id: 'message-2', height: 80 },
	{ id: 'message-3', height: 80 },
];

const FOUR: readonly FixtureMessage[] = [...THREE, { id: 'message-4', height: 80 }];

const OVERFLOWING_TURN: readonly FixtureMessage[] = [
	{ id: 'message-1', height: 100 },
	{ id: 'message-2', height: 40, anchor: true },
	{ id: 'message-3', height: 160 },
];

function upstream(overrides: SetupOverrides) {
	return setup({ autoScroll: false, viewportHeight: 100, messages: THREE, ...overrides });
}

type View = Awaited<ReturnType<typeof upstream>>;

function topInViewport(view: View, id: string): number {
	return view.getByTestId(`item-${id}`).getBoundingClientRect().top - view.viewport.getBoundingClientRect().top;
}

function spacerOf(view: View): HTMLElement | null {
	return view.content.querySelector<HTMLElement>('[data-message-scroller-spacer]');
}

async function jump(view: View, id: string, options: Parameters<View['scroller']['scrollToMessage']>[1] = {}) {
	const accepted = view.scroller.scrollToMessage(id, options);
	await settle(view);
	return accepted;
}

describe('BrnMessageScroller jumps against the shadcn message scroller', () => {
	it('opens "last-anchor" with the last overflowing anchor near the top [msc-49]', async () => {
		const view = await upstream({ defaultScrollPosition: 'last-anchor', messages: OVERFLOWING_TURN });

		expect(view.viewport.scrollTop).toBe(36);
		expect(topInViewport(view, 'message-2')).toBe(64);
		expect(view.scroller.scrollable()).toMatchObject({ start: true, end: true });
	});

	it('falls back to the end for "last-anchor" when there is no anchor [msc-50]', async () => {
		const view = await upstream({ defaultScrollPosition: 'last-anchor' });

		expect(view.viewport.scrollTop).toBe(140);
		expect(view.scroller.scrollable()).toMatchObject({ start: true, end: false });
	});

	it('falls back to the end for "last-anchor" when the last turn fits [msc-51]', async () => {
		const view = await upstream({
			defaultScrollPosition: 'last-anchor',
			messages: [
				{ id: 'message-1', height: 100 },
				{ id: 'message-2', height: 40, anchor: true },
				{ id: 'message-3', height: 40 },
			],
		});

		expect(view.viewport.scrollTop).toBe(80);
		expect(view.scroller.scrollable()).toMatchObject({ start: true, end: false });
		expect(spacerOf(view)?.hidden).toBe(true);
	});

	it('applies "last-anchor" after async messages mount [msc-52]', async () => {
		const view = await upstream({ defaultScrollPosition: 'last-anchor', messages: [] });
		expect(view.viewport.scrollTop).toBe(0);

		view.host.messages.set(OVERFLOWING_TURN);
		await settle(view);

		expect(view.viewport.scrollTop).toBe(36);
		expect(topInViewport(view, 'message-2')).toBe(64);
	});

	it('keys "last-anchor" on the last scrollAnchor item [msc-53]', async () => {
		const view = await upstream({
			defaultScrollPosition: 'last-anchor',
			messages: [
				{ id: 'message-1', height: 60, anchor: true },
				{ id: 'message-2', height: 60 },
				{ id: 'message-3', height: 40, anchor: true },
				{ id: 'message-4', height: 120 },
				{ id: 'message-5', height: 80 },
			],
		});

		expect(view.viewport.scrollTop).toBe(56);
		expect(topInViewport(view, 'message-3')).toBe(64);
	});

	it('scrolls to mounted messages without re-arming autoScroll [msc-55]', async () => {
		const view = await upstream({ autoScroll: true, defaultScrollPosition: 'end' });

		expect(await jump(view, 'message-3')).toBe(true);
		expect(view.viewport.scrollTop).toBe(160);
		expect(spacerOf(view)?.style.height).toBe('20px');

		view.host.messages.set(FOUR);
		await settle(view);

		expect(view.viewport.scrollTop).toBe(160);
	});

	it('lets a user gesture during a programmatic jump re-arm follow-bottom at the bottom [msc-56]', async () => {
		const view = await upstream({ autoScroll: true, defaultScrollPosition: 'end' });

		expect(await jump(view, 'message-1')).toBe(true);
		expect(view.viewport.scrollTop).toBe(0);

		fireEvent.wheel(view.viewport);
		view.viewport.scrollTop = 140;
		await settle(view);

		view.host.messages.set(FOUR);
		await settle(view);

		expect(view.viewport.scrollTop).toBe(220);
	});

	it('supports scrollToMessage alignment options [msc-57]', async () => {
		const view = await upstream({});

		expect(await jump(view, 'message-3', { align: 'start' })).toBe(true);
		expect(view.viewport.scrollTop).toBe(160);
		expect(await jump(view, 'message-3', { align: 'center' })).toBe(true);
		expect(view.viewport.scrollTop).toBe(150);
		expect(await jump(view, 'message-3', { align: 'end' })).toBe(true);
		expect(view.viewport.scrollTop).toBe(140);
		expect(await jump(view, 'message-1', { align: 'nearest' })).toBe(true);
		expect(view.viewport.scrollTop).toBe(0);
		expect(await jump(view, 'message-2', { align: 'nearest' })).toBe(true);
		expect(view.viewport.scrollTop).toBe(60);
	});

	it('applies scrollMargin to scrollToMessage jumps [msc-58]', async () => {
		const view = await upstream({ scrollMargin: 12 });

		expect(await jump(view, 'message-3')).toBe(true);
		expect(view.viewport.scrollTop).toBe(148);
		expect(await jump(view, 'message-3', { scrollMargin: 20 })).toBe(true);
		expect(view.viewport.scrollTop).toBe(140);
	});

	it('keeps scrollToMessage targets inside content padding [msc-59]', async () => {
		const view = await upstream({ contentPadding: 24, scrollMargin: 12 });

		expect(await jump(view, 'message-3')).toBe(true);
		expect(view.viewport.scrollTop).toBe(148);
		expect(topInViewport(view, 'message-3')).toBe(36);
	});

	it('lets an explicit mount restore win over defaultScrollPosition, without the data-pending-scroll trace msc-60 it lacks', async () => {
		const view = await upstream({ defaultScrollPosition: 'end', restoreMessageId: 'message-2' });

		expect(view.viewport.scrollTop).toBe(80);
		expect(topInViewport(view, 'message-2')).toBe(0);
		expect(view.viewport.hasAttribute('data-pending-scroll')).toBe(false);
	});

	it('restores to a queued message target after async messages mount, without the data-pending-scroll trace msc-61 it lacks', async () => {
		const view = await upstream({ messages: [], restoreMessageId: 'message-2' });
		expect(view.viewport.scrollTop).toBe(0);

		view.host.messages.set(THREE);
		await settle(view);

		expect(view.viewport.scrollTop).toBe(80);
		expect(topInViewport(view, 'message-2')).toBe(0);
		expect(view.viewport.hasAttribute('data-pending-scroll')).toBe(false);
	});

	it('returns false when scrollToMessage cannot find a mounted message [msc-62]', async () => {
		const view = await upstream({ messages: [{ id: 'message-1', height: 80 }] });

		expect(view.scroller.scrollToMessage('missing')).toBe(false);
	});
});
