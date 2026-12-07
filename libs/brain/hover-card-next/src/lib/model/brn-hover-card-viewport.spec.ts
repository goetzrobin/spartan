import { toBrnTriggerId } from '@spartan-ng/brain/popover-next';
import {
	type BrnHoverCardViewportCommand,
	type BrnHoverCardViewportEvent,
	type BrnHoverCardViewportState,
	brnHoverCardActivationDirection,
	initialBrnHoverCardViewportState,
	nextBrnHoverCardViewportState,
} from './brn-hover-card-viewport';
import {
	brnHoverCardAnchorTrigger,
	brnHoverCardContentKey,
	brnHoverCardViewportDirection,
	brnHoverCardViewportView,
} from './brn-hover-card-viewport-view';

type State = BrnHoverCardViewportState<string>;
type Event = BrnHoverCardViewportEvent<string>;
type Row = 'empty' | 'still' | 'still/payload-pending' | 'still/unanchored' | 'morphing/starting' | 'morphing/ending';
type Column =
	| 'content-rendered/same'
	| 'content-rendered/new-payload'
	| 'content-rendered/other-trigger'
	| 'content-rendered/unanchored'
	| 'content-closed'
	| 'starting-style-committed/current'
	| 'starting-style-committed/stale'
	| 'animations-finished/current'
	| 'animations-finished/stale';
type Outcome = readonly [Row, ...BrnHoverCardViewportCommand['type'][]];

const T1 = toBrnTriggerId('t1');
const T2 = toBrnTriggerId('t2');
const size = { width: 120, height: 40 };
const centers = { t1: { x: 0, y: 0 }, t2: { x: 190, y: 90 } };

function centerOf(trigger: typeof T1 | null) {
	return trigger === null ? null : centers[trigger === T1 ? 't1' : 't2'];
}

function rendered(
	trigger: typeof T1 | null = T1,
	payload: unknown = 'one',
	snapshot = `${trigger}:${String(payload)}`,
): Event {
	const previousCenter = trigger === T2 ? centers.t1 : trigger === T1 ? centers.t2 : null;
	return { type: 'content-rendered', trigger, center: centerOf(trigger), previousCenter, payload, snapshot, size };
}

function after(...events: Event[]): State {
	let state = initialBrnHoverCardViewportState<string>();
	for (const event of events) state = nextBrnHoverCardViewportState(state, event).state;
	return state;
}

function rowOf(state: State): Row {
	switch (state.kind) {
		case 'empty': {
			return 'empty';
		}
		case 'still': {
			if (state.shown.trigger === null) return 'still/unanchored';
			return state.shown.payloadPending ? 'still/payload-pending' : 'still';
		}
		case 'morphing': {
			return `morphing/${state.phase}`;
		}
	}
}

const starts: { readonly [Key in Row]: State } = {
	empty: after(),
	still: after(rendered()),
	'still/payload-pending': after(
		rendered(),
		rendered(T2, 'one'),
		{ type: 'starting-style-committed', morph: 1 },
		{ type: 'animations-finished', morph: 1 },
	),
	'still/unanchored': after(rendered(null)),
	'morphing/starting': after(rendered(), rendered(T2, 'two')),
	'morphing/ending': after(rendered(), rendered(T2, 'two'), { type: 'starting-style-committed', morph: 1 }),
};

function eventFor(column: Column, state: State): Event {
	const shown = state.kind === 'empty' ? null : state.shown;
	const trigger = shown === null ? T1 : shown.trigger;
	const payload = shown === null ? 'one' : shown.payload;
	switch (column) {
		case 'content-rendered/same': {
			return rendered(trigger, payload);
		}
		case 'content-rendered/new-payload': {
			return rendered(trigger, 'late');
		}
		case 'content-rendered/other-trigger': {
			return rendered(trigger === T1 ? T2 : T1, 'other');
		}
		case 'content-rendered/unanchored': {
			return rendered(null, payload);
		}
		case 'content-closed': {
			return { type: 'content-closed' };
		}
		case 'starting-style-committed/current': {
			return { type: 'starting-style-committed', morph: state.morphs };
		}
		case 'starting-style-committed/stale': {
			return { type: 'starting-style-committed', morph: state.morphs - 1 };
		}
		case 'animations-finished/current': {
			return { type: 'animations-finished', morph: state.morphs };
		}
		case 'animations-finished/stale': {
			return { type: 'animations-finished', morph: state.morphs - 1 };
		}
	}
}

