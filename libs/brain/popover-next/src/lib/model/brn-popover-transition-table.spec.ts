import { commands } from 'vitest/browser';
import { brnDefaultContext } from './brn-popover-context';
import {
	type BrnFocusScope,
	type BrnHoverPhase,
	type BrnPopoverCommand,
	type BrnPopoverContext,
	type BrnPopoverEvent,
	type BrnPopoverMode,
	type BrnPopoverState,
	toBrnTriggerId,
} from './brn-popover-model';
import { initialBrnPopoverState, nextBrnPopoverState } from './brn-popover-transition';

type StateKind = BrnPopoverState['kind'];
type Row =
	| Exclude<StateKind, 'open'>
	| `open/${Extract<BrnPopoverMode, { kind: 'hovering' }>['kind']}/${BrnHoverPhase}`
	| `open/${Extract<BrnPopoverMode, { kind: 'pinned' }>['kind']}/${BrnFocusScope}`;
type EventType = BrnPopoverEvent['type'];
type CommandType = BrnPopoverCommand['type'];
type Outcome = readonly [Row, ...CommandType[]];
type EventOf<Type extends EventType> = Extract<BrnPopoverEvent, { type: Type }>;

interface Start {
	readonly context: BrnPopoverContext;
	readonly state: BrnPopoverState;
}

const T1 = toBrnTriggerId('t1');
const T2 = toBrnTriggerId('t2');
const free = brnDefaultContext(false);
const trapping: BrnPopoverContext = { ...free, modal: 'trap-focus' };

function rowOf(state: BrnPopoverState): Row {
	switch (state.kind) {
		case 'closed':
		case 'closing':
		case 'destroyed': {
			return state.kind;
		}
		case 'open': {
			switch (state.mode.kind) {
				case 'hovering': {
					return `open/hovering/${state.mode.phase}`;
				}
				case 'pinned': {
					return `open/pinned/${state.modality.focus}`;
				}
			}
		}
	}
}

function after(context: BrnPopoverContext, ...sent: BrnPopoverEvent[]): Start {
	let state = initialBrnPopoverState(false, context);
	for (const event of sent) state = nextBrnPopoverState(state, event, context).state;
	return { context, state };
}

const press: EventOf<'trigger-press'> = { type: 'trigger-press', trigger: T1, input: 'mouse' };
const enter: EventOf<'hover-enter'> = { type: 'hover-enter', trigger: T1, delay: 300 };
const hoverOpen: EventOf<'timer-elapsed'> = { type: 'timer-elapsed', timer: 'hover-open', trigger: T1 };
const leave: EventOf<'hover-leave'> = { type: 'hover-leave', closeDelay: 0 };

const starts: { readonly [Key in Row]: Start } = {
	closed: after(free),
	'open/hovering/impatient': after(free, enter, hoverOpen),
	'open/hovering/patient': after(free, enter, hoverOpen, {
		type: 'timer-elapsed',
		timer: 'patient-click',
		trigger: null,
	}),
	'open/hovering/leaving': after(free, enter, hoverOpen, leave),
	'open/pinned/free': after(free, press),
	'open/pinned/trapped': after(trapping, press),
	closing: after(free, press, { type: 'escape-key' }),
	destroyed: after(free, { type: 'destroyed' }),
};

const events: { readonly [Type in EventType]: EventOf<Type> } = {
	'trigger-press': press,
	'outside-press': { type: 'outside-press', onFocusable: false },
	'escape-key': { type: 'escape-key' },
	'close-press': { type: 'close-press' },
	'focus-out': { type: 'focus-out' },
	'focus-guard': { type: 'focus-guard', guard: 'after-popup' },
	scroll: { type: 'scroll' },
	'trigger-removed': { type: 'trigger-removed', trigger: T1 },
	'owner-gone': { type: 'owner-gone', trigger: T1 },
	'trigger-renamed': { type: 'trigger-renamed', from: T1, to: T2 },
	'trigger-recycled': { type: 'trigger-recycled', trigger: T1, kept: false },
	'program-open': { type: 'program-open', trigger: T2 },
	'program-close': { type: 'program-close' },
	'open-input': { type: 'open-input', open: false },
	'trigger-id-input': { type: 'trigger-id-input', trigger: T2 },
	hold: { type: 'hold' },
	'enter-started': { type: 'enter-started' },
	'enter-finished': { type: 'enter-finished' },
	'exit-finished': { type: 'exit-finished' },
	'close-parts-changed': { type: 'close-parts-changed' },
	'hover-enter': enter,
	'hover-move': { type: 'hover-move', trigger: T1, delay: 300 },
	'popup-press': { type: 'popup-press' },
	'hover-leave': leave,
	'timer-elapsed': hoverOpen,
	unmount: { type: 'unmount' },
	'content-removed': { type: 'content-removed' },
	destroyed: { type: 'destroyed' },
};

