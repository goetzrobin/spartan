import { describe, expect, it } from 'vitest';
import {
	type BrnDrawerTouchCommand,
	type BrnDrawerTouchEvent,
	type BrnDrawerTouchState,
	type BrnDrawerTouchStep,
	nextBrnDrawerTouchState,
} from './brn-drawer-touch';
import { after, down, finger, move, otherFinger, sample, started } from './brn-drawer-touch-table.test';

const rows = {
	idle: () => after([]),
	'pending-slop/no-scroller': () => after([started(false, true)]),
	'pending-slop/scroller-in-control': () => after([started(true, true)]),
	'on-drawer-axis/no-scroller': () => after([started(false, false)]),
	'on-drawer-axis/scroller-in-control': () => after([started(true, false)]),
	'on-drawer-axis/scroller-yielded': () => after([started(true, false), move(100, 110)]),
	'yielded-to-scroll': () => after([started(false, true), move(130, 101)]),
} satisfies Record<string, () => BrnDrawerTouchState>;

type Row = keyof typeof rows;

const columns = {
	'touch-started/outside-popup': {
		type: 'touch-started',
		source: finger,
		sample: sample(100, 100),
		target: { kind: 'tracked', pressesPopup: false, scroller: false, crossAxisTarget: false },
	},
	'touch-started/ignored': {
		type: 'touch-started',
		source: finger,
		sample: sample(100, 100),
		target: { kind: 'ignored' },
	},
	'touch-started/plain': started(false, false),
	'touch-started/scroller': started(true, false),
	'touch-started/cross-axis-target': started(false, true),
	'touch-moved/toward-dismiss-at-edge': move(100, 120),
	'touch-moved/toward-dismiss-away-from-edge': move(100, 120, {
		scroller: { kind: 'overflowing', atSwipeEdge: false },
	}),
	'touch-moved/backward': move(100, 80),
	'touch-moved/cross-axis': move(130, 101),
	'touch-moved/sub-slop': move(102, 103),
	'touch-moved/stationary': move(100, 100),
	'touch-moved/non-cancelable': move(100, 120, { cancelable: false }),
	'touch-moved/two-fingers': move(100, 120, { fingers: 2 }),
	'touch-moved/selects-text': move(100, 120, { selectsText: true }),
	'touch-moved/not-overflowing': move(100, 120, { scroller: { kind: 'not-overflowing' } }),
	'touch-ended': { type: 'touch-ended', source: finger, sample: sample(100, 130) },
	'touch-cancelled': { type: 'touch-cancelled', source: finger },
	'touch-ended/another-touch': { type: 'touch-ended', source: otherFinger, sample: sample(300, 400) },
	'touch-cancelled/another-touch': { type: 'touch-cancelled', source: otherFinger },
} satisfies Record<string, BrnDrawerTouchEvent>;

type Column = keyof typeof columns;

function describeState(state: BrnDrawerTouchState): string {
	return state.kind === 'pending-slop' || state.kind === 'on-drawer-axis'
		? `${state.kind}/${state.scroll}`
		: state.kind;
}

function commandName(command: BrnDrawerTouchCommand): string {
	switch (command.type) {
		case 'leave-swipe-unclaimed': {
			return `${command.type}/${command.reason}`;
		}
		case 'release-swipe': {
			return command.cause === 'tracked-touch-ended' ? command.type : `${command.type}/${command.cause}`;
		}
		case 'press-swipe':
		case 'drive-swipe':
		case 'cancel-swipe': {
			return command.type;
		}
	}
}

function describeCommand(command: BrnDrawerTouchCommand): string {
	const name = commandName(command);
	return command.source === finger ? name : `${name}@other`;
}

function describeStep(step: BrnDrawerTouchStep): string {
	const result =
		step.result.kind === 'block' || step.result.kind === 'drive'
			? `${step.result.kind}${step.result.prevent ? '+prevent' : ''}`
			: step.result.kind;
	return `${describeState(step.state)} | ${step.commands.map(describeCommand).join(' ')} | ${result}`;
}

function outcome(row: Row, column: Column): string {
	return describeStep(nextBrnDrawerTouchState(rows[row](), columns[column], down));
}

