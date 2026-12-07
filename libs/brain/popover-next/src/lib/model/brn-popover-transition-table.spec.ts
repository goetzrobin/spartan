import { commands } from 'vitest/browser';
import { brnDefaultContext } from './brn-popover-context';
import {
	type BrnFocusScope,
	type BrnHoverPhase,
	type BrnLeavingReturn,
	type BrnPinnedSince,
	type BrnPopoverChange,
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
	| `open/${Extract<BrnPopoverMode, { kind: 'hovering' }>['kind']}/${Exclude<BrnHoverPhase, 'leaving'>}`
	| `open/hovering/leaving/${BrnLeavingReturn}`
	| `open/${Extract<BrnPopoverMode, { kind: 'pinned' }>['kind']}/${BrnPinnedSince}/${BrnFocusScope}`;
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
					return state.mode.phase === 'leaving'
						? `open/hovering/leaving/${state.mode.returnsTo}`
						: `open/hovering/${state.mode.phase}`;
				}
				case 'pinned': {
					return `open/pinned/${state.mode.since}/${state.modality.focus}`;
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
const popupPress: EventOf<'popup-press'> = { type: 'popup-press' };
const programOpen: EventOf<'program-open'> = { type: 'program-open', trigger: T1 };

const starts: { readonly [Key in Row]: Start } = {
	closed: after(free),
	'open/hovering/impatient': after(free, enter, hoverOpen),
	'open/hovering/patient': after(free, enter, hoverOpen, {
		type: 'timer-elapsed',
		timer: 'patient-click',
		trigger: null,
	}),
	'open/hovering/leaving/following': after(free, enter, hoverOpen, leave),
	'open/hovering/leaving/pinned-by-program': after(free, programOpen, { ...leave, from: 'trigger' }),
	'open/pinned/trigger-press/free': after(free, press),
	'open/pinned/trigger-press/trapped': after(trapping, press),
	'open/pinned/early-click/free': after(free, enter, hoverOpen, press),
	'open/pinned/early-click/trapped': after(trapping, enter, hoverOpen, press),
	'open/pinned/popup-press/free': after(free, enter, hoverOpen, popupPress),
	'open/pinned/popup-press/trapped': after(trapping, enter, hoverOpen, popupPress),
	'open/pinned/program/free': after(free, programOpen),
	'open/pinned/program/trapped': after(trapping, programOpen),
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
	hold: { type: 'hold', change: { open: false, reason: 'escape-key', trigger: null } },
	'enter-started': { type: 'enter-started' },
	'enter-finished': { type: 'enter-finished' },
	'exit-finished': { type: 'exit-finished' },
	'close-parts-changed': { type: 'close-parts-changed' },
	'hover-enter': enter,
	'hover-move': { type: 'hover-move', trigger: T1, delay: 300 },
	'popup-press': popupPress,
	'hover-leave': leave,
	'timer-elapsed': hoverOpen,
	unmount: { type: 'unmount' },
	'program-unmount': { type: 'program-unmount' },
	'content-removed': { type: 'content-removed' },
	destroyed: { type: 'destroyed' },
};

const table: { readonly [Key in Row]: { readonly [Type in EventType]: Outcome } } = {
	closed: {
		'trigger-press': ['open/pinned/trigger-press/free', 'mount-view', 'start-positioning', 'enter-tree', 'focus'],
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
		'program-open': ['open/pinned/program/free', 'mount-view', 'start-positioning', 'enter-tree', 'focus'],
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
		'program-unmount': ['closed'],
		'content-removed': ['closed'],
		destroyed: ['destroyed'],
	},
	'open/hovering/impatient': {
		'trigger-press': ['open/pinned/early-click/free', 'cancel-timer', 'cancel-timer', 'cancel-timer', 'cancel-timer'],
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
		'program-open': ['open/pinned/program/free', 'start-positioning', 'cancel-timer', 'cancel-timer'],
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
		'popup-press': ['open/pinned/popup-press/free', 'cancel-timer', 'cancel-timer', 'cancel-timer', 'cancel-timer'],
		'hover-leave': ['open/hovering/leaving/following', 'cancel-timer', 'start-timer'],
		'timer-elapsed': ['open/hovering/impatient'],
		unmount: ['open/hovering/impatient'],
		'program-unmount': ['open/hovering/impatient'],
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
		'program-open': ['open/pinned/program/free', 'start-positioning', 'cancel-timer', 'cancel-timer'],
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
		'popup-press': ['open/pinned/popup-press/free', 'cancel-timer', 'cancel-timer', 'cancel-timer', 'cancel-timer'],
		'hover-leave': ['open/hovering/leaving/following', 'cancel-timer', 'start-timer'],
		'timer-elapsed': ['open/hovering/patient'],
		unmount: ['open/hovering/patient'],
		'program-unmount': ['open/hovering/patient'],
		'content-removed': ['closing', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		destroyed: ['destroyed', 'leave-tree', 'stop-positioning', 'unmount-view', 'cancel-timer', 'cancel-timer'],
	},
	'open/hovering/leaving/following': {
		'trigger-press': ['open/pinned/early-click/free', 'cancel-timer', 'cancel-timer', 'cancel-timer', 'cancel-timer'],
		'outside-press': ['closing', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'escape-key': ['closing', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'close-press': ['closing', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'focus-out': ['open/hovering/leaving/following'],
		'focus-guard': ['closing', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		scroll: ['open/hovering/leaving/following'],
		'trigger-removed': ['open/hovering/leaving/following'],
		'owner-gone': ['closing', 'leave-tree', 'cancel-timer', 'cancel-timer'],
		'trigger-renamed': ['open/hovering/leaving/following'],
		'trigger-recycled': ['open/hovering/leaving/following'],
		'program-open': ['open/pinned/program/free', 'start-positioning', 'cancel-timer', 'cancel-timer'],
		'program-close': ['closing', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'open-input': ['closing', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'trigger-id-input': ['open/hovering/leaving/following', 'start-positioning'],
		hold: ['open/hovering/leaving/following'],
		'enter-started': ['open/hovering/leaving/following'],
		'enter-finished': ['open/hovering/leaving/following', 'emit-change-complete'],
		'exit-finished': ['open/hovering/leaving/following'],
		'close-parts-changed': ['open/hovering/leaving/following'],
		'hover-enter': ['open/hovering/impatient', 'cancel-timer', 'start-timer'],
		'hover-move': ['open/hovering/leaving/following'],
		'popup-press': ['open/pinned/popup-press/free', 'cancel-timer', 'cancel-timer', 'cancel-timer', 'cancel-timer'],
		'hover-leave': ['open/hovering/leaving/following', 'cancel-timer'],
		'timer-elapsed': ['open/hovering/leaving/following'],
		unmount: ['open/hovering/leaving/following'],
		'program-unmount': ['open/hovering/leaving/following'],
		'content-removed': ['closing', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		destroyed: ['destroyed', 'leave-tree', 'stop-positioning', 'unmount-view', 'cancel-timer', 'cancel-timer'],
	},
	'open/hovering/leaving/pinned-by-program': {
		'trigger-press': ['open/pinned/trigger-press/free', 'cancel-timer', 'cancel-timer', 'cancel-timer', 'cancel-timer'],
		'outside-press': ['closing', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'escape-key': ['closing', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'close-press': ['closing', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'focus-out': ['open/hovering/leaving/pinned-by-program'],
		'focus-guard': ['closing', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		scroll: ['open/hovering/leaving/pinned-by-program'],
		'trigger-removed': ['open/hovering/leaving/pinned-by-program'],
		'owner-gone': ['closing', 'leave-tree', 'cancel-timer', 'cancel-timer'],
		'trigger-renamed': ['open/hovering/leaving/pinned-by-program'],
		'trigger-recycled': ['open/hovering/leaving/pinned-by-program'],
		'program-open': ['open/pinned/program/free', 'start-positioning', 'cancel-timer', 'cancel-timer'],
		'program-close': ['closing', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'open-input': ['closing', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'trigger-id-input': ['open/hovering/leaving/pinned-by-program', 'start-positioning'],
		hold: ['open/hovering/leaving/pinned-by-program'],
		'enter-started': ['open/hovering/leaving/pinned-by-program'],
		'enter-finished': ['open/hovering/leaving/pinned-by-program', 'emit-change-complete'],
		'exit-finished': ['open/hovering/leaving/pinned-by-program'],
		'close-parts-changed': ['open/hovering/leaving/pinned-by-program'],
		'hover-enter': ['open/pinned/program/free', 'cancel-timer', 'cancel-timer', 'cancel-timer'],
		'hover-move': ['open/hovering/leaving/pinned-by-program'],
		'popup-press': ['open/pinned/popup-press/free', 'cancel-timer', 'cancel-timer', 'cancel-timer', 'cancel-timer'],
		'hover-leave': ['open/hovering/leaving/pinned-by-program', 'cancel-timer'],
		'timer-elapsed': ['open/hovering/leaving/pinned-by-program'],
		unmount: ['open/hovering/leaving/pinned-by-program'],
		'program-unmount': ['open/hovering/leaving/pinned-by-program'],
		'content-removed': ['closing', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		destroyed: ['destroyed', 'leave-tree', 'stop-positioning', 'unmount-view', 'cancel-timer', 'cancel-timer'],
	},
	'open/pinned/trigger-press/free': {
		'trigger-press': ['closing', 'leave-tree', 'focus'],
		'outside-press': ['closing', 'leave-tree', 'focus'],
		'escape-key': ['closing', 'leave-tree', 'focus'],
		'close-press': ['closing', 'leave-tree', 'focus'],
		'focus-out': ['closing', 'leave-tree'],
		'focus-guard': ['closing', 'leave-tree', 'focus'],
		scroll: ['open/pinned/trigger-press/free'],
		'trigger-removed': ['open/pinned/trigger-press/free'],
		'owner-gone': ['closing', 'leave-tree'],
		'trigger-renamed': ['open/pinned/trigger-press/free'],
		'trigger-recycled': ['open/pinned/trigger-press/free'],
		'program-open': ['open/pinned/program/free', 'start-positioning'],
		'program-close': ['closing', 'leave-tree', 'focus'],
		'open-input': ['closing', 'leave-tree', 'focus'],
		'trigger-id-input': ['open/pinned/trigger-press/free', 'start-positioning'],
		hold: ['open/pinned/trigger-press/free'],
		'enter-started': ['open/pinned/trigger-press/free'],
		'enter-finished': ['open/pinned/trigger-press/free', 'emit-change-complete'],
		'exit-finished': ['open/pinned/trigger-press/free'],
		'close-parts-changed': ['open/pinned/trigger-press/free', 'restore-outside'],
		'hover-enter': ['open/pinned/trigger-press/free'],
		'hover-move': ['open/pinned/trigger-press/free'],
		'popup-press': ['open/pinned/trigger-press/free'],
		'hover-leave': ['open/pinned/trigger-press/free', 'cancel-timer'],
		'timer-elapsed': ['open/pinned/trigger-press/free'],
		unmount: ['open/pinned/trigger-press/free'],
		'program-unmount': ['open/pinned/trigger-press/free'],
		'content-removed': ['closing', 'leave-tree', 'focus'],
		destroyed: ['destroyed', 'leave-tree', 'stop-positioning', 'unmount-view'],
	},
	'open/pinned/trigger-press/trapped': {
		'trigger-press': ['closing', 'leave-tree', 'restore-outside', 'focus'],
		'outside-press': ['closing', 'leave-tree', 'restore-outside', 'focus'],
		'escape-key': ['closing', 'leave-tree', 'restore-outside', 'focus'],
		'close-press': ['closing', 'leave-tree', 'restore-outside', 'focus'],
		'focus-out': ['open/pinned/trigger-press/trapped'],
		'focus-guard': ['open/pinned/trigger-press/trapped', 'focus'],
		scroll: ['open/pinned/trigger-press/trapped'],
		'trigger-removed': ['open/pinned/trigger-press/trapped'],
		'owner-gone': ['closing', 'leave-tree', 'restore-outside'],
		'trigger-renamed': ['open/pinned/trigger-press/trapped'],
		'trigger-recycled': ['open/pinned/trigger-press/trapped'],
		'program-open': ['open/pinned/program/trapped', 'start-positioning'],
		'program-close': ['closing', 'leave-tree', 'restore-outside', 'focus'],
		'open-input': ['closing', 'leave-tree', 'restore-outside', 'focus'],
		'trigger-id-input': ['open/pinned/trigger-press/trapped', 'start-positioning'],
		hold: ['open/pinned/trigger-press/trapped'],
		'enter-started': ['open/pinned/trigger-press/trapped'],
		'enter-finished': ['open/pinned/trigger-press/trapped', 'emit-change-complete'],
		'exit-finished': ['open/pinned/trigger-press/trapped'],
		'close-parts-changed': ['open/pinned/trigger-press/trapped', 'make-outside-inert'],
		'hover-enter': ['open/pinned/trigger-press/trapped'],
		'hover-move': ['open/pinned/trigger-press/trapped'],
		'popup-press': ['open/pinned/trigger-press/trapped'],
		'hover-leave': ['open/pinned/trigger-press/trapped', 'cancel-timer'],
		'timer-elapsed': ['open/pinned/trigger-press/trapped'],
		unmount: ['open/pinned/trigger-press/trapped'],
		'program-unmount': ['open/pinned/trigger-press/trapped'],
		'content-removed': ['closing', 'leave-tree', 'restore-outside', 'focus'],
		destroyed: ['destroyed', 'leave-tree', 'restore-outside', 'stop-positioning', 'unmount-view'],
	},
	'open/pinned/early-click/free': {
		'trigger-press': ['closing', 'leave-tree', 'focus'],
		'outside-press': ['closing', 'leave-tree', 'focus'],
		'escape-key': ['closing', 'leave-tree', 'focus'],
		'close-press': ['closing', 'leave-tree', 'focus'],
		'focus-out': ['closing', 'leave-tree'],
		'focus-guard': ['closing', 'leave-tree', 'focus'],
		scroll: ['open/pinned/early-click/free'],
		'trigger-removed': ['open/pinned/early-click/free'],
		'owner-gone': ['closing', 'leave-tree'],
		'trigger-renamed': ['open/pinned/early-click/free'],
		'trigger-recycled': ['open/pinned/early-click/free'],
		'program-open': ['open/pinned/program/free', 'start-positioning'],
		'program-close': ['closing', 'leave-tree', 'focus'],
		'open-input': ['closing', 'leave-tree', 'focus'],
		'trigger-id-input': ['open/pinned/early-click/free', 'start-positioning'],
		hold: ['open/pinned/early-click/free'],
		'enter-started': ['open/pinned/early-click/free'],
		'enter-finished': ['open/pinned/early-click/free', 'emit-change-complete'],
		'exit-finished': ['open/pinned/early-click/free'],
		'close-parts-changed': ['open/pinned/early-click/free', 'restore-outside'],
		'hover-enter': ['open/pinned/early-click/free'],
		'hover-move': ['open/pinned/early-click/free'],
		'popup-press': ['open/pinned/early-click/free'],
		'hover-leave': ['open/pinned/early-click/free', 'cancel-timer'],
		'timer-elapsed': ['open/pinned/early-click/free'],
		unmount: ['open/pinned/early-click/free'],
		'program-unmount': ['open/pinned/early-click/free'],
		'content-removed': ['closing', 'leave-tree', 'focus'],
		destroyed: ['destroyed', 'leave-tree', 'stop-positioning', 'unmount-view'],
	},
	'open/pinned/early-click/trapped': {
		'trigger-press': ['closing', 'leave-tree', 'restore-outside', 'focus'],
		'outside-press': ['closing', 'leave-tree', 'restore-outside', 'focus'],
		'escape-key': ['closing', 'leave-tree', 'restore-outside', 'focus'],
		'close-press': ['closing', 'leave-tree', 'restore-outside', 'focus'],
		'focus-out': ['open/pinned/early-click/trapped'],
		'focus-guard': ['open/pinned/early-click/trapped', 'focus'],
		scroll: ['open/pinned/early-click/trapped'],
		'trigger-removed': ['open/pinned/early-click/trapped'],
		'owner-gone': ['closing', 'leave-tree', 'restore-outside'],
		'trigger-renamed': ['open/pinned/early-click/trapped'],
		'trigger-recycled': ['open/pinned/early-click/trapped'],
		'program-open': ['open/pinned/program/trapped', 'start-positioning'],
		'program-close': ['closing', 'leave-tree', 'restore-outside', 'focus'],
		'open-input': ['closing', 'leave-tree', 'restore-outside', 'focus'],
		'trigger-id-input': ['open/pinned/early-click/trapped', 'start-positioning'],
		hold: ['open/pinned/early-click/trapped'],
		'enter-started': ['open/pinned/early-click/trapped'],
		'enter-finished': ['open/pinned/early-click/trapped', 'emit-change-complete'],
		'exit-finished': ['open/pinned/early-click/trapped'],
		'close-parts-changed': ['open/pinned/early-click/trapped', 'make-outside-inert'],
		'hover-enter': ['open/pinned/early-click/trapped'],
		'hover-move': ['open/pinned/early-click/trapped'],
		'popup-press': ['open/pinned/early-click/trapped'],
		'hover-leave': ['open/pinned/early-click/trapped', 'cancel-timer'],
		'timer-elapsed': ['open/pinned/early-click/trapped'],
		unmount: ['open/pinned/early-click/trapped'],
		'program-unmount': ['open/pinned/early-click/trapped'],
		'content-removed': ['closing', 'leave-tree', 'restore-outside', 'focus'],
		destroyed: ['destroyed', 'leave-tree', 'restore-outside', 'stop-positioning', 'unmount-view'],
	},
	'open/pinned/popup-press/free': {
		'trigger-press': ['closing', 'leave-tree', 'focus'],
		'outside-press': ['closing', 'leave-tree', 'focus'],
		'escape-key': ['closing', 'leave-tree', 'focus'],
		'close-press': ['closing', 'leave-tree', 'focus'],
		'focus-out': ['closing', 'leave-tree'],
		'focus-guard': ['closing', 'leave-tree', 'focus'],
		scroll: ['open/pinned/popup-press/free'],
		'trigger-removed': ['open/pinned/popup-press/free'],
		'owner-gone': ['closing', 'leave-tree'],
		'trigger-renamed': ['open/pinned/popup-press/free'],
		'trigger-recycled': ['open/pinned/popup-press/free'],
		'program-open': ['open/pinned/program/free', 'start-positioning'],
		'program-close': ['closing', 'leave-tree', 'focus'],
		'open-input': ['closing', 'leave-tree', 'focus'],
		'trigger-id-input': ['open/pinned/popup-press/free', 'start-positioning'],
		hold: ['open/pinned/popup-press/free'],
		'enter-started': ['open/pinned/popup-press/free'],
		'enter-finished': ['open/pinned/popup-press/free', 'emit-change-complete'],
		'exit-finished': ['open/pinned/popup-press/free'],
		'close-parts-changed': ['open/pinned/popup-press/free', 'restore-outside'],
		'hover-enter': ['open/pinned/popup-press/free'],
		'hover-move': ['open/pinned/popup-press/free'],
		'popup-press': ['open/pinned/popup-press/free'],
		'hover-leave': ['open/pinned/popup-press/free', 'cancel-timer'],
		'timer-elapsed': ['open/pinned/popup-press/free'],
		unmount: ['open/pinned/popup-press/free'],
		'program-unmount': ['open/pinned/popup-press/free'],
		'content-removed': ['closing', 'leave-tree', 'focus'],
		destroyed: ['destroyed', 'leave-tree', 'stop-positioning', 'unmount-view'],
	},
	'open/pinned/popup-press/trapped': {
		'trigger-press': ['closing', 'leave-tree', 'restore-outside', 'focus'],
		'outside-press': ['closing', 'leave-tree', 'restore-outside', 'focus'],
		'escape-key': ['closing', 'leave-tree', 'restore-outside', 'focus'],
		'close-press': ['closing', 'leave-tree', 'restore-outside', 'focus'],
		'focus-out': ['open/pinned/popup-press/trapped'],
		'focus-guard': ['open/pinned/popup-press/trapped', 'focus'],
		scroll: ['open/pinned/popup-press/trapped'],
		'trigger-removed': ['open/pinned/popup-press/trapped'],
		'owner-gone': ['closing', 'leave-tree', 'restore-outside'],
		'trigger-renamed': ['open/pinned/popup-press/trapped'],
		'trigger-recycled': ['open/pinned/popup-press/trapped'],
		'program-open': ['open/pinned/program/trapped', 'start-positioning'],
		'program-close': ['closing', 'leave-tree', 'restore-outside', 'focus'],
		'open-input': ['closing', 'leave-tree', 'restore-outside', 'focus'],
		'trigger-id-input': ['open/pinned/popup-press/trapped', 'start-positioning'],
		hold: ['open/pinned/popup-press/trapped'],
		'enter-started': ['open/pinned/popup-press/trapped'],
		'enter-finished': ['open/pinned/popup-press/trapped', 'emit-change-complete'],
		'exit-finished': ['open/pinned/popup-press/trapped'],
		'close-parts-changed': ['open/pinned/popup-press/trapped', 'make-outside-inert'],
		'hover-enter': ['open/pinned/popup-press/trapped'],
		'hover-move': ['open/pinned/popup-press/trapped'],
		'popup-press': ['open/pinned/popup-press/trapped'],
		'hover-leave': ['open/pinned/popup-press/trapped', 'cancel-timer'],
		'timer-elapsed': ['open/pinned/popup-press/trapped'],
		unmount: ['open/pinned/popup-press/trapped'],
		'program-unmount': ['open/pinned/popup-press/trapped'],
		'content-removed': ['closing', 'leave-tree', 'restore-outside', 'focus'],
		destroyed: ['destroyed', 'leave-tree', 'restore-outside', 'stop-positioning', 'unmount-view'],
	},
	'open/pinned/program/free': {
		'trigger-press': ['closing', 'leave-tree', 'focus'],
		'outside-press': ['closing', 'leave-tree', 'focus'],
		'escape-key': ['closing', 'leave-tree', 'focus'],
		'close-press': ['closing', 'leave-tree', 'focus'],
		'focus-out': ['closing', 'leave-tree'],
		'focus-guard': ['closing', 'leave-tree', 'focus'],
		scroll: ['open/pinned/program/free'],
		'trigger-removed': ['open/pinned/program/free'],
		'owner-gone': ['closing', 'leave-tree'],
		'trigger-renamed': ['open/pinned/program/free'],
		'trigger-recycled': ['open/pinned/program/free'],
		'program-open': ['open/pinned/program/free', 'start-positioning'],
		'program-close': ['closing', 'leave-tree', 'focus'],
		'open-input': ['closing', 'leave-tree', 'focus'],
		'trigger-id-input': ['open/pinned/program/free', 'start-positioning'],
		hold: ['open/pinned/program/free'],
		'enter-started': ['open/pinned/program/free'],
		'enter-finished': ['open/pinned/program/free', 'emit-change-complete'],
		'exit-finished': ['open/pinned/program/free'],
		'close-parts-changed': ['open/pinned/program/free', 'restore-outside'],
		'hover-enter': ['open/pinned/program/free'],
		'hover-move': ['open/pinned/program/free'],
		'popup-press': ['open/pinned/program/free'],
		'hover-leave': ['open/pinned/program/free', 'cancel-timer'],
		'timer-elapsed': ['open/pinned/program/free'],
		unmount: ['open/pinned/program/free'],
		'program-unmount': ['open/pinned/program/free'],
		'content-removed': ['closing', 'leave-tree', 'focus'],
		destroyed: ['destroyed', 'leave-tree', 'stop-positioning', 'unmount-view'],
	},
	'open/pinned/program/trapped': {
		'trigger-press': ['closing', 'leave-tree', 'restore-outside', 'focus'],
		'outside-press': ['closing', 'leave-tree', 'restore-outside', 'focus'],
		'escape-key': ['closing', 'leave-tree', 'restore-outside', 'focus'],
		'close-press': ['closing', 'leave-tree', 'restore-outside', 'focus'],
		'focus-out': ['open/pinned/program/trapped'],
		'focus-guard': ['open/pinned/program/trapped', 'focus'],
		scroll: ['open/pinned/program/trapped'],
		'trigger-removed': ['open/pinned/program/trapped'],
		'owner-gone': ['closing', 'leave-tree', 'restore-outside'],
		'trigger-renamed': ['open/pinned/program/trapped'],
		'trigger-recycled': ['open/pinned/program/trapped'],
		'program-open': ['open/pinned/program/trapped', 'start-positioning'],
		'program-close': ['closing', 'leave-tree', 'restore-outside', 'focus'],
		'open-input': ['closing', 'leave-tree', 'restore-outside', 'focus'],
		'trigger-id-input': ['open/pinned/program/trapped', 'start-positioning'],
		hold: ['open/pinned/program/trapped'],
		'enter-started': ['open/pinned/program/trapped'],
		'enter-finished': ['open/pinned/program/trapped', 'emit-change-complete'],
		'exit-finished': ['open/pinned/program/trapped'],
		'close-parts-changed': ['open/pinned/program/trapped', 'make-outside-inert'],
		'hover-enter': ['open/pinned/program/trapped'],
		'hover-move': ['open/pinned/program/trapped'],
		'popup-press': ['open/pinned/program/trapped'],
		'hover-leave': ['open/pinned/program/trapped', 'cancel-timer'],
		'timer-elapsed': ['open/pinned/program/trapped'],
		unmount: ['open/pinned/program/trapped'],
		'program-unmount': ['open/pinned/program/trapped'],
		'content-removed': ['closing', 'leave-tree', 'restore-outside', 'focus'],
		destroyed: ['destroyed', 'leave-tree', 'restore-outside', 'stop-positioning', 'unmount-view'],
	},
	closing: {
		'trigger-press': ['open/pinned/trigger-press/free', 'enter-tree', 'focus'],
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
		'program-open': ['open/pinned/program/free', 'start-positioning', 'enter-tree', 'focus'],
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
		'program-unmount': ['closed', 'stop-positioning', 'unmount-view', 'emit-change-complete'],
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
		'program-unmount': ['destroyed'],
		'content-removed': ['destroyed'],
		destroyed: ['destroyed'],
	},
};

type RequestedRow = 'requested' | 'requested/held';
type RequestedLabel = Row | `${Row}/requested` | `${Row}/requested/held` | 'closing/held';
type RequestedOutcome = readonly [RequestedLabel, ...CommandType[]];

const controlled = brnDefaultContext(true);
const escapeKey: EventOf<'escape-key'> = { type: 'escape-key' };
const inputOpen: EventOf<'open-input'> = { type: 'open-input', open: true };
const opened = after(controlled, inputOpen).state;
const asked = nextBrnPopoverState(opened, escapeKey, controlled);
const askedChange: BrnPopoverChange = asked.request ?? { open: false, reason: 'escape-key', trigger: null };
const holdAsked: EventOf<'hold'> = { type: 'hold', change: askedChange };
const requestedStarts: { readonly [Key in RequestedRow]: Start } = {
	requested: { context: controlled, state: asked.state },
	'requested/held': { context: controlled, state: nextBrnPopoverState(asked.state, holdAsked, controlled).state },
};

function requestedLabelOf(state: BrnPopoverState): RequestedLabel {
	switch (state.kind) {
		case 'open': {
			const requested = state.closeRequested;
			if (requested === null) return rowOf(state);
			return requested.held ? `${rowOf(state)}/requested/held` : `${rowOf(state)}/requested`;
		}
		case 'closing': {
			return state.held ? 'closing/held' : 'closing';
		}
		case 'closed':
		case 'destroyed': {
			return state.kind;
		}
	}
}

function stays(label: RequestedLabel): { readonly [Type in EventType]: RequestedOutcome } {
	return {
		'trigger-press': [label],
		'outside-press': [label],
		'escape-key': [label],
		'close-press': [label],
		'focus-out': [label],
		'focus-guard': [label],
		scroll: [label],
		'trigger-removed': [label],
		'owner-gone': [label],
		'trigger-renamed': [label],
		'trigger-recycled': [label],
		'program-open': [label],
		'program-close': [label],
		'open-input': [label],
		'trigger-id-input': [label, 'start-positioning'],
		hold: ['open/pinned/program/free/requested/held'],
		'enter-started': [label],
		'enter-finished': [label, 'emit-change-complete'],
		'exit-finished': [label],
		'close-parts-changed': [label, 'restore-outside'],
		'hover-enter': [label, 'start-timer'],
		'hover-move': [label],
		'popup-press': [label],
		'hover-leave': [label, 'cancel-timer'],
		'timer-elapsed': [label],
		unmount: [label],
		'program-unmount': [label],
		'content-removed': [label],
		destroyed: ['destroyed', 'leave-tree', 'stop-positioning', 'unmount-view'],
	};
}

const requestedTable: { readonly [Key in RequestedRow]: { readonly [Type in EventType]: RequestedOutcome } } = {
	requested: {
		...stays('open/pinned/program/free/requested'),
		'open-input': ['closing', 'leave-tree', 'focus'],
	},
	'requested/held': {
		...stays('open/pinned/program/free/requested/held'),
		'open-input': ['closing/held', 'leave-tree', 'focus'],
	},
};

function requestedOutcome(row: RequestedRow, type: EventType): RequestedOutcome {
	const { state, context } = requestedStarts[row];
	const step = nextBrnPopoverState(state, type === 'hold' ? holdAsked : events[type], context);
	return [requestedLabelOf(step.state), ...step.commands.map((command) => command.type)];
}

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
	let pinnedSinces: string[] = [];
	let leavingReturns: string[] = [];
	let eventTypes: string[] = [];

	beforeAll(async () => {
		const modelSource = await commands.readFile('popover-next/src/lib/model/brn-popover-model.ts');
		stateKinds = declared(modelSource, 'BrnPopoverState', 'kind');
		modeKinds = declared(modelSource, 'BrnPopoverMode', 'kind');
		hoverPhases = literals(modelSource, 'BrnHoverPhase');
		focusScopes = literals(modelSource, 'BrnFocusScope');
		pinnedSinces = literals(modelSource, 'BrnPinnedSince');
		leavingReturns = literals(modelSource, 'BrnLeavingReturn');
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

	it('has a hovering row for every BrnHoverPhase (leaving per BrnLeavingReturn) and a pinned row for every BrnPinnedSince and BrnFocusScope', () => {
		const sub = (mode: string): string[] =>
			Object.keys(table)
				.filter((row) => row.startsWith(`open/${mode}/`))
				.map((row) => row.split('/').slice(2).join('/'))
				.sort();
		const leaving = leavingReturns.map((returnsTo) => `leaving/${returnsTo}`);
		expect(sub('hovering')).toEqual([...hoverPhases.filter((phase) => phase !== 'leaving'), ...leaving].sort());
		expect(sub('pinned')).toEqual(
			pinnedSinces.flatMap((since) => focusScopes.map((scope) => `${since}/${scope}`)).sort(),
		);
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

describe('controlled popover transition table, with a close requested', () => {
	it('starts from an open popover whose close was requested, held or not', () => {
		expect(Object.entries(requestedStarts).map(([row, start]) => [row, requestedLabelOf(start.state)])).toEqual([
			['requested', 'open/pinned/program/free/requested'],
			['requested/held', 'open/pinned/program/free/requested/held'],
		]);
	});

	describe.each(Object.keys(requestedStarts) as RequestedRow[])('from %s', (row) => {
		it('decides every event type, and no other', () => {
			expect(Object.keys(requestedTable[row]).sort()).toEqual(Object.keys(events).sort());
		});

		it.each(Object.keys(events) as EventType[])('%s gives the listed state, hold and commands', (type) => {
			expect(requestedOutcome(row, type)).toEqual(requestedTable[row][type]);
		});
	});

	it('ignores a hold for a change it was not asked for, while requested and while closing', () => {
		const other: EventOf<'hold'> = { type: 'hold', change: { ...askedChange } };
		const { state } = requestedStarts.requested;
		expect(nextBrnPopoverState(state, other, controlled).state).toBe(state);
		const closing = nextBrnPopoverState(state, { type: 'open-input', open: false }, controlled).state;
		expect(requestedLabelOf(nextBrnPopoverState(closing, other, controlled).state)).toBe('closing');
		expect(requestedLabelOf(nextBrnPopoverState(closing, holdAsked, controlled).state)).toBe('closing/held');
	});
});
