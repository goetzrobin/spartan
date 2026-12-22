import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import type { BrnIndicatorPresenceEvent, BrnIndicatorPresenceState } from './indicator-presence-model';
import {
	brnIndicatorPresenceEnding,
	brnIndicatorPresenceStarting,
	brnIndicatorPresenceWaitEnded,
	nextBrnIndicatorPresenceState,
} from './indicator-presence-steps';

const CHANGE = 3;
const STALE = 1;

const starts = {
	detached: { kind: 'detached' },
	hidden: { kind: 'hidden', keepMounted: false, change: CHANGE },
	'hidden/kept': { kind: 'hidden', keepMounted: true, change: CHANGE },
	starting: { kind: 'starting', keepMounted: false, change: CHANGE },
	'starting/kept': { kind: 'starting', keepMounted: true, change: CHANGE },
	shown: { kind: 'shown', keepMounted: false, change: CHANGE },
	'shown/kept': { kind: 'shown', keepMounted: true, change: CHANGE },
	ending: { kind: 'ending', keepMounted: false, change: CHANGE },
	'ending/kept': { kind: 'ending', keepMounted: true, change: CHANGE },
	destroyed: { kind: 'destroyed' },
} satisfies Record<string, BrnIndicatorPresenceState>;

const columns = {
	attached: { type: 'attached', shown: true, keepMounted: false },
	'attached/hidden': { type: 'attached', shown: false, keepMounted: false },
	'attached/hidden-kept': { type: 'attached', shown: false, keepMounted: true },
	'keep-mounted-input-changed': { type: 'keep-mounted-input-changed', keepMounted: true },
	'keep-mounted-input-changed/off': { type: 'keep-mounted-input-changed', keepMounted: false },
	'display-changed': { type: 'display-changed', shown: true },
	'display-changed/hidden': { type: 'display-changed', shown: false },
	'frame-passed': { type: 'frame-passed', change: CHANGE },
	'frame-passed/stale': { type: 'frame-passed', change: STALE },
	'frame-unavailable': { type: 'frame-unavailable', change: CHANGE },
	'frame-unavailable/stale': { type: 'frame-unavailable', change: STALE },
	'animations-finished': { type: 'animations-finished', change: CHANGE },
	'animations-finished/stale': { type: 'animations-finished', change: STALE },
	'animations-interrupted': { type: 'animations-interrupted', change: CHANGE },
	'animations-interrupted/stale': { type: 'animations-interrupted', change: STALE },
	destroyed: { type: 'destroyed' },
} satisfies Record<string, BrnIndicatorPresenceEvent>;

type Row = keyof typeof starts;
type ColumnName = keyof typeof columns;

const SAME = 'same | []';

