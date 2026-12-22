import { brnMs } from '@spartan-ng/brain/core/pure';
import { describe, expect, it } from 'vitest';
import { nextBrnDrawerTouchState } from './brn-drawer-touch';
import type {
	BrnDrawerTouchCommand,
	BrnDrawerTouchEvent,
	BrnDrawerTouchState,
	BrnDrawerTouchStep,
} from './brn-drawer-touch-model';
import { after, down, finger, move, otherFinger, sample, started } from './brn-drawer-touch-table.test';

const rows = {
	idle: () => after([]),
	'pending-slop/no-scroller': () => after([started(false, true)]),
	'pending-slop/scroller-in-control': () => after([started(true, true)]),
	'on-drawer-axis/no-scroller': () => after([started(false, false)]),
	'on-drawer-axis/scroller-in-control': () => after([started(true, false)]),
	'on-drawer-axis/scroller-yielded': () => after([started(true, false), move(100, 110)]),
	'yielded-to-scroll': () => after([started(false, true), move(130, 101)]),
	'after-pen-press': () => after([{ type: 'pointer-pressed', pointerType: 'pen' }]),
	'outside-popup': () =>
		after([
			{
				type: 'touch-started',
				source: finger,
				sample: sample(100, 100),
				target: { kind: 'tracked', pressesPopup: false, scroller: false, crossAxisTarget: false },
			},
		]),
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
	'touch-moved/outside-popup': move(100, 120, { pressesPopup: false }),
	'touch-ended': { type: 'touch-ended', source: finger, time: brnMs(10) },
	'touch-cancelled': { type: 'touch-cancelled', source: finger, time: brnMs(10) },
	'touch-ended/another-touch': { type: 'touch-ended', source: otherFinger, time: brnMs(10) },
	'touch-cancelled/another-touch': { type: 'touch-cancelled', source: otherFinger, time: brnMs(10) },
	'pointer-pressed/pen': { type: 'pointer-pressed', pointerType: 'pen' },
	'pointer-pressed/mouse': { type: 'pointer-pressed', pointerType: 'mouse' },
	'pointer-pressed/touch': { type: 'pointer-pressed', pointerType: 'touch' },
	'pointer-ended': { type: 'pointer-ended' },
} satisfies Record<string, BrnDrawerTouchEvent>;

type Column = keyof typeof columns;

function claimOf(state: BrnDrawerTouchState): string {
	switch (state.kind) {
		case 'on-drawer-axis': {
			return state.claim;
		}
		case 'pending-slop':
		case 'yielded-to-scroll': {
			return 'drawer-not-pressed';
		}
		case 'idle':
		case 'after-pen-press':
		case 'outside-popup': {
			return 'none';
		}
	}
}

function describeState(state: BrnDrawerTouchState): string {
	return state.kind === 'pending-slop' || state.kind === 'on-drawer-axis'
		? `${state.kind}/${state.scroll}`
		: state.kind;
}

