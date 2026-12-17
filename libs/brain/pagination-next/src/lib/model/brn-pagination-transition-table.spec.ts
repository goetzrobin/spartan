import { commands } from 'vitest/browser';
import type {
	BrnPaginationContext,
	BrnPaginationEdge,
	BrnPaginationEvent,
	BrnPaginationState,
} from './brn-pagination-model';
import { nextBrnPaginationState } from './brn-pagination-update';

type Context = BrnPaginationContext;

interface Column {
	readonly event: BrnPaginationEvent<string, string>;
	readonly context: Context;
}

const PAGE1: Context = { page: 1, disabled: false };
const PAGE3: Context = { page: 3, disabled: false };
const PAGE5: Context = { page: 5, disabled: false };
const DISABLED: Context = { page: 3, disabled: true };
const LIVE: Extract<BrnPaginationState<string>, { readonly kind: 'live' }> = {
	kind: 'live',
	pageCount: 5,
	focus: { kind: 'outside' },
	controls: ['a', 'b'],
};
const starts = {
	live: LIVE,
	'live/empty': { ...LIVE, pageCount: 0 },
	'live/focused': { ...LIVE, focus: { kind: 'inside', target: 'a' } },
	destroyed: { kind: 'destroyed' },
} satisfies Record<string, BrnPaginationState<string>>;
const edge = (which: BrnPaginationEdge, ownDisabled = false): Column['event'] => ({
	type: 'edge-requested',
	edge: which,
	cause: 'click',
	ownDisabled,
});
const request = (page: number, ownDisabled = false): Column['event'] => ({
	type: 'page-requested',
	page,
	cause: 'click',
	ownDisabled,
});
const columns = {
	'page-count-changed': { event: { type: 'page-count-changed', pageCount: 7 }, context: PAGE1 },
	'page-count-changed/same': { event: { type: 'page-count-changed', pageCount: 5 }, context: PAGE1 },
	'page-requested': { event: request(4), context: PAGE1 },
	'page-requested/current': { event: request(1), context: PAGE1 },
	'page-requested/out-of-range': { event: request(6), context: PAGE1 },
	'page-requested/control-disabled': { event: request(4, true), context: PAGE1 },
	'page-requested/disabled': { event: request(4), context: DISABLED },
	'edge-requested': { event: edge('first'), context: PAGE3 },
	'edge-requested/previous': { event: edge('previous'), context: PAGE3 },
	'edge-requested/next': { event: edge('next'), context: PAGE3 },
	'edge-requested/last': { event: edge('last'), context: PAGE3 },
	'edge-requested/previous-at-start': { event: edge('previous'), context: PAGE1 },
	'edge-requested/next-at-end': { event: edge('next'), context: PAGE5 },
	'edge-requested/control-disabled': { event: edge('next', true), context: PAGE3 },
	'edge-requested/disabled': { event: edge('next'), context: DISABLED },
	'program-page-requested': { event: { type: 'program-page-requested', page: 4 }, context: PAGE1 },
	'program-page-requested/out-of-range': { event: { type: 'program-page-requested', page: 99 }, context: PAGE1 },
	'program-page-requested/disabled': { event: { type: 'program-page-requested', page: 4 }, context: DISABLED },
	'page-changed': { event: { type: 'page-changed' }, context: PAGE1 },
	'disabled-changed': { event: { type: 'disabled-changed' }, context: DISABLED },
	'control-disabled-changed': { event: { type: 'control-disabled-changed' }, context: PAGE1 },
	'control-added': { event: { type: 'control-added', control: 'c' }, context: PAGE1 },
	'control-added/same': { event: { type: 'control-added', control: 'a' }, context: PAGE1 },
	'control-removed': { event: { type: 'control-removed', control: 'b' }, context: PAGE1 },
	'control-removed/unknown': { event: { type: 'control-removed', control: 'z' }, context: PAGE1 },
	'focus-entered': { event: { type: 'focus-entered', target: 'b' }, context: PAGE1 },
	'focus-entered/same': { event: { type: 'focus-entered', target: 'a' }, context: PAGE1 },
	'focus-blurred': { event: { type: 'focus-blurred', target: 'a' }, context: PAGE1 },
	'focus-blurred/other': { event: { type: 'focus-blurred', target: 'b' }, context: PAGE1 },
	'focus-left': { event: { type: 'focus-left' }, context: PAGE1 },
	destroyed: { event: { type: 'destroyed' }, context: PAGE1 },
} satisfies Record<string, Column>;

