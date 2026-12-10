import {
	type BrnDialogNestingEvent,
	type BrnDialogNestingState,
	type BrnDialogNestingStep,
	brnDialogNestedChildren,
	brnDialogNestingHidden,
	nextBrnDialogNestingState,
} from './brn-dialog-nesting-model';

type Child = 'a' | 'b';
type Kind = BrnDialogNestingState<Child>['kind'];
type EventType = BrnDialogNestingEvent<Child>['type'];
type Column = EventType | 'nested-opened/listed' | 'nested-closed/unlisted';

const starts: { readonly [K in Kind]: BrnDialogNestingState<Child> } = {
	hidden: { kind: 'hidden' },
	shown: { kind: 'shown', nested: ['a'] },
};

const sent: { readonly [C in Column]: BrnDialogNestingEvent<Child> } = {
	opened: { type: 'opened' },
	closed: { type: 'closed' },
	hidden: { type: 'hidden' },
	'nested-opened': { type: 'nested-opened', child: 'b' },
	'nested-opened/listed': { type: 'nested-opened', child: 'a' },
	'nested-closed': { type: 'nested-closed', child: 'a' },
	'nested-closed/unlisted': { type: 'nested-closed', child: 'b' },
};

const tellOpened = { type: 'tell-parent', event: 'nested-opened' } as const;
const tellClosed = { type: 'tell-parent', event: 'nested-closed' } as const;

const hidden: BrnDialogNestingStep<Child> = { state: { kind: 'hidden' }, commands: [], result: null };
const shownA: BrnDialogNestingStep<Child> = { state: { kind: 'shown', nested: ['a'] }, commands: [], result: null };

const table: { readonly [K in Kind]: { readonly [C in Column]: BrnDialogNestingStep<Child> } } = {
	hidden: {
		opened: { state: { kind: 'shown', nested: [] }, commands: [tellOpened], result: null },
		closed: { ...hidden, commands: [tellClosed] },
		hidden,
		'nested-opened': hidden,
		'nested-opened/listed': hidden,
		'nested-closed': hidden,
		'nested-closed/unlisted': hidden,
	},
	shown: {
		opened: { ...shownA, commands: [tellOpened] },
		closed: { ...shownA, commands: [tellClosed] },
		hidden,
		'nested-opened': { state: { kind: 'shown', nested: ['a', 'b'] }, commands: [], result: null },
		'nested-opened/listed': shownA,
		'nested-closed': { state: { kind: 'shown', nested: [] }, commands: [], result: null },
		'nested-closed/unlisted': shownA,
	},
};

describe('BrnDialog nesting transition table', () => {
	for (const [kind, row] of Object.entries(table) as [Kind, (typeof table)[Kind]][]) {
		for (const [column, expected] of Object.entries(row) as [Column, BrnDialogNestingStep<Child>][]) {
			it(`${kind} + ${column}`, () => {
				expect(nextBrnDialogNestingState(starts[kind], sent[column])).toEqual(expected);
			});
		}
	}

	it('has a row for every state kind and a column for every event type', () => {
		const kinds: Kind[] = ['hidden', 'shown'];
		const types: EventType[] = ['opened', 'closed', 'hidden', 'nested-opened', 'nested-closed'];
		expect(Object.keys(table).sort()).toEqual([...kinds].sort());
		for (const row of Object.values(table)) {
			for (const type of types) expect(Object.keys(row)).toContain(type);
		}
	});

	it('forgets a nested dialog that opened while it was open once it is hidden, as Base UI', () => {
		const events: BrnDialogNestingEvent<Child>[] = [
			{ type: 'opened' },
			{ type: 'nested-opened', child: 'a' },
			{ type: 'closed' },
			{ type: 'hidden' },
			{ type: 'opened' },
		];
		const state = events.reduce(
			(current, event) => nextBrnDialogNestingState(current, event).state,
			brnDialogNestingHidden<Child>(),
		);
		expect(brnDialogNestedChildren(state)).toEqual([]);
	});
});
