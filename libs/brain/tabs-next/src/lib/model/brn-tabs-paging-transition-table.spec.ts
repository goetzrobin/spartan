import { describe, expect, it, test } from 'vitest';
import type { BrnTabsPagingEvent, BrnTabsPagingState } from './brn-tabs-paging-model';
import {
	brnTabsPagingAtEnd,
	brnTabsPagingAtStart,
	brnTabsPagingHoldEnded,
	brnTabsPagingOffset,
	brnTabsScrollTargetOf,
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
		'disabled-input-changed/true': 'resting | {"mode":"disabled"} | [{"type":"measure-track"}]',
		'disabled-input-changed/false': 'resting | {} | [{"type":"measure-track"}]',
		'layout-changed': 'resting | {} | [{"type":"measure-track"}]',
		'track-rendered': 'resting | {} | [{"type":"measure-track"}]',
		'program-measure': 'resting | {} | [{"type":"measure-track"}]',
		'track-measured': 'resting | {} | []',
		'track-measured/fitting': 'resting | {"distance":0,"max":0,"mode":"fitting","direction":"rtl"} | []',
		'track-measured/unmeasured': 'resting | {} | []',
		'paginator-clicked/after': 'resting | {"distance":200} | []',
		'paginator-clicked/before': 'resting | {"distance":0} | []',
		'paginator-clicked/unmeasured': 'resting | {} | []',
		'paginator-pressed':
			'holding | {"holds":1,"toward":"before"} | [{"type":"await-hold","hold":1,"delay":650},{"type":"watch-pointer-end","hold":1}]',
		'paginator-pressed/secondary': 'resting | {} | []',
		'paginator-released': 'resting | {} | []',
		'pointer-ended': 'resting | {} | []',
		'pointer-ended/stale': 'resting | {} | []',
		'pointer-left': 'resting | {} | []',
		'hold-elapsed': 'resting | {} | []',
		'hold-elapsed/stale': 'resting | {} | []',
		'hold-elapsed/unmeasured': 'resting | {} | []',
		'label-focused':
			'resting | {} | [{"type":"emit-index-focused","index":2},{"type":"reset-native-scroll"},{"type":"measure-label","label":"label"}]',
		'active-label-changed': 'resting | {} | [{"type":"reset-native-scroll"},{"type":"measure-label","label":"label"}]',
		'label-measured/before': 'resting | {"distance":40} | []',
		'label-measured/after': 'resting | {"distance":260} | []',
		'label-measured/visible': 'resting | {} | []',
		'label-measured/fitting': 'resting | {"distance":0,"max":40,"mode":"fitting"} | []',
		'label-measured/unmeasured': 'resting | {} | []',
		'label-measured/detached': 'resting | {} | []',
		'label-key-activated': 'resting | {} | [{"type":"emit-select-focused","index":1}]',
		'program-page': 'resting | {"distance":200} | []',
		'program-page/unmeasured': 'resting | {} | []',
		'program-hold-stop': 'resting | {} | []',
		'program-scroll': 'resting | {"distance":700} | []',
		'program-scroll/fitting': 'resting | {"distance":0,"max":40,"mode":"fitting"} | []',
		'program-scroll/start': 'resting | {"distance":0} | []',
		'program-scroll/end': 'resting | {"distance":700} | []',
		'program-scroll/nowhere': 'resting | {} | []',
		'program-scroll/unmeasured': 'resting | {} | []',
		'program-reveal': 'resting | {} | [{"type":"reset-native-scroll"},{"type":"measure-label","label":"label"}]',
		destroyed: 'destroyed | {} | []',
	},
	'resting/start': {
		'disabled-input-changed/true': 'resting | {"mode":"disabled"} | [{"type":"measure-track"}]',
		'disabled-input-changed/false': 'resting | {} | [{"type":"measure-track"}]',
		'layout-changed': 'resting | {} | [{"type":"measure-track"}]',
		'track-rendered': 'resting | {} | [{"type":"measure-track"}]',
		'program-measure': 'resting | {} | [{"type":"measure-track"}]',
		'track-measured': 'resting | {} | []',
		'track-measured/fitting': 'resting | {"max":0,"mode":"fitting","direction":"rtl"} | []',
		'track-measured/unmeasured': 'resting | {} | []',
		'paginator-clicked/after': 'resting | {"distance":100} | []',
		'paginator-clicked/before': 'resting | {} | []',
		'paginator-clicked/unmeasured': 'resting | {} | []',
		'paginator-pressed':
			'holding | {"holds":1,"toward":"before"} | [{"type":"await-hold","hold":1,"delay":650},{"type":"watch-pointer-end","hold":1}]',
		'paginator-pressed/secondary': 'resting | {} | []',
		'paginator-released': 'resting | {} | []',
		'pointer-ended': 'resting | {} | []',
		'pointer-ended/stale': 'resting | {} | []',
		'pointer-left': 'resting | {} | []',
		'hold-elapsed': 'resting | {} | []',
		'hold-elapsed/stale': 'resting | {} | []',
		'hold-elapsed/unmeasured': 'resting | {} | []',
		'label-focused':
			'resting | {} | [{"type":"emit-index-focused","index":2},{"type":"reset-native-scroll"},{"type":"measure-label","label":"label"}]',
		'active-label-changed': 'resting | {} | [{"type":"reset-native-scroll"},{"type":"measure-label","label":"label"}]',
		'label-measured/before': 'resting | {} | []',
		'label-measured/after': 'resting | {"distance":260} | []',
		'label-measured/visible': 'resting | {} | []',
		'label-measured/fitting': 'resting | {"max":40,"mode":"fitting"} | []',
		'label-measured/unmeasured': 'resting | {} | []',
		'label-measured/detached': 'resting | {} | []',
		'label-key-activated': 'resting | {} | [{"type":"emit-select-focused","index":1}]',
		'program-page': 'resting | {"distance":100} | []',
		'program-page/unmeasured': 'resting | {} | []',
		'program-hold-stop': 'resting | {} | []',
		'program-scroll': 'resting | {"distance":700} | []',
		'program-scroll/fitting': 'resting | {"max":40,"mode":"fitting"} | []',
		'program-scroll/start': 'resting | {} | []',
		'program-scroll/end': 'resting | {"distance":700} | []',
		'program-scroll/nowhere': 'resting | {} | []',
		'program-scroll/unmeasured': 'resting | {} | []',
		'program-reveal': 'resting | {} | [{"type":"reset-native-scroll"},{"type":"measure-label","label":"label"}]',
		destroyed: 'destroyed | {} | []',
	},
	'resting/disabled': {
		'disabled-input-changed/true': 'resting | {} | [{"type":"measure-track"}]',
		'disabled-input-changed/false': 'resting | {"distance":0,"mode":"fitting"} | [{"type":"measure-track"}]',
		'layout-changed': 'resting | {} | [{"type":"measure-track"}]',
		'track-rendered': 'resting | {} | [{"type":"measure-track"}]',
		'program-measure': 'resting | {} | [{"type":"measure-track"}]',
		'track-measured': 'resting | {} | []',
		'track-measured/fitting': 'resting | {"direction":"rtl"} | []',
		'track-measured/unmeasured': 'resting | {} | []',
		'paginator-clicked/after': 'resting | {} | []',
		'paginator-clicked/before': 'resting | {} | []',
		'paginator-clicked/unmeasured': 'resting | {} | []',
		'paginator-pressed': 'resting | {} | []',
		'paginator-pressed/secondary': 'resting | {} | []',
		'paginator-released': 'resting | {} | []',
		'pointer-ended': 'resting | {} | []',
		'pointer-ended/stale': 'resting | {} | []',
		'pointer-left': 'resting | {} | []',
		'hold-elapsed': 'resting | {} | []',
		'hold-elapsed/stale': 'resting | {} | []',
		'hold-elapsed/unmeasured': 'resting | {} | []',
		'label-focused':
			'resting | {} | [{"type":"emit-index-focused","index":2},{"type":"reset-native-scroll"},{"type":"measure-label","label":"label"}]',
		'active-label-changed': 'resting | {} | [{"type":"reset-native-scroll"},{"type":"measure-label","label":"label"}]',
		'label-measured/before': 'resting | {} | []',
		'label-measured/after': 'resting | {} | []',
		'label-measured/visible': 'resting | {} | []',
		'label-measured/fitting': 'resting | {} | []',
		'label-measured/unmeasured': 'resting | {} | []',
		'label-measured/detached': 'resting | {} | []',
		'label-key-activated': 'resting | {} | [{"type":"emit-select-focused","index":1}]',
		'program-page': 'resting | {} | []',
		'program-page/unmeasured': 'resting | {} | []',
		'program-hold-stop': 'resting | {} | []',
		'program-scroll': 'resting | {} | []',
		'program-scroll/fitting': 'resting | {} | []',
		'program-scroll/start': 'resting | {} | []',
		'program-scroll/end': 'resting | {} | []',
		'program-scroll/nowhere': 'resting | {} | []',
		'program-scroll/unmeasured': 'resting | {} | []',
		'program-reveal': 'resting | {} | [{"type":"reset-native-scroll"},{"type":"measure-label","label":"label"}]',
		destroyed: 'destroyed | {} | []',
	},
	'resting/fitting': {
		'disabled-input-changed/true': 'resting | {"mode":"disabled"} | [{"type":"measure-track"}]',
		'disabled-input-changed/false': 'resting | {} | [{"type":"measure-track"}]',
		'layout-changed': 'resting | {} | [{"type":"measure-track"}]',
		'track-rendered': 'resting | {} | [{"type":"measure-track"}]',
		'program-measure': 'resting | {} | [{"type":"measure-track"}]',
		'track-measured': 'resting | {"mode":"paginated"} | []',
		'track-measured/fitting': 'resting | {"max":0,"direction":"rtl"} | []',
		'track-measured/unmeasured': 'resting | {} | []',
		'paginator-clicked/after': 'resting | {} | []',
		'paginator-clicked/before': 'resting | {} | []',
		'paginator-clicked/unmeasured': 'resting | {} | []',
		'paginator-pressed': 'resting | {} | []',
		'paginator-pressed/secondary': 'resting | {} | []',
		'paginator-released': 'resting | {} | []',
		'pointer-ended': 'resting | {} | []',
		'pointer-ended/stale': 'resting | {} | []',
		'pointer-left': 'resting | {} | []',
		'hold-elapsed': 'resting | {} | []',
		'hold-elapsed/stale': 'resting | {} | []',
		'hold-elapsed/unmeasured': 'resting | {} | []',
		'label-focused':
			'resting | {} | [{"type":"emit-index-focused","index":2},{"type":"reset-native-scroll"},{"type":"measure-label","label":"label"}]',
		'active-label-changed': 'resting | {} | [{"type":"reset-native-scroll"},{"type":"measure-label","label":"label"}]',
		'label-measured/before': 'resting | {"mode":"paginated"} | []',
		'label-measured/after': 'resting | {"distance":260,"mode":"paginated"} | []',
		'label-measured/visible': 'resting | {"mode":"paginated"} | []',
		'label-measured/fitting': 'resting | {"max":40} | []',
		'label-measured/unmeasured': 'resting | {} | []',
		'label-measured/detached': 'resting | {} | []',
		'label-key-activated': 'resting | {} | [{"type":"emit-select-focused","index":1}]',
		'program-page': 'resting | {"distance":100,"mode":"paginated"} | []',
		'program-page/unmeasured': 'resting | {} | []',
		'program-hold-stop': 'resting | {} | []',
		'program-scroll': 'resting | {"distance":700,"mode":"paginated"} | []',
		'program-scroll/fitting': 'resting | {"max":40} | []',
		'program-scroll/start': 'resting | {"mode":"paginated"} | []',
		'program-scroll/end': 'resting | {"distance":700,"mode":"paginated"} | []',
		'program-scroll/nowhere': 'resting | {} | []',
		'program-scroll/unmeasured': 'resting | {} | []',
		'program-reveal': 'resting | {} | [{"type":"reset-native-scroll"},{"type":"measure-label","label":"label"}]',
		destroyed: 'destroyed | {} | []',
	},
	holding: {
		'disabled-input-changed/true':
			'resting | {"mode":"disabled"} | [{"type":"cancel-hold","hold":1},{"type":"measure-track"}]',
		'disabled-input-changed/false': 'holding | {} | [{"type":"measure-track"}]',
		'layout-changed': 'holding | {} | [{"type":"measure-track"}]',
		'track-rendered': 'holding | {} | [{"type":"measure-track"}]',
		'program-measure': 'holding | {} | [{"type":"measure-track"}]',
		'track-measured': 'holding | {} | []',
		'track-measured/fitting':
			'resting | {"distance":0,"max":0,"mode":"fitting","direction":"rtl"} | [{"type":"cancel-hold","hold":1}]',
		'track-measured/unmeasured': 'holding | {} | []',
		'paginator-clicked/after': 'resting | {"distance":200} | [{"type":"cancel-hold","hold":1}]',
		'paginator-clicked/before': 'resting | {"distance":0} | [{"type":"cancel-hold","hold":1}]',
		'paginator-clicked/unmeasured': 'resting | {} | [{"type":"cancel-hold","hold":1}]',
		'paginator-pressed':
			'holding | {"holds":2,"toward":"before"} | [{"type":"cancel-hold","hold":1},{"type":"await-hold","hold":2,"delay":650},{"type":"watch-pointer-end","hold":2}]',
		'paginator-pressed/secondary': 'holding | {} | []',
		'paginator-released': 'resting | {} | [{"type":"cancel-hold","hold":1}]',
		'pointer-ended': 'resting | {} | [{"type":"cancel-hold","hold":1}]',
		'pointer-ended/stale': 'holding | {} | []',
		'pointer-left': 'resting | {} | [{"type":"cancel-hold","hold":1}]',
		'hold-elapsed': 'holding | {"distance":200} | [{"type":"await-hold","hold":1,"delay":100}]',
		'hold-elapsed/stale': 'holding | {} | []',
		'hold-elapsed/unmeasured': 'resting | {} | [{"type":"cancel-hold","hold":1}]',
		'label-focused':
			'holding | {} | [{"type":"emit-index-focused","index":2},{"type":"reset-native-scroll"},{"type":"measure-label","label":"label"}]',
		'active-label-changed': 'holding | {} | [{"type":"reset-native-scroll"},{"type":"measure-label","label":"label"}]',
		'label-measured/before': 'holding | {"distance":40} | []',
		'label-measured/after': 'holding | {"distance":260} | []',
		'label-measured/visible': 'holding | {} | []',
		'label-measured/fitting': 'resting | {"distance":0,"max":40,"mode":"fitting"} | [{"type":"cancel-hold","hold":1}]',
		'label-measured/unmeasured': 'holding | {} | []',
		'label-measured/detached': 'holding | {} | []',
		'label-key-activated': 'holding | {} | [{"type":"emit-select-focused","index":1}]',
		'program-page': 'resting | {"distance":200} | [{"type":"cancel-hold","hold":1}]',
		'program-page/unmeasured': 'resting | {} | [{"type":"cancel-hold","hold":1}]',
		'program-hold-stop': 'resting | {} | [{"type":"cancel-hold","hold":1}]',
		'program-scroll': 'holding | {"distance":700} | []',
		'program-scroll/fitting': 'resting | {"distance":0,"max":40,"mode":"fitting"} | [{"type":"cancel-hold","hold":1}]',
		'program-scroll/start': 'holding | {"distance":0} | []',
		'program-scroll/end': 'holding | {"distance":700} | []',
		'program-scroll/nowhere': 'holding | {} | []',
		'program-scroll/unmeasured': 'holding | {} | []',
		'program-reveal': 'holding | {} | [{"type":"reset-native-scroll"},{"type":"measure-label","label":"label"}]',
		destroyed: 'destroyed | {} | [{"type":"cancel-hold","hold":1}]',
	},
	'holding/near-end': {
		'disabled-input-changed/true':
			'resting | {"mode":"disabled"} | [{"type":"cancel-hold","hold":1},{"type":"measure-track"}]',
		'disabled-input-changed/false': 'holding | {} | [{"type":"measure-track"}]',
		'layout-changed': 'holding | {} | [{"type":"measure-track"}]',
		'track-rendered': 'holding | {} | [{"type":"measure-track"}]',
		'program-measure': 'holding | {} | [{"type":"measure-track"}]',
		'track-measured': 'holding | {} | []',
		'track-measured/fitting':
			'resting | {"distance":0,"max":0,"mode":"fitting","direction":"rtl"} | [{"type":"cancel-hold","hold":1}]',
		'track-measured/unmeasured': 'holding | {} | []',
		'paginator-clicked/after': 'resting | {"distance":700} | [{"type":"cancel-hold","hold":1}]',
		'paginator-clicked/before': 'resting | {"distance":550} | [{"type":"cancel-hold","hold":1}]',
		'paginator-clicked/unmeasured': 'resting | {} | [{"type":"cancel-hold","hold":1}]',
		'paginator-pressed':
			'holding | {"holds":2,"toward":"before"} | [{"type":"cancel-hold","hold":1},{"type":"await-hold","hold":2,"delay":650},{"type":"watch-pointer-end","hold":2}]',
		'paginator-pressed/secondary': 'holding | {} | []',
		'paginator-released': 'resting | {} | [{"type":"cancel-hold","hold":1}]',
		'pointer-ended': 'resting | {} | [{"type":"cancel-hold","hold":1}]',
		'pointer-ended/stale': 'holding | {} | []',
		'pointer-left': 'resting | {} | [{"type":"cancel-hold","hold":1}]',
		'hold-elapsed': 'resting | {"distance":700} | []',
		'hold-elapsed/stale': 'holding | {} | []',
		'hold-elapsed/unmeasured': 'resting | {} | [{"type":"cancel-hold","hold":1}]',
		'label-focused':
			'holding | {} | [{"type":"emit-index-focused","index":2},{"type":"reset-native-scroll"},{"type":"measure-label","label":"label"}]',
		'active-label-changed': 'holding | {} | [{"type":"reset-native-scroll"},{"type":"measure-label","label":"label"}]',
		'label-measured/before': 'holding | {"distance":40} | []',
		'label-measured/after': 'holding | {"distance":500} | []',
		'label-measured/visible': 'holding | {"distance":150} | []',
		'label-measured/fitting': 'resting | {"distance":0,"max":40,"mode":"fitting"} | [{"type":"cancel-hold","hold":1}]',
		'label-measured/unmeasured': 'holding | {} | []',
		'label-measured/detached': 'holding | {} | []',
		'label-key-activated': 'holding | {} | [{"type":"emit-select-focused","index":1}]',
		'program-page': 'resting | {"distance":700} | [{"type":"cancel-hold","hold":1}]',
		'program-page/unmeasured': 'resting | {} | [{"type":"cancel-hold","hold":1}]',
		'program-hold-stop': 'resting | {} | [{"type":"cancel-hold","hold":1}]',
		'program-scroll': 'holding | {"distance":700} | []',
		'program-scroll/fitting': 'resting | {"distance":0,"max":40,"mode":"fitting"} | [{"type":"cancel-hold","hold":1}]',
		'program-scroll/start': 'holding | {"distance":0} | []',
		'program-scroll/end': 'holding | {"distance":700} | []',
		'program-scroll/nowhere': 'holding | {} | []',
		'program-scroll/unmeasured': 'holding | {} | []',
		'program-reveal': 'holding | {} | [{"type":"reset-native-scroll"},{"type":"measure-label","label":"label"}]',
		destroyed: 'destroyed | {} | [{"type":"cancel-hold","hold":1}]',
	},
	destroyed: {
		'disabled-input-changed/true': 'destroyed | {} | []',
		'disabled-input-changed/false': 'destroyed | {} | []',
		'layout-changed': 'destroyed | {} | []',
		'track-rendered': 'destroyed | {} | []',
		'program-measure': 'destroyed | {} | []',
		'track-measured': 'destroyed | {} | []',
		'track-measured/fitting': 'destroyed | {} | []',
		'track-measured/unmeasured': 'destroyed | {} | []',
		'paginator-clicked/after': 'destroyed | {} | []',
		'paginator-clicked/before': 'destroyed | {} | []',
		'paginator-clicked/unmeasured': 'destroyed | {} | []',
		'paginator-pressed': 'destroyed | {} | []',
		'paginator-pressed/secondary': 'destroyed | {} | []',
		'paginator-released': 'destroyed | {} | []',
		'pointer-ended': 'destroyed | {} | []',
		'pointer-ended/stale': 'destroyed | {} | []',
		'pointer-left': 'destroyed | {} | []',
		'hold-elapsed': 'destroyed | {} | []',
		'hold-elapsed/stale': 'destroyed | {} | []',
		'hold-elapsed/unmeasured': 'destroyed | {} | []',
		'label-focused': 'destroyed | {} | []',
		'active-label-changed': 'destroyed | {} | []',
		'label-measured/before': 'destroyed | {} | []',
		'label-measured/after': 'destroyed | {} | []',
		'label-measured/visible': 'destroyed | {} | []',
		'label-measured/fitting': 'destroyed | {} | []',
		'label-measured/unmeasured': 'destroyed | {} | []',
		'label-measured/detached': 'destroyed | {} | []',
		'label-key-activated': 'destroyed | {} | []',
		'program-page': 'destroyed | {} | []',
		'program-page/unmeasured': 'destroyed | {} | []',
		'program-hold-stop': 'destroyed | {} | []',
		'program-scroll': 'destroyed | {} | []',
		'program-scroll/fitting': 'destroyed | {} | []',
		'program-scroll/start': 'destroyed | {} | []',
		'program-scroll/end': 'destroyed | {} | []',
		'program-scroll/nowhere': 'destroyed | {} | []',
		'program-scroll/unmeasured': 'destroyed | {} | []',
		'program-reveal': 'destroyed | {} | []',
		destroyed: 'destroyed | {} | []',
	},
};

