import { brnPx } from '@spartan-ng/brain/core';
import { toBrnTriggerId } from '@spartan-ng/brain/popover-next';
import {
	type BrnHoverCardViewportCommand,
	type BrnHoverCardViewportEvent,
	type BrnHoverCardViewportState,
	brnHoverCardActivationDirection,
	brnHoverCardContentKey,
	brnHoverCardMorphPhase,
	brnHoverCardPrevious,
	initialBrnHoverCardViewportState,
	nextBrnHoverCardViewportState,
} from './brn-hover-card-viewport';

type State = BrnHoverCardViewportState<string>;
type Event = BrnHoverCardViewportEvent<string>;

const T1 = toBrnTriggerId('t1');
const T2 = toBrnTriggerId('t2');
const point = (x: number, y: number) => ({ x: brnPx(x), y: brnPx(y) });

function shown(to: typeof T1 | null, open: boolean, snapshot: string | null = null, payload: unknown = to): Event {
	return {
		type: 'shown-changed',
		to,
		open,
		payload,
		previousPayload: 'old',
		captured:
			snapshot === null
				? { kind: 'none' }
				: {
						kind: 'taken',
						snapshot,
						width: brnPx(120),
						height: brnPx(40),
						from: point(0, 0),
						to: point(190, 90),
					},
	};
}

function run(events: readonly Event[], from: State = initialBrnHoverCardViewportState<string>()) {
	let state = from;
	let commands: readonly BrnHoverCardViewportCommand[] = [];
	for (const event of events) {
		const step = nextBrnHoverCardViewportState(state, event);
		state = step.state;
		commands = step.commands;
	}
	return { state, commands };
}

const openOnT1 = run([shown(T1, true)]).state;
const starting = run([shown(T2, true, 'T1 content')], openOnT1).state;
const ending = run([{ type: 'frame-painted', morph: 1 }], starting).state;

type Row = 'closed' | 'still' | 'starting' | 'ending';
const rows: Record<Row, State> = {
	closed: initialBrnHoverCardViewportState<string>(),
	still: openOnT1,
	starting,
	ending,
};

const columns: Record<string, Event> = {
	'switch with snapshot': shown(T2, true, 'T1 content'),
	'switch without snapshot': shown(T2, true),
	'same trigger': shown(T1, true),
	'owner gone while open': shown(null, true),
	closed: shown(null, false),
	'current mounted': { type: 'current-mounted' },
	'frame painted': { type: 'frame-painted', morph: 1 },
	'animations finished': { type: 'animations-finished', morph: 1 },
	'stale frame': { type: 'frame-painted', morph: 0 },
};

function describeState(state: State): string {
	return `${state.shown ?? '-'} ${state.showing ? 'showing' : 'hidden'} ${brnHoverCardMorphPhase(state) ?? 'still'}`;
}

const table: Record<Row, Record<string, string>> = {
	closed: {
		'switch with snapshot': 't2 showing still',
		'switch without snapshot': 't2 showing still',
		'same trigger': 't1 showing still',
		'owner gone while open': '- hidden still',
		closed: '- hidden still',
		'current mounted': '- hidden still',
		'frame painted': '- hidden still',
		'animations finished': '- hidden still',
		'stale frame': '- hidden still',
	},
	still: {
		'switch with snapshot': 't2 showing starting',
		'switch without snapshot': 't2 showing still',
		'same trigger': 't1 showing still',
		'owner gone while open': 't1 showing still',
		closed: 't1 hidden still',
		'current mounted': 't1 showing still',
		'frame painted': 't1 showing still',
		'animations finished': 't1 showing still',
		'stale frame': 't1 showing still',
	},
	starting: {
		'switch with snapshot': 't2 showing starting',
		'switch without snapshot': 't2 showing starting',
		'same trigger': 't1 showing still',
		'owner gone while open': 't2 showing starting',
		closed: 't2 hidden still',
		'current mounted': 't2 showing starting',
		'frame painted': 't2 showing ending',
		'animations finished': 't2 showing starting',
		'stale frame': 't2 showing starting',
	},
	ending: {
		'switch with snapshot': 't2 showing ending',
		'switch without snapshot': 't2 showing ending',
		'same trigger': 't1 showing still',
		'owner gone while open': 't2 showing ending',
		closed: 't2 hidden still',
		'current mounted': 't2 showing starting',
		'frame painted': 't2 showing ending',
		'animations finished': 't2 showing still',
		'stale frame': 't2 showing ending',
	},
};

describe('brnHoverCardViewport model', () => {
	describe('transition table', () => {
		for (const [row, state] of Object.entries(rows) as [Row, State][]) {
			for (const [column, event] of Object.entries(columns)) {
				it(`${row} + ${column}`, () => {
					const expected = table[row][column];
					const actual = describeState(nextBrnHoverCardViewportState(state, event).state);
					if (expected === undefined) throw new Error(`no outcome for ${row} + ${column}`);
					expect(actual).toBe(expected);
				});
			}
		}
	});

	it('starts a morph only while showing, with a frame to wait for and the direction between the triggers', () => {
		const { state, commands } = run([shown(T2, true, 'T1 content')], openOnT1);
		expect(commands).toEqual([{ type: 'await-frame', morph: 1 }]);
		expect(state.direction).toBe('right down');
		expect(brnHoverCardPrevious(state)).toEqual([{ morph: 1, snapshot: 'T1 content', width: 120, height: 40 }]);
	});

	it('waits for the animations once the starting frame is painted, and ignores a stale frame', () => {
		expect(nextBrnHoverCardViewportState(starting, { type: 'frame-painted', morph: 0 }).commands).toEqual([]);
		expect(nextBrnHoverCardViewportState(starting, { type: 'frame-painted', morph: 1 }).commands).toEqual([
			{ type: 'await-animations', morph: 1 },
		]);
	});

	it('restarts the entry when the current container mounts again during the exit, and keeps the previous', () => {
		const { state, commands } = run([{ type: 'current-mounted' }], ending);
		expect(commands).toEqual([{ type: 'await-frame', morph: 2 }]);
		expect(brnHoverCardPrevious(state).map((previous) => previous.morph)).toEqual([1]);
	});

	it('remounts the current content once when the payload of the new trigger arrives late', () => {
		const lagging = run([shown(T2, true, 'T1 content', 'old')], openOnT1).state;
		expect(brnHoverCardContentKey(lagging, 'old')).toBe('2');
		expect(brnHoverCardContentKey(lagging, 'ready')).toBe('2:late');
		const onTime = run([shown(T2, true, 'T1 content', 'new')], openOnT1).state;
		expect(brnHoverCardContentKey(onTime, 'newer')).toBe('2');
	});

	it('names the direction with a tolerance of five pixels', () => {
		expect(brnHoverCardActivationDirection(point(0, 0), point(5, -5))).toBe(' ');
		expect(brnHoverCardActivationDirection(point(0, 0), point(6, -6))).toBe('right up');
		expect(brnHoverCardActivationDirection(point(10, 10), point(0, 20))).toBe('left down');
	});
});
