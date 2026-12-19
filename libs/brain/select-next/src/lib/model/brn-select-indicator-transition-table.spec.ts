import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import type { BrnSelectIndicatorEvent, BrnSelectIndicatorState } from './brn-select-indicator-model';
import {
	brnSelectIndicatorEnding,
	brnSelectIndicatorStarting,
	brnSelectIndicatorWaitEnded,
	nextBrnSelectIndicatorState,
} from './brn-select-indicator-steps';

const CHANGE = 3;
const STALE = 1;

const starts = {
	detached: { kind: 'detached' },
	attached: { kind: 'attached', keepMounted: false, change: CHANGE },
	'attached/kept': { kind: 'attached', keepMounted: true, change: CHANGE },
	hidden: { kind: 'hidden', keepMounted: false, change: CHANGE },
	'hidden/kept': { kind: 'hidden', keepMounted: true, change: CHANGE },
	starting: { kind: 'starting', keepMounted: false, change: CHANGE },
	'starting/kept': { kind: 'starting', keepMounted: true, change: CHANGE },
	shown: { kind: 'shown', keepMounted: false, change: CHANGE },
	'shown/kept': { kind: 'shown', keepMounted: true, change: CHANGE },
	ending: { kind: 'ending', keepMounted: false, change: CHANGE },
	'ending/kept': { kind: 'ending', keepMounted: true, change: CHANGE },
	destroyed: { kind: 'destroyed' },
} satisfies Record<string, BrnSelectIndicatorState>;

const columns = {
	attached: { type: 'attached', keepMounted: false },
	'attached/kept': { type: 'attached', keepMounted: true },
	'keep-mounted-input-changed': { type: 'keep-mounted-input-changed', keepMounted: true },
	'keep-mounted-input-changed/off': { type: 'keep-mounted-input-changed', keepMounted: false },
	'display-changed': { type: 'display-changed', shown: true },
	'display-changed/hidden': { type: 'display-changed', shown: false },
	'frame-passed': { type: 'frame-passed', change: CHANGE },
	'frame-unavailable': { type: 'frame-unavailable', change: CHANGE },
	'frame-passed/stale': { type: 'frame-passed', change: STALE },
	'frame-unavailable/stale': { type: 'frame-unavailable', change: STALE },
	'animations-finished': { type: 'animations-finished', change: CHANGE },
	'animations-interrupted': { type: 'animations-interrupted', change: CHANGE },
	'animations-finished/stale': { type: 'animations-finished', change: STALE },
	'animations-interrupted/stale': { type: 'animations-interrupted', change: STALE },
	destroyed: { type: 'destroyed' },
} satisfies Record<string, BrnSelectIndicatorEvent>;

type Row = keyof typeof starts;
type ColumnName = keyof typeof columns;

const SAME = 'same | []';

