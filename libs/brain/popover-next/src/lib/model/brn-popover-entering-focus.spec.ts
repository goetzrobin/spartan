import {
	type BrnEnteringFocusEvent,
	type BrnEnteringFocusState,
	nextBrnEnteringFocus,
} from './brn-popover-entering-focus';

type State = BrnEnteringFocusState<string>;
type Event = BrnEnteringFocusEvent<string>;

const none: State = { waiting: [] };
const one: State = { waiting: ['a'] };
const two: State = { waiting: ['a', 'b'] };
const asked: Event = { type: 'focus-asked', focus: 'b' };
const rendered: Event = { type: 'popup-rendered', focus: 'a' };
const closed: Event = { type: 'popup-closed' };
const wait = { type: 'await-render', focus: 'b' };
const move = { type: 'move-focus', focus: 'a' };

describe('a focus into the popup that waits for the render', () => {
	it.each([
		{ name: 'none, focus-asked', state: none, event: asked, waiting: ['b'], commands: [wait] },
		{ name: 'none, popup-rendered', state: none, event: rendered, waiting: [], commands: [] },
		{ name: 'none, popup-closed', state: none, event: closed, waiting: [], commands: [] },
		{ name: 'waiting, focus-asked', state: one, event: asked, waiting: ['a', 'b'], commands: [wait] },
		{ name: 'waiting, popup-rendered', state: one, event: rendered, waiting: [], commands: [move] },
		{
			name: 'another one waiting, popup-rendered',
			state: { waiting: ['b'] },
			event: rendered,
			waiting: ['b'],
			commands: [],
		},
		{ name: 'waiting, popup-closed', state: one, event: closed, waiting: [], commands: [] },
		{ name: 'two waiting, popup-rendered', state: two, event: rendered, waiting: ['b'], commands: [move] },
		{ name: 'two waiting, popup-closed', state: two, event: closed, waiting: [], commands: [] },
	])('$name', ({ state, event, waiting, commands }) => {
		expect(nextBrnEnteringFocus(state, event)).toEqual({ state: { waiting }, commands, result: null });
	});
});