const table: { readonly [R in Row]: { readonly [C in Column]: Outcome } } = {
	empty: {
		'content-rendered/same': ['still'],
		'content-rendered/new-payload': ['still'],
		'content-rendered/other-trigger': ['still'],
		'content-rendered/unanchored': ['still/unanchored'],
		'content-closed': ['empty'],
		'starting-style-committed/current': ['empty'],
		'starting-style-committed/stale': ['empty'],
		'animations-finished/current': ['empty'],
		'animations-finished/stale': ['empty'],
	},
	still: {
		'content-rendered/same': ['still'],
		'content-rendered/new-payload': ['still'],
		'content-rendered/other-trigger': ['morphing/starting', 'commit-starting-style'],
		'content-rendered/unanchored': ['still/unanchored'],
		'content-closed': ['empty'],
		'starting-style-committed/current': ['still'],
		'starting-style-committed/stale': ['still'],
		'animations-finished/current': ['still'],
		'animations-finished/stale': ['still'],
	},
	'still/payload-pending': {
		'content-rendered/same': ['still/payload-pending'],
		'content-rendered/new-payload': ['still'],
		'content-rendered/other-trigger': ['morphing/starting', 'commit-starting-style'],
		'content-rendered/unanchored': ['still/unanchored'],
		'content-closed': ['empty'],
		'starting-style-committed/current': ['still/payload-pending'],
		'starting-style-committed/stale': ['still/payload-pending'],
		'animations-finished/current': ['still/payload-pending'],
		'animations-finished/stale': ['still/payload-pending'],
	},
	'still/unanchored': {
		'content-rendered/same': ['still/unanchored'],
		'content-rendered/new-payload': ['still/unanchored'],
		'content-rendered/other-trigger': ['still'],
		'content-rendered/unanchored': ['still/unanchored'],
		'content-closed': ['empty'],
		'starting-style-committed/current': ['still/unanchored'],
		'starting-style-committed/stale': ['still/unanchored'],
		'animations-finished/current': ['still/unanchored'],
		'animations-finished/stale': ['still/unanchored'],
	},
	'morphing/starting': {
		'content-rendered/same': ['morphing/starting'],
		'content-rendered/new-payload': ['morphing/starting'],
		'content-rendered/other-trigger': ['morphing/starting', 'commit-starting-style'],
		'content-rendered/unanchored': ['still/unanchored'],
		'content-closed': ['empty'],
		'starting-style-committed/current': ['morphing/ending', 'await-animations'],
		'starting-style-committed/stale': ['morphing/starting'],
		'animations-finished/current': ['morphing/starting'],
		'animations-finished/stale': ['morphing/starting'],
	},
	'morphing/ending': {
		'content-rendered/same': ['morphing/ending'],
		'content-rendered/new-payload': ['morphing/ending'],
		'content-rendered/other-trigger': ['morphing/starting', 'commit-starting-style'],
		'content-rendered/unanchored': ['still/unanchored'],
		'content-closed': ['empty'],
		'starting-style-committed/current': ['morphing/ending'],
		'starting-style-committed/stale': ['morphing/ending'],
		'animations-finished/current': ['still'],
		'animations-finished/stale': ['morphing/ending'],
	},
};

describe('hover card viewport transition table', () => {
	for (const [row, columns] of Object.entries(table) as [Row, Record<Column, Outcome>][]) {
		for (const [column, outcome] of Object.entries(columns) as [Column, Outcome][]) {
			it(`${row} + ${column} -> ${outcome.join(', ')}`, () => {
				const state = starts[row];
				expect(rowOf(state)).toBe(row);
				const step = nextBrnHoverCardViewportState(state, eventFor(column, state));
				expect([rowOf(step.state), ...step.commands.map((command) => command.type)]).toEqual(outcome);
			});
		}
	}
});