const table: Record<Row, Record<ColumnName, string>> = {
	detached: {
		attached: 'shown#0 | [{"type":"mount"}]',
		'attached/hidden': 'hidden#0 | []',
		'attached/hidden-kept': 'hidden/kept#0 | [{"type":"mount"}]',
		'keep-mounted-input-changed': SAME,
		'keep-mounted-input-changed/off': SAME,
		'display-changed': SAME,
		'display-changed/hidden': SAME,
		'frame-passed': SAME,
		'frame-passed/stale': SAME,
		'frame-unavailable': SAME,
		'frame-unavailable/stale': SAME,
		'animations-finished': SAME,
		'animations-finished/stale': SAME,
		'animations-interrupted': SAME,
		'animations-interrupted/stale': SAME,
		destroyed: 'destroyed | []',
	},
	hidden: {
		attached: SAME,
		'attached/hidden': SAME,
		'attached/hidden-kept': SAME,
		'keep-mounted-input-changed': 'hidden/kept#3 | [{"type":"mount"}]',
		'keep-mounted-input-changed/off': SAME,
		'display-changed': 'starting#4 | [{"type":"mount"},{"type":"await-frame","change":4}]',
		'display-changed/hidden': SAME,
		'frame-passed': SAME,
		'frame-passed/stale': SAME,
		'frame-unavailable': SAME,
		'frame-unavailable/stale': SAME,
		'animations-finished': SAME,
		'animations-finished/stale': SAME,
		'animations-interrupted': SAME,
		'animations-interrupted/stale': SAME,
		destroyed: 'destroyed | []',
	},
	'hidden/kept': {
		attached: SAME,
		'attached/hidden': SAME,
		'attached/hidden-kept': SAME,
		'keep-mounted-input-changed': SAME,
		'keep-mounted-input-changed/off': 'hidden#3 | [{"type":"unmount"}]',
		'display-changed': 'starting/kept#4 | [{"type":"await-frame","change":4}]',
		'display-changed/hidden': SAME,
		'frame-passed': SAME,
		'frame-passed/stale': SAME,
		'frame-unavailable': SAME,
		'frame-unavailable/stale': SAME,
		'animations-finished': SAME,
		'animations-finished/stale': SAME,
		'animations-interrupted': SAME,
		'animations-interrupted/stale': SAME,
		destroyed: 'destroyed | []',
	},
	starting: {
		attached: SAME,
		'attached/hidden': SAME,
		'attached/hidden-kept': SAME,
		'keep-mounted-input-changed': 'starting/kept#3 | []',
		'keep-mounted-input-changed/off': SAME,
		'display-changed': SAME,
		'display-changed/hidden': 'ending#4 | [{"type":"await-animations","change":4}]',
		'frame-passed': 'shown#3 | []',
		'frame-passed/stale': SAME,
		'frame-unavailable': 'shown#3 | []',
		'frame-unavailable/stale': SAME,
		'animations-finished': SAME,
		'animations-finished/stale': SAME,
		'animations-interrupted': SAME,
		'animations-interrupted/stale': SAME,
		destroyed: 'destroyed | []',
	},
	'starting/kept': {
		attached: SAME,
		'attached/hidden': SAME,
		'attached/hidden-kept': SAME,
		'keep-mounted-input-changed': SAME,
		'keep-mounted-input-changed/off': 'starting#3 | []',
		'display-changed': SAME,
		'display-changed/hidden': 'ending/kept#4 | [{"type":"await-animations","change":4}]',
		'frame-passed': 'shown/kept#3 | []',
		'frame-passed/stale': SAME,
		'frame-unavailable': 'shown/kept#3 | []',
		'frame-unavailable/stale': SAME,
		'animations-finished': SAME,
		'animations-finished/stale': SAME,
		'animations-interrupted': SAME,
		'animations-interrupted/stale': SAME,
		destroyed: 'destroyed | []',
	},
	shown: {
		attached: SAME,
		'attached/hidden': SAME,
		'attached/hidden-kept': SAME,
		'keep-mounted-input-changed': 'shown/kept#3 | []',
		'keep-mounted-input-changed/off': SAME,
		'display-changed': SAME,
		'display-changed/hidden': 'ending#4 | [{"type":"await-animations","change":4}]',
		'frame-passed': SAME,
		'frame-passed/stale': SAME,
		'frame-unavailable': SAME,
		'frame-unavailable/stale': SAME,
		'animations-finished': SAME,
		'animations-finished/stale': SAME,
		'animations-interrupted': SAME,
		'animations-interrupted/stale': SAME,
		destroyed: 'destroyed | []',
	},
	'shown/kept': {
		attached: SAME,
		'attached/hidden': SAME,
		'attached/hidden-kept': SAME,
		'keep-mounted-input-changed': SAME,
		'keep-mounted-input-changed/off': 'shown#3 | []',
		'display-changed': SAME,
		'display-changed/hidden': 'ending/kept#4 | [{"type":"await-animations","change":4}]',
		'frame-passed': SAME,
		'frame-passed/stale': SAME,
		'frame-unavailable': SAME,
		'frame-unavailable/stale': SAME,
		'animations-finished': SAME,
		'animations-finished/stale': SAME,
		'animations-interrupted': SAME,
		'animations-interrupted/stale': SAME,
		destroyed: 'destroyed | []',
	},
	ending: {
		attached: SAME,
		'attached/hidden': SAME,
		'attached/hidden-kept': SAME,
		'keep-mounted-input-changed': 'ending/kept#3 | []',
		'keep-mounted-input-changed/off': SAME,
		'display-changed': 'starting#4 | [{"type":"await-frame","change":4}]',
		'display-changed/hidden': SAME,
		'frame-passed': SAME,
		'frame-passed/stale': SAME,
		'frame-unavailable': SAME,
		'frame-unavailable/stale': SAME,
		'animations-finished': 'hidden#3 | [{"type":"unmount"}]',
		'animations-finished/stale': SAME,
		'animations-interrupted': 'hidden#3 | [{"type":"unmount"}]',
		'animations-interrupted/stale': SAME,
		destroyed: 'destroyed | []',
	},
	'ending/kept': {
		attached: SAME,
		'attached/hidden': SAME,
		'attached/hidden-kept': SAME,
		'keep-mounted-input-changed': SAME,
		'keep-mounted-input-changed/off': 'ending#3 | []',
		'display-changed': 'starting/kept#4 | [{"type":"await-frame","change":4}]',
		'display-changed/hidden': SAME,
		'frame-passed': SAME,
		'frame-passed/stale': SAME,
		'frame-unavailable': SAME,
		'frame-unavailable/stale': SAME,
		'animations-finished': 'hidden/kept#3 | []',
		'animations-finished/stale': SAME,
		'animations-interrupted': 'hidden/kept#3 | []',
		'animations-interrupted/stale': SAME,
		destroyed: 'destroyed | []',
	},
	destroyed: {
		attached: SAME,
		'attached/hidden': SAME,
		'attached/hidden-kept': SAME,
		'keep-mounted-input-changed': SAME,
		'keep-mounted-input-changed/off': SAME,
		'display-changed': SAME,
		'display-changed/hidden': SAME,
		'frame-passed': SAME,
		'frame-passed/stale': SAME,
		'frame-unavailable': SAME,
		'frame-unavailable/stale': SAME,
		'animations-finished': SAME,
		'animations-finished/stale': SAME,
		'animations-interrupted': SAME,
		'animations-interrupted/stale': SAME,
		destroyed: SAME,
	},
};

