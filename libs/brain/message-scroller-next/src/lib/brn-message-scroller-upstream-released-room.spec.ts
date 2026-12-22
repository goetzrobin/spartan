import { fireEvent } from '@testing-library/angular';
import { describe, expect, it, vi } from 'vitest';
import { type FixtureMessage, holdTimers, settle, setup } from './brn-message-scroller-testing.test';
import {
	BRN_MESSAGE_SCROLLER_AUTOSCROLLING_CLEAR_DELAY,
	brnMessageScrollerReleasedRoom,
} from './brn-message-scroller-token';

const THREE: readonly FixtureMessage[] = [
	{ id: 'message-1', height: 80 },
	{ id: 'message-2', height: 80 },
	{ id: 'message-3', height: 80 },
];
const TURN: FixtureMessage = { id: 'message-4', height: 20, anchor: true };

type View = Awaited<ReturnType<typeof setup>>;

function spacerOf(view: View): HTMLElement {
	const spacer = view.content.querySelector<HTMLElement>('[data-message-scroller-spacer]');
	if (spacer === null) throw new Error('the content rendered no spacer');
	return spacer;
}

async function openAtTheEnd(): Promise<View> {
	holdTimers();
	const view = await setup({
		autoScroll: true,
		defaultScrollPosition: 'end',
		viewportHeight: 100,
		messages: THREE,
	});
	expect(view.viewport.scrollTop).toBe(140);
	expect(view.getByTestId('root').hasAttribute('data-autoscrolling')).toBe(true);
	return view;
}

function endTheAutomaticScroll(view: View): void {
	vi.advanceTimersByTime(BRN_MESSAGE_SCROLLER_AUTOSCROLLING_CLEAR_DELAY);
	view.fixture.detectChanges();
	expect(view.getByTestId('root').hasAttribute('data-autoscrolling')).toBe(false);
}

async function addTurn(view: View): Promise<void> {
	view.host.messages.set([...THREE, TURN]);
	await settle(view);
	expect(view.viewport.scrollTop).toBe(176);
	const top = view.getByTestId('item-message-4').getBoundingClientRect().top;
	expect(top - view.viewport.getBoundingClientRect().top).toBe(64);
}

async function anchoredTurn(): Promise<View> {
	const view = await openAtTheEnd();
	endTheAutomaticScroll(view);
	await addTurn(view);
	return view;
}

async function scrollAway(view: View, scrollTop: number): Promise<void> {
	fireEvent.wheel(view.viewport);
	view.viewport.scrollTop = scrollTop;
	await settle(view);
}

async function scrollToTheRealBottom(view: View): Promise<void> {
	view.viewport.scrollTop = view.viewport.scrollHeight;
	await settle(view);
}

describe('BrnMessageScroller released room against the shadcn message scroller', () => {
	it('drains a released tail spacer after a manual scroll during an anchored stream [msc-34]', async () => {
		const view = await anchoredTurn();
		await scrollAway(view, 150);

		view.host.messages.set([...THREE, TURN, { id: 'message-5', height: 8 }]);
		await settle(view);
		expect(view.viewport.scrollTop).toBe(150);
		expect(spacerOf(view).hidden).toBe(false);

		await scrollToTheRealBottom(view);
		expect(view.viewport.scrollTop).toBe(168);
		expect(spacerOf(view).hidden).toBe(true);

		view.host.messages.set([...THREE, TURN, { id: 'message-5', height: 60 }]);
		await settle(view);
		expect(view.viewport.scrollTop).toBe(220);
		expect(view.scroller.scrollable().end).toBe(false);
	});

	it('drains a stranded tail spacer on scroll when the stream ends mid-drain [msc-35]', async () => {
		const view = await anchoredTurn();
		await scrollAway(view, 150);
		expect(spacerOf(view).hidden).toBe(false);

		await scrollToTheRealBottom(view);
		expect(spacerOf(view).hidden).toBe(true);
		expect(view.viewport.scrollTop).toBe(view.viewport.scrollHeight - view.viewport.clientHeight);
	});

	it('uses the room up and ends at the live edge when the reader scrolls partway into it', async () => {
		const view = await anchoredTurn();
		await scrollAway(view, 150);

		await scrollAway(view, 165);
		expect(spacerOf(view).hidden).toBe(true);
		expect(view.viewport.scrollTop).toBe(160);
	});

	it('keeps the room while the opening scroll still counts as automatic, and uses it up on the next scroll after that', async () => {
		const view = await openAtTheEnd();
		await addTurn(view);
		await scrollAway(view, 150);

		await scrollAway(view, 165);
		expect(spacerOf(view).hidden).toBe(false);
		expect(view.viewport.scrollTop).toBe(165);

		endTheAutomaticScroll(view);
		await settle(view);
		expect(spacerOf(view).hidden).toBe(false);
		expect(view.viewport.scrollTop).toBe(165);

		await scrollAway(view, 168);
		expect(spacerOf(view).hidden).toBe(true);
		expect(view.viewport.scrollTop).toBe(160);
	});

	it('keeps the room and follows again at its bottom with releasedRoom keep, as 1.x did', async () => {
		const view = await anchoredTurn();
		view.host.releasedRoom.set('keep');
		await scrollAway(view, 150);
		const room = spacerOf(view).offsetHeight;

		await scrollToTheRealBottom(view);
		expect(spacerOf(view).offsetHeight).toBe(room);
		expect(view.viewport.scrollTop).toBe(176);

		view.host.messages.set([...THREE, TURN, { id: 'message-5', height: 120 }]);
		await settle(view);
		expect(view.viewport.scrollTop).toBe(280);
		expect(spacerOf(view).hidden).toBe(true);
	});

	it('says which values releasedRoom takes', () => {
		expect(brnMessageScrollerReleasedRoom(undefined)).toBeUndefined();
		expect(brnMessageScrollerReleasedRoom('keep')).toBe('keep');
		expect(() => brnMessageScrollerReleasedRoom('shrink')).toThrow('releasedRoom must be drain or keep, got "shrink"');
	});
});
