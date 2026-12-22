import { BRN_NO_FOCUS_MEMORY, type BrnFocusMemory, nextBrnFocusMemory } from './brn-popover-focus-memory';

const starts: readonly [string, BrnFocusMemory<string>][] = [
	['nothing', BRN_NO_FOCUS_MEMORY],
	['a tabbable element', { last: 'a', lastTabbable: 'a' }],
	['an element that is not tabbable after a tabbable one', { last: 'b', lastTabbable: 'a' }],
];

describe('the focus a popup remembers', () => {
	it.each(starts)('after %s, a tabbable element replaces both memories', (_name, state) => {
		const step = nextBrnFocusMemory(state, { type: 'focused-inside', element: 'c', tabbable: true });
		expect(step).toEqual({ state: { last: 'c', lastTabbable: 'c' }, commands: [], result: null });
	});

	it.each(starts)('after %s, an element that is not tabbable leaves the last tabbable one', (_name, state) => {
		const step = nextBrnFocusMemory(state, { type: 'focused-inside', element: 'c', tabbable: false });
		expect(step).toEqual({ state: { last: 'c', lastTabbable: state.lastTabbable }, commands: [], result: null });
	});
});
