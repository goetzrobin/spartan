import { BRN_TYPEAHEAD_IDLE, BRN_TYPEAHEAD_RESET_MS, brnIsTypeaheadKey, brnIsTyping, brnTypeahead } from './typeahead';

const labels = ['Apple', 'Banana', null, 'Blueberry', ' cherry'];

describe(brnTypeahead.name, () => {
	it('matches the first label after the active one that starts with the typed text', () => {
		expect(brnTypeahead(BRN_TYPEAHEAD_IDLE, 'b', 0, labels, -1).match).toBe(1);
		expect(brnTypeahead(BRN_TYPEAHEAD_IDLE, 'b', 0, labels, 1).match).toBe(3);
		expect(brnTypeahead(BRN_TYPEAHEAD_IDLE, 'C', 0, labels, 0).match).toBe(4);
	});

	it('wraps around to the labels before the active one', () => {
		expect(brnTypeahead(BRN_TYPEAHEAD_IDLE, 'a', 0, labels, 3).match).toBe(0);
	});

	it('extends the text while typing continues and starts over after the reset time', () => {
		const first = brnTypeahead(BRN_TYPEAHEAD_IDLE, 'b', 100, labels, -1);
		const second = brnTypeahead(first.state, 'l', 200, labels, first.match);
		expect(second.state.text).toBe('bl');
		expect(second.match).toBe(3);
		const late = brnTypeahead(second.state, 'a', 200 + BRN_TYPEAHEAD_RESET_MS + 1, labels, second.match);
		expect(late.state.text).toBe('a');
		expect(late.match).toBe(0);
	});

	it('cycles through the matches when the same key repeats', () => {
		const first = brnTypeahead(BRN_TYPEAHEAD_IDLE, 'b', 0, labels, -1);
		const second = brnTypeahead(first.state, 'b', 10, labels, first.match);
		expect(second.match).toBe(3);
		expect(brnTypeahead(second.state, 'b', 20, labels, second.match).match).toBe(1);
	});

	it('returns to idle on a miss, on a leading space and for an empty list', () => {
		expect(brnTypeahead(BRN_TYPEAHEAD_IDLE, 'z', 0, labels, -1)).toEqual({ state: BRN_TYPEAHEAD_IDLE, match: -1 });
		expect(brnTypeahead(BRN_TYPEAHEAD_IDLE, ' ', 0, labels, -1)).toEqual({ state: BRN_TYPEAHEAD_IDLE, match: -1 });
		expect(brnTypeahead(BRN_TYPEAHEAD_IDLE, 'a', 0, [], -1)).toEqual({ state: BRN_TYPEAHEAD_IDLE, match: -1 });
	});
});

describe(brnIsTyping.name, () => {
	it('is true only with text typed inside the reset time', () => {
		const { state } = brnTypeahead(BRN_TYPEAHEAD_IDLE, 'a', 100, labels, -1);
		expect(brnIsTyping(BRN_TYPEAHEAD_IDLE, 100)).toBe(false);
		expect(brnIsTyping(state, 100 + BRN_TYPEAHEAD_RESET_MS)).toBe(true);
		expect(brnIsTyping(state, 101 + BRN_TYPEAHEAD_RESET_MS)).toBe(false);
		expect(brnIsTyping(state, 150, 10)).toBe(false);
	});
});

describe(brnIsTypeaheadKey.name, () => {
	const key = { key: 'a', ctrlKey: false, metaKey: false, altKey: false, altGraph: false };

	it('accepts one printable character without a command modifier', () => {
		expect(brnIsTypeaheadKey(key)).toBe(true);
		expect(brnIsTypeaheadKey({ ...key, key: 'Enter' })).toBe(false);
		expect(brnIsTypeaheadKey({ ...key, ctrlKey: true })).toBe(false);
		expect(brnIsTypeaheadKey({ ...key, metaKey: true })).toBe(false);
		expect(brnIsTypeaheadKey({ ...key, altKey: true })).toBe(false);
		expect(brnIsTypeaheadKey({ ...key, ctrlKey: true, altKey: true, altGraph: true })).toBe(true);
	});
});
