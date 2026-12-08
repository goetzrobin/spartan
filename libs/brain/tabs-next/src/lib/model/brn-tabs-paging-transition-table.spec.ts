import { describe, expect, it, test } from 'vitest';
import type { BrnTabsPagingEvent, BrnTabsPagingState } from './brn-tabs-paging-model';
import {
	brnTabsPagingAtEnd,
	brnTabsPagingAtStart,
	brnTabsPagingOffset,
	nextBrnTabsPagingState,
} from './brn-tabs-paging-steps';
import {
	type ColumnName,
	columns,
	columnType,
	METRICS,
	outcomeOf,
	type Row,
	rowKind,
	rows,
	TIMING,
} from './brn-tabs-paging-table-fixture.test';

const table: Record<Row, Record<ColumnName, string>> = {
	resting: {
		'disabled-input-changed/true': 'resting | {"paginated":false,"disabled":true} | [{"type":"measure-track"}]',
		'disabled-input-changed/false': 'resting | {} | [{"type":"measure-track"}]',
		'layout-changed': 'resting | {} | [{"type":"measure-track"}]',
		'track-measured': 'resting | {} | []',
		'track-measured/fitting': 'resting | {"distance":0,"max":0,"paginated":false,"direction":"rtl"} | []',
		'paginator-clicked/after': 'resting | {"distance":200} | []',
		'paginator-clicked/before': 'resting | {"distance":0} | []',
		'paginator-pressed': 'holding | {"holds":1,"toward":"before"} | [{"type":"await-hold","hold":1,"delay":650}]',
		'paginator-pressed/secondary': 'resting | {} | []',
		'hold-elapsed': 'resting | {} | []',
		'hold-elapsed/stale': 'resting | {} | []',
		'hold-released': 'resting | {} | []',
		'label-focused':
			'resting | {} | [{"type":"emit-index-focused","index":2},{"type":"measure-label","label":"label"}]',
		'label-activated': 'resting | {} | [{"type":"measure-label","label":"label"}]',
		'label-measured/before': 'resting | {"distance":40} | []',
		'label-measured/after': 'resting | {"distance":260} | []',
		'label-measured/visible': 'resting | {} | []',
		'label-key-activated': 'resting | {} | [{"type":"emit-select-focused","index":1}]',
		'label-key-activated/selected': 'resting | {} | []',
		'label-key-activated/disabled': 'resting | {} | []',
		'program-scroll': 'resting | {"distance":700} | []',
		destroyed: 'destroyed | {} | []',
	},
	'resting/start': {
		'disabled-input-changed/true': 'resting | {"paginated":false,"disabled":true} | [{"type":"measure-track"}]',
		'disabled-input-changed/false': 'resting | {} | [{"type":"measure-track"}]',
		'layout-changed': 'resting | {} | [{"type":"measure-track"}]',
		'track-measured': 'resting | {} | []',
		'track-measured/fitting': 'resting | {"max":0,"paginated":false,"direction":"rtl"} | []',
		'paginator-clicked/after': 'resting | {"distance":100} | []',
		'paginator-clicked/before': 'resting | {} | []',
		'paginator-pressed': 'holding | {"holds":1,"toward":"before"} | [{"type":"await-hold","hold":1,"delay":650}]',
		'paginator-pressed/secondary': 'resting | {} | []',
		'hold-elapsed': 'resting | {} | []',
		'hold-elapsed/stale': 'resting | {} | []',
		'hold-released': 'resting | {} | []',
		'label-focused':
			'resting | {} | [{"type":"emit-index-focused","index":2},{"type":"measure-label","label":"label"}]',
		'label-activated': 'resting | {} | [{"type":"measure-label","label":"label"}]',
		'label-measured/before': 'resting | {} | []',
		'label-measured/after': 'resting | {"distance":260} | []',
		'label-measured/visible': 'resting | {} | []',
		'label-key-activated': 'resting | {} | [{"type":"emit-select-focused","index":1}]',
		'label-key-activated/selected': 'resting | {} | []',
		'label-key-activated/disabled': 'resting | {} | []',
		'program-scroll': 'resting | {"distance":700} | []',
		destroyed: 'destroyed | {} | []',
	},
	'resting/disabled': {
		'disabled-input-changed/true': 'resting | {} | [{"type":"measure-track"}]',
		'disabled-input-changed/false': 'resting | {"disabled":false} | [{"type":"measure-track"}]',
		'layout-changed': 'resting | {} | [{"type":"measure-track"}]',
		'track-measured': 'resting | {} | []',
		'track-measured/fitting': 'resting | {"direction":"rtl"} | []',
		'paginator-clicked/after': 'resting | {} | []',
		'paginator-clicked/before': 'resting | {} | []',
		'paginator-pressed': 'holding | {"holds":1,"toward":"before"} | [{"type":"await-hold","hold":1,"delay":650}]',
		'paginator-pressed/secondary': 'resting | {} | []',
		'hold-elapsed': 'resting | {} | []',
		'hold-elapsed/stale': 'resting | {} | []',
		'hold-released': 'resting | {} | []',
		'label-focused':
			'resting | {} | [{"type":"emit-index-focused","index":2},{"type":"measure-label","label":"label"}]',
		'label-activated': 'resting | {} | [{"type":"measure-label","label":"label"}]',
		'label-measured/before': 'resting | {} | []',
		'label-measured/after': 'resting | {} | []',
		'label-measured/visible': 'resting | {} | []',
		'label-key-activated': 'resting | {} | [{"type":"emit-select-focused","index":1}]',
		'label-key-activated/selected': 'resting | {} | []',
		'label-key-activated/disabled': 'resting | {} | []',
		'program-scroll': 'resting | {} | []',
		destroyed: 'destroyed | {} | []',
	},
	holding: {
		'disabled-input-changed/true': 'holding | {"paginated":false,"disabled":true} | [{"type":"measure-track"}]',
		'disabled-input-changed/false': 'holding | {} | [{"type":"measure-track"}]',
		'layout-changed': 'holding | {} | [{"type":"measure-track"}]',
		'track-measured': 'holding | {} | []',
		'track-measured/fitting': 'holding | {"distance":0,"max":0,"paginated":false,"direction":"rtl"} | []',
		'paginator-clicked/after': 'resting | {"distance":200} | [{"type":"cancel-hold","hold":1}]',
		'paginator-clicked/before': 'resting | {"distance":0} | [{"type":"cancel-hold","hold":1}]',
		'paginator-pressed':
			'holding | {"holds":2,"toward":"before"} | [{"type":"cancel-hold","hold":1},{"type":"await-hold","hold":2,"delay":650}]',
		'paginator-pressed/secondary': 'holding | {} | []',
		'hold-elapsed': 'holding | {"distance":200} | [{"type":"await-hold","hold":1,"delay":100}]',
		'hold-elapsed/stale': 'holding | {} | []',
		'hold-released': 'resting | {} | [{"type":"cancel-hold","hold":1}]',
		'label-focused':
			'holding | {} | [{"type":"emit-index-focused","index":2},{"type":"measure-label","label":"label"}]',
		'label-activated': 'holding | {} | [{"type":"measure-label","label":"label"}]',
		'label-measured/before': 'holding | {"distance":40} | []',
		'label-measured/after': 'holding | {"distance":260} | []',
		'label-measured/visible': 'holding | {} | []',
		'label-key-activated': 'holding | {} | [{"type":"emit-select-focused","index":1}]',
		'label-key-activated/selected': 'holding | {} | []',
		'label-key-activated/disabled': 'holding | {} | []',
		'program-scroll': 'holding | {"distance":700} | []',
		destroyed: 'destroyed | {} | [{"type":"cancel-hold","hold":1}]',
	},
	'holding/near-end': {
		'disabled-input-changed/true': 'holding | {"paginated":false,"disabled":true} | [{"type":"measure-track"}]',
		'disabled-input-changed/false': 'holding | {} | [{"type":"measure-track"}]',
		'layout-changed': 'holding | {} | [{"type":"measure-track"}]',
		'track-measured': 'holding | {} | []',
		'track-measured/fitting': 'holding | {"distance":0,"max":0,"paginated":false,"direction":"rtl"} | []',
		'paginator-clicked/after': 'resting | {"distance":700} | [{"type":"cancel-hold","hold":1}]',
		'paginator-clicked/before': 'resting | {"distance":550} | [{"type":"cancel-hold","hold":1}]',
		'paginator-pressed':
			'holding | {"holds":2,"toward":"before"} | [{"type":"cancel-hold","hold":1},{"type":"await-hold","hold":2,"delay":650}]',
		'paginator-pressed/secondary': 'holding | {} | []',
		'hold-elapsed': 'resting | {"distance":700} | []',
		'hold-elapsed/stale': 'holding | {} | []',
		'hold-released': 'resting | {} | [{"type":"cancel-hold","hold":1}]',
		'label-focused':
			'holding | {} | [{"type":"emit-index-focused","index":2},{"type":"measure-label","label":"label"}]',
		'label-activated': 'holding | {} | [{"type":"measure-label","label":"label"}]',
		'label-measured/before': 'holding | {"distance":40} | []',
		'label-measured/after': 'holding | {"distance":500} | []',
		'label-measured/visible': 'holding | {"distance":150} | []',
		'label-key-activated': 'holding | {} | [{"type":"emit-select-focused","index":1}]',
		'label-key-activated/selected': 'holding | {} | []',
		'label-key-activated/disabled': 'holding | {} | []',
		'program-scroll': 'holding | {"distance":700} | []',
		destroyed: 'destroyed | {} | [{"type":"cancel-hold","hold":1}]',
	},
	destroyed: {
		'disabled-input-changed/true': 'destroyed | {} | []',
		'disabled-input-changed/false': 'destroyed | {} | []',
		'layout-changed': 'destroyed | {} | []',
		'track-measured': 'destroyed | {} | []',
		'track-measured/fitting': 'destroyed | {} | []',
		'paginator-clicked/after': 'destroyed | {} | []',
		'paginator-clicked/before': 'destroyed | {} | []',
		'paginator-pressed': 'destroyed | {} | []',
		'paginator-pressed/secondary': 'destroyed | {} | []',
		'hold-elapsed': 'destroyed | {} | []',
		'hold-elapsed/stale': 'destroyed | {} | []',
		'hold-released': 'destroyed | {} | []',
		'label-focused': 'destroyed | {} | []',
		'label-activated': 'destroyed | {} | []',
		'label-measured/before': 'destroyed | {} | []',
		'label-measured/after': 'destroyed | {} | []',
		'label-measured/visible': 'destroyed | {} | []',
		'label-key-activated': 'destroyed | {} | []',
		'label-key-activated/selected': 'destroyed | {} | []',
		'label-key-activated/disabled': 'destroyed | {} | []',
		'program-scroll': 'destroyed | {} | []',
		destroyed: 'destroyed | {} | []',
	},
};

