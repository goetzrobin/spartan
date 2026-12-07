import {
	BRN_MENU_ENTRY_IDLE,
	type BrnMenuEntryEvent,
	type BrnMenuEntryState,
	brnMenuEntryHighlight,
	brnMenuEntryTransition,
} from './brn-menu-entry';

function run(events: readonly BrnMenuEntryEvent[], from: BrnMenuEntryState = BRN_MENU_ENTRY_IDLE): BrnMenuEntryState {
	return events.reduce(brnMenuEntryTransition, from);
}

describe('brnMenuEntryTransition', () => {
	it('keeps the requested highlight from the request through the open, whenever the popover opens', () => {
		const state = run([{ type: 'open-requested', highlight: 'last' }, { type: 'popover-opened' }]);
		expect(state).toEqual({ kind: 'open', highlight: 'last' });
		expect(brnMenuEntryHighlight(state)).toBe('last');
		expect(brnMenuEntryHighlight(run([{ type: 'open-requested', highlight: 'first' }]))).toBe('first');
	});

	it('forgets the highlight once the open menu closes', () => {
		const state = run([
			{ type: 'open-requested', highlight: 'first' },
			{ type: 'popover-opened' },
			{ type: 'popover-closed' },
		]);
		expect(state).toEqual(BRN_MENU_ENTRY_IDLE);
	});

	it('keeps a request made while the previous close is still being reported', () => {
		const state = run([{ type: 'open-requested', highlight: 'first' }, { type: 'popover-closed' }]);
		expect(state).toEqual({ kind: 'opening', highlight: 'first' });
	});

	it('keeps a request until a controlled owner opens the menu later', () => {
		const state = run([{ type: 'open-requested', highlight: 'last' }]);
		expect(run([{ type: 'popover-opened' }], state)).toEqual({ kind: 'open', highlight: 'last' });
	});

	it('lets a newer request replace one that never opened', () => {
		const state = run([
			{ type: 'open-requested', highlight: 'last' },
			{ type: 'open-requested', highlight: 'first' },
		]);
		expect(state).toEqual({ kind: 'opening', highlight: 'first' });
	});

	it('opens with no highlight when nothing asked for one', () => {
		expect(run([{ type: 'popover-opened' }])).toEqual({ kind: 'open', highlight: 'none' });
	});

	it('ignores a request while already open, and a repeated open or close', () => {
		const open: BrnMenuEntryState = { kind: 'open', highlight: 'first' };
		expect(run([{ type: 'open-requested', highlight: 'last' }], open)).toBe(open);
		expect(run([{ type: 'popover-opened' }], open)).toBe(open);
		expect(run([{ type: 'popover-closed' }])).toEqual(BRN_MENU_ENTRY_IDLE);
	});
});
