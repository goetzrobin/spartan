import { brnNextEnabledIndex, brnNextIndex, brnWrapIndex } from './sequence-index';

describe(brnWrapIndex.name, () => {
	it('keeps an index inside the sequence and wraps one outside of it', () => {
		expect(brnWrapIndex(2, 5)).toBe(2);
		expect(brnWrapIndex(5, 5)).toBe(0);
		expect(brnWrapIndex(-1, 5)).toBe(4);
		expect(brnWrapIndex(-6, 5)).toBe(4);
	});
});

describe(brnNextIndex.name, () => {
	it('has no index in an empty sequence', () => {
		expect(brnNextIndex(0, -1, 'next', true)).toBe(-1);
		expect(brnNextIndex(0, -1, 'first', true)).toBe(-1);
	});

	it('goes to the first and the last index', () => {
		expect(brnNextIndex(4, 2, 'first', false)).toBe(0);
		expect(brnNextIndex(4, 0, 'last', false)).toBe(3);
	});

	it('steps forward and backward from the current index', () => {
		expect(brnNextIndex(4, 1, 'next', false)).toBe(2);
		expect(brnNextIndex(4, 1, 'previous', false)).toBe(0);
	});

	it('enters at the near end when nothing is current', () => {
		expect(brnNextIndex(4, -1, 'next', false)).toBe(0);
		expect(brnNextIndex(4, -1, 'previous', false)).toBe(3);
	});

	it('stays at the end without loop and wraps with loop', () => {
		expect(brnNextIndex(4, 3, 'next', false)).toBe(3);
		expect(brnNextIndex(4, 3, 'next', true)).toBe(0);
		expect(brnNextIndex(4, 0, 'previous', false)).toBe(0);
		expect(brnNextIndex(4, 0, 'previous', true)).toBe(3);
	});
});

describe(brnNextEnabledIndex.name, () => {
	const disabled = [true, false, true, false, true];

	it('goes to the first and the last enabled index', () => {
		expect(brnNextEnabledIndex(disabled, 3, 'first', false)).toBe(1);
		expect(brnNextEnabledIndex(disabled, 1, 'last', false)).toBe(3);
		expect(brnNextEnabledIndex([true, true], 0, 'first', true)).toBe(-1);
		expect(brnNextEnabledIndex([true, true], 0, 'last', true)).toBe(-1);
	});

	it('skips disabled entries in both directions', () => {
		expect(brnNextEnabledIndex(disabled, 1, 'next', false)).toBe(3);
		expect(brnNextEnabledIndex(disabled, 3, 'previous', false)).toBe(1);
	});

	it('stays put at the end without loop and wraps past disabled entries with loop', () => {
		expect(brnNextEnabledIndex(disabled, 3, 'next', false)).toBe(3);
		expect(brnNextEnabledIndex(disabled, 3, 'next', true)).toBe(1);
		expect(brnNextEnabledIndex(disabled, 1, 'previous', false)).toBe(1);
		expect(brnNextEnabledIndex(disabled, 1, 'previous', true)).toBe(3);
	});

	it('stays put when no other entry is enabled', () => {
		expect(brnNextEnabledIndex([true, false, true], 1, 'next', true)).toBe(1);
		expect(brnNextEnabledIndex([true, true, true], 1, 'next', true)).toBe(1);
	});
});
