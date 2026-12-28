import {
	type BrnOwedFocusEvent,
	type BrnOwedFocusState,
	brnOwedFocusFrameEnded,
	nextBrnOwedFocus,
} from './brn-popover-owed-focus';

type State = BrnOwedFocusState<string, string>;
type Event = BrnOwedFocusEvent<string, string>;

const none: State = { owed: [] };
const mine: State = { owed: [{ by: 'a', focus: 'old' }] };
const another: State = { owed: [{ by: 'b', focus: 'other' }] };
const both: State = { owed: [...another.owed, ...mine.owed] };
const owed: Event = { type: 'focus-owed', by: 'a', focus: 'new' };
const withdrawn: Event = { type: 'focus-withdrawn', by: 'a' };
const moved: Event = { type: 'focus-moved' };
const ended: Event = { type: 'frame-ended' };
const refused: Event = { type: 'frame-refused' };

const fresh = { by: 'a', focus: 'new' };
const wait = { type: 'await-frame' };
const cancel = { type: 'cancel-frame' };
const moveMine = { type: 'move-focus', by: 'a', focus: 'old' };
const moveOther = { type: 'move-focus', by: 'b', focus: 'other' };

describe('focus that is owed until the next frame', () => {
	it.each([
		{ name: 'none, focus-owed', state: none, event: owed, left: [fresh], commands: [wait] },
		{ name: 'mine, focus-owed', state: mine, event: owed, left: [fresh], commands: [cancel, wait] },
		{
			name: 'another, focus-owed',
			state: another,
			event: owed,
			left: [...another.owed, fresh],
			commands: [cancel, wait],
		},
		{ name: 'both, focus-owed', state: both, event: owed, left: [...another.owed, fresh], commands: [cancel, wait] },
		{ name: 'none, focus-withdrawn', state: none, event: withdrawn, left: [], commands: [] },
		{ name: 'mine, focus-withdrawn', state: mine, event: withdrawn, left: [], commands: [cancel] },
		{ name: 'another, focus-withdrawn', state: another, event: withdrawn, left: another.owed, commands: [] },
		{ name: 'both, focus-withdrawn', state: both, event: withdrawn, left: another.owed, commands: [] },
		{ name: 'none, focus-moved', state: none, event: moved, left: [], commands: [] },
		{ name: 'mine, focus-moved', state: mine, event: moved, left: [], commands: [cancel] },
		{ name: 'another, focus-moved', state: another, event: moved, left: [], commands: [cancel] },
		{ name: 'both, focus-moved', state: both, event: moved, left: [], commands: [cancel] },
		{ name: 'none, frame-ended', state: none, event: ended, left: [], commands: [] },
		{ name: 'mine, frame-ended', state: mine, event: ended, left: [], commands: [moveMine] },
		{ name: 'another, frame-ended', state: another, event: ended, left: [], commands: [moveOther] },
		{ name: 'both, frame-ended', state: both, event: ended, left: [], commands: [moveOther, moveMine] },
		{ name: 'none, frame-refused', state: none, event: refused, left: [], commands: [] },
		{ name: 'mine, frame-refused', state: mine, event: refused, left: [], commands: [moveMine] },
		{ name: 'another, frame-refused', state: another, event: refused, left: [], commands: [moveOther] },
		{ name: 'both, frame-refused', state: both, event: refused, left: [], commands: [moveOther, moveMine] },
	])('$name', ({ state, event, left, commands }) => {
		expect(nextBrnOwedFocus(state, event)).toEqual({ state: { owed: left }, commands, result: null });
	});

	it('moves the focus of each return in the order in which they were owed, in one frame', () => {
		const first = nextBrnOwedFocus<string, string>(none, { type: 'focus-owed', by: 'inner', focus: 'inner trigger' });
		const second = nextBrnOwedFocus(first.state, { type: 'focus-owed', by: 'outer', focus: 'outer trigger' });
		expect([...first.commands, ...second.commands]).toEqual([wait, cancel, wait]);
		expect(nextBrnOwedFocus(second.state, ended).commands).toEqual([
			{ type: 'move-focus', by: 'inner', focus: 'inner trigger' },
			{ type: 'move-focus', by: 'outer', focus: 'outer trigger' },
		]);
	});

	it.each([
		{ outcome: 'completed', event: ended },
		{ outcome: 'refused', event: refused },
	] as const)('reports a frame that was $outcome as $event.type', ({ outcome, event }) => {
		expect(brnOwedFocusFrameEnded(outcome)).toEqual(event);
	});
});