const table: Record<Row, Record<Column, string>> = {
	idle: {
		'touch-started/outside-popup': 'idle |  | none',
		'touch-started/ignored': 'idle |  | none',
		'touch-started/plain': 'on-drawer-axis/no-scroller | press-swipe | none',
		'touch-started/scroller': 'on-drawer-axis/scroller-in-control |  | none',
		'touch-started/cross-axis-target': 'pending-slop/no-scroller | press-swipe | none',
		'touch-moved/toward-dismiss-at-edge': 'idle |  | leave',
		'touch-moved/toward-dismiss-away-from-edge': 'idle |  | leave',
		'touch-moved/backward': 'idle |  | leave',
		'touch-moved/cross-axis': 'idle |  | leave',
		'touch-moved/sub-slop': 'idle |  | leave',
		'touch-moved/stationary': 'idle |  | leave',
		'touch-moved/non-cancelable': 'idle |  | leave',
		'touch-moved/two-fingers': 'idle |  | leave',
		'touch-moved/selects-text': 'idle |  | leave',
		'touch-moved/not-overflowing': 'idle |  | leave',
		'touch-ended': 'idle |  | none',
		'touch-cancelled': 'idle |  | none',
		'touch-ended/another-touch': 'idle |  | none',
		'touch-cancelled/another-touch': 'idle |  | none',
	},
	'pending-slop/no-scroller': {
		'touch-started/outside-popup': 'idle | cancel-swipe | none',
		'touch-started/ignored': 'idle | cancel-swipe | none',
		'touch-started/plain': 'on-drawer-axis/no-scroller | cancel-swipe press-swipe | none',
		'touch-started/scroller': 'on-drawer-axis/scroller-in-control | cancel-swipe | none',
		'touch-started/cross-axis-target': 'pending-slop/no-scroller | cancel-swipe press-swipe | none',
		'touch-moved/toward-dismiss-at-edge': 'on-drawer-axis/no-scroller | drive-swipe | drive+prevent',
		'touch-moved/toward-dismiss-away-from-edge': 'on-drawer-axis/no-scroller | drive-swipe | drive+prevent',
		'touch-moved/backward': 'on-drawer-axis/no-scroller | drive-swipe | drive+prevent',
		'touch-moved/cross-axis': 'yielded-to-scroll |  | leave',
		'touch-moved/sub-slop': 'pending-slop/no-scroller |  | leave',
		'touch-moved/stationary': 'pending-slop/no-scroller |  | leave',
		'touch-moved/non-cancelable': 'yielded-to-scroll |  | leave',
		'touch-moved/two-fingers': 'pending-slop/no-scroller |  | leave',
		'touch-moved/selects-text': 'pending-slop/no-scroller |  | leave',
		'touch-moved/not-overflowing': 'on-drawer-axis/no-scroller | drive-swipe | drive+prevent',
		'touch-ended': 'idle | leave-swipe-unclaimed/unattributed | none',
		'touch-cancelled': 'idle | cancel-swipe | none',
		'touch-ended/another-touch': 'idle | leave-swipe-unclaimed/unattributed | none',
		'touch-cancelled/another-touch': 'idle | cancel-swipe | none',
	},
	'pending-slop/scroller-in-control': {
		'touch-started/outside-popup': 'idle |  | none',
		'touch-started/ignored': 'idle |  | none',
		'touch-started/plain': 'on-drawer-axis/no-scroller | press-swipe | none',
		'touch-started/scroller': 'on-drawer-axis/scroller-in-control |  | none',
		'touch-started/cross-axis-target': 'pending-slop/no-scroller | press-swipe | none',
		'touch-moved/toward-dismiss-at-edge': 'on-drawer-axis/scroller-yielded | press-swipe drive-swipe | drive+prevent',
		'touch-moved/toward-dismiss-away-from-edge': 'on-drawer-axis/scroller-in-control |  | leave',
		'touch-moved/backward': 'on-drawer-axis/scroller-in-control |  | leave',
		'touch-moved/cross-axis': 'yielded-to-scroll |  | leave',
		'touch-moved/sub-slop': 'pending-slop/scroller-in-control |  | leave',
		'touch-moved/stationary': 'pending-slop/scroller-in-control |  | leave',
		'touch-moved/non-cancelable': 'yielded-to-scroll |  | leave',
		'touch-moved/two-fingers': 'pending-slop/scroller-in-control |  | leave',
		'touch-moved/selects-text': 'pending-slop/scroller-in-control |  | leave',
		'touch-moved/not-overflowing': 'on-drawer-axis/scroller-in-control |  | block+prevent',
		'touch-ended': 'idle |  | none',
		'touch-cancelled': 'idle |  | none',
		'touch-ended/another-touch': 'idle |  | none',
		'touch-cancelled/another-touch': 'idle |  | none',
	},
	'on-drawer-axis/no-scroller': {
		'touch-started/outside-popup': 'idle | cancel-swipe | none',
		'touch-started/ignored': 'idle | cancel-swipe | none',
		'touch-started/plain': 'on-drawer-axis/no-scroller | cancel-swipe press-swipe | none',
		'touch-started/scroller': 'on-drawer-axis/scroller-in-control | cancel-swipe | none',
		'touch-started/cross-axis-target': 'pending-slop/no-scroller | cancel-swipe press-swipe | none',
		'touch-moved/toward-dismiss-at-edge': 'on-drawer-axis/no-scroller | drive-swipe | drive+prevent',
		'touch-moved/toward-dismiss-away-from-edge': 'on-drawer-axis/no-scroller | drive-swipe | drive+prevent',
		'touch-moved/backward': 'on-drawer-axis/no-scroller | drive-swipe | drive+prevent',
		'touch-moved/cross-axis': 'on-drawer-axis/no-scroller | drive-swipe | drive+prevent',
		'touch-moved/sub-slop': 'on-drawer-axis/no-scroller | drive-swipe | drive+prevent',
		'touch-moved/stationary': 'on-drawer-axis/no-scroller | drive-swipe | drive+prevent',
		'touch-moved/non-cancelable': 'on-drawer-axis/no-scroller | drive-swipe | drive',
		'touch-moved/two-fingers': 'on-drawer-axis/no-scroller |  | leave',
		'touch-moved/selects-text': 'on-drawer-axis/no-scroller |  | leave',
		'touch-moved/not-overflowing': 'on-drawer-axis/no-scroller | drive-swipe | drive+prevent',
		'touch-ended': 'idle | release-swipe | none',
		'touch-cancelled': 'idle | cancel-swipe | none',
		'touch-ended/another-touch': 'idle | release-swipe/other-touch-ended | none',
		'touch-cancelled/another-touch': 'idle | cancel-swipe | none',
	},
	'on-drawer-axis/scroller-in-control': {
		'touch-started/outside-popup': 'idle |  | none',
		'touch-started/ignored': 'idle |  | none',
		'touch-started/plain': 'on-drawer-axis/no-scroller | press-swipe | none',
		'touch-started/scroller': 'on-drawer-axis/scroller-in-control |  | none',
		'touch-started/cross-axis-target': 'pending-slop/no-scroller | press-swipe | none',
		'touch-moved/toward-dismiss-at-edge': 'on-drawer-axis/scroller-yielded | press-swipe drive-swipe | drive+prevent',
		'touch-moved/toward-dismiss-away-from-edge': 'on-drawer-axis/scroller-in-control |  | leave',
		'touch-moved/backward': 'on-drawer-axis/scroller-in-control |  | leave',
		'touch-moved/cross-axis': 'on-drawer-axis/scroller-yielded | press-swipe drive-swipe | drive+prevent',
		'touch-moved/sub-slop': 'on-drawer-axis/scroller-yielded | press-swipe drive-swipe | drive+prevent',
		'touch-moved/stationary': 'on-drawer-axis/scroller-in-control |  | leave',
		'touch-moved/non-cancelable': 'on-drawer-axis/scroller-in-control |  | leave',
		'touch-moved/two-fingers': 'on-drawer-axis/scroller-in-control |  | leave',
		'touch-moved/selects-text': 'on-drawer-axis/scroller-in-control |  | leave',
		'touch-moved/not-overflowing': 'on-drawer-axis/scroller-in-control |  | block+prevent',
		'touch-ended': 'idle |  | none',
		'touch-cancelled': 'idle |  | none',
		'touch-ended/another-touch': 'idle |  | none',
		'touch-cancelled/another-touch': 'idle |  | none',
	},
	'on-drawer-axis/scroller-yielded': {
		'touch-started/outside-popup': 'idle | cancel-swipe | none',
		'touch-started/ignored': 'idle | cancel-swipe | none',
		'touch-started/plain': 'on-drawer-axis/no-scroller | cancel-swipe press-swipe | none',
		'touch-started/scroller': 'on-drawer-axis/scroller-in-control | cancel-swipe | none',
		'touch-started/cross-axis-target': 'pending-slop/no-scroller | cancel-swipe press-swipe | none',
		'touch-moved/toward-dismiss-at-edge': 'on-drawer-axis/scroller-yielded | drive-swipe | drive+prevent',
		'touch-moved/toward-dismiss-away-from-edge': 'on-drawer-axis/scroller-yielded | drive-swipe | drive+prevent',
		'touch-moved/backward': 'on-drawer-axis/scroller-yielded | drive-swipe | drive+prevent',
		'touch-moved/cross-axis': 'on-drawer-axis/scroller-yielded | drive-swipe | drive+prevent',
		'touch-moved/sub-slop': 'on-drawer-axis/scroller-yielded | drive-swipe | drive+prevent',
		'touch-moved/stationary': 'on-drawer-axis/scroller-yielded | drive-swipe | drive+prevent',
		'touch-moved/non-cancelable': 'on-drawer-axis/scroller-yielded | drive-swipe | drive',
		'touch-moved/two-fingers': 'on-drawer-axis/scroller-yielded |  | leave',
		'touch-moved/selects-text': 'on-drawer-axis/scroller-yielded |  | leave',
		'touch-moved/not-overflowing': 'on-drawer-axis/scroller-yielded |  | block+prevent',
		'touch-ended': 'idle | release-swipe | none',
		'touch-cancelled': 'idle | cancel-swipe | none',
		'touch-ended/another-touch': 'idle | release-swipe/other-touch-ended | none',
		'touch-cancelled/another-touch': 'idle | cancel-swipe | none',
	},
	'yielded-to-scroll': {
		'touch-started/outside-popup': 'idle | cancel-swipe | none',
		'touch-started/ignored': 'idle | cancel-swipe | none',
		'touch-started/plain': 'on-drawer-axis/no-scroller | cancel-swipe press-swipe | none',
		'touch-started/scroller': 'on-drawer-axis/scroller-in-control | cancel-swipe | none',
		'touch-started/cross-axis-target': 'pending-slop/no-scroller | cancel-swipe press-swipe | none',
		'touch-moved/toward-dismiss-at-edge': 'yielded-to-scroll |  | leave',
		'touch-moved/toward-dismiss-away-from-edge': 'yielded-to-scroll |  | leave',
		'touch-moved/backward': 'yielded-to-scroll |  | leave',
		'touch-moved/cross-axis': 'yielded-to-scroll |  | leave',
		'touch-moved/sub-slop': 'yielded-to-scroll |  | leave',
		'touch-moved/stationary': 'yielded-to-scroll |  | leave',
		'touch-moved/non-cancelable': 'yielded-to-scroll |  | leave',
		'touch-moved/two-fingers': 'yielded-to-scroll |  | leave',
		'touch-moved/selects-text': 'yielded-to-scroll |  | leave',
		'touch-moved/not-overflowing': 'yielded-to-scroll |  | leave',
		'touch-ended': 'idle | leave-swipe-unclaimed/yielded-to-scroll | none',
		'touch-cancelled': 'idle | cancel-swipe | none',
		'touch-ended/another-touch': 'idle | leave-swipe-unclaimed/yielded-to-scroll | none',
		'touch-cancelled/another-touch': 'idle | cancel-swipe | none',
	},
};