function commandName(command: BrnDrawerTouchCommand): string {
	switch (command.type) {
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
		'touch-started/outside-popup': 'outside-popup |  | none',
		'touch-started/ignored': 'idle |  | none',
		'touch-started/plain': 'on-drawer-axis/no-scroller | press-swipe | none',
		'touch-started/scroller': 'on-drawer-axis/scroller-in-control |  | none',
		'touch-started/cross-axis-target': 'pending-slop/no-scroller |  | none',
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
		'touch-moved/outside-popup': 'idle |  | leave',
		'touch-ended': 'idle |  | none',
		'touch-cancelled': 'idle |  | none',
		'touch-ended/another-touch': 'idle |  | none',
		'touch-cancelled/another-touch': 'idle |  | none',
		'pointer-pressed/pen': 'after-pen-press |  | none',
		'pointer-pressed/mouse': 'idle |  | none',
		'pointer-pressed/touch': 'idle |  | none',
		'pointer-ended': 'idle |  | none',
	},
	'pending-slop/no-scroller': {
		'touch-started/outside-popup': 'outside-popup |  | none',
		'touch-started/ignored': 'idle |  | none',
		'touch-started/plain': 'on-drawer-axis/no-scroller | press-swipe | none',
		'touch-started/scroller': 'on-drawer-axis/scroller-in-control |  | none',
		'touch-started/cross-axis-target': 'pending-slop/no-scroller |  | none',
		'touch-moved/toward-dismiss-at-edge': 'on-drawer-axis/no-scroller | press-swipe drive-swipe | drive+prevent',
		'touch-moved/toward-dismiss-away-from-edge': 'on-drawer-axis/no-scroller | press-swipe drive-swipe | drive+prevent',
		'touch-moved/backward': 'on-drawer-axis/no-scroller | press-swipe drive-swipe | drive+prevent',
		'touch-moved/cross-axis': 'yielded-to-scroll |  | leave',
		'touch-moved/sub-slop': 'pending-slop/no-scroller |  | leave',
		'touch-moved/stationary': 'pending-slop/no-scroller |  | leave',
		'touch-moved/non-cancelable': 'yielded-to-scroll |  | leave',
		'touch-moved/two-fingers': 'pending-slop/no-scroller |  | leave',
		'touch-moved/selects-text': 'pending-slop/no-scroller |  | leave',
		'touch-moved/not-overflowing': 'on-drawer-axis/no-scroller | press-swipe drive-swipe | drive+prevent',
		'touch-moved/outside-popup': 'on-drawer-axis/no-scroller | press-swipe drive-swipe | drive+prevent',
		'touch-ended': 'idle |  | none',
		'touch-cancelled': 'idle |  | none',
		'touch-ended/another-touch': 'idle |  | none',
		'touch-cancelled/another-touch': 'idle |  | none',
		'pointer-pressed/pen': 'pending-slop/no-scroller |  | none',
		'pointer-pressed/mouse': 'pending-slop/no-scroller |  | none',
		'pointer-pressed/touch': 'pending-slop/no-scroller |  | none',
		'pointer-ended': 'pending-slop/no-scroller |  | none',
	},
	'pending-slop/scroller-in-control': {
		'touch-started/outside-popup': 'outside-popup |  | none',
		'touch-started/ignored': 'idle |  | none',
		'touch-started/plain': 'on-drawer-axis/no-scroller | press-swipe | none',
		'touch-started/scroller': 'on-drawer-axis/scroller-in-control |  | none',
		'touch-started/cross-axis-target': 'pending-slop/no-scroller |  | none',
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
		'touch-moved/outside-popup': 'on-drawer-axis/scroller-yielded | press-swipe drive-swipe | drive+prevent',
		'touch-ended': 'idle |  | none',
		'touch-cancelled': 'idle |  | none',
		'touch-ended/another-touch': 'idle |  | none',
		'touch-cancelled/another-touch': 'idle |  | none',
		'pointer-pressed/pen': 'pending-slop/scroller-in-control |  | none',
		'pointer-pressed/mouse': 'pending-slop/scroller-in-control |  | none',
		'pointer-pressed/touch': 'pending-slop/scroller-in-control |  | none',
		'pointer-ended': 'pending-slop/scroller-in-control |  | none',
	},
	'on-drawer-axis/no-scroller': {
		'touch-started/outside-popup': 'outside-popup | cancel-swipe | none',
		'touch-started/ignored': 'idle | cancel-swipe | none',
		'touch-started/plain': 'on-drawer-axis/no-scroller | cancel-swipe press-swipe | none',
		'touch-started/scroller': 'on-drawer-axis/scroller-in-control | cancel-swipe | none',
		'touch-started/cross-axis-target': 'pending-slop/no-scroller | cancel-swipe | none',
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
		'touch-moved/outside-popup': 'on-drawer-axis/no-scroller | drive-swipe | drive+prevent',
		'touch-ended': 'idle | release-swipe | none',
		'touch-cancelled': 'idle | release-swipe/touch-cancelled | none',
		'touch-ended/another-touch': 'idle | release-swipe/other-touch-ended | none',
		'touch-cancelled/another-touch': 'idle | release-swipe/touch-cancelled | none',
		'pointer-pressed/pen': 'on-drawer-axis/no-scroller |  | none',
		'pointer-pressed/mouse': 'on-drawer-axis/no-scroller |  | none',
		'pointer-pressed/touch': 'on-drawer-axis/no-scroller |  | none',
		'pointer-ended': 'on-drawer-axis/no-scroller |  | none',
	},
	'on-drawer-axis/scroller-in-control': {
		'touch-started/outside-popup': 'outside-popup |  | none',
		'touch-started/ignored': 'idle |  | none',
		'touch-started/plain': 'on-drawer-axis/no-scroller | press-swipe | none',
		'touch-started/scroller': 'on-drawer-axis/scroller-in-control |  | none',
		'touch-started/cross-axis-target': 'pending-slop/no-scroller |  | none',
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
		'touch-moved/outside-popup': 'on-drawer-axis/scroller-yielded | press-swipe drive-swipe | drive+prevent',
		'touch-ended': 'idle |  | none',
		'touch-cancelled': 'idle |  | none',
		'touch-ended/another-touch': 'idle |  | none',
		'touch-cancelled/another-touch': 'idle |  | none',
		'pointer-pressed/pen': 'on-drawer-axis/scroller-in-control |  | none',
		'pointer-pressed/mouse': 'on-drawer-axis/scroller-in-control |  | none',
		'pointer-pressed/touch': 'on-drawer-axis/scroller-in-control |  | none',
		'pointer-ended': 'on-drawer-axis/scroller-in-control |  | none',
	},
	'on-drawer-axis/scroller-yielded': {
		'touch-started/outside-popup': 'outside-popup | cancel-swipe | none',
		'touch-started/ignored': 'idle | cancel-swipe | none',
		'touch-started/plain': 'on-drawer-axis/no-scroller | cancel-swipe press-swipe | none',
		'touch-started/scroller': 'on-drawer-axis/scroller-in-control | cancel-swipe | none',
		'touch-started/cross-axis-target': 'pending-slop/no-scroller | cancel-swipe | none',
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
		'touch-moved/outside-popup': 'on-drawer-axis/scroller-yielded | drive-swipe | drive+prevent',
		'touch-ended': 'idle | release-swipe | none',
		'touch-cancelled': 'idle | release-swipe/touch-cancelled | none',
		'touch-ended/another-touch': 'idle | release-swipe/other-touch-ended | none',
		'touch-cancelled/another-touch': 'idle | release-swipe/touch-cancelled | none',
		'pointer-pressed/pen': 'on-drawer-axis/scroller-yielded |  | none',
		'pointer-pressed/mouse': 'on-drawer-axis/scroller-yielded |  | none',
		'pointer-pressed/touch': 'on-drawer-axis/scroller-yielded |  | none',
		'pointer-ended': 'on-drawer-axis/scroller-yielded |  | none',
	},
	'yielded-to-scroll': {
		'touch-started/outside-popup': 'outside-popup |  | none',
		'touch-started/ignored': 'idle |  | none',
		'touch-started/plain': 'on-drawer-axis/no-scroller | press-swipe | none',
		'touch-started/scroller': 'on-drawer-axis/scroller-in-control |  | none',
		'touch-started/cross-axis-target': 'pending-slop/no-scroller |  | none',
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
		'touch-moved/outside-popup': 'yielded-to-scroll |  | leave',
		'touch-ended': 'idle |  | none',
		'touch-cancelled': 'idle |  | none',
		'touch-ended/another-touch': 'idle |  | none',
		'touch-cancelled/another-touch': 'idle |  | none',
		'pointer-pressed/pen': 'yielded-to-scroll |  | none',
		'pointer-pressed/mouse': 'yielded-to-scroll |  | none',
		'pointer-pressed/touch': 'yielded-to-scroll |  | none',
		'pointer-ended': 'yielded-to-scroll |  | none',
	},
	'after-pen-press': {
		'touch-started/outside-popup': 'idle |  | none',
		'touch-started/ignored': 'idle |  | none',
		'touch-started/plain': 'idle |  | none',
		'touch-started/scroller': 'idle |  | none',
		'touch-started/cross-axis-target': 'idle |  | none',
		'touch-moved/toward-dismiss-at-edge': 'after-pen-press |  | leave',
		'touch-moved/toward-dismiss-away-from-edge': 'after-pen-press |  | leave',
		'touch-moved/backward': 'after-pen-press |  | leave',
		'touch-moved/cross-axis': 'after-pen-press |  | leave',
		'touch-moved/sub-slop': 'after-pen-press |  | leave',
		'touch-moved/stationary': 'after-pen-press |  | leave',
		'touch-moved/non-cancelable': 'after-pen-press |  | leave',
		'touch-moved/two-fingers': 'after-pen-press |  | leave',
		'touch-moved/selects-text': 'after-pen-press |  | leave',
		'touch-moved/not-overflowing': 'after-pen-press |  | leave',
		'touch-moved/outside-popup': 'after-pen-press |  | leave',
		'touch-ended': 'idle |  | none',
		'touch-cancelled': 'idle |  | none',
		'touch-ended/another-touch': 'idle |  | none',
		'touch-cancelled/another-touch': 'idle |  | none',
		'pointer-pressed/pen': 'after-pen-press |  | none',
		'pointer-pressed/mouse': 'idle |  | none',
		'pointer-pressed/touch': 'idle |  | none',
		'pointer-ended': 'idle |  | none',
	},
	'outside-popup': {
		'touch-started/outside-popup': 'outside-popup |  | none',
		'touch-started/ignored': 'idle |  | none',
		'touch-started/plain': 'on-drawer-axis/no-scroller | press-swipe | none',
		'touch-started/scroller': 'on-drawer-axis/scroller-in-control |  | none',
		'touch-started/cross-axis-target': 'pending-slop/no-scroller |  | none',
		'touch-moved/toward-dismiss-at-edge': 'on-drawer-axis/no-scroller | press-swipe drive-swipe | drive+prevent',
		'touch-moved/toward-dismiss-away-from-edge': 'on-drawer-axis/no-scroller | press-swipe drive-swipe | drive+prevent',
		'touch-moved/backward': 'on-drawer-axis/no-scroller | press-swipe drive-swipe | drive+prevent',
		'touch-moved/cross-axis': 'on-drawer-axis/no-scroller | press-swipe drive-swipe | drive+prevent',
		'touch-moved/sub-slop': 'on-drawer-axis/no-scroller | press-swipe drive-swipe | drive+prevent',
		'touch-moved/stationary': 'on-drawer-axis/no-scroller | press-swipe drive-swipe | drive+prevent',
		'touch-moved/non-cancelable': 'on-drawer-axis/no-scroller | press-swipe drive-swipe | drive',
		'touch-moved/two-fingers': 'outside-popup |  | leave',
		'touch-moved/selects-text': 'outside-popup |  | leave',
		'touch-moved/not-overflowing': 'on-drawer-axis/no-scroller | press-swipe drive-swipe | drive+prevent',
		'touch-moved/outside-popup': 'outside-popup |  | leave',
		'touch-ended': 'idle |  | none',
		'touch-cancelled': 'idle |  | none',
		'touch-ended/another-touch': 'idle |  | none',
		'touch-cancelled/another-touch': 'idle |  | none',
		'pointer-pressed/pen': 'outside-popup |  | none',
		'pointer-pressed/mouse': 'outside-popup |  | none',
		'pointer-pressed/touch': 'outside-popup |  | none',
		'pointer-ended': 'outside-popup |  | none',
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
		expect([...types].sort()).toEqual([
			'pointer-ended',
			'pointer-pressed',
			'touch-cancelled',
			'touch-ended',
			'touch-moved',
			'touch-started',
		]);
	});

	it('records for every row whether the drawer was pressed for the touch', () => {
		const claims = (Object.keys(rows) as Row[]).map((row) => {
			const state = rows[row]();
			return [row, claimOf(state)];
		});
		expect(Object.fromEntries(claims)).toEqual({
			idle: 'none',
			'pending-slop/no-scroller': 'drawer-not-pressed',
			'pending-slop/scroller-in-control': 'drawer-not-pressed',
			'on-drawer-axis/no-scroller': 'drawer-pressed',
			'on-drawer-axis/scroller-in-control': 'drawer-not-pressed',
			'on-drawer-axis/scroller-yielded': 'drawer-pressed',
			'yielded-to-scroll': 'drawer-not-pressed',
			'after-pen-press': 'none',
			'outside-popup': 'none',
		});
	});

	it('lists every state kind as a row', () => {
		const kinds = new Set((Object.keys(rows) as Row[]).map((row) => rows[row]().kind));
		expect([...kinds].sort()).toEqual([
			'after-pen-press',
			'idle',
			'on-drawer-axis',
			'outside-popup',
			'pending-slop',
			'yielded-to-scroll',
		]);
	});
});