type Row = keyof typeof starts;
type ColumnName = keyof typeof columns;

const table: Record<Row, Record<ColumnName, string>> = {
	live: {
		'page-count-changed': 'live/count-7 | accepted | []',
		'page-count-changed/same': 'live | ignored | []',
		'page-requested': 'live | proposed | [{"type":"propose-page","page":4,"cause":"click"}]',
		'page-requested/current': 'live | ignored | []',
		'page-requested/out-of-range': 'live | ignored | []',
		'page-requested/control-disabled': 'live | ignored | []',
		'page-requested/disabled': 'live | ignored | []',
		'edge-requested': 'live | proposed | [{"type":"propose-page","page":1,"cause":"click"}]',
		'edge-requested/previous': 'live | proposed | [{"type":"propose-page","page":2,"cause":"click"}]',
		'edge-requested/next': 'live | proposed | [{"type":"propose-page","page":4,"cause":"click"}]',
		'edge-requested/last': 'live | proposed | [{"type":"propose-page","page":5,"cause":"click"}]',
		'edge-requested/previous-at-start': 'live | ignored | []',
		'edge-requested/next-at-end': 'live | ignored | []',
		'edge-requested/control-disabled': 'live | ignored | []',
		'edge-requested/disabled': 'live | ignored | []',
		'program-page-requested': 'live | proposed | [{"type":"propose-page","page":4,"cause":null}]',
		'program-page-requested/out-of-range': 'live | ignored | []',
		'program-page-requested/disabled': 'live | proposed | [{"type":"propose-page","page":4,"cause":null}]',
		'page-changed': 'live | ignored | []',
		'disabled-changed': 'live | ignored | []',
		'control-disabled-changed': 'live | ignored | []',
		'control-added': 'live/controls-a,b,c | accepted | []',
		'control-added/same': 'live | ignored | []',
		'control-removed': 'live/controls-a | accepted | []',
		'control-removed/unknown': 'live | ignored | []',
		'focus-entered': 'live/focused-b | accepted | []',
		'focus-entered/same': 'live/focused-a | accepted | []',
		'focus-blurred': 'live | ignored | []',
		'focus-blurred/other': 'live | ignored | []',
		'focus-left': 'live | ignored | []',
		destroyed: 'destroyed | accepted | []',
	},
	'live/empty': {
		'page-count-changed': 'live/count-7 | accepted | []',
		'page-count-changed/same': 'live | accepted | []',
		'page-requested': 'live/empty | ignored | []',
		'page-requested/current': 'live/empty | ignored | []',
		'page-requested/out-of-range': 'live/empty | ignored | []',
		'page-requested/control-disabled': 'live/empty | ignored | []',
		'page-requested/disabled': 'live/empty | ignored | []',
		'edge-requested': 'live/empty | ignored | []',
		'edge-requested/previous': 'live/empty | ignored | []',
		'edge-requested/next': 'live/empty | ignored | []',
		'edge-requested/last': 'live/empty | ignored | []',
		'edge-requested/previous-at-start': 'live/empty | ignored | []',
		'edge-requested/next-at-end': 'live/empty | ignored | []',
		'edge-requested/control-disabled': 'live/empty | ignored | []',
		'edge-requested/disabled': 'live/empty | ignored | []',
		'program-page-requested': 'live/empty | ignored | []',
		'program-page-requested/out-of-range': 'live/empty | ignored | []',
		'program-page-requested/disabled': 'live/empty | ignored | []',
		'page-changed': 'live/empty | ignored | []',
		'disabled-changed': 'live/empty | ignored | []',
		'control-disabled-changed': 'live/empty | ignored | []',
		'control-added': 'live/empty/controls-a,b,c | accepted | []',
		'control-added/same': 'live/empty | ignored | []',
		'control-removed': 'live/empty/controls-a | accepted | []',
		'control-removed/unknown': 'live/empty | ignored | []',
		'focus-entered': 'live/empty/focused-b | accepted | []',
		'focus-entered/same': 'live/empty/focused-a | accepted | []',
		'focus-blurred': 'live/empty | ignored | []',
		'focus-blurred/other': 'live/empty | ignored | []',
		'focus-left': 'live/empty | ignored | []',
		destroyed: 'destroyed | accepted | []',
	},
	'live/focused': {
		'page-count-changed': 'live/count-7/focused-a | accepted | [{"type":"keep-focus","target":"a"}]',
		'page-count-changed/same': 'live/focused-a | ignored | []',
		'page-requested': 'live/focused-a | proposed | [{"type":"propose-page","page":4,"cause":"click"}]',
		'page-requested/current': 'live/focused-a | ignored | []',
		'page-requested/out-of-range': 'live/focused-a | ignored | []',
		'page-requested/control-disabled': 'live/focused-a | ignored | []',
		'page-requested/disabled': 'live/focused-a | ignored | []',
		'edge-requested': 'live/focused-a | proposed | [{"type":"propose-page","page":1,"cause":"click"}]',
		'edge-requested/previous': 'live/focused-a | proposed | [{"type":"propose-page","page":2,"cause":"click"}]',
		'edge-requested/next': 'live/focused-a | proposed | [{"type":"propose-page","page":4,"cause":"click"}]',
		'edge-requested/last': 'live/focused-a | proposed | [{"type":"propose-page","page":5,"cause":"click"}]',
		'edge-requested/previous-at-start': 'live/focused-a | ignored | []',
		'edge-requested/next-at-end': 'live/focused-a | ignored | []',
		'edge-requested/control-disabled': 'live/focused-a | ignored | []',
		'edge-requested/disabled': 'live/focused-a | ignored | []',
		'program-page-requested': 'live/focused-a | proposed | [{"type":"propose-page","page":4,"cause":null}]',
		'program-page-requested/out-of-range': 'live/focused-a | ignored | []',
		'program-page-requested/disabled': 'live/focused-a | proposed | [{"type":"propose-page","page":4,"cause":null}]',
		'page-changed': 'live/focused-a | accepted | [{"type":"keep-focus","target":"a"}]',
		'disabled-changed': 'live/focused-a | accepted | [{"type":"keep-focus","target":"a"}]',
		'control-disabled-changed': 'live/focused-a | accepted | [{"type":"keep-focus","target":"a"}]',
		'control-added': 'live/controls-a,b,c/focused-a | accepted | []',
		'control-added/same': 'live/focused-a | ignored | []',
		'control-removed': 'live/controls-a/focused-a | accepted | [{"type":"keep-focus","target":"a"}]',
		'control-removed/unknown': 'live/focused-a | ignored | []',
		'focus-entered': 'live/focused-b | accepted | []',
		'focus-entered/same': 'live/focused-a | ignored | []',
		'focus-blurred': 'live | accepted | []',
		'focus-blurred/other': 'live/focused-a | ignored | []',
		'focus-left': 'live | accepted | []',
		destroyed: 'destroyed | accepted | []',
	},
	destroyed: {
		'page-count-changed': 'destroyed | ignored | []',
		'page-count-changed/same': 'destroyed | ignored | []',
		'page-requested': 'destroyed | ignored | []',
		'page-requested/current': 'destroyed | ignored | []',
		'page-requested/out-of-range': 'destroyed | ignored | []',
		'page-requested/control-disabled': 'destroyed | ignored | []',
		'page-requested/disabled': 'destroyed | ignored | []',
		'edge-requested': 'destroyed | ignored | []',
		'edge-requested/previous': 'destroyed | ignored | []',
		'edge-requested/next': 'destroyed | ignored | []',
		'edge-requested/last': 'destroyed | ignored | []',
		'edge-requested/previous-at-start': 'destroyed | ignored | []',
		'edge-requested/next-at-end': 'destroyed | ignored | []',
		'edge-requested/control-disabled': 'destroyed | ignored | []',
		'edge-requested/disabled': 'destroyed | ignored | []',
		'program-page-requested': 'destroyed | ignored | []',
		'program-page-requested/out-of-range': 'destroyed | ignored | []',
		'program-page-requested/disabled': 'destroyed | ignored | []',
		'page-changed': 'destroyed | ignored | []',
		'disabled-changed': 'destroyed | ignored | []',
		'control-disabled-changed': 'destroyed | ignored | []',
		'control-added': 'destroyed | ignored | []',
		'control-added/same': 'destroyed | ignored | []',
		'control-removed': 'destroyed | ignored | []',
		'control-removed/unknown': 'destroyed | ignored | []',
		'focus-entered': 'destroyed | ignored | []',
		'focus-entered/same': 'destroyed | ignored | []',
		'focus-blurred': 'destroyed | ignored | []',
		'focus-blurred/other': 'destroyed | ignored | []',
		'focus-left': 'destroyed | ignored | []',
		destroyed: 'destroyed | ignored | []',
	},
};

