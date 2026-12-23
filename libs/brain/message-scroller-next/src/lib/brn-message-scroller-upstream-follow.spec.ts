import { fireEvent } from '@testing-library/angular';
import { describe, expect, it, vi } from 'vitest';
import {
	type FixtureMessage,
	holdTimers,
	settle,
	setup,
	type SetupOverrides,
} from './brn-message-scroller-testing.test';

const THREE: readonly FixtureMessage[] = [
	{ id: 'message-1', height: 80 },
	{ id: 'message-2', height: 80 },
	{ id: 'message-3', height: 80 },
];

const FOUR: readonly FixtureMessage[] = [...THREE, { id: 'message-4', height: 80 }];

function upstream(overrides: SetupOverrides) {
	return setup({ autoScroll: false, viewportHeight: 100, messages: THREE, ...overrides });
}

function grown(height: number): readonly FixtureMessage[] {
	return [THREE[0]!, THREE[1]!, { id: 'message-3', height }];
}

function pause(ms: number): Promise<void> {
	return new Promise((resolve) => {
		setTimeout(resolve, ms);
	});
}

describe('BrnMessageScroller following against the shadcn message scroller', () => {
	it('applies the default end target after async messages mount [msc-36]', async () => {
		const view = await upstream({ messages: [] });
		expect(view.viewport.scrollTop).toBe(0);

		view.host.messages.set(THREE);
		await settle(view);

		expect(view.viewport.scrollTop).toBe(140);
		expect(view.scroller.scrollable()).toMatchObject({ start: true, end: false });
	});

	it('follows content growth while autoScroll remains engaged [msc-37]', async () => {
		holdTimers();
		const view = await upstream({ autoScroll: true, defaultScrollPosition: 'end' });
		expect(view.viewport.scrollTop).toBe(140);

		vi.advanceTimersByTime(170);
		view.host.messages.set(grown(140));
		await settle(view);
		expect(view.viewport.scrollTop).toBe(200);

		vi.advanceTimersByTime(60);
		view.detectChanges();

		expect(view.getByTestId('root').hasAttribute('data-autoscrolling')).toBe(true);
	});

	it('follows late content resize while autoScroll remains engaged [msc-38]', async () => {
		const view = await upstream({ autoScroll: true, defaultScrollPosition: 'end' });
		expect(view.viewport.scrollTop).toBe(140);

		view.host.messages.set(grown(140));
		await settle(view);

		expect(view.viewport.scrollTop).toBe(200);
		expect(view.scroller.scrollable()).toMatchObject({ start: true, end: false });
	});

	it('does not follow viewport resize while resting at the end without autoScroll [msc-39]', async () => {
		const view = await upstream({ defaultScrollPosition: 'end' });
		expect(view.viewport.scrollTop).toBe(140);

		view.host.viewportHeight.set(60);
		await settle(view);

		expect(view.viewport.scrollTop).toBe(140);
		expect(view.scroller.scrollable()).toMatchObject({ start: true, end: true });
	});

	it('releases autoScroll after user scroll intent [msc-40]', async () => {
		const view = await upstream({ autoScroll: true, defaultScrollPosition: 'end' });

		fireEvent.wheel(view.viewport);
		view.viewport.scrollTop = 60;
		await settle(view);

		view.host.messages.set(FOUR);
		await settle(view);

		expect(view.viewport.scrollTop).toBe(60);
		expect(view.scroller.scrollable().end).toBe(true);
	});

	it('does not follow appends after user scroll intent without autoScroll [msc-41]', async () => {
		const view = await upstream({ defaultScrollPosition: 'end' });

		fireEvent.wheel(view.viewport);
		view.viewport.scrollTop = 60;
		await settle(view);

		view.host.messages.set(FOUR);
		await settle(view);

		expect(view.viewport.scrollTop).toBe(60);
		expect(view.scroller.scrollable().end).toBe(true);
	});

	it('releases follow-bottom on a bare scroll-away so later appends do not snap back [msc-42]', async () => {
		const view = await upstream({ autoScroll: true, defaultScrollPosition: 'end' });
		expect(view.viewport.scrollTop).toBe(140);
		await pause(300);

		view.viewport.scrollTop = 0;
		await settle(view);
		expect(view.viewport.scrollTop).toBe(0);

		view.host.messages.set(FOUR);
		await settle(view);

		expect(view.viewport.scrollTop).toBe(0);
	});

	it('releases follow-bottom on a bare scroll-away so later resizes do not snap back [msc-43]', async () => {
		const view = await upstream({ autoScroll: true, defaultScrollPosition: 'end' });
		await pause(300);

		view.viewport.scrollTop = 0;
		await settle(view);
		expect(view.viewport.scrollTop).toBe(0);

		view.host.messages.set(grown(200));
		await settle(view);

		expect(view.viewport.scrollTop).toBe(0);
	});

	it('places appended scroll anchors near the top with previous peek [msc-45]', async () => {
		const view = await upstream({});

		view.host.messages.set([...THREE, { id: 'message-4', height: 40, anchor: true }]);
		await settle(view);

		expect(view.viewport.scrollTop).toBe(176);
	});

	it('anchors a replaced row when item count stays the same [msc-46]', async () => {
		const view = await upstream({
			messages: [
				{ id: 'message-1', height: 80 },
				{ id: 'placeholder', height: 80 },
			],
		});
		expect(view.viewport.scrollTop).toBe(60);

		view.host.messages.set([
			{ id: 'message-1', height: 80 },
			{ id: 'message-2', height: 40, anchor: true },
		]);
		await settle(view);

		expect(view.viewport.scrollTop).toBe(16);
	});

	it('does not reconcile scroll position when only the parent re-renders [msc-47]', async () => {
		const view = await upstream({});
		const scrollTop = view.viewport.scrollTop;

		view.fixture.componentRef.changeDetectorRef.markForCheck();
		await settle(view);

		expect(view.viewport.scrollTop).toBe(scrollTop);
	});

	it('does not show the end button for spacer-only overflow [msc-48]', async () => {
		const pair: readonly FixtureMessage[] = [
			{ id: 'message-1', height: 60 },
			{ id: 'message-2', height: 20 },
		];
		const view = await upstream({ messages: pair });

		view.host.messages.set([...pair, { id: 'message-3', height: 20, anchor: true }]);
		await settle(view);
		const button = view.getByTestId('scroll-end');

		expect(view.viewport.scrollHeight).toBeGreaterThan(100);
		expect(view.scroller.scrollable().end).toBe(false);
		expect(button.dataset['active']).toBe('false');
		expect(button.hidden).toBe(false);
	});
});
