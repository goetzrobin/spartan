import { brnPx } from '@spartan-ng/brain/core';
import { type BrnTriggerId, toBrnTriggerId } from './brn-popover-model';
import {
	type BrnPopoverViewportCaptured,
	type BrnPopoverViewportContext,
	type BrnPopoverViewportEvent,
	type BrnPopoverViewportState,
	type BrnPopoverViewportStep,
	brnPopoverViewportActivationDirection,
	initialBrnPopoverViewportState,
} from './brn-popover-viewport';
import { nextBrnPopoverViewportState } from './brn-popover-viewport-steps';

type State = BrnPopoverViewportState<string>;
type Event = BrnPopoverViewportEvent<string>;

const T1 = toBrnTriggerId('t1');
const T2 = toBrnTriggerId('t2');
const T3 = toBrnTriggerId('t3');
const T9 = toBrnTriggerId('t9');
const context: BrnPopoverViewportContext = { activationTolerance: brnPx(5) };
const point = (x: number, y: number) => ({ x: brnPx(x), y: brnPx(y) });

function taken(snapshot: string, measured: boolean): BrnPopoverViewportCaptured<string> {
	return {
		kind: 'taken',
		previous: { snapshot, width: brnPx(120), height: brnPx(40) },
		points: measured ? { kind: 'measured', from: point(0, 0), to: point(190, 90) } : { kind: 'unmeasured' },
	};
}

function shown(
	trigger: BrnTriggerId,
	captured: BrnPopoverViewportCaptured<string>,
	payload: unknown = `${trigger} data`,
	previousPayload: unknown = 'earlier data',
): Event {
	return { type: 'trigger-shown', trigger, payload, previousPayload, captured };
}

function run(events: readonly Event[], from: State = initialBrnPopoverViewportState<string>()): State {
	let state = from;
	for (const event of events) state = nextBrnPopoverViewportState(state, event, context).state;
	return state;
}

function describeShown(state: State): string {
	switch (state.shown.kind) {
		case 'never': {
			return 'never';
		}
		case 'hidden':
		case 'showing': {
			return `${state.shown.kind}:${state.shown.trigger}`;
		}
	}
}

function describeMorph(state: State): string {
	switch (state.morph.kind) {
		case 'still': {
			return 'still';
		}
		case 'morphing': {
			return `${state.morph.phase}#${state.morph.run}(${state.morph.previous.snapshot})`;
		}
	}
}

function describeStep(step: BrnPopoverViewportStep<string>): string {
	const { state } = step;
	const payload = state.payload.kind === 'pending' ? `pending(${String(state.payload.stale)})` : 'settled';
	const direction = state.activation.kind === 'activated' ? `"${state.activation.direction}"` : 'none';
	const commands = step.commands.map((command) => `${command.type}#${command.run}`);
	return [describeShown(state), `key ${state.contentKey}`, payload, describeMorph(state), direction, ...commands].join(
		' | ',
	);
}

const onT1 = run([shown(T1, { kind: 'none' })]);
const starting = run([shown(T2, taken('T1 content', true))], onT1);
const ending = run([{ type: 'frame-painted', run: 1 }], starting);
const pendingStill = run([shown(T2, { kind: 'none' }, 'same', 'same')], onT1);
const pendingStarting = run([shown(T2, taken('T1 content', true), 'same', 'same')], onT1);

const rows = {
	never: { state: initialBrnPopoverViewportState<string>(), current: T1 },
	hidden: { state: run([{ type: 'popup-closed' }], onT1), current: T1 },
	'showing still': { state: onT1, current: T1 },
	'showing still, payload pending': { state: pendingStill, current: T2 },
	'showing starting': { state: starting, current: T2 },
	'showing starting, payload pending': { state: pendingStarting, current: T2 },
	'showing ending': { state: ending, current: T2 },
	'closing ending': { state: run([{ type: 'popup-closing' }], ending), current: T2 },
} as const;

type Row = keyof typeof rows;

