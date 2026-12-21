import {
	BRN_NO_REGISTRATIONS,
	type BrnRegistrations,
	type BrnRegistrationsEvent,
	brnRegistered,
	nextBrnRegistrations,
} from './registrations';

type Row = 'none' | 'one' | 'two';
type Column = 'registered' | 'unregistered' | 'unregistered/unknown';

const starts: { readonly [Key in Row]: BrnRegistrations<string> } = {
	none: BRN_NO_REGISTRATIONS,
	one: { kind: 'some', items: ['a'] },
	two: { kind: 'some', items: ['a', 'b'] },
};

const sent: { readonly [Key in Column]: BrnRegistrationsEvent<string> } = {
	registered: { type: 'registered', item: 'c' },
	unregistered: { type: 'unregistered', item: 'a' },
	'unregistered/unknown': { type: 'unregistered', item: 'z' },
};

const table: { readonly [R in Row]: { readonly [C in Column]: readonly string[] } } = {
	none: { registered: ['c'], unregistered: [], 'unregistered/unknown': [] },
	one: { registered: ['a', 'c'], unregistered: [], 'unregistered/unknown': ['a'] },
	two: { registered: ['a', 'b', 'c'], unregistered: ['b'], 'unregistered/unknown': ['a', 'b'] },
};

describe('registrations transition table', () => {
	describe.each(Object.keys(starts) as Row[])('from %s', (row) => {
		it.each(Object.keys(sent) as Column[])('%s keeps the listed items in order, and runs nothing', (column) => {
			const step = nextBrnRegistrations(starts[row], sent[column]);
			expect(brnRegistered(step.state)).toEqual(table[row][column]);
			expect(step.state.kind).toBe(table[row][column].length === 0 ? 'none' : 'some');
			expect(step.commands).toEqual([]);
		});
	});
});