describe('hover card viewport model', () => {
	it('freezes the content and size the previous trigger showed when another trigger takes over', () => {
		const state = after(rendered(T1, 'one', 'first'), rendered(T2, 'two', 'second'));
		expect(state.kind === 'morphing' && state.previous).toEqual({ snapshot: 'first', size });
		expect(state.kind === 'morphing' && state.shown.snapshot).toBe('second');
	});

	it('freezes the content in the middle of a morph when a third trigger takes over', () => {
		const state = after(rendered(T1, 'one', 'first'), rendered(T2, 'two', 'second'), rendered(T1, 'three', 'third'));
		expect(state.kind === 'morphing' && state.previous.snapshot).toBe('second');
		expect(state.morphs).toBe(2);
	});

	it('remounts the current content once when the payload of a new trigger arrives late', () => {
		const pending = after(rendered(T1, null), rendered(T2, null));
		expect(pending.remounts).toBe(0);
		const arrived = nextBrnHoverCardViewportState(pending, rendered(T2, 'ready')).state;
		expect(arrived.remounts).toBe(1);
		expect(arrived.kind === 'morphing' && arrived.phase).toBe('starting');
		const again = nextBrnHoverCardViewportState(arrived, rendered(T2, 'again')).state;
		expect(again.remounts).toBe(1);
	});

	it('does not morph after a close, so the next open starts still', () => {
		const state = after(rendered(T1), { type: 'content-closed' }, rendered(T2));
		expect(state.kind).toBe('still');
	});

	it('shows the morph from the render in which the engine switched, before the content was measured', () => {
		const still = after(rendered(T1, 'one', 'first'));
		expect(brnHoverCardViewportView(still, T1)).toEqual({ kind: 'plain' });
		expect(brnHoverCardViewportView(still, null)).toEqual({ kind: 'plain' });
		expect(brnHoverCardViewportView(still, T2)).toEqual({
			kind: 'morph',
			previous: { trigger: T1, payload: 'one', payloadPending: false, snapshot: 'first', size },
			phase: 'starting',
		});
		expect(brnHoverCardViewportView(after(), T2)).toEqual({ kind: 'plain' });
		expect(brnHoverCardViewportView(after(rendered(null)), T2)).toEqual({ kind: 'plain' });
		const morphing = after(rendered(T1, 'one', 'first'), rendered(T2, 'two', 'second'));
		expect(brnHoverCardViewportView(morphing, T2)).toEqual({
			kind: 'morph',
			previous: { snapshot: 'first', size },
			phase: 'starting',
		});
		expect(brnHoverCardViewportView(morphing, T1)).toMatchObject({ kind: 'morph', phase: 'starting' });
	});

	it('keeps the content when the card stays open without a trigger, and does not morph to or from it', () => {
		const unanchored = after(rendered(T1, 'one', 'first'), rendered(null, 'one', 'kept'));
		expect(unanchored.kind === 'still' && unanchored.shown.snapshot).toBe('kept');
		expect(unanchored.remounts).toBe(0);
		expect(nextBrnHoverCardViewportState(unanchored, rendered(T2)).state.kind).toBe('still');
	});

	it('takes the activation direction from the two centres measured in the same render', () => {
		const state = after(rendered(T1), {
			type: 'content-rendered',
			trigger: T2,
			center: { x: 190, y: 90 },
			previousCenter: { x: 500, y: 500 },
			payload: 'two',
			snapshot: 'second',
			size,
		});
		expect(brnHoverCardViewportDirection(state)).toBe('left up');
	});

	it('measures the activation direction from the trigger centres and keeps it after the morph', () => {
		const morphing = after(rendered(T1), rendered(T2, 'two'));
		expect(brnHoverCardViewportDirection(morphing)).toBe('right down');
		const settled = after(
			rendered(T1),
			rendered(T2, 'two'),
			{ type: 'starting-style-committed', morph: 1 },
			{
				type: 'animations-finished',
				morph: 1,
			},
		);
		expect(brnHoverCardViewportDirection(settled)).toBe('right down');
		expect(brnHoverCardViewportDirection(after(rendered(T1)))).toBeNull();
		expect(brnHoverCardViewportDirection(after(rendered(T1), rendered(T2), { type: 'content-closed' }))).toBeNull();
	});

	it('anchors to the removed trigger while a program owner keeps the card open for it', () => {
		const open = {
			kind: 'open',
			owner: { kind: 'program', trigger: null, fallback: null, removed: T1 },
			closeRequested: null,
			entering: false,
			switchedFrom: null,
			modality: { focus: 'free', blocksPage: false },
			mode: { kind: 'pinned', since: 'program', pendingOpen: null },
		} as const;
		expect(brnHoverCardAnchorTrigger(open)).toBe(T1);
		expect(brnHoverCardAnchorTrigger({ ...open, owner: { kind: 'trigger', trigger: T2, input: 'mouse' } })).toBe(T2);
		expect(
			brnHoverCardAnchorTrigger({
				kind: 'closed',
				openRequested: null,
				lastReason: null,
				lastTrigger: T1,
				kept: false,
				pendingOpen: null,
			}),
		).toBeNull();
	});

	it('keys the current container by trigger and late-payload remounts', () => {
		expect(brnHoverCardContentKey(after(), null)).toBe(':0');
		expect(brnHoverCardContentKey(after(rendered(T1, null), rendered(T2, null), rendered(T2, 'x')), T2)).toBe('t2:1');
	});

	it('names the activation direction per axis, ignoring moves of 5px or less', () => {
		expect(brnHoverCardActivationDirection({ x: 0, y: 0 }, { x: 190, y: 90 })).toBe('right down');
		expect(brnHoverCardActivationDirection({ x: 190, y: 90 }, { x: 0, y: 0 })).toBe('left up');
		expect(brnHoverCardActivationDirection({ x: 0, y: 0 }, { x: 5, y: -6 })).toBe(' up');
		expect(brnHoverCardActivationDirection({ x: 0, y: 0 }, { x: -6, y: 5 })).toBe('left ');
	});
});
