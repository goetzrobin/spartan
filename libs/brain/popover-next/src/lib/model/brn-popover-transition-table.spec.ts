import { commands } from 'vitest/browser';
import { brnDefaultContext } from './brn-popover-context';
import {
	type BrnPopoverCommand,
	type BrnPopoverEvent,
	type BrnPopoverState,
	toBrnTriggerId,
} from './brn-popover-model';
import { initialBrnPopoverState, nextBrnPopoverState } from './brn-popover-transition';

type StateKind = BrnPopoverState['kind'];
type EventType = BrnPopoverEvent['type'];
type CommandType = BrnPopoverCommand['type'];
type Outcome = readonly [StateKind, ...CommandType[]];
type EventOf<Type extends EventType> = Extract<BrnPopoverEvent, { type: Type }>;

const T1 = toBrnTriggerId('t1');
const T2 = toBrnTriggerId('t2');
const context = brnDefaultContext(false);

const closed = initialBrnPopoverState(false, context);
const open = nextBrnPopoverState(closed, { type: 'trigger-press', trigger: T1, input: 'mouse' }, context).state;
const closing = nextBrnPopoverState(open, { type: 'escape-key' }, context).state;

const states: { readonly [Kind in StateKind]: BrnPopoverState } = {
	closed,
	open,
	closing,
	destroyed: { kind: 'destroyed' },
};

const events: { readonly [Type in EventType]: EventOf<Type> } = {
	'trigger-press': { type: 'trigger-press', trigger: T1, input: 'mouse' },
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
	'hover-enter': { type: 'hover-enter', trigger: T1, delay: 300 },
	'hover-move': { type: 'hover-move', trigger: T1, delay: 300 },
	'popup-press': { type: 'popup-press' },
	'hover-leave': { type: 'hover-leave', closeDelay: 0 },
	'timer-elapsed': { type: 'timer-elapsed', timer: 'hover-open', trigger: T1 },
	unmount: { type: 'unmount' },
	'content-removed': { type: 'content-removed' },
	destroyed: { type: 'destroyed' },
};

const table: { readonly [Kind in StateKind]: { readonly [Type in EventType]: Outcome } } = {
	closed: {
		'trigger-press': ['open', 'mount-view', 'start-positioning', 'enter-tree', 'focus'],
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
		'program-open': ['open', 'mount-view', 'start-positioning', 'enter-tree', 'focus'],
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
	open: {
		'trigger-press': ['closing', 'leave-tree', 'focus'],
		'outside-press': ['closing', 'leave-tree', 'focus'],
		'escape-key': ['closing', 'leave-tree', 'focus'],
		'close-press': ['closing', 'leave-tree', 'focus'],
		'focus-out': ['closing', 'leave-tree'],
		'focus-guard': ['closing', 'leave-tree', 'focus'],
		scroll: ['open'],
		'trigger-removed': ['open'],
		'owner-gone': ['closing', 'leave-tree'],
		'trigger-renamed': ['open'],
		'trigger-recycled': ['open'],
		'program-open': ['open', 'start-positioning'],
		'program-close': ['closing', 'leave-tree', 'focus'],
		'open-input': ['closing', 'leave-tree', 'focus'],
		'trigger-id-input': ['open', 'start-positioning'],
		hold: ['open'],
		'enter-started': ['open'],
		'enter-finished': ['open', 'emit-change-complete'],
		'exit-finished': ['open'],
		'close-parts-changed': ['open', 'restore-outside'],
		'hover-enter': ['open'],
		'hover-move': ['open'],
		'popup-press': ['open'],
		'hover-leave': ['open', 'cancel-timer'],
		'timer-elapsed': ['open'],
		unmount: ['open'],
		'content-removed': ['closing', 'leave-tree', 'focus'],
		destroyed: ['destroyed', 'leave-tree', 'stop-positioning', 'unmount-view'],
	},
	closing: {
		'trigger-press': ['open', 'enter-tree', 'focus'],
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
		'program-open': ['open', 'start-positioning', 'enter-tree', 'focus'],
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

function outcome(kind: StateKind, type: EventType): Outcome {
	const step = nextBrnPopoverState(states[kind], events[type], context);
	return [step.state.kind, ...step.commands.map((command) => command.type)];
}

function declared(modelSource: string, union: string, discriminant: string): string[] {
	const start = modelSource.indexOf(`export type ${union} =`);
	if (start === -1) throw new Error(`${union} is not declared in brn-popover-model.ts`);
	const end = modelSource.indexOf('\n\n', start);
	const block = modelSource.slice(start, end === -1 ? undefined : end);
	const found = [...block.matchAll(new RegExp(`\\b${discriminant}: '([^']+)'`, 'g'))].map((match) => match[1]);
	return [...new Set(found)].sort();
}

describe('popover transition table', () => {
	let stateKinds: string[] = [];
	let eventTypes: string[] = [];

	beforeAll(async () => {
		const modelSource = await commands.readFile('popover-next/src/lib/model/brn-popover-model.ts');
		stateKinds = declared(modelSource, 'BrnPopoverState', 'kind');
		eventTypes = declared(modelSource, 'BrnPopoverEvent', 'type');
	});

	it('has a row for every state kind declared in BrnPopoverState, and no other row', () => {
		expect(Object.keys(table).sort()).toEqual(stateKinds);
	});

	it('has a representative state of the right kind for every row', () => {
		expect(Object.entries(states).map(([kind, state]) => [kind, state.kind])).toEqual(
			Object.keys(states).map((kind) => [kind, kind]),
		);
	});

	it('has a representative event of the right type for every column', () => {
		expect(Object.entries(events).map(([type, event]) => [type, event.type])).toEqual(
			Object.keys(events).map((type) => [type, type]),
		);
		expect(Object.keys(events).sort()).toEqual(eventTypes);
	});

	describe.each(Object.keys(states) as StateKind[])('from %s', (kind) => {
		it('decides every event type declared in BrnPopoverEvent, and no other', () => {
			expect(Object.keys(table[kind]).sort()).toEqual(eventTypes);
		});

		it.each(Object.keys(events) as EventType[])('%s gives the listed state kind and commands', (type) => {
			expect(outcome(kind, type)).toEqual(table[kind][type]);
		});
	});
});