const STATE_KINDS: Record<BrnTabsPagingState['kind'], true> = { resting: true, holding: true, destroyed: true };

const EVENT_TYPES: Record<BrnTabsPagingEvent<string>['type'], true> = {
	'disabled-input-changed': true,
	'layout-changed': true,
	'track-rendered': true,
	'program-measure': true,
	'track-measured': true,
	'paginator-clicked': true,
	'paginator-pressed': true,
	'paginator-released': true,
	'pointer-ended': true,
	'pointer-left': true,
	'hold-elapsed': true,
	'label-focused': true,
	'active-label-changed': true,
	'label-measured': true,
	'label-key-activated': true,
	'program-page': true,
	'program-hold-stop': true,
	'program-scroll': true,
	'program-reveal': true,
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

	it('settles at once when the hold cannot be awaited: a refused hold is the hold-elapsed column', () => {
		const ended = columns['hold-elapsed'];
		expect(brnTabsPagingHoldEnded<string>(ended.hold, ended.metrics, 'refused')).toEqual(ended);
		for (const row of rowNames) {
			const refused = brnTabsPagingHoldEnded<string>(ended.hold, ended.metrics, 'refused');
			expect(outcomeOf(rows[row], nextBrnTabsPagingState<string>(rows[row], refused, TIMING))).toBe(
				table[row]['hold-elapsed'],
			);
		}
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
		expect(pressed.commands).toEqual([
			{ type: 'await-hold', hold: 1, delay: TIMING.holdDelay },
			{ type: 'watch-pointer-end', hold: 1 },
		]);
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

	it('stops when the pointer ends anywhere, and ignores the end of an earlier press', () => {
		const again = nextBrnTabsPagingState<string>(rows.holding, columns['paginator-pressed'], TIMING);
		expect(again.state.holds).toBe(2);
		expect(nextBrnTabsPagingState<string>(again.state, columns['pointer-ended'], TIMING).state).toBe(again.state);
		const ended = nextBrnTabsPagingState<string>(again.state, { type: 'pointer-ended', hold: 2 }, TIMING);
		expect(ended.state.kind).toBe('resting');
		expect(ended.commands).toEqual([{ type: 'cancel-hold', hold: 2 }]);
		const late = nextBrnTabsPagingState<string>(
			ended.state,
			{ type: 'hold-elapsed', hold: 2, metrics: METRICS },
			TIMING,
		);
		expect(late.state).toBe(ended.state);
	});

	it('never holds unless the tabs are paginated', () => {
		for (const row of ['resting/disabled', 'resting/fitting'] as const) {
			const pressed = nextBrnTabsPagingState<string>(rows[row], columns['paginator-pressed'], TIMING);
			expect(pressed.state).toBe(rows[row]);
			expect(pressed.commands).toEqual([]);
		}
		const fitted = nextBrnTabsPagingState<string>(rows.holding, columns['track-measured/fitting'], TIMING);
		expect(fitted.state.kind).toBe('resting');
		expect(fitted.commands).toEqual([{ type: 'cancel-hold', hold: 1 }]);
	});

	it('reads a position that is not a number of pixels as the start, the end or nowhere', () => {
		expect(brnTabsScrollTargetOf(120)).toEqual({ kind: 'position', position: 120 });
		expect(brnTabsScrollTargetOf(Number.POSITIVE_INFINITY)).toEqual({ kind: 'end' });
		expect(brnTabsScrollTargetOf(Number.NEGATIVE_INFINITY)).toEqual({ kind: 'start' });
		expect(brnTabsScrollTargetOf(Number.NaN)).toEqual({ kind: 'nowhere' });
	});

	it('moves the track left in ltr and right in rtl', () => {
		expect(brnTabsPagingOffset(rows.resting)).toBe(-100);
		expect(brnTabsPagingOffset({ ...rows.resting, direction: 'rtl' })).toBe(100);
		expect(brnTabsPagingOffset(rows['resting/disabled'])).toBeNull();
	});
});