function rowOf(state: BrnPaginationState<string>): string {
	switch (state.kind) {
		case 'destroyed': {
			return 'destroyed';
		}
		case 'live': {
			return [
				'live',
				...(state.pageCount === 0 ? ['empty'] : state.pageCount === LIVE.pageCount ? [] : [`count-${state.pageCount}`]),
				...(state.controls.join() === LIVE.controls.join() ? [] : [`controls-${state.controls.join()}`]),
				...(state.focus.kind === 'inside' ? [`focused-${state.focus.target}`] : []),
			].join('/');
		}
	}
}

function outcomeOf(row: Row, column: ColumnName): string {
	const sent: Column = columns[column];
	const step = nextBrnPaginationState(starts[row], sent.event, sent.context);
	return [rowOf(step.state), step.result.decision, JSON.stringify(step.commands)].join(' | ');
}

function declared(source: string, union: string, discriminant: string): string[] {
	const start = source.indexOf(`export type ${union}`);
	if (start === -1) throw new Error(`${union} is not declared in brn-pagination-model.ts`);
	const end = source.indexOf('\n\n', start);
	const block = source.slice(start, end === -1 ? undefined : end);
	const found = [...block.matchAll(new RegExp(`\\b${discriminant}: '([^']+)'`, 'g'))].map((match) => match[1] ?? '');
	return [...new Set(found)].sort();
}