function rowOf(state: BrnIndicatorPresenceState): string {
	switch (state.kind) {
		case 'detached':
		case 'destroyed': {
			return state.kind;
		}
		case 'hidden':
		case 'starting':
		case 'shown':
		case 'ending': {
			return state.keepMounted ? `${state.kind}/kept` : state.kind;
		}
	}
}

function labelOf(state: BrnIndicatorPresenceState): string {
	switch (state.kind) {
		case 'detached':
		case 'destroyed': {
			return state.kind;
		}
		case 'hidden':
		case 'starting':
		case 'shown':
		case 'ending': {
			return `${rowOf(state)}#${state.change}`;
		}
	}
}

function outcomeOf(row: Row, column: ColumnName): string {
	const before: BrnIndicatorPresenceState = starts[row];
	const step = nextBrnIndicatorPresenceState(before, columns[column]);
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

describe('indicator presence transition table', () => {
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
				.filter(([, state]) => brnIndicatorPresenceStarting(state))
				.map(([row]) => row),
		).toEqual(['starting', 'starting/kept']);
		expect(
			Object.entries(starts)
				.filter(([, state]) => brnIndicatorPresenceEnding(state))
				.map(([row]) => row),
		).toEqual(['ending', 'ending/kept']);
	});

	test('settles at once when no frame can be awaited: a refused frame shows the indicator', () => {
		const refused = brnIndicatorPresenceWaitEnded({ command: 'after-frame', token: CHANGE, outcome: 'refused' });
		expect(refused).toEqual(columns['frame-unavailable']);
		expect(nextBrnIndicatorPresenceState(starts.starting, refused).state).toEqual(starts.shown);
		expect(
			(['completed', 'interrupted'] as const).map((outcome) =>
				brnIndicatorPresenceWaitEnded({ command: 'after-animations', token: CHANGE, outcome }),
			),
		).toEqual([columns['animations-finished'], columns['animations-interrupted']]);
	});

	describe('coverage', () => {
		let stateKinds: string[] = [];
		let eventTypes: string[] = [];

		it('reads the declared kinds and event types', async () => {
			const source = await commands.readFile('core/pure/src/indicator-presence-model.ts');
			stateKinds = declared(source, 'BrnIndicatorPresenceState', 'kind');
			eventTypes = declared(source, 'BrnIndicatorPresenceEvent', 'type');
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
