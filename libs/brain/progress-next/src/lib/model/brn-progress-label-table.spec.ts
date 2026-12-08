import { commands } from 'vitest/browser';
import {
	BRN_PROGRESS_UNLABELLED,
	brnLabelledBy,
	type BrnProgressLabelEvent,
	type BrnProgressLabelState,
	nextBrnProgressLabelState,
} from './brn-progress-label-model';

const UNLABELLED: BrnProgressLabelState = { kind: 'unlabelled' };
const A: BrnProgressLabelState = { kind: 'labelled', labelId: 'a' };
const B: BrnProgressLabelState = { kind: 'labelled', labelId: 'b' };
const C: BrnProgressLabelState = { kind: 'labelled', labelId: 'c' };

const starts = { unlabelled: UNLABELLED, labelled: A } as const;
type Row = keyof typeof starts;

const columns = {
	'label-added/same': { type: 'label-added', labelId: 'a' },
	'label-added/other': { type: 'label-added', labelId: 'b' },
	'label-id-changed/own': { type: 'label-id-changed', previousId: 'a', labelId: 'c' },
	'label-id-changed/other': { type: 'label-id-changed', previousId: 'b', labelId: 'c' },
	'label-removed/own': { type: 'label-removed', labelId: 'a' },
	'label-removed/other': { type: 'label-removed', labelId: 'b' },
} as const satisfies Record<string, BrnProgressLabelEvent>;
type Column = keyof typeof columns;

const table: Record<Row, Record<Column, BrnProgressLabelState>> = {
	unlabelled: {
		'label-added/same': A,
		'label-added/other': B,
		'label-id-changed/own': C,
		'label-id-changed/other': C,
		'label-removed/own': UNLABELLED,
		'label-removed/other': UNLABELLED,
	},
	labelled: {
		'label-added/same': A,
		'label-added/other': B,
		'label-id-changed/own': C,
		'label-id-changed/other': C,
		'label-removed/own': UNLABELLED,
		'label-removed/other': A,
	},
};

function declared(source: string, union: string, discriminant: string): string[] {
	const start = source.indexOf(`export type ${union}`);
	if (start === -1) throw new Error(`${union} is not declared`);
	const end = source.indexOf('\n\n', start);
	const block = source.slice(start, end === -1 ? undefined : end);
	const found = [...block.matchAll(new RegExp(`\\b${discriminant}: '([^']+)'`, 'g'))].map((match) => match[1] ?? '');
	return [...new Set(found)].sort();
}

function typeOf(column: string): string {
	return column.split('/')[0] ?? column;
}

describe('progress label transition table', () => {
	for (const row of Object.keys(table) as Row[]) {
		describe(row, () => {
			for (const column of Object.keys(columns) as Column[]) {
				it(`${column} [prg-6, mtr-8, ngprg-49, ngmtr-16]`, () => {
					expect(nextBrnProgressLabelState(starts[row], columns[column])).toEqual({
						state: table[row][column],
						commands: [],
						result: null,
					});
				});
			}
		});
	}

	describe('coverage', () => {
		it('starts unlabelled', () => {
			expect(BRN_PROGRESS_UNLABELLED).toEqual(UNLABELLED);
		});

		it('has a row for every state kind and a column for every event type', async () => {
			const source = await commands.readFile('progress-next/src/lib/model/brn-progress-label-model.ts');
			expect(Object.keys(table).sort()).toEqual(declared(source, 'BrnProgressLabelState', 'kind'));
			expect(Object.entries(starts).map(([row, state]) => [row, state.kind])).toEqual(
				Object.keys(starts).map((row) => [row, row]),
			);
			expect([...new Set(Object.keys(columns).map(typeOf))].sort()).toEqual(
				declared(source, 'BrnProgressLabelEvent', 'type'),
			);
			expect(Object.entries(columns).map(([column, event]) => [column, event.type])).toEqual(
				Object.keys(columns).map((column) => [column, typeOf(column)]),
			);
			for (const row of Object.keys(table) as Row[]) expect(Object.keys(table[row])).toEqual(Object.keys(columns));
		});
	});
});

describe('a second label', () => {
	it('keeps the newer label when the older one goes away, and is not restored when the newer one goes', () => {
		const both = nextBrnProgressLabelState(A, { type: 'label-added', labelId: 'b' }).state;
		const olderGone = nextBrnProgressLabelState(both, { type: 'label-removed', labelId: 'a' }).state;
		expect(olderGone).toEqual(B);
		expect(nextBrnProgressLabelState(olderGone, { type: 'label-removed', labelId: 'b' }).state).toEqual(UNLABELLED);
	});
});

describe('brnLabelledBy', () => {
	it.each([
		{ state: UNLABELLED, explicit: null, expected: null },
		{ state: UNLABELLED, explicit: 'heading', expected: 'heading' },
		{ state: A, explicit: null, expected: 'a' },
		{ state: A, explicit: 'heading', expected: 'heading' },
	])('$state.kind with aria-labelledby $explicit is $expected [ngprg-48]', ({ state, explicit, expected }) => {
		expect(brnLabelledBy(state, explicit)).toBe(expected);
	});
});
