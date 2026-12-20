import { describe, expect, expectTypeOf, it } from 'vitest';
import { brnMessageScrollerScrollable, brnMessageScrollerVisibility } from './brn-message-scroller-derived';
import {
	BRN_MESSAGE_SCROLLER_DEFAULT_SETTINGS,
	brnInitialMessageScrollerState,
	type BrnMessageScrollerOutsideEvent,
} from './brn-message-scroller-model';
import { context, live, resting, type TestState } from './brn-message-scroller-table-fixture.test';
import { brnMessageScrollerUpdate } from './brn-message-scroller-update';

function unmounted(): TestState {
	return brnInitialMessageScrollerState<string, string>(BRN_MESSAGE_SCROLLER_DEFAULT_SETTINGS);
}

describe('message scroller model', () => {
	it('cannot scroll toward either edge when viewport or content is missing [old-msc-26, msc-15]', () => {
		const step = brnMessageScrollerUpdate(unmounted(), { type: 'scrolled', measurement: null }, context);

		expect(brnMessageScrollerScrollable(step.state)).toMatchObject({ start: false, end: false });
		expect(step.commands).toEqual([]);
	});

	it('returns empty state when content or viewport is missing [old-msc-38]', () => {
		const requested = brnMessageScrollerUpdate(unmounted(), { type: 'visibility-requested' }, context);
		const unavailable = brnMessageScrollerUpdate(requested.state, { type: 'observer-unavailable' }, context);
		const ended = brnMessageScrollerUpdate(
			unavailable.state,
			{ type: 'wait-ended', wait: { kind: 'frame', timer: 1 }, measurement: null },
			context,
		);

		expect(brnMessageScrollerVisibility(ended.state)).toMatchObject({ currentAnchorId: null, visibleMessageIds: [] });
	});
});

describe('message scroller follow intent', () => {
	const auto = (autoScroll: boolean) => ({ ...BRN_MESSAGE_SCROLLER_DEFAULT_SETTINGS, autoScroll });

	it('keeps the anchored hand-over and the first-content follow in step with autoScroll', () => {
		const anchored = live({ kind: 'anchored-to-message', turn: 'b', room: 'tail-spacer', after: 'follow' });
		const off = brnMessageScrollerUpdate(
			anchored,
			{ type: 'settings-changed', settings: auto(false), measurement: resting },
			context,
		);
		const on = brnMessageScrollerUpdate(
			off.state,
			{ type: 'settings-changed', settings: auto(true), measurement: resting },
			context,
		);

		expect(off.state).toMatchObject({ kind: 'anchored-to-message', after: 'rest', opening: { then: 'rest' } });
		expect(on.state).toMatchObject({ kind: 'anchored-to-message', after: 'follow', opening: { then: 'follow' } });
	});

	it('leaves the first-content follow alone on a scroll intent, as 1.x does', () => {
		const empty = live(
			{ kind: 'following-bottom' },
			{ items: { count: 0, first: null }, opening: { kind: 'applied', then: 'follow' } },
		);
		const step = brnMessageScrollerUpdate(empty, { type: 'scroll-intent' }, context);

		expect(step.state).toMatchObject({ kind: 'free-scrolling', opening: { then: 'follow' } });
	});
});

describe('message scroller outside contract', () => {
	it('lets code outside the library send only the visibility requests', () => {
		expectTypeOf<BrnMessageScrollerOutsideEvent['type']>().toEqualTypeOf<
			'visibility-requested' | 'visibility-released'
		>();
	});
});
