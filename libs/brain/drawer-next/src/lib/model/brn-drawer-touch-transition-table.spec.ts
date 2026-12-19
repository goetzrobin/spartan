import { brnMs, brnPx } from '@spartan-ng/brain/core/pure';
import { describe, expect, it } from 'vitest';
import type { BrnDrawerSwipeSource } from './brn-drawer-model';
import {
	type BrnDrawerTouchCommand,
	type BrnDrawerTouchContext,
	type BrnDrawerTouchEvent,
	type BrnDrawerTouchMove,
	type BrnDrawerTouchState,
	type BrnDrawerTouchStep,
	brnInitialDrawerTouchState,
	nextBrnDrawerTouchState,
} from './brn-drawer-touch';

const down: BrnDrawerTouchContext = { swipeDirection: 'down', swipeEnabled: true };
const finger: BrnDrawerSwipeSource = { kind: 'touch', touchId: 3 };
const otherFinger: BrnDrawerSwipeSource = { kind: 'touch', touchId: 4 };

function sample(x: number, y: number) {
	return { clientX: brnPx(x), clientY: brnPx(y), time: brnMs(10) };
}

function move(x: number, y: number, facts: Partial<BrnDrawerTouchMove> = {}): BrnDrawerTouchEvent {
	return {
		type: 'touch-moved',
		source: finger,
		sample: sample(x, y),
		fingers: 1,
		cancelable: true,
		selectsText: false,
		scroller: { kind: 'overflowing', atSwipeEdge: true },
		...facts,
	};
}

function started(scroller: boolean, crossAxisTarget: boolean): BrnDrawerTouchEvent {
	return {
		type: 'touch-started',
		source: finger,
		sample: sample(100, 100),
		target: { kind: 'tracked', pressesPopup: true, scroller, crossAxisTarget },
	};
}

function after(events: readonly BrnDrawerTouchEvent[]): BrnDrawerTouchState {
	return events.reduce(
		(state, event) => nextBrnDrawerTouchState(state, event, down).state,
		brnInitialDrawerTouchState(),
	);
}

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