const table: { readonly [Key in Row]: { readonly [Type in EventType]: Outcome } } = {
	closed: {
		'trigger-press': ['open/pinned/free', 'mount-view', 'start-positioning', 'enter-tree', 'focus'],
		'outside-press': ['closed'],
		'escape-key': ['closed'],
		'close-press': ['closed'],
		'focus-out': ['closed'],
		'focus-guard': ['closed'],
		scroll: ['closed'],
		'trigger-removed': ['closed'],
		'owner-gone': ['closed'],
		'trigger-renamed': ['closed'],
		'trigger-recycled': ['closed'],
		'program-open': ['open/pinned/free', 'mount-view', 'start-positioning', 'enter-tree', 'focus'],
		'program-close': ['closed'],
		'open-input': ['closed'],
		'trigger-id-input': ['closed'],
		hold: ['closed'],
		'enter-started': ['closed'],
		'enter-finished': ['closed'],
		'exit-finished': ['closed'],
		'close-parts-changed': ['closed'],
		'hover-enter': ['closed', 'start-timer'],
		'hover-move': ['closed'],
		'popup-press': ['closed'],
		'hover-leave': ['closed', 'cancel-timer'],
		'timer-elapsed': ['closed'],
		unmount: ['closed'],
		'content-removed': ['closed'],
		destroyed: ['destroyed'],
	},
	'open/hovering/impatient': {
		'trigger-press': ['open/pinned/free', 'cancel-timer', 'cancel-timer', 'cancel-timer', 'cancel-timer'],
		'outside-press': ['closing', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'escape-key': ['closing', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'close-press': ['closing', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'focus-out': ['open/hovering/impatient'],
		'focus-guard': ['closing', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		scroll: ['open/hovering/impatient'],
		'trigger-removed': ['open/hovering/impatient'],
		'owner-gone': ['closing', 'leave-tree', 'cancel-timer', 'cancel-timer'],
		'trigger-renamed': ['open/hovering/impatient'],
		'trigger-recycled': ['open/hovering/impatient'],
		'program-open': ['open/pinned/free', 'start-positioning', 'cancel-timer', 'cancel-timer'],
		'program-close': ['closing', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'open-input': ['closing', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'trigger-id-input': ['open/hovering/impatient', 'start-positioning'],
		hold: ['open/hovering/impatient'],
		'enter-started': ['open/hovering/impatient'],
		'enter-finished': ['open/hovering/impatient', 'emit-change-complete'],
		'exit-finished': ['open/hovering/impatient'],
		'close-parts-changed': ['open/hovering/impatient'],
		'hover-enter': ['open/hovering/impatient'],
		'hover-move': ['open/hovering/impatient'],
		'popup-press': ['open/pinned/free', 'cancel-timer', 'cancel-timer', 'cancel-timer', 'cancel-timer'],
		'hover-leave': ['open/hovering/leaving', 'cancel-timer', 'start-timer'],
		'timer-elapsed': ['open/hovering/impatient'],
		unmount: ['open/hovering/impatient'],
		'content-removed': ['closing', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		destroyed: ['destroyed', 'leave-tree', 'stop-positioning', 'unmount-view', 'cancel-timer', 'cancel-timer'],
	},
	'open/hovering/patient': {
		'trigger-press': ['closing', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'outside-press': ['closing', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'escape-key': ['closing', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'close-press': ['closing', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'focus-out': ['open/hovering/patient'],
		'focus-guard': ['closing', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		scroll: ['open/hovering/patient'],
		'trigger-removed': ['open/hovering/patient'],
		'owner-gone': ['closing', 'leave-tree', 'cancel-timer', 'cancel-timer'],
		'trigger-renamed': ['open/hovering/patient'],
		'trigger-recycled': ['open/hovering/patient'],
		'program-open': ['open/pinned/free', 'start-positioning', 'cancel-timer', 'cancel-timer'],
		'program-close': ['closing', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'open-input': ['closing', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'trigger-id-input': ['open/hovering/patient', 'start-positioning'],
		hold: ['open/hovering/patient'],
		'enter-started': ['open/hovering/patient'],
		'enter-finished': ['open/hovering/patient', 'emit-change-complete'],
		'exit-finished': ['open/hovering/patient'],
		'close-parts-changed': ['open/hovering/patient'],
		'hover-enter': ['open/hovering/patient'],
		'hover-move': ['open/hovering/patient'],
		'popup-press': ['open/pinned/free', 'cancel-timer', 'cancel-timer', 'cancel-timer', 'cancel-timer'],
		'hover-leave': ['open/hovering/leaving', 'cancel-timer', 'start-timer'],
		'timer-elapsed': ['open/hovering/patient'],
		unmount: ['open/hovering/patient'],
		'content-removed': ['closing', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		destroyed: ['destroyed', 'leave-tree', 'stop-positioning', 'unmount-view', 'cancel-timer', 'cancel-timer'],
	},
	'open/hovering/leaving': {
		'trigger-press': ['open/pinned/free', 'cancel-timer', 'cancel-timer', 'cancel-timer', 'cancel-timer'],
		'outside-press': ['closing', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'escape-key': ['closing', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'close-press': ['closing', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'focus-out': ['open/hovering/leaving'],
		'focus-guard': ['closing', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		scroll: ['open/hovering/leaving'],
		'trigger-removed': ['open/hovering/leaving'],
		'owner-gone': ['closing', 'leave-tree', 'cancel-timer', 'cancel-timer'],
		'trigger-renamed': ['open/hovering/leaving'],
		'trigger-recycled': ['open/hovering/leaving'],
		'program-open': ['open/pinned/free', 'start-positioning', 'cancel-timer', 'cancel-timer'],
		'program-close': ['closing', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'open-input': ['closing', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'trigger-id-input': ['open/hovering/leaving', 'start-positioning'],
		hold: ['open/hovering/leaving'],
		'enter-started': ['open/hovering/leaving'],
		'enter-finished': ['open/hovering/leaving', 'emit-change-complete'],
		'exit-finished': ['open/hovering/leaving'],
		'close-parts-changed': ['open/hovering/leaving'],
		'hover-enter': ['open/hovering/impatient', 'cancel-timer', 'start-timer'],
		'hover-move': ['open/hovering/leaving'],
		'popup-press': ['open/pinned/free', 'cancel-timer', 'cancel-timer', 'cancel-timer', 'cancel-timer'],
		'hover-leave': ['open/hovering/leaving', 'cancel-timer'],
		'timer-elapsed': ['open/hovering/leaving'],
		unmount: ['open/hovering/leaving'],
		'content-removed': ['closing', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		destroyed: ['destroyed', 'leave-tree', 'stop-positioning', 'unmount-view', 'cancel-timer', 'cancel-timer'],
	},
	'open/pinned/free': {
		'trigger-press': ['closing', 'leave-tree', 'focus'],
		'outside-press': ['closing', 'leave-tree', 'focus'],
		'escape-key': ['closing', 'leave-tree', 'focus'],
		'close-press': ['closing', 'leave-tree', 'focus'],
		'focus-out': ['closing', 'leave-tree'],
		'focus-guard': ['closing', 'leave-tree', 'focus'],
		scroll: ['open/pinned/free'],
		'trigger-removed': ['open/pinned/free'],
		'owner-gone': ['closing', 'leave-tree'],
		'trigger-renamed': ['open/pinned/free'],
		'trigger-recycled': ['open/pinned/free'],
		'program-open': ['open/pinned/free', 'start-positioning'],
		'program-close': ['closing', 'leave-tree', 'focus'],
		'open-input': ['closing', 'leave-tree', 'focus'],
		'trigger-id-input': ['open/pinned/free', 'start-positioning'],
		hold: ['open/pinned/free'],
		'enter-started': ['open/pinned/free'],
		'enter-finished': ['open/pinned/free', 'emit-change-complete'],
		'exit-finished': ['open/pinned/free'],
		'close-parts-changed': ['open/pinned/free', 'restore-outside'],
		'hover-enter': ['open/pinned/free'],
		'hover-move': ['open/pinned/free'],
		'popup-press': ['open/pinned/free'],
		'hover-leave': ['open/pinned/free', 'cancel-timer'],
		'timer-elapsed': ['open/pinned/free'],
		unmount: ['open/pinned/free'],
		'content-removed': ['closing', 'leave-tree', 'focus'],
		destroyed: ['destroyed', 'leave-tree', 'stop-positioning', 'unmount-view'],
	},
	'open/pinned/trapped': {
		'trigger-press': ['closing', 'leave-tree', 'restore-outside', 'focus'],
		'outside-press': ['closing', 'leave-tree', 'restore-outside', 'focus'],
		'escape-key': ['closing', 'leave-tree', 'restore-outside', 'focus'],
		'close-press': ['closing', 'leave-tree', 'restore-outside', 'focus'],
		'focus-out': ['open/pinned/trapped'],
		'focus-guard': ['open/pinned/trapped', 'focus'],
		scroll: ['open/pinned/trapped'],
		'trigger-removed': ['open/pinned/trapped'],
		'owner-gone': ['closing', 'leave-tree', 'restore-outside'],
		'trigger-renamed': ['open/pinned/trapped'],
		'trigger-recycled': ['open/pinned/trapped'],
		'program-open': ['open/pinned/trapped', 'start-positioning'],
		'program-close': ['closing', 'leave-tree', 'restore-outside', 'focus'],
		'open-input': ['closing', 'leave-tree', 'restore-outside', 'focus'],
		'trigger-id-input': ['open/pinned/trapped', 'start-positioning'],
		hold: ['open/pinned/trapped'],
		'enter-started': ['open/pinned/trapped'],
		'enter-finished': ['open/pinned/trapped', 'emit-change-complete'],
		'exit-finished': ['open/pinned/trapped'],
		'close-parts-changed': ['open/pinned/trapped', 'make-outside-inert'],
		'hover-enter': ['open/pinned/trapped'],
		'hover-move': ['open/pinned/trapped'],
		'popup-press': ['open/pinned/trapped'],
		'hover-leave': ['open/pinned/trapped', 'cancel-timer'],
		'timer-elapsed': ['open/pinned/trapped'],
		unmount: ['open/pinned/trapped'],
		'content-removed': ['closing', 'leave-tree', 'restore-outside', 'focus'],
		destroyed: ['destroyed', 'leave-tree', 'restore-outside', 'stop-positioning', 'unmount-view'],
	},
	closing: {
		'trigger-press': ['open/pinned/free', 'enter-tree', 'focus'],
		'outside-press': ['closing'],
		'escape-key': ['closing'],
		'close-press': ['closing'],
		'focus-out': ['closing'],
		'focus-guard': ['closing'],
		scroll: ['closing'],
		'trigger-removed': ['closing'],
		'owner-gone': ['closing'],
		'trigger-renamed': ['closing'],
		'trigger-recycled': ['closing'],
		'program-open': ['open/pinned/free', 'start-positioning', 'enter-tree', 'focus'],
		'program-close': ['closing'],
		'open-input': ['closing'],
		'trigger-id-input': ['closing'],
		hold: ['closing'],
		'enter-started': ['closing'],
		'enter-finished': ['closing'],
		'exit-finished': ['closed', 'stop-positioning', 'unmount-view', 'emit-change-complete'],
		'close-parts-changed': ['closing'],
		'hover-enter': ['closing', 'start-timer'],
		'hover-move': ['closing'],
		'popup-press': ['closing'],
		'hover-leave': ['closing'],
		'timer-elapsed': ['closing'],
		unmount: ['closed', 'stop-positioning', 'unmount-view', 'emit-change-complete'],
		'content-removed': ['closing'],
		destroyed: ['destroyed', 'stop-positioning', 'unmount-view'],
	},
	destroyed: {
		'trigger-press': ['destroyed'],
		'outside-press': ['destroyed'],
		'escape-key': ['destroyed'],
		'close-press': ['destroyed'],
		'focus-out': ['destroyed'],
		'focus-guard': ['destroyed'],
		scroll: ['destroyed'],
		'trigger-removed': ['destroyed'],
		'owner-gone': ['destroyed'],
		'trigger-renamed': ['destroyed'],
		'trigger-recycled': ['destroyed'],
		'program-open': ['destroyed'],
		'program-close': ['destroyed'],
		'open-input': ['destroyed'],
		'trigger-id-input': ['destroyed'],
		hold: ['destroyed'],
		'enter-started': ['destroyed'],
		'enter-finished': ['destroyed'],
		'exit-finished': ['destroyed'],
		'close-parts-changed': ['destroyed'],
		'hover-enter': ['destroyed'],
		'hover-move': ['destroyed'],
		'popup-press': ['destroyed'],
		'hover-leave': ['destroyed'],
		'timer-elapsed': ['destroyed'],
		unmount: ['destroyed'],
		'content-removed': ['destroyed'],
		destroyed: ['destroyed'],
	},
};

function outcome(row: Row, type: EventType): Outcome {
	const { state, context } = starts[row];
	const step = nextBrnPopoverState(state, events[type], context);
	return [rowOf(step.state), ...step.commands.map((command) => command.type)];
}

function declared(modelSource: string, union: string, discriminant: string): string[] {
	const start = modelSource.indexOf(`export type ${union} =`);
	if (start === -1) throw new Error(`${union} is not declared in brn-popover-model.ts`);
	const end = modelSource.indexOf('\n\n', start);
	const block = modelSource.slice(start, end === -1 ? undefined : end);
	const found = [...block.matchAll(new RegExp(`\\b${discriminant}: '([^']+)'`, 'g'))].map((match) => match[1]);
	return [...new Set(found)].sort();
}

function literals(modelSource: string, union: string): string[] {
	const line = new RegExp(`export type ${union} = ([^;]+);`).exec(modelSource);
	if (line === null) throw new Error(`${union} is not declared in brn-popover-model.ts`);
	return [...(line[1] ?? '').matchAll(/'([^']+)'/g)].map((match) => match[1] ?? '').sort();
}

describe('popover transition table', () => {
	let stateKinds: string[] = [];
	let modeKinds: string[] = [];
	let hoverPhases: string[] = [];
	let focusScopes: string[] = [];
	let eventTypes: string[] = [];

	beforeAll(async () => {
		const modelSource = await commands.readFile('popover-next/src/lib/model/brn-popover-model.ts');
		stateKinds = declared(modelSource, 'BrnPopoverState', 'kind');
		modeKinds = declared(modelSource, 'BrnPopoverMode', 'kind');
		hoverPhases = literals(modelSource, 'BrnHoverPhase');
		focusScopes = literals(modelSource, 'BrnFocusScope');
		eventTypes = declared(modelSource, 'BrnPopoverEvent', 'type');
	});

	it('has a row for every state kind declared in BrnPopoverState, and no other row', () => {
		expect([...new Set(Object.keys(table).map((row) => row.split('/')[0]))].sort()).toEqual(stateKinds);
	});

	it('has the open rows for every mode kind declared in BrnPopoverMode, and no other', () => {
		const open = Object.keys(table).filter((row) => row.startsWith('open/'));
		expect([...new Set(open.map((row) => row.split('/')[1]))].sort()).toEqual(modeKinds);
		expect(modeKinds).toEqual(['hovering', 'pinned']);
	});

	it('has a hovering row for every phase in BrnHoverPhase and a pinned row for every scope in BrnFocusScope', () => {
		const sub = (mode: string): string[] =>
			Object.keys(table)
				.filter((row) => row.startsWith(`open/${mode}/`))
				.map((row) => row.split('/')[2] ?? '')
				.sort();
		expect(sub('hovering')).toEqual(hoverPhases);
		expect(sub('pinned')).toEqual(focusScopes);
	});

	it('has a representative state of the right kind and mode for every row', () => {
		expect(Object.entries(starts).map(([row, start]) => [row, rowOf(start.state)])).toEqual(
			Object.keys(starts).map((row) => [row, row]),
		);
	});

	it('has a representative event of the right type for every column', () => {
		expect(Object.entries(events).map(([type, event]) => [type, event.type])).toEqual(
			Object.keys(events).map((type) => [type, type]),
		);
		expect(Object.keys(events).sort()).toEqual(eventTypes);
	});

	describe.each(Object.keys(starts) as Row[])('from %s', (row) => {
		it('decides every event type declared in BrnPopoverEvent, and no other', () => {
			expect(Object.keys(table[row]).sort()).toEqual(eventTypes);
		});

		it.each(Object.keys(events) as EventType[])('%s gives the listed state, mode and commands', (type) => {
			expect(outcome(row, type)).toEqual(table[row][type]);
		});
	});
});