const table: Record<Row, Record<ColumnName, string>> = {
	detached: {
		attached: 'attached#0 | []',
		'attached/kept': 'attached/kept#0 | [{"type":"mount"}]',
		'keep-mounted-input-changed': SAME,
		'keep-mounted-input-changed/off': SAME,
		'display-changed': SAME,
		'display-changed/hidden': SAME,
		'frame-passed': SAME,
		'frame-unavailable': SAME,
		'frame-passed/stale': SAME,
		'frame-unavailable/stale': SAME,
		'animations-finished': SAME,
		'animations-interrupted': SAME,
		'animations-finished/stale': SAME,
		'animations-interrupted/stale': SAME,
		destroyed: 'destroyed | []',
	},
	attached: {
		attached: SAME,
		'attached/kept': SAME,
		'keep-mounted-input-changed': 'attached/kept#3 | [{"type":"mount"}]',
		'keep-mounted-input-changed/off': SAME,
		'display-changed': 'shown#3 | [{"type":"mount"}]',
		'display-changed/hidden': 'hidden#3 | []',
		'frame-passed': SAME,
		'frame-unavailable': SAME,
		'frame-passed/stale': SAME,
		'frame-unavailable/stale': SAME,
		'animations-finished': SAME,
		'animations-interrupted': SAME,
		'animations-finished/stale': SAME,
		'animations-interrupted/stale': SAME,
		destroyed: 'destroyed | []',
	},
	'attached/kept': {
		attached: SAME,
		'attached/kept': SAME,
		'keep-mounted-input-changed': SAME,
		'keep-mounted-input-changed/off': 'attached#3 | [{"type":"unmount"}]',
		'display-changed': 'shown/kept#3 | []',
		'display-changed/hidden': 'hidden/kept#3 | []',
		'frame-passed': SAME,
		'frame-unavailable': SAME,
		'frame-passed/stale': SAME,
		'frame-unavailable/stale': SAME,
		'animations-finished': SAME,
		'animations-interrupted': SAME,
		'animations-finished/stale': SAME,
		'animations-interrupted/stale': SAME,
		destroyed: 'destroyed | []',
	},
	hidden: {
		attached: SAME,
		'attached/kept': SAME,
		'keep-mounted-input-changed': 'hidden/kept#3 | [{"type":"mount"}]',
		'keep-mounted-input-changed/off': SAME,
		'display-changed': 'starting#4 | [{"type":"mount"},{"type":"await-frame","change":4}]',
		'display-changed/hidden': SAME,
		'frame-passed': SAME,
		'frame-unavailable': SAME,
		'frame-passed/stale': SAME,
		'frame-unavailable/stale': SAME,
		'animations-finished': SAME,
		'animations-interrupted': SAME,
		'animations-finished/stale': SAME,
		'animations-interrupted/stale': SAME,
		destroyed: 'destroyed | []',
	},
	'hidden/kept': {
		attached: SAME,
		'attached/kept': SAME,
		'keep-mounted-input-changed': SAME,
		'keep-mounted-input-changed/off': 'hidden#3 | [{"type":"unmount"}]',
		'display-changed': 'starting/kept#4 | [{"type":"await-frame","change":4}]',
		'display-changed/hidden': SAME,
		'frame-passed': SAME,
		'frame-unavailable': SAME,
		'frame-passed/stale': SAME,
		'frame-unavailable/stale': SAME,
		'animations-finished': SAME,
		'animations-interrupted': SAME,
		'animations-finished/stale': SAME,
		'animations-interrupted/stale': SAME,
		destroyed: 'destroyed | []',
	},
	starting: {
		attached: SAME,
		'attached/kept': SAME,
		'keep-mounted-input-changed': 'starting/kept#3 | []',
		'keep-mounted-input-changed/off': SAME,
		'display-changed': SAME,
		'display-changed/hidden': 'ending#4 | [{"type":"await-animations","change":4}]',
		'frame-passed': 'shown#3 | []',
		'frame-unavailable': 'shown#3 | []',
		'frame-passed/stale': SAME,
		'frame-unavailable/stale': SAME,
		'animations-finished': SAME,
		'animations-interrupted': SAME,
		'animations-finished/stale': SAME,
		'animations-interrupted/stale': SAME,
		destroyed: 'destroyed | []',
	},
	'starting/kept': {
		attached: SAME,
		'attached/kept': SAME,
		'keep-mounted-input-changed': SAME,
		'keep-mounted-input-changed/off': 'starting#3 | []',
		'display-changed': SAME,
		'display-changed/hidden': 'ending/kept#4 | [{"type":"await-animations","change":4}]',
		'frame-passed': 'shown/kept#3 | []',
		'frame-unavailable': 'shown/kept#3 | []',
		'frame-passed/stale': SAME,
		'frame-unavailable/stale': SAME,
		'animations-finished': SAME,
		'animations-interrupted': SAME,
		'animations-finished/stale': SAME,
		'animations-interrupted/stale': SAME,
		destroyed: 'destroyed | []',
	},
	shown: {
		attached: SAME,
		'attached/kept': SAME,
		'keep-mounted-input-changed': 'shown/kept#3 | []',
		'keep-mounted-input-changed/off': SAME,
		'display-changed': SAME,
		'display-changed/hidden': 'ending#4 | [{"type":"await-animations","change":4}]',
		'frame-passed': SAME,
		'frame-unavailable': SAME,
		'frame-passed/stale': SAME,
		'frame-unavailable/stale': SAME,
		'animations-finished': SAME,
		'animations-interrupted': SAME,
		'animations-finished/stale': SAME,
		'animations-interrupted/stale': SAME,
		destroyed: 'destroyed | []',
	},
	'shown/kept': {
		attached: SAME,
		'attached/kept': SAME,
		'keep-mounted-input-changed': SAME,
		'keep-mounted-input-changed/off': 'shown#3 | []',
		'display-changed': SAME,
		'display-changed/hidden': 'ending/kept#4 | [{"type":"await-animations","change":4}]',
		'frame-passed': SAME,
		'frame-unavailable': SAME,
		'frame-passed/stale': SAME,
		'frame-unavailable/stale': SAME,
		'animations-finished': SAME,
		'animations-interrupted': SAME,
		'animations-finished/stale': SAME,
		'animations-interrupted/stale': SAME,
		destroyed: 'destroyed | []',
	},
	ending: {
		attached: SAME,
		'attached/kept': SAME,
		'keep-mounted-input-changed': 'ending/kept#3 | []',
		'keep-mounted-input-changed/off': SAME,
		'display-changed': 'starting#4 | [{"type":"await-frame","change":4}]',
		'display-changed/hidden': SAME,
		'frame-passed': SAME,
		'frame-unavailable': SAME,
		'frame-passed/stale': SAME,
		'frame-unavailable/stale': SAME,
		'animations-finished': 'hidden#3 | [{"type":"unmount"}]',
		'animations-interrupted': 'hidden#3 | [{"type":"unmount"}]',
		'animations-finished/stale': SAME,
		'animations-interrupted/stale': SAME,
		destroyed: 'destroyed | []',
	},
	'ending/kept': {
		attached: SAME,
		'attached/kept': SAME,
		'keep-mounted-input-changed': SAME,
		'keep-mounted-input-changed/off': 'ending#3 | []',
		'display-changed': 'starting/kept#4 | [{"type":"await-frame","change":4}]',
		'display-changed/hidden': SAME,
		'frame-passed': SAME,
		'frame-unavailable': SAME,
		'frame-passed/stale': SAME,
		'frame-unavailable/stale': SAME,
		'animations-finished': 'hidden/kept#3 | []',
		'animations-interrupted': 'hidden/kept#3 | []',
		'animations-finished/stale': SAME,
		'animations-interrupted/stale': SAME,
		destroyed: 'destroyed | []',
	},
	destroyed: {
		attached: SAME,
		'attached/kept': SAME,
		'keep-mounted-input-changed': SAME,
		'keep-mounted-input-changed/off': SAME,
		'display-changed': SAME,
		'display-changed/hidden': SAME,
		'frame-passed': SAME,
		'frame-unavailable': SAME,
		'frame-passed/stale': SAME,
		'frame-unavailable/stale': SAME,
		'animations-finished': SAME,
		'animations-interrupted': SAME,
		'animations-finished/stale': SAME,
		'animations-interrupted/stale': SAME,
		destroyed: SAME,
	},
};

