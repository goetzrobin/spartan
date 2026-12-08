import {
	type BrnDialogRefEvent,
	type BrnDialogRefState,
	type BrnDialogRefStep,
	brnDialogRefIsOpen,
	brnDialogRefOpened,
	nextBrnDialogRefState,
} from './brn-dialog-ref-model';

type Result = 'first' | 'second';
type Kind = BrnDialogRefState<Result>['kind'];
type EventType = BrnDialogRefEvent<Result>['type'];
type Column = EventType | 'program-close/no-result';

const starts: { readonly [K in Kind]: BrnDialogRefState<Result> } = {
	open: { kind: 'open' },
	closing: { kind: 'closing', result: 'first' },
	finished: { kind: 'finished' },
};

const sent: { readonly [C in Column]: BrnDialogRefEvent<Result> } = {
	'program-close': { type: 'program-close', result: 'second' },
	'program-close/no-result': { type: 'program-close', result: undefined },
	'program-finish': { type: 'program-finish' },
};

const closingFirst: BrnDialogRefStep<Result> = {
	state: { kind: 'closing', result: 'first' },
	commands: [],
	result: null,
};
const finished: BrnDialogRefStep<Result> = { state: { kind: 'finished' }, commands: [], result: null };

const table: { readonly [K in Kind]: { readonly [C in Column]: BrnDialogRefStep<Result> } } = {
	open: {
		'program-close': { state: { kind: 'closing', result: 'second' }, commands: [], result: null },
		'program-close/no-result': { state: { kind: 'closing', result: undefined }, commands: [], result: null },
		'program-finish': { ...finished, commands: [{ type: 'emit-closed', result: undefined }] },
	},
	closing: {
		'program-close': closingFirst,
		'program-close/no-result': closingFirst,
		'program-finish': { ...finished, commands: [{ type: 'emit-closed', result: 'first' }] },
	},
	finished: {
		'program-close': finished,
		'program-close/no-result': finished,
		'program-finish': finished,
	},
};

describe('BrnDialogRef transition table', () => {
	for (const [kind, row] of Object.entries(table) as [Kind, (typeof table)[Kind]][]) {
		for (const [column, expected] of Object.entries(row) as [Column, BrnDialogRefStep<Result>][]) {
			it(`${kind} + ${column}`, () => {
				expect(nextBrnDialogRefState(starts[kind], sent[column])).toEqual(expected);
			});
		}
	}

	it('has a row for every state kind and a column for every event type', () => {
		const kinds: Kind[] = ['open', 'closing', 'finished'];
		const types: EventType[] = ['program-close', 'program-finish'];
		expect(Object.keys(table).sort()).toEqual([...kinds].sort());
		for (const row of Object.values(table)) {
			for (const type of types) expect(Object.keys(row)).toContain(type);
		}
	});

	it('starts open and is open in no other state', () => {
		expect(brnDialogRefOpened<Result>()).toEqual({ kind: 'open' });
		expect(brnDialogRefIsOpen(starts.open)).toBe(true);
		expect(brnDialogRefIsOpen(starts.closing)).toBe(false);
		expect(brnDialogRefIsOpen(starts.finished)).toBe(false);
	});

	it('keeps the result of the first close through a later close and the finish', () => {
		const events: BrnDialogRefEvent<Result>[] = [
			{ type: 'program-close', result: 'first' },
			{ type: 'program-close', result: 'second' },
			{ type: 'program-finish' },
			{ type: 'program-finish' },
		];
		const emitted = events.reduce<{ state: BrnDialogRefState<Result>; results: (Result | undefined)[] }>(
			(current, event) => {
				const next = nextBrnDialogRefState(current.state, event);
				return { state: next.state, results: [...current.results, ...next.commands.map((command) => command.result)] };
			},
			{ state: brnDialogRefOpened<Result>(), results: [] },
		);
		expect(emitted.results).toEqual(['first']);
	});
});
