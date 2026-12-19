import { describe, expect, it } from 'vitest';
import { brnMessageScrollerScrollable, brnMessageScrollerVisibility } from './brn-message-scroller-derived';
import { BRN_MESSAGE_SCROLLER_DEFAULT_SETTINGS, brnInitialMessageScrollerState } from './brn-message-scroller-model';
import { context, type TestState } from './brn-message-scroller-table-fixture.test';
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