function rowOf(state: BrnSelectIndicatorState): string {
	switch (state.kind) {
		case 'detached':
		case 'destroyed': {
			return state.kind;
		}
		case 'attached':
		case 'hidden':
		case 'starting':
		case 'shown':
		case 'ending': {
			return state.keepMounted ? `${state.kind}/kept` : state.kind;
		}
	}
}

function labelOf(state: BrnSelectIndicatorState): string {
	switch (state.kind) {
		case 'detached':
		case 'destroyed': {
			return state.kind;
		}
		case 'attached':
		case 'hidden':
		case 'starting':
		case 'shown':
		case 'ending': {
			return `${rowOf(state)}#${state.change}`;
		}
	}
}

function outcomeOf(row: Row, column: ColumnName): string {
	const before: BrnSelectIndicatorState = starts[row];
	const step = nextBrnSelectIndicatorState(before, columns[column]);
	return [step.state === before ? 'same' : labelOf(step.state), JSON.stringify(step.commands)].join(' | ');
}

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

describe('select item indicator transition table', () => {
	for (const row of Object.keys(table) as Row[]) {
		describe(row, () => {
			for (const column of Object.keys(table[row]) as ColumnName[]) {
				test(column, () => {
					expect(outcomeOf(row, column)).toBe(table[row][column]);
				});
			}
		});
	}

	it('marks the starting and the ending phase only', () => {
		expect(
			Object.entries(starts)
				.filter(([, state]) => brnSelectIndicatorStarting(state))
				.map(([row]) => row),
		).toEqual(['starting', 'starting/kept']);
		expect(
			Object.entries(starts)
				.filter(([, state]) => brnSelectIndicatorEnding(state))
				.map(([row]) => row),
		).toEqual(['ending', 'ending/kept']);
	});

	test('settles at once when no frame can be awaited: a refused frame shows the indicator', () => {
		const refused = brnSelectIndicatorWaitEnded({ command: 'after-frame', token: CHANGE, outcome: 'refused' });
		expect(refused).toEqual(columns['frame-unavailable']);
		expect(nextBrnSelectIndicatorState(starts.starting, refused).state).toEqual(starts.shown);
		expect(
			(['completed', 'interrupted'] as const).map((outcome) =>
				brnSelectIndicatorWaitEnded({ command: 'after-animations', token: CHANGE, outcome }),
			),
		).toEqual([columns['animations-finished'], columns['animations-interrupted']]);
		const interrupted = columns['animations-interrupted'];
		expect(nextBrnSelectIndicatorState(starts.ending, interrupted).state).toEqual(starts.hidden);
	});

	describe('coverage', () => {
		let stateKinds: string[] = [];
		let eventTypes: string[] = [];

		it('reads the declared kinds and event types', async () => {
			const source = await commands.readFile('select-next/src/lib/model/brn-select-indicator-model.ts');
			stateKinds = declared(source, 'BrnSelectIndicatorState', 'kind');
			eventTypes = declared(source, 'BrnSelectIndicatorEvent', 'type');
			expect(eventTypes.length).toBeGreaterThan(0);
		});

		it('has a row for every state kind', () => {
			expect([...new Set(Object.keys(table).map(typeOf))].sort()).toEqual(stateKinds);
			expect(Object.entries(starts).map(([row, state]) => [row, rowOf(state)])).toEqual(
				Object.keys(starts).map((row) => [row, row]),
			);
		});

		it('has a column for every event type, and every row has every column', () => {
			expect([...new Set(Object.keys(columns).map(typeOf))].sort()).toEqual(eventTypes);
			expect(Object.entries(columns).map(([column, sent]) => [column, sent.type])).toEqual(
				Object.keys(columns).map((column) => [column, typeOf(column)]),
			);
			for (const row of Object.keys(table) as Row[]) expect(Object.keys(table[row])).toEqual(Object.keys(columns));
		});
	});
});