function describeCommand(command: BrnDrawerTouchCommand): string {
	const name = command.type === 'leave-swipe-unclaimed' ? `${command.type}/${command.reason}` : command.type;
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
		'touch-started/scroller': 'on-drawer-axis/scroller-in-control | press-swipe | none',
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
		'touch-started/scroller': 'on-drawer-axis/scroller-in-control | cancel-swipe press-swipe | none',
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
		'touch-started/outside-popup': 'idle | cancel-swipe | none',
		'touch-started/ignored': 'idle | cancel-swipe | none',
		'touch-started/plain': 'on-drawer-axis/no-scroller | cancel-swipe press-swipe | none',
		'touch-started/scroller': 'on-drawer-axis/scroller-in-control | cancel-swipe press-swipe | none',
		'touch-started/cross-axis-target': 'pending-slop/no-scroller | cancel-swipe press-swipe | none',
		'touch-moved/toward-dismiss-at-edge': 'on-drawer-axis/scroller-yielded | drive-swipe | drive+prevent',
		'touch-moved/toward-dismiss-away-from-edge': 'on-drawer-axis/scroller-in-control |  | leave',
		'touch-moved/backward': 'on-drawer-axis/scroller-in-control |  | leave',
		'touch-moved/cross-axis': 'yielded-to-scroll |  | leave',
		'touch-moved/sub-slop': 'pending-slop/scroller-in-control |  | leave',
		'touch-moved/stationary': 'pending-slop/scroller-in-control |  | leave',
		'touch-moved/non-cancelable': 'yielded-to-scroll |  | leave',
		'touch-moved/two-fingers': 'pending-slop/scroller-in-control |  | leave',
		'touch-moved/selects-text': 'pending-slop/scroller-in-control |  | leave',
		'touch-moved/not-overflowing': 'on-drawer-axis/scroller-in-control |  | block+prevent',
		'touch-ended': 'idle | leave-swipe-unclaimed/unattributed | none',
		'touch-cancelled': 'idle | cancel-swipe | none',
		'touch-ended/another-touch': 'idle | leave-swipe-unclaimed/unattributed | none',
		'touch-cancelled/another-touch': 'idle | cancel-swipe | none',
	},
	'on-drawer-axis/no-scroller': {
		'touch-started/outside-popup': 'idle | cancel-swipe | none',
		'touch-started/ignored': 'idle | cancel-swipe | none',
		'touch-started/plain': 'on-drawer-axis/no-scroller | cancel-swipe press-swipe | none',
		'touch-started/scroller': 'on-drawer-axis/scroller-in-control | cancel-swipe press-swipe | none',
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
		'touch-ended/another-touch': 'idle | release-swipe | none',
		'touch-cancelled/another-touch': 'idle | cancel-swipe | none',
	},
	'on-drawer-axis/scroller-in-control': {
		'touch-started/outside-popup': 'idle | cancel-swipe | none',
		'touch-started/ignored': 'idle | cancel-swipe | none',
		'touch-started/plain': 'on-drawer-axis/no-scroller | cancel-swipe press-swipe | none',
		'touch-started/scroller': 'on-drawer-axis/scroller-in-control | cancel-swipe press-swipe | none',
		'touch-started/cross-axis-target': 'pending-slop/no-scroller | cancel-swipe press-swipe | none',
		'touch-moved/toward-dismiss-at-edge': 'on-drawer-axis/scroller-yielded | drive-swipe | drive+prevent',
		'touch-moved/toward-dismiss-away-from-edge': 'on-drawer-axis/scroller-in-control |  | leave',
		'touch-moved/backward': 'on-drawer-axis/scroller-in-control |  | leave',
		'touch-moved/cross-axis': 'on-drawer-axis/scroller-yielded | drive-swipe | drive+prevent',
		'touch-moved/sub-slop': 'on-drawer-axis/scroller-yielded | drive-swipe | drive+prevent',
		'touch-moved/stationary': 'on-drawer-axis/scroller-in-control |  | leave',
		'touch-moved/non-cancelable': 'on-drawer-axis/scroller-in-control |  | leave',
		'touch-moved/two-fingers': 'on-drawer-axis/scroller-in-control |  | leave',
		'touch-moved/selects-text': 'on-drawer-axis/scroller-in-control |  | leave',
		'touch-moved/not-overflowing': 'on-drawer-axis/scroller-in-control |  | block+prevent',
		'touch-ended': 'idle | leave-swipe-unclaimed/scroller-in-control | none',
		'touch-cancelled': 'idle | cancel-swipe | none',
		'touch-ended/another-touch': 'idle | leave-swipe-unclaimed/scroller-in-control | none',
		'touch-cancelled/another-touch': 'idle | cancel-swipe | none',
	},
	'on-drawer-axis/scroller-yielded': {
		'touch-started/outside-popup': 'idle | cancel-swipe | none',
		'touch-started/ignored': 'idle | cancel-swipe | none',
		'touch-started/plain': 'on-drawer-axis/no-scroller | cancel-swipe press-swipe | none',
		'touch-started/scroller': 'on-drawer-axis/scroller-in-control | cancel-swipe press-swipe | none',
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
		'touch-ended/another-touch': 'idle | release-swipe | none',
		'touch-cancelled/another-touch': 'idle | cancel-swipe | none',
	},
	'yielded-to-scroll': {
		'touch-started/outside-popup': 'idle | cancel-swipe | none',
		'touch-started/ignored': 'idle | cancel-swipe | none',
		'touch-started/plain': 'on-drawer-axis/no-scroller | cancel-swipe press-swipe | none',
		'touch-started/scroller': 'on-drawer-axis/scroller-in-control | cancel-swipe press-swipe | none',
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

	it('lists every state kind as a row', () => {
		const kinds = new Set((Object.keys(rows) as Row[]).map((row) => rows[row]().kind));
		expect([...kinds].sort()).toEqual(['idle', 'on-drawer-axis', 'pending-slop', 'yielded-to-scroll']);
	});
});
