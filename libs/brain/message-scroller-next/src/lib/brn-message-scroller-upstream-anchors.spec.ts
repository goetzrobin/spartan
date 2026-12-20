import { describe, expect, it } from 'vitest';
import { type FixtureMessage, settle, setup, type SetupOverrides } from './brn-message-scroller-testing.test';

function browser(overrides: SetupOverrides) {
	return setup({ autoScroll: false, viewportHeight: 200, ...overrides });
}

type View = Awaited<ReturnType<typeof browser>>;

function offsetOf(view: View, id: string): number {
	return view.getByTestId(`item-${id}`).getBoundingClientRect().top - view.viewport.getBoundingClientRect().top;
}

async function observed(overrides: SetupOverrides): Promise<View> {
	const view = await browser(overrides);
	view.scroller.observeVisibility();
	await settle(view);
	return view;
}

describe('BrnMessageScroller anchors against the shadcn browser tests', () => {
	it('tracks the current anchor as it scrolls above the viewport [msc-82]', async () => {
		const messages = Array.from({ length: 30 }, (_, index) => ({
			id: `m${index}`,
			height: 80,
			anchor: index % 10 === 0,
		}));
		const view = await observed({ defaultScrollPosition: 'start', messages });

		expect(view.scroller.visibility().currentAnchorId).toBe('m0');

		view.viewport.scrollTop = 900;
		await settle(view);
		expect(view.scroller.visibility().currentAnchorId).toBe('m10');
		expect(view.scroller.visibility().visibleMessageIds).not.toContain('m10');

		view.viewport.scrollTop = 1700;
		await settle(view);
		expect(view.scroller.visibility().currentAnchorId).toBe('m20');
	});

	it('keeps the anchor at the reading line current over lower visible anchors [msc-83]', async () => {
		const messages = Array.from({ length: 12 }, (_, index) => ({ id: `m${index}`, height: 80, anchor: true }));
		const view = await observed({ defaultScrollPosition: 'start', messages });

		view.viewport.scrollTop = 400;
		await settle(view);

		expect(view.scroller.visibility().currentAnchorId).toBe('m5');
		expect(view.scroller.visibility().visibleMessageIds).toContain('m6');
	});

	it('an anchored turn holds at the top when content below it collapses [msc-86]', async () => {
		const peek = 32;
		const base: readonly FixtureMessage[] = [
			{ id: 'm0', height: 300 },
			{ id: 'm1', height: 300 },
			{ id: 'm2', height: 300 },
		];
		const turn: FixtureMessage = { id: 'turn', height: 80, anchor: true };
		const view = await browser({ scrollPreviousItemPeek: peek, messages: base });

		view.host.messages.set([...base, turn, { id: 'marker', height: 100 }]);
		await settle(view);
		expect(offsetOf(view, 'turn')).toBeLessThanOrEqual(peek + 4);

		view.host.messages.set([...base, turn, { id: 'reply', height: 0 }]);
		await settle(view);
		await settle(view);
		expect(offsetOf(view, 'turn')).toBeLessThanOrEqual(peek + 4);
	});
});