const columns = {
	'same trigger, content captured': (current: BrnTriggerId) => shown(current, taken('again', true)),
	'other trigger, content and points captured': () => shown(T3, taken('shown content', true)),
	'other trigger, content captured, points not measured': () => shown(T3, taken('shown content', false)),
	'other trigger, nothing captured': () => shown(T3, { kind: 'none' }),
	'other trigger, payload not changed yet': () => shown(T3, taken('shown content', true), 'same', 'same'),
	'shown trigger renamed': (current: BrnTriggerId): Event => ({ type: 'trigger-renamed', from: current, to: T9 }),
	'another trigger renamed': (): Event => ({ type: 'trigger-renamed', from: T3, to: T9 }),
	'owner lost': (): Event => ({ type: 'owner-lost' }),
	'popup closing': (): Event => ({ type: 'popup-closing' }),
	'popup closed': (): Event => ({ type: 'popup-closed' }),
	'payload still the stale one': (): Event => ({ type: 'payload-observed', payload: 'same' }),
	'payload arrived': (): Event => ({ type: 'payload-observed', payload: 'arrived' }),
	'frame painted for run 1': (): Event => ({ type: 'frame-painted', run: 1 }),
	'frame painted for a stale run': (): Event => ({ type: 'frame-painted', run: 0 }),
	'animations finished for run 1': (): Event => ({ type: 'animations-finished', run: 1 }),
	'animations finished for a stale run': (): Event => ({ type: 'animations-finished', run: 0 }),
} as const;

type Column = keyof typeof columns;

