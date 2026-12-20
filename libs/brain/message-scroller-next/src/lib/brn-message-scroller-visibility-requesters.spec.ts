import { describe, expect, it } from 'vitest';
import { type FixtureMessage, settle, setup } from './brn-message-scroller-testing.test';

const THREE: readonly FixtureMessage[] = [
	{ id: 'message-1', height: 80, anchor: true },
	{ id: 'message-2', height: 80 },
	{ id: 'message-3', height: 80 },
];

const NONE = { currentAnchorId: null, visibleMessageIds: [] };

describe('BrnMessageScroller visibility requesters', () => {
	it('keeps tracking until every requester has released it, as shadcn counts subscribers [ng-msc-1]', async () => {
		const view = await setup({
			autoScroll: false,
			viewportHeight: 100,
			messages: THREE,
			defaultScrollPosition: 'start',
		});

		view.scroller.observeVisibility();
		view.scroller.observeVisibility();
		await settle(view);
		expect(view.scroller.visibility().visibleMessageIds).toEqual(['message-1', 'message-2']);

		view.scroller.unobserveVisibility();
		view.viewport.scrollTop = 90;
		await settle(view);
		expect(view.scroller.visibility().visibleMessageIds).toEqual(['message-2', 'message-3']);

		view.scroller.unobserveVisibility();
		await settle(view);
		expect(view.scroller.visibility()).toEqual(NONE);
	});

	it('ignores a release without a request [ng-msc-1]', async () => {
		const view = await setup({
			autoScroll: false,
			viewportHeight: 100,
			messages: THREE,
			defaultScrollPosition: 'start',
		});

		view.scroller.unobserveVisibility();
		view.scroller.observeVisibility();
		await settle(view);

		expect(view.scroller.visibility().visibleMessageIds).toEqual(['message-1', 'message-2']);
	});
});
