import {
	BRN_TYPEAHEAD_IDLE,
	type BrnTypeaheadState,
	brnIsTypeaheadKey,
	brnIsTyping,
	brnTypeahead,
} from './brn-menu-typeahead';

const fruit = ['Apple', 'Avocado', 'Banana', 'Blueberry', 'Cherry'];

function typed(labels: readonly (string | null)[], keys: string, active = -1, gap = 10): number[] {
	let state: BrnTypeaheadState = BRN_TYPEAHEAD_IDLE;
	let now = 1000;
	let current = active;
	const matches: number[] = [];
	for (const key of keys) {
		const step = brnTypeahead(state, key, now, labels, current);
		state = step.state;
		if (step.match !== -1) current = step.match;
		matches.push(step.match);
		now += gap;
	}
	return matches;
}

describe('brnTypeahead', () => {
	it('finds the first item that starts with the typed letter, whatever its case [ngmenu-254]', () => {
		expect(typed(fruit, 'b')).toEqual([2]);
		expect(typed(fruit, 'C')).toEqual([4]);
	});

	it('narrows the match as more letters are typed [ngmenu-251]', () => {
		expect(typed(fruit, 'bl')).toEqual([2, 3]);
		expect(typed(fruit, 'av')).toEqual([0, 1]);
	});

	it('cycles through the items of one letter when it is typed again [ngmenu-252]', () => {
		expect(typed(fruit, 'aaa')).toEqual([0, 1, 0]);
	});

	it('starts after the highlighted item and wraps around [ngmenu-253]', () => {
		expect(typed(fruit, 'a', 0)).toEqual([1]);
		expect(typed(fruit, 'a', 1)).toEqual([0]);
	});

	it('starts a new search once the reset time has passed [menu-627, ngmenu-256]', () => {
		expect(typed(fruit, 'bc', -1, 600)).toEqual([2, 4]);
	});

	it('reports no match and forgets the text for a letter nothing starts with', () => {
		const step = brnTypeahead(BRN_TYPEAHEAD_IDLE, 'z', 0, fruit, -1);
		expect(step.match).toBe(-1);
		expect(step.state).toBe(BRN_TYPEAHEAD_IDLE);
	});

	it('skips items without a label [menu-21]', () => {
		expect(typed([null, 'Apple'], 'a')).toEqual([1]);
	});

	it('keeps a space inside the typed text, so "Item 2" is found after "Item " matched "Item 1" [menu-27]', () => {
		const items = ['Item 1', 'Item 2', 'Item 3'];
		expect(typed(items, 'item 2')).toEqual([0, 0, 0, 0, 0, 1]);
	});

	it('does not start a search with a space', () => {
		const step = brnTypeahead(BRN_TYPEAHEAD_IDLE, ' ', 0, fruit, -1);
		expect(step.match).toBe(-1);
		expect(brnIsTyping(step.state, 0)).toBe(false);
	});

	it('matches letters with diacritics as typed [menu-22]', () => {
		const items = ['Ba', 'Bą', 'Ća', 'Cb'];
		expect(typed(items, 'bą')).toEqual([0, 1]);
		expect(typed(items, 'ć')).toEqual([2]);
	});

	it('ignores surrounding whitespace in a label', () => {
		expect(typed(['\n\t Apple \n'], 'ap')).toEqual([0, 0]);
	});
});

describe('typing state', () => {
	it('is typing until the reset time has passed', () => {
		const { state } = brnTypeahead(BRN_TYPEAHEAD_IDLE, 'a', 100, fruit, -1);
		expect(brnIsTyping(state, 200)).toBe(true);
		expect(brnIsTyping(state, 700)).toBe(false);
	});

	it('takes single characters only, and none with a modifier [ngmenu-264]', () => {
		const key = { key: 'a', ctrlKey: false, metaKey: false, altKey: false, altGraph: false };
		expect(brnIsTypeaheadKey(key)).toBe(true);
		expect(brnIsTypeaheadKey({ ...key, key: 'Enter' })).toBe(false);
		expect(brnIsTypeaheadKey({ ...key, ctrlKey: true })).toBe(false);
		expect(brnIsTypeaheadKey({ ...key, metaKey: true })).toBe(false);
		expect(brnIsTypeaheadKey({ ...key, altKey: true })).toBe(false);
	});

	it('takes a character typed with AltGr, which some systems report as Ctrl and Alt', () => {
		const key = { key: '@', ctrlKey: true, metaKey: false, altKey: true, altGraph: true };
		expect(brnIsTypeaheadKey(key)).toBe(true);
		expect(brnIsTypeaheadKey({ ...key, altGraph: false })).toBe(false);
		expect(brnIsTypeaheadKey({ ...key, key: 'Enter' })).toBe(false);
	});
});