const STATE_KINDS: Record<BrnTabsPagingState['kind'], true> = { resting: true, holding: true, destroyed: true };

const EVENT_TYPES: Record<BrnTabsPagingEvent<string>['type'], true> = {
	'disabled-input-changed': true,
	'layout-changed': true,
	'track-measured': true,
	'paginator-clicked': true,
	'paginator-pressed': true,
	'hold-elapsed': true,
	'hold-released': true,
	'label-focused': true,
	'label-activated': true,
	'label-measured': true,
	'label-key-activated': true,
	'program-scroll': true,
	destroyed: true,
};

const rowNames = Object.keys(rows) as Row[];
const columnNames = Object.keys(columns) as ColumnName[];

describe('the tabs paging transition table', () => {
	describe.each(rowNames)('%s', (row) => {
		test.each(columnNames)('%s', (column) => {
			const before = rows[row];
			expect(outcomeOf(before, nextBrnTabsPagingState<string>(before, columns[column], TIMING))).toBe(
				table[row][column],
			);
		});
	});

	it('has a row for every state kind', () => {
		expect(new Set(rowNames.map(rowKind))).toEqual(new Set(Object.keys(STATE_KINDS)));
	});

	it('has a column for every event type', () => {
		expect(new Set(columnNames.map(columnType))).toEqual(new Set(Object.keys(EVENT_TYPES)));
	});

	it('has an outcome for every pair', () => {
		for (const row of rowNames) expect(Object.keys(table[row]).sort()).toEqual([...columnNames].sort());
	});
});