function typeOf(column: string): string {
	return column.split('/')[0] ?? column;
}

function kindOf(row: string): string {
	return row.split('/')[0] ?? row;
}

describe('pagination transition table', () => {
	for (const row of Object.keys(table) as Row[]) {
		describe(row, () => {
			for (const column of Object.keys(table[row]) as ColumnName[]) {
				test(column, () => {
					expect(outcomeOf(row, column)).toBe(table[row][column]);
				});
			}
		});
	}

	describe('coverage', () => {
		let stateKinds: string[] = [];
		let eventTypes: string[] = [];

		it('reads the declared kinds and event types', async () => {
			const source = await commands.readFile('pagination-next/src/lib/model/brn-pagination-model.ts');
			stateKinds = declared(source, 'BrnPaginationState', 'kind');
			eventTypes = declared(source, 'BrnPaginationEvent', 'type');
			expect(eventTypes.length).toBeGreaterThan(0);
		});

		it('has a row for every state kind', () => {
			expect([...new Set(Object.keys(table).map(kindOf))].sort()).toEqual(stateKinds);
			expect(Object.entries(starts).map(([row, state]) => [row, rowOf(state)])).toEqual(
				Object.keys(starts).map((row) => [row, row.replace('focused', 'focused-a')]),
			);
		});

		it('has a column for every event type, and every row has every column', () => {
			expect([...new Set(Object.keys(columns).map(typeOf))].sort()).toEqual(eventTypes);
			expect(Object.entries(columns).map(([column, sent]) => [column, sent.event.type])).toEqual(
				Object.keys(columns).map((column) => [column, typeOf(column)]),
			);
			for (const row of Object.keys(table) as Row[]) expect(Object.keys(table[row])).toEqual(Object.keys(columns));
		});
	});
});
