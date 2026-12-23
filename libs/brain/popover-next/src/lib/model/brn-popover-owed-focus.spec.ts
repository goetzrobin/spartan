import { type BrnOwedFocusEvent, type BrnOwedFocusState, nextBrnOwedFocus } from './brn-popover-owed-focus';

type State = BrnOwedFocusState<string, string>;
type Event = BrnOwedFocusEvent<string, string>;

const none: State = { owed: [] };
const mine: State = { owed: [{ by: 'a', focus: 'old' }] };
const another: State = { owed: [{ by: 'b', focus: 'other' }] };
const both: State = { owed: [...another.owed, ...mine.owed] };
const owed: Event = { type: 'focus-owed', by: 'a', focus: 'new' };
const withdrawn: Event = { type: 'focus-withdrawn', by: 'a' };
const ended: Event = { type: 'frame-ended', by: 'a' };

const fresh = { by: 'a', focus: 'new' };
const wait = { type: 'await-frame', by: 'a' };
const cancel = { type: 'cancel-frame', by: 'a' };
const move = { type: 'move-focus', focus: 'old' };

describe('focus that is owed until the next frame', () => {
	it.each([
		{ name: 'none, focus-owed', state: none, event: owed, left: [fresh], commands: [wait] },
		{ name: 'mine, focus-owed', state: mine, event: owed, left: [fresh], commands: [cancel, wait] },
		{ name: 'another, focus-owed', state: another, event: owed, left: [...another.owed, fresh], commands: [wait] },
		{ name: 'both, focus-owed', state: both, event: owed, left: [...another.owed, fresh], commands: [cancel, wait] },
		{ name: 'none, focus-withdrawn', state: none, event: withdrawn, left: [], commands: [] },
		{ name: 'mine, focus-withdrawn', state: mine, event: withdrawn, left: [], commands: [cancel] },
		{ name: 'another, focus-withdrawn', state: another, event: withdrawn, left: another.owed, commands: [] },
		{ name: 'both, focus-withdrawn', state: both, event: withdrawn, left: another.owed, commands: [cancel] },
		{ name: 'none, frame-ended', state: none, event: ended, left: [], commands: [] },
		{ name: 'mine, frame-ended', state: mine, event: ended, left: [], commands: [move] },
		{ name: 'another, frame-ended', state: another, event: ended, left: another.owed, commands: [] },
		{ name: 'both, frame-ended', state: both, event: ended, left: another.owed, commands: [move] },
	])('$name', ({ state, event, left, commands }) => {
		expect(nextBrnOwedFocus(state, event)).toEqual({ state: { owed: left }, commands, result: null });
	});
});