const table: { readonly [R in Row]: { readonly [C in Column]: string } } = {
	never: {
		'same trigger, content captured': 'showing:t1 | key 1 | settled | still | none',
		'other trigger, content and points captured': 'showing:t3 | key 1 | settled | still | none',
		'other trigger, content captured, points not measured': 'showing:t3 | key 1 | settled | still | none',
		'other trigger, nothing captured': 'showing:t3 | key 1 | settled | still | none',
		'other trigger, payload not changed yet': 'showing:t3 | key 1 | pending(same) | still | none',
		'shown trigger renamed': 'never | key 0 | settled | still | none',
		'another trigger renamed': 'never | key 0 | settled | still | none',
		'owner lost': 'never | key 0 | settled | still | none',
		'popup closing': 'never | key 0 | settled | still | none',
		'popup closed': 'never | key 0 | settled | still | none',
		'payload still the stale one': 'never | key 0 | settled | still | none',
		'payload arrived': 'never | key 0 | settled | still | none',
		'frame painted for run 1': 'never | key 0 | settled | still | none',
		'frame painted for a stale run': 'never | key 0 | settled | still | none',
		'animations finished for run 1': 'never | key 0 | settled | still | none',
		'animations finished for a stale run': 'never | key 0 | settled | still | none',
	},
	hidden: {
		'same trigger, content captured': 'showing:t1 | key 1 | settled | still | none',
		'other trigger, content and points captured': 'showing:t3 | key 2 | settled | still | none',
		'other trigger, content captured, points not measured': 'showing:t3 | key 2 | settled | still | none',
		'other trigger, nothing captured': 'showing:t3 | key 2 | settled | still | none',
		'other trigger, payload not changed yet': 'showing:t3 | key 2 | pending(same) | still | none',
		'shown trigger renamed': 'hidden:t9 | key 2 | settled | still | none',
		'another trigger renamed': 'hidden:t1 | key 1 | settled | still | none',
		'owner lost': 'hidden:t1 | key 1 | settled | still | none',
		'popup closing': 'hidden:t1 | key 1 | settled | still | none',
		'popup closed': 'hidden:t1 | key 1 | settled | still | none',
		'payload still the stale one': 'hidden:t1 | key 1 | settled | still | none',
		'payload arrived': 'hidden:t1 | key 1 | settled | still | none',
		'frame painted for run 1': 'hidden:t1 | key 1 | settled | still | none',
		'frame painted for a stale run': 'hidden:t1 | key 1 | settled | still | none',
		'animations finished for run 1': 'hidden:t1 | key 1 | settled | still | none',
		'animations finished for a stale run': 'hidden:t1 | key 1 | settled | still | none',
	},
	'showing still': {
		'same trigger, content captured': 'showing:t1 | key 1 | settled | still | none',
		'other trigger, content and points captured':
			'showing:t3 | key 2 | settled | starting#1(shown content) | "right down" | await-frame#1',
		'other trigger, content captured, points not measured':
			'showing:t3 | key 2 | settled | starting#1(shown content) | none | await-frame#1',
		'other trigger, nothing captured': 'showing:t3 | key 2 | settled | still | none',
		'other trigger, payload not changed yet':
			'showing:t3 | key 2 | pending(same) | starting#1(shown content) | "right down" | await-frame#1',
		'shown trigger renamed': 'showing:t9 | key 2 | settled | still | none',
		'another trigger renamed': 'showing:t1 | key 1 | settled | still | none',
		'owner lost': 'showing:t1 | key 1 | settled | still | none',
		'popup closing': 'hidden:t1 | key 1 | settled | still | none',
		'popup closed': 'hidden:t1 | key 1 | settled | still | none',
		'payload still the stale one': 'showing:t1 | key 1 | settled | still | none',
		'payload arrived': 'showing:t1 | key 1 | settled | still | none',
		'frame painted for run 1': 'showing:t1 | key 1 | settled | still | none',
		'frame painted for a stale run': 'showing:t1 | key 1 | settled | still | none',
		'animations finished for run 1': 'showing:t1 | key 1 | settled | still | none',
		'animations finished for a stale run': 'showing:t1 | key 1 | settled | still | none',
	},
	'showing still, payload pending': {
		'same trigger, content captured': 'showing:t2 | key 2 | pending(same) | still | none',
		'other trigger, content and points captured':
			'showing:t3 | key 3 | settled | starting#1(shown content) | "right down" | await-frame#1',
		'other trigger, content captured, points not measured':
			'showing:t3 | key 3 | settled | starting#1(shown content) | none | await-frame#1',
		'other trigger, nothing captured': 'showing:t3 | key 3 | settled | still | none',
		'other trigger, payload not changed yet':
			'showing:t3 | key 3 | pending(same) | starting#1(shown content) | "right down" | await-frame#1',
		'shown trigger renamed': 'showing:t9 | key 3 | pending(same) | still | none',
		'another trigger renamed': 'showing:t2 | key 2 | pending(same) | still | none',
		'owner lost': 'showing:t2 | key 2 | pending(same) | still | none',
		'popup closing': 'hidden:t2 | key 2 | pending(same) | still | none',
		'popup closed': 'hidden:t2 | key 2 | pending(same) | still | none',
		'payload still the stale one': 'showing:t2 | key 2 | pending(same) | still | none',
		'payload arrived': 'showing:t2 | key 3 | settled | still | none',
		'frame painted for run 1': 'showing:t2 | key 2 | pending(same) | still | none',
		'frame painted for a stale run': 'showing:t2 | key 2 | pending(same) | still | none',
		'animations finished for run 1': 'showing:t2 | key 2 | pending(same) | still | none',
		'animations finished for a stale run': 'showing:t2 | key 2 | pending(same) | still | none',
	},
	'showing starting': {
		'same trigger, content captured': 'showing:t2 | key 2 | settled | starting#1(T1 content) | "right down"',
		'other trigger, content and points captured':
			'showing:t3 | key 3 | settled | starting#2(shown content) | "right down" | await-frame#2',
		'other trigger, content captured, points not measured':
			'showing:t3 | key 3 | settled | starting#2(shown content) | "right down" | await-frame#2',
		'other trigger, nothing captured':
			'showing:t3 | key 3 | settled | starting#2(T1 content) | "right down" | await-frame#2',
		'other trigger, payload not changed yet':
			'showing:t3 | key 3 | pending(same) | starting#2(shown content) | "right down" | await-frame#2',
		'shown trigger renamed': 'showing:t9 | key 3 | settled | starting#2(T1 content) | "right down" | await-frame#2',
		'another trigger renamed': 'showing:t2 | key 2 | settled | starting#1(T1 content) | "right down"',
		'owner lost': 'showing:t2 | key 2 | settled | starting#1(T1 content) | "right down"',
		'popup closing': 'hidden:t2 | key 2 | settled | starting#1(T1 content) | "right down"',
		'popup closed': 'hidden:t2 | key 2 | settled | still | "right down"',
		'payload still the stale one': 'showing:t2 | key 2 | settled | starting#1(T1 content) | "right down"',
		'payload arrived': 'showing:t2 | key 2 | settled | starting#1(T1 content) | "right down"',
		'frame painted for run 1':
			'showing:t2 | key 2 | settled | ending#1(T1 content) | "right down" | await-animations#1',
		'frame painted for a stale run': 'showing:t2 | key 2 | settled | starting#1(T1 content) | "right down"',
		'animations finished for run 1': 'showing:t2 | key 2 | settled | starting#1(T1 content) | "right down"',
		'animations finished for a stale run': 'showing:t2 | key 2 | settled | starting#1(T1 content) | "right down"',
	},
	'showing starting, payload pending': {
		'same trigger, content captured': 'showing:t2 | key 2 | pending(same) | starting#1(T1 content) | "right down"',
		'other trigger, content and points captured':
			'showing:t3 | key 3 | settled | starting#2(shown content) | "right down" | await-frame#2',
		'other trigger, content captured, points not measured':
			'showing:t3 | key 3 | settled | starting#2(shown content) | "right down" | await-frame#2',
		'other trigger, nothing captured':
			'showing:t3 | key 3 | settled | starting#2(T1 content) | "right down" | await-frame#2',
		'other trigger, payload not changed yet':
			'showing:t3 | key 3 | pending(same) | starting#2(shown content) | "right down" | await-frame#2',
		'shown trigger renamed':
			'showing:t9 | key 3 | pending(same) | starting#2(T1 content) | "right down" | await-frame#2',
		'another trigger renamed': 'showing:t2 | key 2 | pending(same) | starting#1(T1 content) | "right down"',
		'owner lost': 'showing:t2 | key 2 | pending(same) | starting#1(T1 content) | "right down"',
		'popup closing': 'hidden:t2 | key 2 | pending(same) | starting#1(T1 content) | "right down"',
		'popup closed': 'hidden:t2 | key 2 | pending(same) | still | "right down"',
		'payload still the stale one': 'showing:t2 | key 2 | pending(same) | starting#1(T1 content) | "right down"',
		'payload arrived': 'showing:t2 | key 3 | settled | starting#2(T1 content) | "right down" | await-frame#2',
		'frame painted for run 1':
			'showing:t2 | key 2 | pending(same) | ending#1(T1 content) | "right down" | await-animations#1',
		'frame painted for a stale run': 'showing:t2 | key 2 | pending(same) | starting#1(T1 content) | "right down"',
		'animations finished for run 1': 'showing:t2 | key 2 | pending(same) | starting#1(T1 content) | "right down"',
		'animations finished for a stale run': 'showing:t2 | key 2 | pending(same) | starting#1(T1 content) | "right down"',
	},
	'showing ending': {
		'same trigger, content captured': 'showing:t2 | key 2 | settled | ending#1(T1 content) | "right down"',
		'other trigger, content and points captured':
			'showing:t3 | key 3 | settled | starting#2(shown content) | "right down" | await-frame#2',
		'other trigger, content captured, points not measured':
			'showing:t3 | key 3 | settled | starting#2(shown content) | "right down" | await-frame#2',
		'other trigger, nothing captured':
			'showing:t3 | key 3 | settled | starting#2(T1 content) | "right down" | await-frame#2',
		'other trigger, payload not changed yet':
			'showing:t3 | key 3 | pending(same) | starting#2(shown content) | "right down" | await-frame#2',
		'shown trigger renamed': 'showing:t9 | key 3 | settled | starting#2(T1 content) | "right down" | await-frame#2',
		'another trigger renamed': 'showing:t2 | key 2 | settled | ending#1(T1 content) | "right down"',
		'owner lost': 'showing:t2 | key 2 | settled | ending#1(T1 content) | "right down"',
		'popup closing': 'hidden:t2 | key 2 | settled | ending#1(T1 content) | "right down"',
		'popup closed': 'hidden:t2 | key 2 | settled | still | "right down"',
		'payload still the stale one': 'showing:t2 | key 2 | settled | ending#1(T1 content) | "right down"',
		'payload arrived': 'showing:t2 | key 2 | settled | ending#1(T1 content) | "right down"',
		'frame painted for run 1': 'showing:t2 | key 2 | settled | ending#1(T1 content) | "right down"',
		'frame painted for a stale run': 'showing:t2 | key 2 | settled | ending#1(T1 content) | "right down"',
		'animations finished for run 1': 'showing:t2 | key 2 | settled | still | "right down"',
		'animations finished for a stale run': 'showing:t2 | key 2 | settled | ending#1(T1 content) | "right down"',
	},
	'closing ending': {
		'same trigger, content captured': 'showing:t2 | key 2 | settled | ending#1(T1 content) | "right down"',
		'other trigger, content and points captured':
			'showing:t3 | key 3 | settled | starting#2(T1 content) | "right down" | await-frame#2',
		'other trigger, content captured, points not measured':
			'showing:t3 | key 3 | settled | starting#2(T1 content) | "right down" | await-frame#2',
		'other trigger, nothing captured':
			'showing:t3 | key 3 | settled | starting#2(T1 content) | "right down" | await-frame#2',
		'other trigger, payload not changed yet':
			'showing:t3 | key 3 | pending(same) | starting#2(T1 content) | "right down" | await-frame#2',
		'shown trigger renamed': 'hidden:t9 | key 3 | settled | starting#2(T1 content) | "right down" | await-frame#2',
		'another trigger renamed': 'hidden:t2 | key 2 | settled | ending#1(T1 content) | "right down"',
		'owner lost': 'hidden:t2 | key 2 | settled | ending#1(T1 content) | "right down"',
		'popup closing': 'hidden:t2 | key 2 | settled | ending#1(T1 content) | "right down"',
		'popup closed': 'hidden:t2 | key 2 | settled | still | "right down"',
		'payload still the stale one': 'hidden:t2 | key 2 | settled | ending#1(T1 content) | "right down"',
		'payload arrived': 'hidden:t2 | key 2 | settled | ending#1(T1 content) | "right down"',
		'frame painted for run 1': 'hidden:t2 | key 2 | settled | ending#1(T1 content) | "right down"',
		'frame painted for a stale run': 'hidden:t2 | key 2 | settled | ending#1(T1 content) | "right down"',
		'animations finished for run 1': 'hidden:t2 | key 2 | settled | still | "right down"',
		'animations finished for a stale run': 'hidden:t2 | key 2 | settled | ending#1(T1 content) | "right down"',
	},
};