describe('scrolling while a paginator is held', () => {
	it('waits, then steps a third of the view at each interval until it reaches the end', () => {
		const pressed = nextBrnTabsPagingState<string>(
			rows['resting/start'],
			{
				type: 'paginator-pressed',
				toward: 'after',
				primary: true,
			},
			TIMING,
		);
		expect(pressed.commands).toEqual([{ type: 'await-hold', hold: 1, delay: TIMING.holdDelay }]);
		const elapsed = { type: 'hold-elapsed', hold: 1, metrics: METRICS } as const;
		const distances: number[] = [];
		const walk = (state: BrnTabsPagingState, left: number): BrnTabsPagingState => {
			if (left === 0 || state.kind !== 'holding') return state;
			const next = nextBrnTabsPagingState<string>(state, elapsed, TIMING).state;
			distances.push(next.distance);
			return walk(next, left - 1);
		};
		const end = walk(pressed.state, 20);
		expect(distances).toEqual([100, 200, 300, 400, 500, 600, 700]);
		expect(end.kind).toBe('resting');
		expect(brnTabsPagingAtEnd(end)).toBe(true);
		expect(brnTabsPagingAtStart(end)).toBe(false);
	});

	it('moves the track left in ltr and right in rtl', () => {
		expect(brnTabsPagingOffset(rows.resting)).toBe(-100);
		expect(brnTabsPagingOffset({ ...rows.resting, direction: 'rtl' })).toBe(100);
	});
});