describe('BrnDrawer touch arbitration transition table', () => {
	const pairs = (Object.keys(table) as Row[]).flatMap((row) =>
		(Object.keys(columns) as Column[]).map((column) => [row, column] as const),
	);

	it.each(pairs)('%s + %s has the decided outcome', (row, column) => {
		expect(outcome(row, column)).toBe(table[row][column]);
	});

	it('lists every event type as a column', () => {
		const types = new Set(Object.values(columns).map((event) => event.type));
		expect([...types].sort()).toEqual(['touch-cancelled', 'touch-ended', 'touch-moved', 'touch-started']);
	});

	it('records for every row whether the drawer was pressed for the touch', () => {
		const claims = (Object.keys(rows) as Row[]).map((row) => {
			const state = rows[row]();
			return [row, state.kind === 'idle' ? 'none' : state.claim];
		});
		expect(Object.fromEntries(claims)).toEqual({
			idle: 'none',
			'pending-slop/no-scroller': 'drawer-pressed',
			'pending-slop/scroller-in-control': 'drawer-not-pressed',
			'on-drawer-axis/no-scroller': 'drawer-pressed',
			'on-drawer-axis/scroller-in-control': 'drawer-not-pressed',
			'on-drawer-axis/scroller-yielded': 'drawer-pressed',
			'yielded-to-scroll': 'drawer-pressed',
		});
	});

	it('lists every state kind as a row', () => {
		const kinds = new Set((Object.keys(rows) as Row[]).map((row) => rows[row]().kind));
		expect([...kinds].sort()).toEqual(['idle', 'on-drawer-axis', 'pending-slop', 'yielded-to-scroll']);
	});
});