describe('brnPopoverViewport model', () => {
	describe.each(Object.keys(rows) as Row[])('from %s', (row) => {
		it('decides every column, and no other', () => {
			expect(Object.keys(table[row]).sort()).toEqual(Object.keys(columns).sort());
		});

		it.each(Object.keys(columns) as Column[])('%s gives the listed state and commands', (column) => {
			const { state, current } = rows[row];
			const step = nextBrnPopoverViewportState(state, columns[column](current), context);
			expect(describeStep(step)).toEqual(table[row][column]);
		});
	});

	it('remounts once for a late payload, and not again when the payload changes back', () => {
		const arrived = run([{ type: 'payload-observed', payload: 'arrived' }], pendingStill);
		const back = run([{ type: 'payload-observed', payload: 'same' }], arrived);
		expect([pendingStill.contentKey, arrived.contentKey, back.contentKey]).toEqual([2, 3, 3]);
	});

	it('names the direction with the tolerance it is given', () => {
		const five = brnPx(5);
		expect(brnPopoverViewportActivationDirection(point(0, 0), point(5, -5), five)).toBe(' ');
		expect(brnPopoverViewportActivationDirection(point(0, 0), point(6, -6), five)).toBe('right up');
		expect(brnPopoverViewportActivationDirection(point(10, 10), point(0, 20), five)).toBe('left down');
		expect(brnPopoverViewportActivationDirection(point(0, 0), point(6, -6), brnPx(10))).toBe(' ');
	});
});
