import { brnMs } from '@spartan-ng/brain/core';
import { commands } from 'vitest/browser';
import { brnDefaultContext } from './brn-popover-context';
import {
	type BrnCloseCause,
	type BrnCloseRequest,
	type BrnFocusDestination,
	type BrnFocusScope,
	type BrnHoverPhase,
	type BrnLeavingReturn,
	type BrnPinnedSince,
	type BrnPopoverCommand,
	type BrnPopoverContext,
	type BrnPopoverEvent,
	type BrnPopoverModality,
	type BrnPopoverMode,
	type BrnPopoverOwner,
	type BrnPopoverState,
	type BrnScrollLock,
	toBrnTriggerId,
} from './brn-popover-model';
import { initialBrnPopoverState, nextBrnPopoverState } from './brn-popover-transition';

type StateKind = BrnPopoverState['kind'];
type Row =
	| Exclude<StateKind, 'open' | 'closing'>
	| `closing/${BrnCloseCause}`
	| `open/${Extract<BrnPopoverMode, { kind: 'hovering' }>['kind']}/${Exclude<BrnHoverPhase, 'leaving'>}`
	| `open/hovering/leaving/${BrnLeavingReturn}`
	| `open/${Extract<BrnPopoverMode, { kind: 'pinned' }>['kind']}/${BrnPinnedSince}/${BrnFocusScope}/${BrnScrollLock}`;
type EventType = BrnPopoverEvent['type'];
type Variant =
	| 'trigger-press/closes'
	| 'trigger-press/ignored'
	| 'trigger-removed/close'
	| 'hover-leave/focus-trigger'
	| 'hover-leave/focus-elsewhere'
	| 'hover-leave/focus-trigger/dismisses'
	| 'hover-leave/focus-disabled-trigger/dismisses'
	| 'hover-leave/focus-elsewhere/dismisses'
	| 'dismiss/sibling-opened'
	| 'parent-released/now'
	| 'keep-mounted-input/off';
type Column = EventType | Variant;
type CommandType = BrnPopoverCommand['type'];
type Outcome = readonly [Row, ...CommandType[]];
type EventOf<Type extends EventType> = Extract<BrnPopoverEvent, { type: Type }>;

interface Start {
	readonly context: BrnPopoverContext;
	readonly state: BrnPopoverState;
}

interface Sent {
	readonly event: BrnPopoverEvent;
	readonly context: Partial<BrnPopoverContext>;
}

const T1 = toBrnTriggerId('t1');
const T2 = toBrnTriggerId('t2');
const free = brnDefaultContext(false);
const trapping: BrnPopoverContext = { ...free, modal: 'trap-focus' };
const blocking: BrnPopoverContext = { ...free, scrollBehavior: 'block' };
const trappingBlocking: BrnPopoverContext = { ...trapping, scrollBehavior: 'block' };
const modal: BrnPopoverContext = { ...free, modal: true };
const dialog: BrnPopoverContext = { ...free, modal: true, closePart: true };

function rowOf(state: BrnPopoverState): Row {
	switch (state.kind) {
		case 'closed':
		case 'destroyed': {
			return state.kind;
		}
		case 'closing': {
			return `closing/${state.cause}`;
		}
		case 'open': {
			switch (state.mode.kind) {
				case 'hovering': {
					return state.mode.phase === 'leaving'
						? `open/hovering/leaving/${state.mode.returnsTo}`
						: `open/hovering/${state.mode.phase}`;
				}
				case 'pinned': {
					return `open/pinned/${state.mode.since}/${state.modality.focus}/${state.modality.scrollLock}`;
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
const enter: EventOf<'hover-enter'> = { type: 'hover-enter', trigger: T1, delay: 300, via: 'hover', warm: false };
const hoverOpen: EventOf<'timer-elapsed'> = { type: 'timer-elapsed', timer: 'hover-open', trigger: T1 };
const leave: EventOf<'hover-leave'> = { type: 'hover-leave', closeDelay: 0, from: { kind: 'popup' }, via: 'hover' };
const popupPress: EventOf<'popup-press'> = { type: 'popup-press' };
const blurTo = (to: BrnFocusDestination): EventOf<'hover-leave'> => ({
	type: 'hover-leave',
	closeDelay: 0,
	from: { kind: 'trigger', trigger: T1 },
	via: 'focus',
	to,
});
const programOpen: EventOf<'program-open'> = { type: 'program-open', trigger: T1 };
const patientClick: EventOf<'timer-elapsed'> = { type: 'timer-elapsed', timer: 'patient-click', trigger: null };

const starts: { readonly [Key in Row]: Start } = {
	closed: after(free),
	'open/hovering/impatient': after(free, enter, hoverOpen),
	'open/hovering/patient': after(free, enter, hoverOpen, patientClick),
	'open/hovering/leaving/following': after(free, enter, hoverOpen, leave),
	'open/hovering/leaving/pinned-by-program': after(free, programOpen, {
		...leave,
		from: { kind: 'trigger', trigger: T1 },
	}),
	'open/pinned/trigger-press/free/none': after(free, press),
	'open/pinned/trigger-press/trapped/none': after(trapping, press),
	'open/pinned/trigger-press/free/immediate': after(blocking, press),
	'open/pinned/trigger-press/trapped/immediate': after(trappingBlocking, press),
	'open/pinned/trigger-press/free/cover-on-touch': after(modal, press),
	'open/pinned/trigger-press/trapped/cover-on-touch': after(dialog, press),
	'open/pinned/early-click/free/none': after(free, enter, hoverOpen, press),
	'open/pinned/early-click/trapped/none': after(trapping, enter, hoverOpen, press),
	'open/pinned/early-click/free/immediate': after(blocking, enter, hoverOpen, press),
	'open/pinned/early-click/trapped/immediate': after(trappingBlocking, enter, hoverOpen, press),
	'open/pinned/early-click/free/cover-on-touch': after(modal, enter, hoverOpen, press),
	'open/pinned/early-click/trapped/cover-on-touch': after(dialog, enter, hoverOpen, press),
	'open/pinned/popup-press/free/none': after(free, enter, hoverOpen, popupPress),
	'open/pinned/popup-press/trapped/none': after(trapping, enter, hoverOpen, popupPress),
	'open/pinned/popup-press/free/immediate': after(blocking, enter, hoverOpen, popupPress),
	'open/pinned/popup-press/trapped/immediate': after(trappingBlocking, enter, hoverOpen, popupPress),
	'open/pinned/popup-press/free/cover-on-touch': after(modal, enter, hoverOpen, popupPress),
	'open/pinned/popup-press/trapped/cover-on-touch': after(dialog, enter, hoverOpen, popupPress),
	'open/pinned/program/free/none': after(free, programOpen),
	'open/pinned/program/trapped/none': after(trapping, programOpen),
	'open/pinned/program/free/immediate': after(blocking, programOpen),
	'open/pinned/program/trapped/immediate': after(trappingBlocking, programOpen),
	'open/pinned/program/free/cover-on-touch': after(modal, programOpen),
	'open/pinned/program/trapped/cover-on-touch': after(dialog, programOpen),
	'closing/hover-ended': after(free, enter, hoverOpen, leave, {
		type: 'timer-elapsed',
		timer: 'hover-close',
		trigger: null,
	}),
	'closing/dismissed': after(free, press, { type: 'escape-key' }),
	destroyed: after(free, { type: 'destroyed' }),
};

const columns: { readonly [Key in Column]: Sent } = {
	'trigger-press': { event: press, context: {} },
	'trigger-press/closes': { event: press, context: { triggerPress: new Map([[T1, 'closes']]) } },
	'trigger-press/ignored': { event: press, context: { triggerPress: new Map([[T1, 'ignored']]) } },
	'area-press': { event: { type: 'area-press', input: 'mouse' }, context: {} },
	'item-press': { event: { type: 'item-press' }, context: {} },
	'press-released-outside': { event: { type: 'press-released-outside' }, context: {} },
	'outside-press': { event: { type: 'outside-press', onFocusable: false }, context: {} },
	'escape-key': { event: { type: 'escape-key' }, context: {} },
	'close-press': { event: { type: 'close-press' }, context: {} },
	'focus-out': { event: { type: 'focus-out' }, context: {} },
	'focus-guard': { event: { type: 'focus-guard', guard: 'after-popup' }, context: {} },
	scroll: { event: { type: 'scroll' }, context: {} },
	'trigger-removed': { event: { type: 'trigger-removed', trigger: T1 }, context: {} },
	'trigger-removed/close': { event: { type: 'trigger-removed', trigger: T1 }, context: { ownerRemoved: 'close' } },
	'owner-gone': { event: { type: 'owner-gone', trigger: T1 }, context: {} },
	'trigger-renamed': { event: { type: 'trigger-renamed', from: T1, to: T2 }, context: {} },
	'trigger-recycled': { event: { type: 'trigger-recycled', trigger: T1, kept: false }, context: {} },
	'program-open': { event: { type: 'program-open', trigger: T2 }, context: {} },
	'program-close': { event: { type: 'program-close' }, context: {} },
	'open-input': { event: { type: 'open-input', open: false }, context: {} },
	'trigger-id-input': { event: { type: 'trigger-id-input', trigger: T2 }, context: {} },
	hold: { event: { type: 'hold', close: 1 }, context: {} },
	'enter-started': { event: { type: 'enter-started' }, context: {} },
	'enter-finished': { event: { type: 'enter-finished' }, context: {} },
	'exit-finished': { event: { type: 'exit-finished' }, context: {} },
	'close-parts-changed': { event: { type: 'close-parts-changed' }, context: {} },
	'hover-enter': { event: enter, context: {} },
	'hover-move': { event: { type: 'hover-move', trigger: T1, delay: 300 }, context: {} },
	'popup-press': { event: popupPress, context: {} },
	'hover-leave': { event: leave, context: {} },
	'hover-leave/focus-trigger': { event: blurTo({ kind: 'trigger', trigger: T2 }), context: {} },
	'hover-leave/focus-elsewhere': { event: blurTo({ kind: 'elsewhere' }), context: {} },
	'hover-leave/focus-trigger/dismisses': {
		event: blurTo({ kind: 'trigger', trigger: T2 }),
		context: { focusLeaveElsewhere: 'dismisses' },
	},
	'hover-leave/focus-disabled-trigger/dismisses': {
		event: blurTo({ kind: 'trigger', trigger: T2 }),
		context: { focusLeaveElsewhere: 'dismisses', disabledTriggers: new Set([T2]) },
	},
	'hover-leave/focus-elsewhere/dismisses': {
		event: blurTo({ kind: 'elsewhere' }),
		context: { focusLeaveElsewhere: 'dismisses' },
	},
	'timer-elapsed': { event: hoverOpen, context: {} },
	'trigger-disabled': {
		event: { type: 'trigger-disabled', trigger: T1 },
		context: { disabledTriggers: new Set([T1]) },
	},
	dismiss: { event: { type: 'dismiss', reason: 'disabled' }, context: {} },
	'dismiss/sibling-opened': { event: { type: 'dismiss', reason: 'sibling-opened' }, context: {} },
	'parent-released': {
		event: { type: 'parent-released', timing: { kind: 'after-delay', closeDelay: brnMs(0) } },
		context: {},
	},
	'parent-released/now': { event: { type: 'parent-released', timing: { kind: 'now' } }, context: {} },
	'program-unmount': { event: { type: 'program-unmount' }, context: {} },
	'content-removed': { event: { type: 'content-removed' }, context: {} },
	'content-replaced': { event: { type: 'content-replaced' }, context: {} },
	'created-open': { event: { type: 'created-open' }, context: {} },
	'parts-settled': { event: { type: 'parts-settled', trigger: T1 }, context: {} },
	'keep-mounted-input': { event: { type: 'keep-mounted-input', keep: true }, context: { keepMounted: true } },
	'keep-mounted-input/off': { event: { type: 'keep-mounted-input', keep: false }, context: {} },
	destroyed: { event: { type: 'destroyed' }, context: {} },
};

const table: { readonly [Key in Row]: { readonly [Key in Column]: Outcome } } = {
	closed: {
		'trigger-press': ['open/pinned/trigger-press/free/none', 'mount-view', 'start-positioning', 'enter-tree', 'focus'],
		'trigger-press/closes': ['closed'],
		'trigger-press/ignored': ['closed'],
		'area-press': ['open/pinned/trigger-press/free/none', 'mount-view', 'start-positioning', 'enter-tree', 'focus'],
		'item-press': ['closed'],
		'press-released-outside': ['closed'],
		'outside-press': ['closed'],
		'escape-key': ['closed'],
		'close-press': ['closed'],
		'focus-out': ['closed'],
		'focus-guard': ['closed'],
		scroll: ['closed'],
		'trigger-removed': ['closed'],
		'trigger-removed/close': ['closed'],
		'owner-gone': ['closed'],
		'trigger-renamed': ['closed'],
		'trigger-recycled': ['closed'],
		'program-open': ['open/pinned/program/free/none', 'mount-view', 'start-positioning', 'enter-tree', 'focus'],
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
		'hover-leave/focus-trigger': ['closed', 'cancel-timer'],
		'hover-leave/focus-elsewhere': ['closed', 'cancel-timer'],
		'hover-leave/focus-trigger/dismisses': ['closed', 'cancel-timer'],
		'hover-leave/focus-disabled-trigger/dismisses': ['closed', 'cancel-timer'],
		'hover-leave/focus-elsewhere/dismisses': ['closed', 'cancel-timer'],
		'timer-elapsed': ['closed'],
		'trigger-disabled': ['closed'],
		dismiss: ['closed'],
		'dismiss/sibling-opened': ['closed'],
		'parent-released': ['closed', 'cancel-timer'],
		'parent-released/now': ['closed', 'cancel-timer'],
		'program-unmount': ['closed'],
		'content-removed': ['closed'],
		'content-replaced': ['closed'],
		'created-open': ['closed'],
		'parts-settled': ['closed'],
		'keep-mounted-input': ['closed', 'mount-view', 'hide-view'],
		'keep-mounted-input/off': ['closed'],
		destroyed: ['destroyed'],
	},
	'open/hovering/impatient': {
		'trigger-press': [
			'open/pinned/early-click/free/none',
			'cancel-timer',
			'cancel-timer',
			'cancel-timer',
			'cancel-timer',
		],
		'trigger-press/closes': ['closing/dismissed', 'leave-tree', 'cancel-timer', 'cancel-timer'],
		'trigger-press/ignored': ['open/hovering/impatient'],
		'area-press': ['open/hovering/impatient'],
		'item-press': ['closing/dismissed', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'press-released-outside': ['closing/dismissed', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'outside-press': ['closing/dismissed', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'escape-key': ['closing/dismissed', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'close-press': ['closing/dismissed', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'focus-out': ['open/hovering/impatient'],
		'focus-guard': ['closing/dismissed', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		scroll: ['open/hovering/impatient'],
		'trigger-removed': ['open/hovering/impatient'],
		'trigger-removed/close': ['closing/dismissed', 'leave-tree', 'cancel-timer', 'cancel-timer'],
		'owner-gone': ['closing/dismissed', 'leave-tree', 'cancel-timer', 'cancel-timer'],
		'trigger-renamed': ['open/hovering/impatient'],
		'trigger-recycled': ['open/hovering/impatient'],
		'program-open': ['open/pinned/program/free/none', 'start-positioning', 'cancel-timer', 'cancel-timer'],
		'program-close': ['closing/dismissed', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'open-input': ['closing/dismissed', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'trigger-id-input': ['open/hovering/impatient', 'start-positioning'],
		hold: ['open/hovering/impatient'],
		'enter-started': ['open/hovering/impatient'],
		'enter-finished': ['open/hovering/impatient', 'emit-change-complete'],
		'exit-finished': ['open/hovering/impatient'],
		'close-parts-changed': ['open/hovering/impatient'],
		'hover-enter': ['open/hovering/impatient'],
		'hover-move': ['open/hovering/impatient'],
		'popup-press': [
			'open/pinned/popup-press/free/none',
			'cancel-timer',
			'cancel-timer',
			'cancel-timer',
			'cancel-timer',
		],
		'hover-leave': ['open/hovering/leaving/following', 'cancel-timer', 'start-timer'],
		'hover-leave/focus-trigger': ['open/hovering/leaving/following', 'cancel-timer', 'start-timer'],
		'hover-leave/focus-elsewhere': ['open/hovering/leaving/following', 'cancel-timer', 'start-timer'],
		'hover-leave/focus-trigger/dismisses': ['open/hovering/leaving/following', 'cancel-timer', 'start-timer'],
		'hover-leave/focus-disabled-trigger/dismisses': ['closing/dismissed', 'leave-tree', 'cancel-timer', 'cancel-timer'],
		'hover-leave/focus-elsewhere/dismisses': ['closing/dismissed', 'leave-tree', 'cancel-timer', 'cancel-timer'],
		'timer-elapsed': ['open/hovering/impatient'],
		'trigger-disabled': ['closing/dismissed', 'leave-tree', 'cancel-timer', 'cancel-timer'],
		dismiss: ['closing/dismissed', 'leave-tree', 'cancel-timer', 'cancel-timer'],
		'dismiss/sibling-opened': ['closing/dismissed', 'leave-tree', 'cancel-timer', 'cancel-timer'],
		'parent-released': ['open/hovering/leaving/following', 'cancel-timer', 'start-timer'],
		'parent-released/now': ['closing/hover-ended', 'leave-tree', 'cancel-timer', 'cancel-timer'],
		'program-unmount': ['open/hovering/impatient'],
		'content-removed': ['closing/dismissed', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'content-replaced': ['open/hovering/impatient', 'remount-view', 'start-positioning'],
		'created-open': ['open/hovering/impatient'],
		'parts-settled': ['open/hovering/impatient'],
		'keep-mounted-input': ['open/hovering/impatient'],
		'keep-mounted-input/off': ['open/hovering/impatient'],
		destroyed: ['destroyed', 'leave-tree', 'stop-positioning', 'unmount-view', 'cancel-timer', 'cancel-timer'],
	},
	'open/hovering/patient': {
		'trigger-press': ['closing/dismissed', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'trigger-press/closes': ['closing/dismissed', 'leave-tree', 'cancel-timer', 'cancel-timer'],
		'trigger-press/ignored': ['open/hovering/patient'],
		'area-press': ['open/hovering/patient'],
		'item-press': ['closing/dismissed', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'press-released-outside': ['closing/dismissed', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'outside-press': ['closing/dismissed', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'escape-key': ['closing/dismissed', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'close-press': ['closing/dismissed', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'focus-out': ['open/hovering/patient'],
		'focus-guard': ['closing/dismissed', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		scroll: ['open/hovering/patient'],
		'trigger-removed': ['open/hovering/patient'],
		'trigger-removed/close': ['closing/dismissed', 'leave-tree', 'cancel-timer', 'cancel-timer'],
		'owner-gone': ['closing/dismissed', 'leave-tree', 'cancel-timer', 'cancel-timer'],
		'trigger-renamed': ['open/hovering/patient'],
		'trigger-recycled': ['open/hovering/patient'],
		'program-open': ['open/pinned/program/free/none', 'start-positioning', 'cancel-timer', 'cancel-timer'],
		'program-close': ['closing/dismissed', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'open-input': ['closing/dismissed', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'trigger-id-input': ['open/hovering/patient', 'start-positioning'],
		hold: ['open/hovering/patient'],
		'enter-started': ['open/hovering/patient'],
		'enter-finished': ['open/hovering/patient', 'emit-change-complete'],
		'exit-finished': ['open/hovering/patient'],
		'close-parts-changed': ['open/hovering/patient'],
		'hover-enter': ['open/hovering/patient'],
		'hover-move': ['open/hovering/patient'],
		'popup-press': [
			'open/pinned/popup-press/free/none',
			'cancel-timer',
			'cancel-timer',
			'cancel-timer',
			'cancel-timer',
		],
		'hover-leave': ['open/hovering/leaving/following', 'cancel-timer', 'start-timer'],
		'hover-leave/focus-trigger': ['open/hovering/leaving/following', 'cancel-timer', 'start-timer'],
		'hover-leave/focus-elsewhere': ['open/hovering/leaving/following', 'cancel-timer', 'start-timer'],
		'hover-leave/focus-trigger/dismisses': ['open/hovering/leaving/following', 'cancel-timer', 'start-timer'],
		'hover-leave/focus-disabled-trigger/dismisses': ['closing/dismissed', 'leave-tree', 'cancel-timer', 'cancel-timer'],
		'hover-leave/focus-elsewhere/dismisses': ['closing/dismissed', 'leave-tree', 'cancel-timer', 'cancel-timer'],
		'timer-elapsed': ['open/hovering/patient'],
		'trigger-disabled': ['closing/dismissed', 'leave-tree', 'cancel-timer', 'cancel-timer'],
		dismiss: ['closing/dismissed', 'leave-tree', 'cancel-timer', 'cancel-timer'],
		'dismiss/sibling-opened': ['closing/dismissed', 'leave-tree', 'cancel-timer', 'cancel-timer'],
		'parent-released': ['open/hovering/leaving/following', 'cancel-timer', 'start-timer'],
		'parent-released/now': ['closing/hover-ended', 'leave-tree', 'cancel-timer', 'cancel-timer'],
		'program-unmount': ['open/hovering/patient'],
		'content-removed': ['closing/dismissed', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'content-replaced': ['open/hovering/patient', 'remount-view', 'start-positioning'],
		'created-open': ['open/hovering/patient'],
		'parts-settled': ['open/hovering/patient'],
		'keep-mounted-input': ['open/hovering/patient'],
		'keep-mounted-input/off': ['open/hovering/patient'],
		destroyed: ['destroyed', 'leave-tree', 'stop-positioning', 'unmount-view', 'cancel-timer', 'cancel-timer'],
	},
	'open/hovering/leaving/following': {
		'trigger-press': [
			'open/pinned/early-click/free/none',
			'cancel-timer',
			'cancel-timer',
			'cancel-timer',
			'cancel-timer',
		],
		'trigger-press/closes': ['closing/dismissed', 'leave-tree', 'cancel-timer', 'cancel-timer'],
		'trigger-press/ignored': ['open/hovering/leaving/following'],
		'area-press': ['open/hovering/leaving/following'],
		'item-press': ['closing/dismissed', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'press-released-outside': ['closing/dismissed', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'outside-press': ['closing/dismissed', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'escape-key': ['closing/dismissed', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'close-press': ['closing/dismissed', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'focus-out': ['open/hovering/leaving/following'],
		'focus-guard': ['closing/dismissed', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		scroll: ['open/hovering/leaving/following'],
		'trigger-removed': ['open/hovering/leaving/following'],
		'trigger-removed/close': ['closing/dismissed', 'leave-tree', 'cancel-timer', 'cancel-timer'],
		'owner-gone': ['closing/dismissed', 'leave-tree', 'cancel-timer', 'cancel-timer'],
		'trigger-renamed': ['open/hovering/leaving/following'],
		'trigger-recycled': ['open/hovering/leaving/following'],
		'program-open': ['open/pinned/program/free/none', 'start-positioning', 'cancel-timer', 'cancel-timer'],
		'program-close': ['closing/dismissed', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'open-input': ['closing/dismissed', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'trigger-id-input': ['open/hovering/leaving/following', 'start-positioning'],
		hold: ['open/hovering/leaving/following'],
		'enter-started': ['open/hovering/leaving/following'],
		'enter-finished': ['open/hovering/leaving/following', 'emit-change-complete'],
		'exit-finished': ['open/hovering/leaving/following'],
		'close-parts-changed': ['open/hovering/leaving/following'],
		'hover-enter': ['open/hovering/impatient', 'cancel-timer', 'start-timer'],
		'hover-move': ['open/hovering/leaving/following'],
		'popup-press': [
			'open/pinned/popup-press/free/none',
			'cancel-timer',
			'cancel-timer',
			'cancel-timer',
			'cancel-timer',
		],
		'hover-leave': ['open/hovering/leaving/following', 'cancel-timer'],
		'hover-leave/focus-trigger': ['open/hovering/leaving/following', 'cancel-timer'],
		'hover-leave/focus-elsewhere': ['open/hovering/leaving/following', 'cancel-timer'],
		'hover-leave/focus-trigger/dismisses': ['open/hovering/leaving/following', 'cancel-timer'],
		'hover-leave/focus-disabled-trigger/dismisses': ['closing/dismissed', 'leave-tree', 'cancel-timer', 'cancel-timer'],
		'hover-leave/focus-elsewhere/dismisses': ['closing/dismissed', 'leave-tree', 'cancel-timer', 'cancel-timer'],
		'timer-elapsed': ['open/hovering/leaving/following'],
		'trigger-disabled': ['closing/dismissed', 'leave-tree', 'cancel-timer', 'cancel-timer'],
		dismiss: ['closing/dismissed', 'leave-tree', 'cancel-timer', 'cancel-timer'],
		'dismiss/sibling-opened': ['closing/dismissed', 'leave-tree', 'cancel-timer', 'cancel-timer'],
		'parent-released': ['open/hovering/leaving/following', 'cancel-timer'],
		'parent-released/now': ['closing/hover-ended', 'leave-tree', 'cancel-timer', 'cancel-timer'],
		'program-unmount': ['open/hovering/leaving/following'],
		'content-removed': ['closing/dismissed', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'content-replaced': ['open/hovering/leaving/following', 'remount-view', 'start-positioning'],
		'created-open': ['open/hovering/leaving/following'],
		'parts-settled': ['open/hovering/leaving/following'],
		'keep-mounted-input': ['open/hovering/leaving/following'],
		'keep-mounted-input/off': ['open/hovering/leaving/following'],
		destroyed: ['destroyed', 'leave-tree', 'stop-positioning', 'unmount-view', 'cancel-timer', 'cancel-timer'],
	},
	'open/hovering/leaving/pinned-by-program': {
		'trigger-press': [
			'open/pinned/trigger-press/free/none',
			'cancel-timer',
			'cancel-timer',
			'cancel-timer',
			'cancel-timer',
		],
		'trigger-press/closes': ['closing/dismissed', 'leave-tree', 'cancel-timer', 'cancel-timer'],
		'trigger-press/ignored': ['open/hovering/leaving/pinned-by-program'],
		'area-press': ['open/hovering/leaving/pinned-by-program'],
		'item-press': ['closing/dismissed', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'press-released-outside': ['closing/dismissed', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'outside-press': ['closing/dismissed', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'escape-key': ['closing/dismissed', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'close-press': ['closing/dismissed', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'focus-out': ['open/hovering/leaving/pinned-by-program'],
		'focus-guard': ['closing/dismissed', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		scroll: ['open/hovering/leaving/pinned-by-program'],
		'trigger-removed': ['open/hovering/leaving/pinned-by-program'],
		'trigger-removed/close': ['closing/dismissed', 'leave-tree', 'cancel-timer', 'cancel-timer'],
		'owner-gone': ['closing/dismissed', 'leave-tree', 'cancel-timer', 'cancel-timer'],
		'trigger-renamed': ['open/hovering/leaving/pinned-by-program'],
		'trigger-recycled': ['open/hovering/leaving/pinned-by-program'],
		'program-open': ['open/pinned/program/free/none', 'start-positioning', 'cancel-timer', 'cancel-timer'],
		'program-close': ['closing/dismissed', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'open-input': ['closing/dismissed', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'trigger-id-input': ['open/hovering/leaving/pinned-by-program', 'start-positioning'],
		hold: ['open/hovering/leaving/pinned-by-program'],
		'enter-started': ['open/hovering/leaving/pinned-by-program'],
		'enter-finished': ['open/hovering/leaving/pinned-by-program', 'emit-change-complete'],
		'exit-finished': ['open/hovering/leaving/pinned-by-program'],
		'close-parts-changed': ['open/hovering/leaving/pinned-by-program'],
		'hover-enter': ['open/pinned/program/free/none', 'cancel-timer', 'cancel-timer', 'cancel-timer'],
		'hover-move': ['open/hovering/leaving/pinned-by-program'],
		'popup-press': [
			'open/pinned/popup-press/free/none',
			'cancel-timer',
			'cancel-timer',
			'cancel-timer',
			'cancel-timer',
		],
		'hover-leave': ['open/hovering/leaving/pinned-by-program', 'cancel-timer'],
		'hover-leave/focus-trigger': ['open/hovering/leaving/pinned-by-program', 'cancel-timer'],
		'hover-leave/focus-elsewhere': ['open/hovering/leaving/pinned-by-program', 'cancel-timer'],
		'hover-leave/focus-trigger/dismisses': ['open/hovering/leaving/pinned-by-program', 'cancel-timer'],
		'hover-leave/focus-disabled-trigger/dismisses': ['closing/dismissed', 'leave-tree', 'cancel-timer', 'cancel-timer'],
		'hover-leave/focus-elsewhere/dismisses': ['closing/dismissed', 'leave-tree', 'cancel-timer', 'cancel-timer'],
		'timer-elapsed': ['open/hovering/leaving/pinned-by-program'],
		'trigger-disabled': ['closing/dismissed', 'leave-tree', 'cancel-timer', 'cancel-timer'],
		dismiss: ['closing/dismissed', 'leave-tree', 'cancel-timer', 'cancel-timer'],
		'dismiss/sibling-opened': ['closing/dismissed', 'leave-tree', 'cancel-timer', 'cancel-timer'],
		'parent-released': ['open/hovering/leaving/pinned-by-program', 'cancel-timer'],
		'parent-released/now': ['closing/hover-ended', 'leave-tree', 'cancel-timer', 'cancel-timer'],
		'program-unmount': ['open/hovering/leaving/pinned-by-program'],
		'content-removed': ['closing/dismissed', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'content-replaced': ['open/hovering/leaving/pinned-by-program', 'remount-view', 'start-positioning'],
		'created-open': ['open/hovering/leaving/pinned-by-program'],
		'parts-settled': ['open/hovering/leaving/pinned-by-program'],
		'keep-mounted-input': ['open/hovering/leaving/pinned-by-program'],
		'keep-mounted-input/off': ['open/hovering/leaving/pinned-by-program'],
		destroyed: ['destroyed', 'leave-tree', 'stop-positioning', 'unmount-view', 'cancel-timer', 'cancel-timer'],
	},
	'open/pinned/trigger-press/free/none': {
		'trigger-press': ['closing/dismissed', 'leave-tree', 'focus'],
		'trigger-press/closes': ['closing/dismissed', 'leave-tree'],
		'trigger-press/ignored': ['open/pinned/trigger-press/free/none'],
		'area-press': ['open/pinned/trigger-press/free/none'],
		'item-press': ['closing/dismissed', 'leave-tree', 'focus'],
		'press-released-outside': ['closing/dismissed', 'leave-tree', 'focus'],
		'outside-press': ['closing/dismissed', 'leave-tree', 'focus'],
		'escape-key': ['closing/dismissed', 'leave-tree', 'focus'],
		'close-press': ['closing/dismissed', 'leave-tree', 'focus'],
		'focus-out': ['closing/dismissed', 'leave-tree'],
		'focus-guard': ['closing/dismissed', 'leave-tree', 'focus'],
		scroll: ['open/pinned/trigger-press/free/none'],
		'trigger-removed': ['open/pinned/trigger-press/free/none'],
		'trigger-removed/close': ['closing/dismissed', 'leave-tree'],
		'owner-gone': ['closing/dismissed', 'leave-tree'],
		'trigger-renamed': ['open/pinned/trigger-press/free/none'],
		'trigger-recycled': ['open/pinned/trigger-press/free/none'],
		'program-open': ['open/pinned/program/free/none', 'start-positioning'],
		'program-close': ['closing/dismissed', 'leave-tree', 'focus'],
		'open-input': ['closing/dismissed', 'leave-tree', 'focus'],
		'trigger-id-input': ['open/pinned/trigger-press/free/none', 'start-positioning'],
		hold: ['open/pinned/trigger-press/free/none'],
		'enter-started': ['open/pinned/trigger-press/free/none'],
		'enter-finished': ['open/pinned/trigger-press/free/none', 'emit-change-complete'],
		'exit-finished': ['open/pinned/trigger-press/free/none'],
		'close-parts-changed': ['open/pinned/trigger-press/free/none', 'restore-outside'],
		'hover-enter': ['open/pinned/trigger-press/free/none'],
		'hover-move': ['open/pinned/trigger-press/free/none'],
		'popup-press': ['open/pinned/trigger-press/free/none'],
		'hover-leave': ['open/pinned/trigger-press/free/none', 'cancel-timer'],
		'hover-leave/focus-trigger': ['open/pinned/trigger-press/free/none', 'cancel-timer'],
		'hover-leave/focus-elsewhere': ['open/pinned/trigger-press/free/none', 'cancel-timer'],
		'hover-leave/focus-trigger/dismisses': ['open/pinned/trigger-press/free/none', 'cancel-timer'],
		'hover-leave/focus-disabled-trigger/dismisses': ['closing/dismissed', 'leave-tree'],
		'hover-leave/focus-elsewhere/dismisses': ['closing/dismissed', 'leave-tree'],
		'timer-elapsed': ['open/pinned/trigger-press/free/none'],
		'trigger-disabled': ['closing/dismissed', 'leave-tree'],
		dismiss: ['closing/dismissed', 'leave-tree'],
		'dismiss/sibling-opened': ['closing/dismissed', 'leave-tree'],
		'parent-released': ['closing/dismissed', 'leave-tree'],
		'parent-released/now': ['closing/dismissed', 'leave-tree'],
		'program-unmount': ['open/pinned/trigger-press/free/none'],
		'content-removed': ['closing/dismissed', 'leave-tree', 'focus'],
		'content-replaced': ['open/pinned/trigger-press/free/none', 'remount-view', 'start-positioning', 'focus'],
		'created-open': ['open/pinned/trigger-press/free/none'],
		'parts-settled': ['open/pinned/trigger-press/free/none'],
		'keep-mounted-input': ['open/pinned/trigger-press/free/none'],
		'keep-mounted-input/off': ['open/pinned/trigger-press/free/none'],
		destroyed: ['destroyed', 'leave-tree', 'stop-positioning', 'unmount-view'],
	},
	'open/pinned/trigger-press/trapped/none': {
		'trigger-press': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'trigger-press/closes': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'trigger-press/ignored': ['open/pinned/trigger-press/trapped/none'],
		'area-press': ['open/pinned/trigger-press/trapped/none'],
		'item-press': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'press-released-outside': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'outside-press': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'escape-key': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'close-press': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'focus-out': ['open/pinned/trigger-press/trapped/none'],
		'focus-guard': ['open/pinned/trigger-press/trapped/none', 'focus'],
		scroll: ['open/pinned/trigger-press/trapped/none'],
		'trigger-removed': ['open/pinned/trigger-press/trapped/none'],
		'trigger-removed/close': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'owner-gone': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'trigger-renamed': ['open/pinned/trigger-press/trapped/none'],
		'trigger-recycled': ['open/pinned/trigger-press/trapped/none'],
		'program-open': ['open/pinned/program/trapped/none', 'start-positioning'],
		'program-close': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'open-input': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'trigger-id-input': ['open/pinned/trigger-press/trapped/none', 'start-positioning'],
		hold: ['open/pinned/trigger-press/trapped/none'],
		'enter-started': ['open/pinned/trigger-press/trapped/none'],
		'enter-finished': ['open/pinned/trigger-press/trapped/none', 'emit-change-complete'],
		'exit-finished': ['open/pinned/trigger-press/trapped/none'],
		'close-parts-changed': ['open/pinned/trigger-press/trapped/none', 'make-outside-inert'],
		'hover-enter': ['open/pinned/trigger-press/trapped/none'],
		'hover-move': ['open/pinned/trigger-press/trapped/none'],
		'popup-press': ['open/pinned/trigger-press/trapped/none'],
		'hover-leave': ['open/pinned/trigger-press/trapped/none', 'cancel-timer'],
		'hover-leave/focus-trigger': ['open/pinned/trigger-press/trapped/none', 'cancel-timer'],
		'hover-leave/focus-elsewhere': ['open/pinned/trigger-press/trapped/none', 'cancel-timer'],
		'hover-leave/focus-trigger/dismisses': ['open/pinned/trigger-press/trapped/none', 'cancel-timer'],
		'hover-leave/focus-disabled-trigger/dismisses': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'hover-leave/focus-elsewhere/dismisses': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'timer-elapsed': ['open/pinned/trigger-press/trapped/none'],
		'trigger-disabled': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		dismiss: ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'dismiss/sibling-opened': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'parent-released': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'parent-released/now': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'program-unmount': ['open/pinned/trigger-press/trapped/none'],
		'content-removed': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'content-replaced': ['open/pinned/trigger-press/trapped/none', 'remount-view', 'start-positioning', 'focus'],
		'created-open': ['open/pinned/trigger-press/trapped/none'],
		'parts-settled': ['open/pinned/trigger-press/trapped/none'],
		'keep-mounted-input': ['open/pinned/trigger-press/trapped/none'],
		'keep-mounted-input/off': ['open/pinned/trigger-press/trapped/none'],
		destroyed: ['destroyed', 'leave-tree', 'restore-outside', 'stop-positioning', 'unmount-view'],
	},
	'open/pinned/trigger-press/free/immediate': {
		'trigger-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'focus'],
		'trigger-press/closes': ['closing/dismissed', 'leave-tree', 'unlock-scroll'],
		'trigger-press/ignored': ['open/pinned/trigger-press/free/immediate'],
		'area-press': ['open/pinned/trigger-press/free/immediate'],
		'item-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'focus'],
		'press-released-outside': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'focus'],
		'outside-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'focus'],
		'escape-key': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'focus'],
		'close-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'focus'],
		'focus-out': ['closing/dismissed', 'leave-tree', 'unlock-scroll'],
		'focus-guard': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'focus'],
		scroll: ['open/pinned/trigger-press/free/immediate'],
		'trigger-removed': ['open/pinned/trigger-press/free/immediate'],
		'trigger-removed/close': ['closing/dismissed', 'leave-tree', 'unlock-scroll'],
		'owner-gone': ['closing/dismissed', 'leave-tree', 'unlock-scroll'],
		'trigger-renamed': ['open/pinned/trigger-press/free/immediate'],
		'trigger-recycled': ['open/pinned/trigger-press/free/immediate'],
		'program-open': ['open/pinned/program/free/immediate', 'start-positioning'],
		'program-close': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'focus'],
		'open-input': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'focus'],
		'trigger-id-input': ['open/pinned/trigger-press/free/immediate', 'start-positioning'],
		hold: ['open/pinned/trigger-press/free/immediate'],
		'enter-started': ['open/pinned/trigger-press/free/immediate'],
		'enter-finished': ['open/pinned/trigger-press/free/immediate', 'emit-change-complete'],
		'exit-finished': ['open/pinned/trigger-press/free/immediate'],
		'close-parts-changed': ['open/pinned/trigger-press/free/immediate', 'restore-outside'],
		'hover-enter': ['open/pinned/trigger-press/free/immediate'],
		'hover-move': ['open/pinned/trigger-press/free/immediate'],
		'popup-press': ['open/pinned/trigger-press/free/immediate'],
		'hover-leave': ['open/pinned/trigger-press/free/immediate', 'cancel-timer'],
		'hover-leave/focus-trigger': ['open/pinned/trigger-press/free/immediate', 'cancel-timer'],
		'hover-leave/focus-elsewhere': ['open/pinned/trigger-press/free/immediate', 'cancel-timer'],
		'hover-leave/focus-trigger/dismisses': ['open/pinned/trigger-press/free/immediate', 'cancel-timer'],
		'hover-leave/focus-disabled-trigger/dismisses': ['closing/dismissed', 'leave-tree', 'unlock-scroll'],
		'hover-leave/focus-elsewhere/dismisses': ['closing/dismissed', 'leave-tree', 'unlock-scroll'],
		'timer-elapsed': ['open/pinned/trigger-press/free/immediate'],
		'trigger-disabled': ['closing/dismissed', 'leave-tree', 'unlock-scroll'],
		dismiss: ['closing/dismissed', 'leave-tree', 'unlock-scroll'],
		'dismiss/sibling-opened': ['closing/dismissed', 'leave-tree', 'unlock-scroll'],
		'parent-released': ['closing/dismissed', 'leave-tree', 'unlock-scroll'],
		'parent-released/now': ['closing/dismissed', 'leave-tree', 'unlock-scroll'],
		'program-unmount': ['open/pinned/trigger-press/free/immediate'],
		'content-removed': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'focus'],
		'content-replaced': ['open/pinned/trigger-press/free/immediate', 'remount-view', 'start-positioning', 'focus'],
		'created-open': ['open/pinned/trigger-press/free/immediate'],
		'parts-settled': ['open/pinned/trigger-press/free/immediate'],
		'keep-mounted-input': ['open/pinned/trigger-press/free/immediate'],
		'keep-mounted-input/off': ['open/pinned/trigger-press/free/immediate'],
		destroyed: ['destroyed', 'leave-tree', 'unlock-scroll', 'stop-positioning', 'unmount-view'],
	},
	'open/pinned/trigger-press/trapped/immediate': {
		'trigger-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside', 'focus'],
		'trigger-press/closes': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside'],
		'trigger-press/ignored': ['open/pinned/trigger-press/trapped/immediate'],
		'area-press': ['open/pinned/trigger-press/trapped/immediate'],
		'item-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside', 'focus'],
		'press-released-outside': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside', 'focus'],
		'outside-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside', 'focus'],
		'escape-key': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside', 'focus'],
		'close-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside', 'focus'],
		'focus-out': ['open/pinned/trigger-press/trapped/immediate'],
		'focus-guard': ['open/pinned/trigger-press/trapped/immediate', 'focus'],
		scroll: ['open/pinned/trigger-press/trapped/immediate'],
		'trigger-removed': ['open/pinned/trigger-press/trapped/immediate'],
		'trigger-removed/close': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside'],
		'owner-gone': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside'],
		'trigger-renamed': ['open/pinned/trigger-press/trapped/immediate'],
		'trigger-recycled': ['open/pinned/trigger-press/trapped/immediate'],
		'program-open': ['open/pinned/program/trapped/immediate', 'start-positioning'],
		'program-close': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside', 'focus'],
		'open-input': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside', 'focus'],
		'trigger-id-input': ['open/pinned/trigger-press/trapped/immediate', 'start-positioning'],
		hold: ['open/pinned/trigger-press/trapped/immediate'],
		'enter-started': ['open/pinned/trigger-press/trapped/immediate'],
		'enter-finished': ['open/pinned/trigger-press/trapped/immediate', 'emit-change-complete'],
		'exit-finished': ['open/pinned/trigger-press/trapped/immediate'],
		'close-parts-changed': ['open/pinned/trigger-press/trapped/immediate', 'make-outside-inert'],
		'hover-enter': ['open/pinned/trigger-press/trapped/immediate'],
		'hover-move': ['open/pinned/trigger-press/trapped/immediate'],
		'popup-press': ['open/pinned/trigger-press/trapped/immediate'],
		'hover-leave': ['open/pinned/trigger-press/trapped/immediate', 'cancel-timer'],
		'hover-leave/focus-trigger': ['open/pinned/trigger-press/trapped/immediate', 'cancel-timer'],
		'hover-leave/focus-elsewhere': ['open/pinned/trigger-press/trapped/immediate', 'cancel-timer'],
		'hover-leave/focus-trigger/dismisses': ['open/pinned/trigger-press/trapped/immediate', 'cancel-timer'],
		'hover-leave/focus-disabled-trigger/dismisses': [
			'closing/dismissed',
			'leave-tree',
			'unlock-scroll',
			'restore-outside',
		],
		'hover-leave/focus-elsewhere/dismisses': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside'],
		'timer-elapsed': ['open/pinned/trigger-press/trapped/immediate'],
		'trigger-disabled': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside'],
		dismiss: ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside'],
		'dismiss/sibling-opened': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside'],
		'parent-released': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside'],
		'parent-released/now': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside'],
		'program-unmount': ['open/pinned/trigger-press/trapped/immediate'],
		'content-removed': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside', 'focus'],
		'content-replaced': ['open/pinned/trigger-press/trapped/immediate', 'remount-view', 'start-positioning', 'focus'],
		'created-open': ['open/pinned/trigger-press/trapped/immediate'],
		'parts-settled': ['open/pinned/trigger-press/trapped/immediate'],
		'keep-mounted-input': ['open/pinned/trigger-press/trapped/immediate'],
		'keep-mounted-input/off': ['open/pinned/trigger-press/trapped/immediate'],
		destroyed: ['destroyed', 'leave-tree', 'unlock-scroll', 'restore-outside', 'stop-positioning', 'unmount-view'],
	},
	'open/pinned/trigger-press/free/cover-on-touch': {
		'trigger-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'focus'],
		'trigger-press/closes': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop'],
		'trigger-press/ignored': ['open/pinned/trigger-press/free/cover-on-touch'],
		'area-press': ['open/pinned/trigger-press/free/cover-on-touch'],
		'item-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'focus'],
		'press-released-outside': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'focus'],
		'outside-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'focus'],
		'escape-key': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'focus'],
		'close-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'focus'],
		'focus-out': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop'],
		'focus-guard': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'focus'],
		scroll: ['open/pinned/trigger-press/free/cover-on-touch'],
		'trigger-removed': ['open/pinned/trigger-press/free/cover-on-touch'],
		'trigger-removed/close': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop'],
		'owner-gone': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop'],
		'trigger-renamed': ['open/pinned/trigger-press/free/cover-on-touch'],
		'trigger-recycled': ['open/pinned/trigger-press/free/cover-on-touch'],
		'program-open': ['open/pinned/program/free/cover-on-touch', 'start-positioning'],
		'program-close': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'focus'],
		'open-input': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'focus'],
		'trigger-id-input': ['open/pinned/trigger-press/free/cover-on-touch', 'start-positioning'],
		hold: ['open/pinned/trigger-press/free/cover-on-touch'],
		'enter-started': ['open/pinned/trigger-press/free/cover-on-touch'],
		'enter-finished': ['open/pinned/trigger-press/free/cover-on-touch', 'emit-change-complete'],
		'exit-finished': ['open/pinned/trigger-press/free/cover-on-touch'],
		'close-parts-changed': ['open/pinned/trigger-press/free/cover-on-touch', 'restore-outside'],
		'hover-enter': ['open/pinned/trigger-press/free/cover-on-touch'],
		'hover-move': ['open/pinned/trigger-press/free/cover-on-touch'],
		'popup-press': ['open/pinned/trigger-press/free/cover-on-touch'],
		'hover-leave': ['open/pinned/trigger-press/free/cover-on-touch', 'cancel-timer'],
		'hover-leave/focus-trigger': ['open/pinned/trigger-press/free/cover-on-touch', 'cancel-timer'],
		'hover-leave/focus-elsewhere': ['open/pinned/trigger-press/free/cover-on-touch', 'cancel-timer'],
		'hover-leave/focus-trigger/dismisses': ['open/pinned/trigger-press/free/cover-on-touch', 'cancel-timer'],
		'hover-leave/focus-disabled-trigger/dismisses': [
			'closing/dismissed',
			'leave-tree',
			'unlock-scroll',
			'hide-backdrop',
		],
		'hover-leave/focus-elsewhere/dismisses': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop'],
		'timer-elapsed': ['open/pinned/trigger-press/free/cover-on-touch'],
		'trigger-disabled': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop'],
		dismiss: ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop'],
		'dismiss/sibling-opened': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop'],
		'parent-released': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop'],
		'parent-released/now': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop'],
		'program-unmount': ['open/pinned/trigger-press/free/cover-on-touch'],
		'content-removed': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'focus'],
		'content-replaced': ['open/pinned/trigger-press/free/cover-on-touch', 'remount-view', 'start-positioning', 'focus'],
		'created-open': ['open/pinned/trigger-press/free/cover-on-touch'],
		'parts-settled': ['open/pinned/trigger-press/free/cover-on-touch'],
		'keep-mounted-input': ['open/pinned/trigger-press/free/cover-on-touch'],
		'keep-mounted-input/off': ['open/pinned/trigger-press/free/cover-on-touch'],
		destroyed: ['destroyed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'stop-positioning', 'unmount-view'],
	},
	'open/pinned/trigger-press/trapped/cover-on-touch': {
		'trigger-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside', 'focus'],
		'trigger-press/closes': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside'],
		'trigger-press/ignored': ['open/pinned/trigger-press/trapped/cover-on-touch'],
		'area-press': ['open/pinned/trigger-press/trapped/cover-on-touch'],
		'item-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside', 'focus'],
		'press-released-outside': [
			'closing/dismissed',
			'leave-tree',
			'unlock-scroll',
			'hide-backdrop',
			'restore-outside',
			'focus',
		],
		'outside-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside', 'focus'],
		'escape-key': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside', 'focus'],
		'close-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside', 'focus'],
		'focus-out': ['open/pinned/trigger-press/trapped/cover-on-touch'],
		'focus-guard': ['open/pinned/trigger-press/trapped/cover-on-touch', 'focus'],
		scroll: ['open/pinned/trigger-press/trapped/cover-on-touch'],
		'trigger-removed': ['open/pinned/trigger-press/trapped/cover-on-touch'],
		'trigger-removed/close': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside'],
		'owner-gone': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside'],
		'trigger-renamed': ['open/pinned/trigger-press/trapped/cover-on-touch'],
		'trigger-recycled': ['open/pinned/trigger-press/trapped/cover-on-touch'],
		'program-open': ['open/pinned/program/trapped/cover-on-touch', 'start-positioning'],
		'program-close': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside', 'focus'],
		'open-input': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside', 'focus'],
		'trigger-id-input': ['open/pinned/trigger-press/trapped/cover-on-touch', 'start-positioning'],
		hold: ['open/pinned/trigger-press/trapped/cover-on-touch'],
		'enter-started': ['open/pinned/trigger-press/trapped/cover-on-touch'],
		'enter-finished': ['open/pinned/trigger-press/trapped/cover-on-touch', 'emit-change-complete'],
		'exit-finished': ['open/pinned/trigger-press/trapped/cover-on-touch'],
		'close-parts-changed': ['open/pinned/trigger-press/trapped/cover-on-touch', 'make-outside-inert'],
		'hover-enter': ['open/pinned/trigger-press/trapped/cover-on-touch'],
		'hover-move': ['open/pinned/trigger-press/trapped/cover-on-touch'],
		'popup-press': ['open/pinned/trigger-press/trapped/cover-on-touch'],
		'hover-leave': ['open/pinned/trigger-press/trapped/cover-on-touch', 'cancel-timer'],
		'hover-leave/focus-trigger': ['open/pinned/trigger-press/trapped/cover-on-touch', 'cancel-timer'],
		'hover-leave/focus-elsewhere': ['open/pinned/trigger-press/trapped/cover-on-touch', 'cancel-timer'],
		'hover-leave/focus-trigger/dismisses': ['open/pinned/trigger-press/trapped/cover-on-touch', 'cancel-timer'],
		'hover-leave/focus-disabled-trigger/dismisses': [
			'closing/dismissed',
			'leave-tree',
			'unlock-scroll',
			'hide-backdrop',
			'restore-outside',
		],
		'hover-leave/focus-elsewhere/dismisses': [
			'closing/dismissed',
			'leave-tree',
			'unlock-scroll',
			'hide-backdrop',
			'restore-outside',
		],
		'timer-elapsed': ['open/pinned/trigger-press/trapped/cover-on-touch'],
		'trigger-disabled': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside'],
		dismiss: ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside'],
		'dismiss/sibling-opened': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside'],
		'parent-released': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside'],
		'parent-released/now': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside'],
		'program-unmount': ['open/pinned/trigger-press/trapped/cover-on-touch'],
		'content-removed': [
			'closing/dismissed',
			'leave-tree',
			'unlock-scroll',
			'hide-backdrop',
			'restore-outside',
			'focus',
		],
		'content-replaced': [
			'open/pinned/trigger-press/trapped/cover-on-touch',
			'remount-view',
			'start-positioning',
			'focus',
		],
		'created-open': ['open/pinned/trigger-press/trapped/cover-on-touch'],
		'parts-settled': ['open/pinned/trigger-press/trapped/cover-on-touch'],
		'keep-mounted-input': ['open/pinned/trigger-press/trapped/cover-on-touch'],
		'keep-mounted-input/off': ['open/pinned/trigger-press/trapped/cover-on-touch'],
		destroyed: [
			'destroyed',
			'leave-tree',
			'unlock-scroll',
			'hide-backdrop',
			'restore-outside',
			'stop-positioning',
			'unmount-view',
		],
	},
	'open/pinned/early-click/free/none': {
		'trigger-press': ['closing/dismissed', 'leave-tree', 'focus'],
		'trigger-press/closes': ['closing/dismissed', 'leave-tree'],
		'trigger-press/ignored': ['open/pinned/early-click/free/none'],
		'area-press': ['open/pinned/early-click/free/none'],
		'item-press': ['closing/dismissed', 'leave-tree', 'focus'],
		'press-released-outside': ['closing/dismissed', 'leave-tree', 'focus'],
		'outside-press': ['closing/dismissed', 'leave-tree', 'focus'],
		'escape-key': ['closing/dismissed', 'leave-tree', 'focus'],
		'close-press': ['closing/dismissed', 'leave-tree', 'focus'],
		'focus-out': ['closing/dismissed', 'leave-tree'],
		'focus-guard': ['closing/dismissed', 'leave-tree', 'focus'],
		scroll: ['open/pinned/early-click/free/none'],
		'trigger-removed': ['open/pinned/early-click/free/none'],
		'trigger-removed/close': ['closing/dismissed', 'leave-tree'],
		'owner-gone': ['closing/dismissed', 'leave-tree'],
		'trigger-renamed': ['open/pinned/early-click/free/none'],
		'trigger-recycled': ['open/pinned/early-click/free/none'],
		'program-open': ['open/pinned/program/free/none', 'start-positioning'],
		'program-close': ['closing/dismissed', 'leave-tree', 'focus'],
		'open-input': ['closing/dismissed', 'leave-tree', 'focus'],
		'trigger-id-input': ['open/pinned/early-click/free/none', 'start-positioning'],
		hold: ['open/pinned/early-click/free/none'],
		'enter-started': ['open/pinned/early-click/free/none'],
		'enter-finished': ['open/pinned/early-click/free/none', 'emit-change-complete'],
		'exit-finished': ['open/pinned/early-click/free/none'],
		'close-parts-changed': ['open/pinned/early-click/free/none', 'restore-outside'],
		'hover-enter': ['open/pinned/early-click/free/none'],
		'hover-move': ['open/pinned/early-click/free/none'],
		'popup-press': ['open/pinned/early-click/free/none'],
		'hover-leave': ['open/pinned/early-click/free/none', 'cancel-timer'],
		'hover-leave/focus-trigger': ['open/pinned/early-click/free/none', 'cancel-timer'],
		'hover-leave/focus-elsewhere': ['open/pinned/early-click/free/none', 'cancel-timer'],
		'hover-leave/focus-trigger/dismisses': ['open/pinned/early-click/free/none', 'cancel-timer'],
		'hover-leave/focus-disabled-trigger/dismisses': ['closing/dismissed', 'leave-tree'],
		'hover-leave/focus-elsewhere/dismisses': ['closing/dismissed', 'leave-tree'],
		'timer-elapsed': ['open/pinned/early-click/free/none'],
		'trigger-disabled': ['closing/dismissed', 'leave-tree'],
		dismiss: ['closing/dismissed', 'leave-tree'],
		'dismiss/sibling-opened': ['closing/dismissed', 'leave-tree'],
		'parent-released': ['closing/dismissed', 'leave-tree'],
		'parent-released/now': ['closing/dismissed', 'leave-tree'],
		'program-unmount': ['open/pinned/early-click/free/none'],
		'content-removed': ['closing/dismissed', 'leave-tree', 'focus'],
		'content-replaced': ['open/pinned/early-click/free/none', 'remount-view', 'start-positioning', 'focus'],
		'created-open': ['open/pinned/early-click/free/none'],
		'parts-settled': ['open/pinned/early-click/free/none'],
		'keep-mounted-input': ['open/pinned/early-click/free/none'],
		'keep-mounted-input/off': ['open/pinned/early-click/free/none'],
		destroyed: ['destroyed', 'leave-tree', 'stop-positioning', 'unmount-view'],
	},
	'open/pinned/early-click/trapped/none': {
		'trigger-press': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'trigger-press/closes': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'trigger-press/ignored': ['open/pinned/early-click/trapped/none'],
		'area-press': ['open/pinned/early-click/trapped/none'],
		'item-press': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'press-released-outside': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'outside-press': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'escape-key': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'close-press': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'focus-out': ['open/pinned/early-click/trapped/none'],
		'focus-guard': ['open/pinned/early-click/trapped/none', 'focus'],
		scroll: ['open/pinned/early-click/trapped/none'],
		'trigger-removed': ['open/pinned/early-click/trapped/none'],
		'trigger-removed/close': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'owner-gone': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'trigger-renamed': ['open/pinned/early-click/trapped/none'],
		'trigger-recycled': ['open/pinned/early-click/trapped/none'],
		'program-open': ['open/pinned/program/trapped/none', 'start-positioning'],
		'program-close': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'open-input': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'trigger-id-input': ['open/pinned/early-click/trapped/none', 'start-positioning'],
		hold: ['open/pinned/early-click/trapped/none'],
		'enter-started': ['open/pinned/early-click/trapped/none'],
		'enter-finished': ['open/pinned/early-click/trapped/none', 'emit-change-complete'],
		'exit-finished': ['open/pinned/early-click/trapped/none'],
		'close-parts-changed': ['open/pinned/early-click/trapped/none', 'make-outside-inert'],
		'hover-enter': ['open/pinned/early-click/trapped/none'],
		'hover-move': ['open/pinned/early-click/trapped/none'],
		'popup-press': ['open/pinned/early-click/trapped/none'],
		'hover-leave': ['open/pinned/early-click/trapped/none', 'cancel-timer'],
		'hover-leave/focus-trigger': ['open/pinned/early-click/trapped/none', 'cancel-timer'],
		'hover-leave/focus-elsewhere': ['open/pinned/early-click/trapped/none', 'cancel-timer'],
		'hover-leave/focus-trigger/dismisses': ['open/pinned/early-click/trapped/none', 'cancel-timer'],
		'hover-leave/focus-disabled-trigger/dismisses': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'hover-leave/focus-elsewhere/dismisses': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'timer-elapsed': ['open/pinned/early-click/trapped/none'],
		'trigger-disabled': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		dismiss: ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'dismiss/sibling-opened': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'parent-released': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'parent-released/now': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'program-unmount': ['open/pinned/early-click/trapped/none'],
		'content-removed': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'content-replaced': ['open/pinned/early-click/trapped/none', 'remount-view', 'start-positioning', 'focus'],
		'created-open': ['open/pinned/early-click/trapped/none'],
		'parts-settled': ['open/pinned/early-click/trapped/none'],
		'keep-mounted-input': ['open/pinned/early-click/trapped/none'],
		'keep-mounted-input/off': ['open/pinned/early-click/trapped/none'],
		destroyed: ['destroyed', 'leave-tree', 'restore-outside', 'stop-positioning', 'unmount-view'],
	},
	'open/pinned/early-click/free/immediate': {
		'trigger-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'focus'],
		'trigger-press/closes': ['closing/dismissed', 'leave-tree', 'unlock-scroll'],
		'trigger-press/ignored': ['open/pinned/early-click/free/immediate'],
		'area-press': ['open/pinned/early-click/free/immediate'],
		'item-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'focus'],
		'press-released-outside': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'focus'],
		'outside-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'focus'],
		'escape-key': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'focus'],
		'close-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'focus'],
		'focus-out': ['closing/dismissed', 'leave-tree', 'unlock-scroll'],
		'focus-guard': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'focus'],
		scroll: ['open/pinned/early-click/free/immediate'],
		'trigger-removed': ['open/pinned/early-click/free/immediate'],
		'trigger-removed/close': ['closing/dismissed', 'leave-tree', 'unlock-scroll'],
		'owner-gone': ['closing/dismissed', 'leave-tree', 'unlock-scroll'],
		'trigger-renamed': ['open/pinned/early-click/free/immediate'],
		'trigger-recycled': ['open/pinned/early-click/free/immediate'],
		'program-open': ['open/pinned/program/free/immediate', 'start-positioning'],
		'program-close': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'focus'],
		'open-input': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'focus'],
		'trigger-id-input': ['open/pinned/early-click/free/immediate', 'start-positioning'],
		hold: ['open/pinned/early-click/free/immediate'],
		'enter-started': ['open/pinned/early-click/free/immediate'],
		'enter-finished': ['open/pinned/early-click/free/immediate', 'emit-change-complete'],
		'exit-finished': ['open/pinned/early-click/free/immediate'],
		'close-parts-changed': ['open/pinned/early-click/free/immediate', 'restore-outside'],
		'hover-enter': ['open/pinned/early-click/free/immediate'],
		'hover-move': ['open/pinned/early-click/free/immediate'],
		'popup-press': ['open/pinned/early-click/free/immediate'],
		'hover-leave': ['open/pinned/early-click/free/immediate', 'cancel-timer'],
		'hover-leave/focus-trigger': ['open/pinned/early-click/free/immediate', 'cancel-timer'],
		'hover-leave/focus-elsewhere': ['open/pinned/early-click/free/immediate', 'cancel-timer'],
		'hover-leave/focus-trigger/dismisses': ['open/pinned/early-click/free/immediate', 'cancel-timer'],
		'hover-leave/focus-disabled-trigger/dismisses': ['closing/dismissed', 'leave-tree', 'unlock-scroll'],
		'hover-leave/focus-elsewhere/dismisses': ['closing/dismissed', 'leave-tree', 'unlock-scroll'],
		'timer-elapsed': ['open/pinned/early-click/free/immediate'],
		'trigger-disabled': ['closing/dismissed', 'leave-tree', 'unlock-scroll'],
		dismiss: ['closing/dismissed', 'leave-tree', 'unlock-scroll'],
		'dismiss/sibling-opened': ['closing/dismissed', 'leave-tree', 'unlock-scroll'],
		'parent-released': ['closing/dismissed', 'leave-tree', 'unlock-scroll'],
		'parent-released/now': ['closing/dismissed', 'leave-tree', 'unlock-scroll'],
		'program-unmount': ['open/pinned/early-click/free/immediate'],
		'content-removed': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'focus'],
		'content-replaced': ['open/pinned/early-click/free/immediate', 'remount-view', 'start-positioning', 'focus'],
		'created-open': ['open/pinned/early-click/free/immediate'],
		'parts-settled': ['open/pinned/early-click/free/immediate'],
		'keep-mounted-input': ['open/pinned/early-click/free/immediate'],
		'keep-mounted-input/off': ['open/pinned/early-click/free/immediate'],
		destroyed: ['destroyed', 'leave-tree', 'unlock-scroll', 'stop-positioning', 'unmount-view'],
	},
	'open/pinned/early-click/trapped/immediate': {
		'trigger-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside', 'focus'],
		'trigger-press/closes': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside'],
		'trigger-press/ignored': ['open/pinned/early-click/trapped/immediate'],
		'area-press': ['open/pinned/early-click/trapped/immediate'],
		'item-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside', 'focus'],
		'press-released-outside': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside', 'focus'],
		'outside-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside', 'focus'],
		'escape-key': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside', 'focus'],
		'close-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside', 'focus'],
		'focus-out': ['open/pinned/early-click/trapped/immediate'],
		'focus-guard': ['open/pinned/early-click/trapped/immediate', 'focus'],
		scroll: ['open/pinned/early-click/trapped/immediate'],
		'trigger-removed': ['open/pinned/early-click/trapped/immediate'],
		'trigger-removed/close': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside'],
		'owner-gone': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside'],
		'trigger-renamed': ['open/pinned/early-click/trapped/immediate'],
		'trigger-recycled': ['open/pinned/early-click/trapped/immediate'],
		'program-open': ['open/pinned/program/trapped/immediate', 'start-positioning'],
		'program-close': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside', 'focus'],
		'open-input': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside', 'focus'],
		'trigger-id-input': ['open/pinned/early-click/trapped/immediate', 'start-positioning'],
		hold: ['open/pinned/early-click/trapped/immediate'],
		'enter-started': ['open/pinned/early-click/trapped/immediate'],
		'enter-finished': ['open/pinned/early-click/trapped/immediate', 'emit-change-complete'],
		'exit-finished': ['open/pinned/early-click/trapped/immediate'],
		'close-parts-changed': ['open/pinned/early-click/trapped/immediate', 'make-outside-inert'],
		'hover-enter': ['open/pinned/early-click/trapped/immediate'],
		'hover-move': ['open/pinned/early-click/trapped/immediate'],
		'popup-press': ['open/pinned/early-click/trapped/immediate'],
		'hover-leave': ['open/pinned/early-click/trapped/immediate', 'cancel-timer'],
		'hover-leave/focus-trigger': ['open/pinned/early-click/trapped/immediate', 'cancel-timer'],
		'hover-leave/focus-elsewhere': ['open/pinned/early-click/trapped/immediate', 'cancel-timer'],
		'hover-leave/focus-trigger/dismisses': ['open/pinned/early-click/trapped/immediate', 'cancel-timer'],
		'hover-leave/focus-disabled-trigger/dismisses': [
			'closing/dismissed',
			'leave-tree',
			'unlock-scroll',
			'restore-outside',
		],
		'hover-leave/focus-elsewhere/dismisses': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside'],
		'timer-elapsed': ['open/pinned/early-click/trapped/immediate'],
		'trigger-disabled': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside'],
		dismiss: ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside'],
		'dismiss/sibling-opened': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside'],
		'parent-released': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside'],
		'parent-released/now': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside'],
		'program-unmount': ['open/pinned/early-click/trapped/immediate'],
		'content-removed': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside', 'focus'],
		'content-replaced': ['open/pinned/early-click/trapped/immediate', 'remount-view', 'start-positioning', 'focus'],
		'created-open': ['open/pinned/early-click/trapped/immediate'],
		'parts-settled': ['open/pinned/early-click/trapped/immediate'],
		'keep-mounted-input': ['open/pinned/early-click/trapped/immediate'],
		'keep-mounted-input/off': ['open/pinned/early-click/trapped/immediate'],
		destroyed: ['destroyed', 'leave-tree', 'unlock-scroll', 'restore-outside', 'stop-positioning', 'unmount-view'],
	},
	'open/pinned/early-click/free/cover-on-touch': {
		'trigger-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'focus'],
		'trigger-press/closes': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop'],
		'trigger-press/ignored': ['open/pinned/early-click/free/cover-on-touch'],
		'area-press': ['open/pinned/early-click/free/cover-on-touch'],
		'item-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'focus'],
		'press-released-outside': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'focus'],
		'outside-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'focus'],
		'escape-key': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'focus'],
		'close-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'focus'],
		'focus-out': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop'],
		'focus-guard': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'focus'],
		scroll: ['open/pinned/early-click/free/cover-on-touch'],
		'trigger-removed': ['open/pinned/early-click/free/cover-on-touch'],
		'trigger-removed/close': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop'],
		'owner-gone': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop'],
		'trigger-renamed': ['open/pinned/early-click/free/cover-on-touch'],
		'trigger-recycled': ['open/pinned/early-click/free/cover-on-touch'],
		'program-open': ['open/pinned/program/free/cover-on-touch', 'start-positioning'],
		'program-close': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'focus'],
		'open-input': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'focus'],
		'trigger-id-input': ['open/pinned/early-click/free/cover-on-touch', 'start-positioning'],
		hold: ['open/pinned/early-click/free/cover-on-touch'],
		'enter-started': ['open/pinned/early-click/free/cover-on-touch'],
		'enter-finished': ['open/pinned/early-click/free/cover-on-touch', 'emit-change-complete'],
		'exit-finished': ['open/pinned/early-click/free/cover-on-touch'],
		'close-parts-changed': ['open/pinned/early-click/free/cover-on-touch', 'restore-outside'],
		'hover-enter': ['open/pinned/early-click/free/cover-on-touch'],
		'hover-move': ['open/pinned/early-click/free/cover-on-touch'],
		'popup-press': ['open/pinned/early-click/free/cover-on-touch'],
		'hover-leave': ['open/pinned/early-click/free/cover-on-touch', 'cancel-timer'],
		'hover-leave/focus-trigger': ['open/pinned/early-click/free/cover-on-touch', 'cancel-timer'],
		'hover-leave/focus-elsewhere': ['open/pinned/early-click/free/cover-on-touch', 'cancel-timer'],
		'hover-leave/focus-trigger/dismisses': ['open/pinned/early-click/free/cover-on-touch', 'cancel-timer'],
		'hover-leave/focus-disabled-trigger/dismisses': [
			'closing/dismissed',
			'leave-tree',
			'unlock-scroll',
			'hide-backdrop',
		],
		'hover-leave/focus-elsewhere/dismisses': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop'],
		'timer-elapsed': ['open/pinned/early-click/free/cover-on-touch'],
		'trigger-disabled': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop'],
		dismiss: ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop'],
		'dismiss/sibling-opened': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop'],
		'parent-released': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop'],
		'parent-released/now': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop'],
		'program-unmount': ['open/pinned/early-click/free/cover-on-touch'],
		'content-removed': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'focus'],
		'content-replaced': ['open/pinned/early-click/free/cover-on-touch', 'remount-view', 'start-positioning', 'focus'],
		'created-open': ['open/pinned/early-click/free/cover-on-touch'],
		'parts-settled': ['open/pinned/early-click/free/cover-on-touch'],
		'keep-mounted-input': ['open/pinned/early-click/free/cover-on-touch'],
		'keep-mounted-input/off': ['open/pinned/early-click/free/cover-on-touch'],
		destroyed: ['destroyed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'stop-positioning', 'unmount-view'],
	},
	'open/pinned/early-click/trapped/cover-on-touch': {
		'trigger-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside', 'focus'],
		'trigger-press/closes': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside'],
		'trigger-press/ignored': ['open/pinned/early-click/trapped/cover-on-touch'],
		'area-press': ['open/pinned/early-click/trapped/cover-on-touch'],
		'item-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside', 'focus'],
		'press-released-outside': [
			'closing/dismissed',
			'leave-tree',
			'unlock-scroll',
			'hide-backdrop',
			'restore-outside',
			'focus',
		],
		'outside-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside', 'focus'],
		'escape-key': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside', 'focus'],
		'close-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside', 'focus'],
		'focus-out': ['open/pinned/early-click/trapped/cover-on-touch'],
		'focus-guard': ['open/pinned/early-click/trapped/cover-on-touch', 'focus'],
		scroll: ['open/pinned/early-click/trapped/cover-on-touch'],
		'trigger-removed': ['open/pinned/early-click/trapped/cover-on-touch'],
		'trigger-removed/close': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside'],
		'owner-gone': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside'],
		'trigger-renamed': ['open/pinned/early-click/trapped/cover-on-touch'],
		'trigger-recycled': ['open/pinned/early-click/trapped/cover-on-touch'],
		'program-open': ['open/pinned/program/trapped/cover-on-touch', 'start-positioning'],
		'program-close': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside', 'focus'],
		'open-input': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside', 'focus'],
		'trigger-id-input': ['open/pinned/early-click/trapped/cover-on-touch', 'start-positioning'],
		hold: ['open/pinned/early-click/trapped/cover-on-touch'],
		'enter-started': ['open/pinned/early-click/trapped/cover-on-touch'],
		'enter-finished': ['open/pinned/early-click/trapped/cover-on-touch', 'emit-change-complete'],
		'exit-finished': ['open/pinned/early-click/trapped/cover-on-touch'],
		'close-parts-changed': ['open/pinned/early-click/trapped/cover-on-touch', 'make-outside-inert'],
		'hover-enter': ['open/pinned/early-click/trapped/cover-on-touch'],
		'hover-move': ['open/pinned/early-click/trapped/cover-on-touch'],
		'popup-press': ['open/pinned/early-click/trapped/cover-on-touch'],
		'hover-leave': ['open/pinned/early-click/trapped/cover-on-touch', 'cancel-timer'],
		'hover-leave/focus-trigger': ['open/pinned/early-click/trapped/cover-on-touch', 'cancel-timer'],
		'hover-leave/focus-elsewhere': ['open/pinned/early-click/trapped/cover-on-touch', 'cancel-timer'],
		'hover-leave/focus-trigger/dismisses': ['open/pinned/early-click/trapped/cover-on-touch', 'cancel-timer'],
		'hover-leave/focus-disabled-trigger/dismisses': [
			'closing/dismissed',
			'leave-tree',
			'unlock-scroll',
			'hide-backdrop',
			'restore-outside',
		],
		'hover-leave/focus-elsewhere/dismisses': [
			'closing/dismissed',
			'leave-tree',
			'unlock-scroll',
			'hide-backdrop',
			'restore-outside',
		],
		'timer-elapsed': ['open/pinned/early-click/trapped/cover-on-touch'],
		'trigger-disabled': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside'],
		dismiss: ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside'],
		'dismiss/sibling-opened': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside'],
		'parent-released': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside'],
		'parent-released/now': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside'],
		'program-unmount': ['open/pinned/early-click/trapped/cover-on-touch'],
		'content-removed': [
			'closing/dismissed',
			'leave-tree',
			'unlock-scroll',
			'hide-backdrop',
			'restore-outside',
			'focus',
		],
		'content-replaced': [
			'open/pinned/early-click/trapped/cover-on-touch',
			'remount-view',
			'start-positioning',
			'focus',
		],
		'created-open': ['open/pinned/early-click/trapped/cover-on-touch'],
		'parts-settled': ['open/pinned/early-click/trapped/cover-on-touch'],
		'keep-mounted-input': ['open/pinned/early-click/trapped/cover-on-touch'],
		'keep-mounted-input/off': ['open/pinned/early-click/trapped/cover-on-touch'],
		destroyed: [
			'destroyed',
			'leave-tree',
			'unlock-scroll',
			'hide-backdrop',
			'restore-outside',
			'stop-positioning',
			'unmount-view',
		],
	},
	'open/pinned/popup-press/free/none': {
		'trigger-press': ['closing/dismissed', 'leave-tree', 'focus'],
		'trigger-press/closes': ['closing/dismissed', 'leave-tree'],
		'trigger-press/ignored': ['open/pinned/popup-press/free/none'],
		'area-press': ['open/pinned/popup-press/free/none'],
		'item-press': ['closing/dismissed', 'leave-tree', 'focus'],
		'press-released-outside': ['closing/dismissed', 'leave-tree', 'focus'],
		'outside-press': ['closing/dismissed', 'leave-tree', 'focus'],
		'escape-key': ['closing/dismissed', 'leave-tree', 'focus'],
		'close-press': ['closing/dismissed', 'leave-tree', 'focus'],
		'focus-out': ['closing/dismissed', 'leave-tree'],
		'focus-guard': ['closing/dismissed', 'leave-tree', 'focus'],
		scroll: ['open/pinned/popup-press/free/none'],
		'trigger-removed': ['open/pinned/popup-press/free/none'],
		'trigger-removed/close': ['closing/dismissed', 'leave-tree'],
		'owner-gone': ['closing/dismissed', 'leave-tree'],
		'trigger-renamed': ['open/pinned/popup-press/free/none'],
		'trigger-recycled': ['open/pinned/popup-press/free/none'],
		'program-open': ['open/pinned/program/free/none', 'start-positioning'],
		'program-close': ['closing/dismissed', 'leave-tree', 'focus'],
		'open-input': ['closing/dismissed', 'leave-tree', 'focus'],
		'trigger-id-input': ['open/pinned/popup-press/free/none', 'start-positioning'],
		hold: ['open/pinned/popup-press/free/none'],
		'enter-started': ['open/pinned/popup-press/free/none'],
		'enter-finished': ['open/pinned/popup-press/free/none', 'emit-change-complete'],
		'exit-finished': ['open/pinned/popup-press/free/none'],
		'close-parts-changed': ['open/pinned/popup-press/free/none', 'restore-outside'],
		'hover-enter': ['open/pinned/popup-press/free/none'],
		'hover-move': ['open/pinned/popup-press/free/none'],
		'popup-press': ['open/pinned/popup-press/free/none'],
		'hover-leave': ['open/pinned/popup-press/free/none', 'cancel-timer'],
		'hover-leave/focus-trigger': ['open/pinned/popup-press/free/none', 'cancel-timer'],
		'hover-leave/focus-elsewhere': ['open/pinned/popup-press/free/none', 'cancel-timer'],
		'hover-leave/focus-trigger/dismisses': ['open/pinned/popup-press/free/none', 'cancel-timer'],
		'hover-leave/focus-disabled-trigger/dismisses': ['closing/dismissed', 'leave-tree'],
		'hover-leave/focus-elsewhere/dismisses': ['closing/dismissed', 'leave-tree'],
		'timer-elapsed': ['open/pinned/popup-press/free/none'],
		'trigger-disabled': ['closing/dismissed', 'leave-tree'],
		dismiss: ['closing/dismissed', 'leave-tree'],
		'dismiss/sibling-opened': ['closing/dismissed', 'leave-tree'],
		'parent-released': ['closing/dismissed', 'leave-tree'],
		'parent-released/now': ['closing/dismissed', 'leave-tree'],
		'program-unmount': ['open/pinned/popup-press/free/none'],
		'content-removed': ['closing/dismissed', 'leave-tree', 'focus'],
		'content-replaced': ['open/pinned/popup-press/free/none', 'remount-view', 'start-positioning', 'focus'],
		'created-open': ['open/pinned/popup-press/free/none'],
		'parts-settled': ['open/pinned/popup-press/free/none'],
		'keep-mounted-input': ['open/pinned/popup-press/free/none'],
		'keep-mounted-input/off': ['open/pinned/popup-press/free/none'],
		destroyed: ['destroyed', 'leave-tree', 'stop-positioning', 'unmount-view'],
	},
	'open/pinned/popup-press/trapped/none': {
		'trigger-press': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'trigger-press/closes': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'trigger-press/ignored': ['open/pinned/popup-press/trapped/none'],
		'area-press': ['open/pinned/popup-press/trapped/none'],
		'item-press': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'press-released-outside': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'outside-press': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'escape-key': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'close-press': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'focus-out': ['open/pinned/popup-press/trapped/none'],
		'focus-guard': ['open/pinned/popup-press/trapped/none', 'focus'],
		scroll: ['open/pinned/popup-press/trapped/none'],
		'trigger-removed': ['open/pinned/popup-press/trapped/none'],
		'trigger-removed/close': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'owner-gone': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'trigger-renamed': ['open/pinned/popup-press/trapped/none'],
		'trigger-recycled': ['open/pinned/popup-press/trapped/none'],
		'program-open': ['open/pinned/program/trapped/none', 'start-positioning'],
		'program-close': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'open-input': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'trigger-id-input': ['open/pinned/popup-press/trapped/none', 'start-positioning'],
		hold: ['open/pinned/popup-press/trapped/none'],
		'enter-started': ['open/pinned/popup-press/trapped/none'],
		'enter-finished': ['open/pinned/popup-press/trapped/none', 'emit-change-complete'],
		'exit-finished': ['open/pinned/popup-press/trapped/none'],
		'close-parts-changed': ['open/pinned/popup-press/trapped/none', 'make-outside-inert'],
		'hover-enter': ['open/pinned/popup-press/trapped/none'],
		'hover-move': ['open/pinned/popup-press/trapped/none'],
		'popup-press': ['open/pinned/popup-press/trapped/none'],
		'hover-leave': ['open/pinned/popup-press/trapped/none', 'cancel-timer'],
		'hover-leave/focus-trigger': ['open/pinned/popup-press/trapped/none', 'cancel-timer'],
		'hover-leave/focus-elsewhere': ['open/pinned/popup-press/trapped/none', 'cancel-timer'],
		'hover-leave/focus-trigger/dismisses': ['open/pinned/popup-press/trapped/none', 'cancel-timer'],
		'hover-leave/focus-disabled-trigger/dismisses': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'hover-leave/focus-elsewhere/dismisses': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'timer-elapsed': ['open/pinned/popup-press/trapped/none'],
		'trigger-disabled': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		dismiss: ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'dismiss/sibling-opened': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'parent-released': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'parent-released/now': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'program-unmount': ['open/pinned/popup-press/trapped/none'],
		'content-removed': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'content-replaced': ['open/pinned/popup-press/trapped/none', 'remount-view', 'start-positioning', 'focus'],
		'created-open': ['open/pinned/popup-press/trapped/none'],
		'parts-settled': ['open/pinned/popup-press/trapped/none'],
		'keep-mounted-input': ['open/pinned/popup-press/trapped/none'],
		'keep-mounted-input/off': ['open/pinned/popup-press/trapped/none'],
		destroyed: ['destroyed', 'leave-tree', 'restore-outside', 'stop-positioning', 'unmount-view'],
	},
	'open/pinned/popup-press/free/immediate': {
		'trigger-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'focus'],
		'trigger-press/closes': ['closing/dismissed', 'leave-tree', 'unlock-scroll'],
		'trigger-press/ignored': ['open/pinned/popup-press/free/immediate'],
		'area-press': ['open/pinned/popup-press/free/immediate'],
		'item-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'focus'],
		'press-released-outside': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'focus'],
		'outside-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'focus'],
		'escape-key': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'focus'],
		'close-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'focus'],
		'focus-out': ['closing/dismissed', 'leave-tree', 'unlock-scroll'],
		'focus-guard': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'focus'],
		scroll: ['open/pinned/popup-press/free/immediate'],
		'trigger-removed': ['open/pinned/popup-press/free/immediate'],
		'trigger-removed/close': ['closing/dismissed', 'leave-tree', 'unlock-scroll'],
		'owner-gone': ['closing/dismissed', 'leave-tree', 'unlock-scroll'],
		'trigger-renamed': ['open/pinned/popup-press/free/immediate'],
		'trigger-recycled': ['open/pinned/popup-press/free/immediate'],
		'program-open': ['open/pinned/program/free/immediate', 'start-positioning'],
		'program-close': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'focus'],
		'open-input': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'focus'],
		'trigger-id-input': ['open/pinned/popup-press/free/immediate', 'start-positioning'],
		hold: ['open/pinned/popup-press/free/immediate'],
		'enter-started': ['open/pinned/popup-press/free/immediate'],
		'enter-finished': ['open/pinned/popup-press/free/immediate', 'emit-change-complete'],
		'exit-finished': ['open/pinned/popup-press/free/immediate'],
		'close-parts-changed': ['open/pinned/popup-press/free/immediate', 'restore-outside'],
		'hover-enter': ['open/pinned/popup-press/free/immediate'],
		'hover-move': ['open/pinned/popup-press/free/immediate'],
		'popup-press': ['open/pinned/popup-press/free/immediate'],
		'hover-leave': ['open/pinned/popup-press/free/immediate', 'cancel-timer'],
		'hover-leave/focus-trigger': ['open/pinned/popup-press/free/immediate', 'cancel-timer'],
		'hover-leave/focus-elsewhere': ['open/pinned/popup-press/free/immediate', 'cancel-timer'],
		'hover-leave/focus-trigger/dismisses': ['open/pinned/popup-press/free/immediate', 'cancel-timer'],
		'hover-leave/focus-disabled-trigger/dismisses': ['closing/dismissed', 'leave-tree', 'unlock-scroll'],
		'hover-leave/focus-elsewhere/dismisses': ['closing/dismissed', 'leave-tree', 'unlock-scroll'],
		'timer-elapsed': ['open/pinned/popup-press/free/immediate'],
		'trigger-disabled': ['closing/dismissed', 'leave-tree', 'unlock-scroll'],
		dismiss: ['closing/dismissed', 'leave-tree', 'unlock-scroll'],
		'dismiss/sibling-opened': ['closing/dismissed', 'leave-tree', 'unlock-scroll'],
		'parent-released': ['closing/dismissed', 'leave-tree', 'unlock-scroll'],
		'parent-released/now': ['closing/dismissed', 'leave-tree', 'unlock-scroll'],
		'program-unmount': ['open/pinned/popup-press/free/immediate'],
		'content-removed': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'focus'],
		'content-replaced': ['open/pinned/popup-press/free/immediate', 'remount-view', 'start-positioning', 'focus'],
		'created-open': ['open/pinned/popup-press/free/immediate'],
		'parts-settled': ['open/pinned/popup-press/free/immediate'],
		'keep-mounted-input': ['open/pinned/popup-press/free/immediate'],
		'keep-mounted-input/off': ['open/pinned/popup-press/free/immediate'],
		destroyed: ['destroyed', 'leave-tree', 'unlock-scroll', 'stop-positioning', 'unmount-view'],
	},
	'open/pinned/popup-press/trapped/immediate': {
		'trigger-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside', 'focus'],
		'trigger-press/closes': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside'],
		'trigger-press/ignored': ['open/pinned/popup-press/trapped/immediate'],
		'area-press': ['open/pinned/popup-press/trapped/immediate'],
		'item-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside', 'focus'],
		'press-released-outside': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside', 'focus'],
		'outside-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside', 'focus'],
		'escape-key': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside', 'focus'],
		'close-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside', 'focus'],
		'focus-out': ['open/pinned/popup-press/trapped/immediate'],
		'focus-guard': ['open/pinned/popup-press/trapped/immediate', 'focus'],
		scroll: ['open/pinned/popup-press/trapped/immediate'],
		'trigger-removed': ['open/pinned/popup-press/trapped/immediate'],
		'trigger-removed/close': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside'],
		'owner-gone': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside'],
		'trigger-renamed': ['open/pinned/popup-press/trapped/immediate'],
		'trigger-recycled': ['open/pinned/popup-press/trapped/immediate'],
		'program-open': ['open/pinned/program/trapped/immediate', 'start-positioning'],
		'program-close': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside', 'focus'],
		'open-input': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside', 'focus'],
		'trigger-id-input': ['open/pinned/popup-press/trapped/immediate', 'start-positioning'],
		hold: ['open/pinned/popup-press/trapped/immediate'],
		'enter-started': ['open/pinned/popup-press/trapped/immediate'],
		'enter-finished': ['open/pinned/popup-press/trapped/immediate', 'emit-change-complete'],
		'exit-finished': ['open/pinned/popup-press/trapped/immediate'],
		'close-parts-changed': ['open/pinned/popup-press/trapped/immediate', 'make-outside-inert'],
		'hover-enter': ['open/pinned/popup-press/trapped/immediate'],
		'hover-move': ['open/pinned/popup-press/trapped/immediate'],
		'popup-press': ['open/pinned/popup-press/trapped/immediate'],
		'hover-leave': ['open/pinned/popup-press/trapped/immediate', 'cancel-timer'],
		'hover-leave/focus-trigger': ['open/pinned/popup-press/trapped/immediate', 'cancel-timer'],
		'hover-leave/focus-elsewhere': ['open/pinned/popup-press/trapped/immediate', 'cancel-timer'],
		'hover-leave/focus-trigger/dismisses': ['open/pinned/popup-press/trapped/immediate', 'cancel-timer'],
		'hover-leave/focus-disabled-trigger/dismisses': [
			'closing/dismissed',
			'leave-tree',
			'unlock-scroll',
			'restore-outside',
		],
		'hover-leave/focus-elsewhere/dismisses': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside'],
		'timer-elapsed': ['open/pinned/popup-press/trapped/immediate'],
		'trigger-disabled': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside'],
		dismiss: ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside'],
		'dismiss/sibling-opened': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside'],
		'parent-released': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside'],
		'parent-released/now': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside'],
		'program-unmount': ['open/pinned/popup-press/trapped/immediate'],
		'content-removed': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside', 'focus'],
		'content-replaced': ['open/pinned/popup-press/trapped/immediate', 'remount-view', 'start-positioning', 'focus'],
		'created-open': ['open/pinned/popup-press/trapped/immediate'],
		'parts-settled': ['open/pinned/popup-press/trapped/immediate'],
		'keep-mounted-input': ['open/pinned/popup-press/trapped/immediate'],
		'keep-mounted-input/off': ['open/pinned/popup-press/trapped/immediate'],
		destroyed: ['destroyed', 'leave-tree', 'unlock-scroll', 'restore-outside', 'stop-positioning', 'unmount-view'],
	},
	'open/pinned/popup-press/free/cover-on-touch': {
		'trigger-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'focus'],
		'trigger-press/closes': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop'],
		'trigger-press/ignored': ['open/pinned/popup-press/free/cover-on-touch'],
		'area-press': ['open/pinned/popup-press/free/cover-on-touch'],
		'item-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'focus'],
		'press-released-outside': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'focus'],
		'outside-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'focus'],
		'escape-key': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'focus'],
		'close-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'focus'],
		'focus-out': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop'],
		'focus-guard': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'focus'],
		scroll: ['open/pinned/popup-press/free/cover-on-touch'],
		'trigger-removed': ['open/pinned/popup-press/free/cover-on-touch'],
		'trigger-removed/close': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop'],
		'owner-gone': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop'],
		'trigger-renamed': ['open/pinned/popup-press/free/cover-on-touch'],
		'trigger-recycled': ['open/pinned/popup-press/free/cover-on-touch'],
		'program-open': ['open/pinned/program/free/cover-on-touch', 'start-positioning'],
		'program-close': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'focus'],
		'open-input': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'focus'],
		'trigger-id-input': ['open/pinned/popup-press/free/cover-on-touch', 'start-positioning'],
		hold: ['open/pinned/popup-press/free/cover-on-touch'],
		'enter-started': ['open/pinned/popup-press/free/cover-on-touch'],
		'enter-finished': ['open/pinned/popup-press/free/cover-on-touch', 'emit-change-complete'],
		'exit-finished': ['open/pinned/popup-press/free/cover-on-touch'],
		'close-parts-changed': ['open/pinned/popup-press/free/cover-on-touch', 'restore-outside'],
		'hover-enter': ['open/pinned/popup-press/free/cover-on-touch'],
		'hover-move': ['open/pinned/popup-press/free/cover-on-touch'],
		'popup-press': ['open/pinned/popup-press/free/cover-on-touch'],
		'hover-leave': ['open/pinned/popup-press/free/cover-on-touch', 'cancel-timer'],
		'hover-leave/focus-trigger': ['open/pinned/popup-press/free/cover-on-touch', 'cancel-timer'],
		'hover-leave/focus-elsewhere': ['open/pinned/popup-press/free/cover-on-touch', 'cancel-timer'],
		'hover-leave/focus-trigger/dismisses': ['open/pinned/popup-press/free/cover-on-touch', 'cancel-timer'],
		'hover-leave/focus-disabled-trigger/dismisses': [
			'closing/dismissed',
			'leave-tree',
			'unlock-scroll',
			'hide-backdrop',
		],
		'hover-leave/focus-elsewhere/dismisses': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop'],
		'timer-elapsed': ['open/pinned/popup-press/free/cover-on-touch'],
		'trigger-disabled': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop'],
		dismiss: ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop'],
		'dismiss/sibling-opened': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop'],
		'parent-released': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop'],
		'parent-released/now': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop'],
		'program-unmount': ['open/pinned/popup-press/free/cover-on-touch'],
		'content-removed': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'focus'],
		'content-replaced': ['open/pinned/popup-press/free/cover-on-touch', 'remount-view', 'start-positioning', 'focus'],
		'created-open': ['open/pinned/popup-press/free/cover-on-touch'],
		'parts-settled': ['open/pinned/popup-press/free/cover-on-touch'],
		'keep-mounted-input': ['open/pinned/popup-press/free/cover-on-touch'],
		'keep-mounted-input/off': ['open/pinned/popup-press/free/cover-on-touch'],
		destroyed: ['destroyed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'stop-positioning', 'unmount-view'],
	},
	'open/pinned/popup-press/trapped/cover-on-touch': {
		'trigger-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside', 'focus'],
		'trigger-press/closes': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside'],
		'trigger-press/ignored': ['open/pinned/popup-press/trapped/cover-on-touch'],
		'area-press': ['open/pinned/popup-press/trapped/cover-on-touch'],
		'item-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside', 'focus'],
		'press-released-outside': [
			'closing/dismissed',
			'leave-tree',
			'unlock-scroll',
			'hide-backdrop',
			'restore-outside',
			'focus',
		],
		'outside-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside', 'focus'],
		'escape-key': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside', 'focus'],
		'close-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside', 'focus'],
		'focus-out': ['open/pinned/popup-press/trapped/cover-on-touch'],
		'focus-guard': ['open/pinned/popup-press/trapped/cover-on-touch', 'focus'],
		scroll: ['open/pinned/popup-press/trapped/cover-on-touch'],
		'trigger-removed': ['open/pinned/popup-press/trapped/cover-on-touch'],
		'trigger-removed/close': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside'],
		'owner-gone': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside'],
		'trigger-renamed': ['open/pinned/popup-press/trapped/cover-on-touch'],
		'trigger-recycled': ['open/pinned/popup-press/trapped/cover-on-touch'],
		'program-open': ['open/pinned/program/trapped/cover-on-touch', 'start-positioning'],
		'program-close': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside', 'focus'],
		'open-input': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside', 'focus'],
		'trigger-id-input': ['open/pinned/popup-press/trapped/cover-on-touch', 'start-positioning'],
		hold: ['open/pinned/popup-press/trapped/cover-on-touch'],
		'enter-started': ['open/pinned/popup-press/trapped/cover-on-touch'],
		'enter-finished': ['open/pinned/popup-press/trapped/cover-on-touch', 'emit-change-complete'],
		'exit-finished': ['open/pinned/popup-press/trapped/cover-on-touch'],
		'close-parts-changed': ['open/pinned/popup-press/trapped/cover-on-touch', 'make-outside-inert'],
		'hover-enter': ['open/pinned/popup-press/trapped/cover-on-touch'],
		'hover-move': ['open/pinned/popup-press/trapped/cover-on-touch'],
		'popup-press': ['open/pinned/popup-press/trapped/cover-on-touch'],
		'hover-leave': ['open/pinned/popup-press/trapped/cover-on-touch', 'cancel-timer'],
		'hover-leave/focus-trigger': ['open/pinned/popup-press/trapped/cover-on-touch', 'cancel-timer'],
		'hover-leave/focus-elsewhere': ['open/pinned/popup-press/trapped/cover-on-touch', 'cancel-timer'],
		'hover-leave/focus-trigger/dismisses': ['open/pinned/popup-press/trapped/cover-on-touch', 'cancel-timer'],
		'hover-leave/focus-disabled-trigger/dismisses': [
			'closing/dismissed',
			'leave-tree',
			'unlock-scroll',
			'hide-backdrop',
			'restore-outside',
		],
		'hover-leave/focus-elsewhere/dismisses': [
			'closing/dismissed',
			'leave-tree',
			'unlock-scroll',
			'hide-backdrop',
			'restore-outside',
		],
		'timer-elapsed': ['open/pinned/popup-press/trapped/cover-on-touch'],
		'trigger-disabled': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside'],
		dismiss: ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside'],
		'dismiss/sibling-opened': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside'],
		'parent-released': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside'],
		'parent-released/now': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside'],
		'program-unmount': ['open/pinned/popup-press/trapped/cover-on-touch'],
		'content-removed': [
			'closing/dismissed',
			'leave-tree',
			'unlock-scroll',
			'hide-backdrop',
			'restore-outside',
			'focus',
		],
		'content-replaced': [
			'open/pinned/popup-press/trapped/cover-on-touch',
			'remount-view',
			'start-positioning',
			'focus',
		],
		'created-open': ['open/pinned/popup-press/trapped/cover-on-touch'],
		'parts-settled': ['open/pinned/popup-press/trapped/cover-on-touch'],
		'keep-mounted-input': ['open/pinned/popup-press/trapped/cover-on-touch'],
		'keep-mounted-input/off': ['open/pinned/popup-press/trapped/cover-on-touch'],
		destroyed: [
			'destroyed',
			'leave-tree',
			'unlock-scroll',
			'hide-backdrop',
			'restore-outside',
			'stop-positioning',
			'unmount-view',
		],
	},
	'open/pinned/program/free/none': {
		'trigger-press': ['closing/dismissed', 'leave-tree', 'focus'],
		'trigger-press/closes': ['closing/dismissed', 'leave-tree'],
		'trigger-press/ignored': ['open/pinned/program/free/none'],
		'area-press': ['open/pinned/program/free/none'],
		'item-press': ['closing/dismissed', 'leave-tree', 'focus'],
		'press-released-outside': ['closing/dismissed', 'leave-tree', 'focus'],
		'outside-press': ['closing/dismissed', 'leave-tree', 'focus'],
		'escape-key': ['closing/dismissed', 'leave-tree', 'focus'],
		'close-press': ['closing/dismissed', 'leave-tree', 'focus'],
		'focus-out': ['closing/dismissed', 'leave-tree'],
		'focus-guard': ['closing/dismissed', 'leave-tree', 'focus'],
		scroll: ['open/pinned/program/free/none'],
		'trigger-removed': ['open/pinned/program/free/none'],
		'trigger-removed/close': ['closing/dismissed', 'leave-tree'],
		'owner-gone': ['closing/dismissed', 'leave-tree'],
		'trigger-renamed': ['open/pinned/program/free/none'],
		'trigger-recycled': ['open/pinned/program/free/none'],
		'program-open': ['open/pinned/program/free/none', 'start-positioning'],
		'program-close': ['closing/dismissed', 'leave-tree', 'focus'],
		'open-input': ['closing/dismissed', 'leave-tree', 'focus'],
		'trigger-id-input': ['open/pinned/program/free/none', 'start-positioning'],
		hold: ['open/pinned/program/free/none'],
		'enter-started': ['open/pinned/program/free/none'],
		'enter-finished': ['open/pinned/program/free/none', 'emit-change-complete'],
		'exit-finished': ['open/pinned/program/free/none'],
		'close-parts-changed': ['open/pinned/program/free/none', 'restore-outside'],
		'hover-enter': ['open/pinned/program/free/none'],
		'hover-move': ['open/pinned/program/free/none'],
		'popup-press': ['open/pinned/program/free/none'],
		'hover-leave': ['open/pinned/program/free/none', 'cancel-timer'],
		'hover-leave/focus-trigger': ['open/hovering/leaving/pinned-by-program', 'cancel-timer', 'start-timer'],
		'hover-leave/focus-elsewhere': ['open/hovering/leaving/pinned-by-program', 'cancel-timer', 'start-timer'],
		'hover-leave/focus-trigger/dismisses': ['open/hovering/leaving/pinned-by-program', 'cancel-timer', 'start-timer'],
		'hover-leave/focus-disabled-trigger/dismisses': ['closing/dismissed', 'leave-tree'],
		'hover-leave/focus-elsewhere/dismisses': ['closing/dismissed', 'leave-tree'],
		'timer-elapsed': ['open/pinned/program/free/none'],
		'trigger-disabled': ['closing/dismissed', 'leave-tree'],
		dismiss: ['closing/dismissed', 'leave-tree'],
		'dismiss/sibling-opened': ['closing/dismissed', 'leave-tree'],
		'parent-released': ['closing/dismissed', 'leave-tree'],
		'parent-released/now': ['closing/dismissed', 'leave-tree'],
		'program-unmount': ['open/pinned/program/free/none'],
		'content-removed': ['closing/dismissed', 'leave-tree', 'focus'],
		'content-replaced': ['open/pinned/program/free/none', 'remount-view', 'start-positioning', 'focus'],
		'created-open': ['open/pinned/program/free/none'],
		'parts-settled': ['open/pinned/program/free/none'],
		'keep-mounted-input': ['open/pinned/program/free/none'],
		'keep-mounted-input/off': ['open/pinned/program/free/none'],
		destroyed: ['destroyed', 'leave-tree', 'stop-positioning', 'unmount-view'],
	},
	'open/pinned/program/trapped/none': {
		'trigger-press': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'trigger-press/closes': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'trigger-press/ignored': ['open/pinned/program/trapped/none'],
		'area-press': ['open/pinned/program/trapped/none'],
		'item-press': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'press-released-outside': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'outside-press': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'escape-key': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'close-press': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'focus-out': ['open/pinned/program/trapped/none'],
		'focus-guard': ['open/pinned/program/trapped/none', 'focus'],
		scroll: ['open/pinned/program/trapped/none'],
		'trigger-removed': ['open/pinned/program/trapped/none'],
		'trigger-removed/close': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'owner-gone': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'trigger-renamed': ['open/pinned/program/trapped/none'],
		'trigger-recycled': ['open/pinned/program/trapped/none'],
		'program-open': ['open/pinned/program/trapped/none', 'start-positioning'],
		'program-close': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'open-input': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'trigger-id-input': ['open/pinned/program/trapped/none', 'start-positioning'],
		hold: ['open/pinned/program/trapped/none'],
		'enter-started': ['open/pinned/program/trapped/none'],
		'enter-finished': ['open/pinned/program/trapped/none', 'emit-change-complete'],
		'exit-finished': ['open/pinned/program/trapped/none'],
		'close-parts-changed': ['open/pinned/program/trapped/none', 'make-outside-inert'],
		'hover-enter': ['open/pinned/program/trapped/none'],
		'hover-move': ['open/pinned/program/trapped/none'],
		'popup-press': ['open/pinned/program/trapped/none'],
		'hover-leave': ['open/pinned/program/trapped/none', 'cancel-timer'],
		'hover-leave/focus-trigger': [
			'open/hovering/leaving/pinned-by-program',
			'cancel-timer',
			'restore-outside',
			'start-timer',
		],
		'hover-leave/focus-elsewhere': [
			'open/hovering/leaving/pinned-by-program',
			'cancel-timer',
			'restore-outside',
			'start-timer',
		],
		'hover-leave/focus-trigger/dismisses': [
			'open/hovering/leaving/pinned-by-program',
			'cancel-timer',
			'restore-outside',
			'start-timer',
		],
		'hover-leave/focus-disabled-trigger/dismisses': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'hover-leave/focus-elsewhere/dismisses': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'timer-elapsed': ['open/pinned/program/trapped/none'],
		'trigger-disabled': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		dismiss: ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'dismiss/sibling-opened': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'parent-released': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'parent-released/now': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'program-unmount': ['open/pinned/program/trapped/none'],
		'content-removed': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'content-replaced': ['open/pinned/program/trapped/none', 'remount-view', 'start-positioning', 'focus'],
		'created-open': ['open/pinned/program/trapped/none'],
		'parts-settled': ['open/pinned/program/trapped/none'],
		'keep-mounted-input': ['open/pinned/program/trapped/none'],
		'keep-mounted-input/off': ['open/pinned/program/trapped/none'],
		destroyed: ['destroyed', 'leave-tree', 'restore-outside', 'stop-positioning', 'unmount-view'],
	},
	'open/pinned/program/free/immediate': {
		'trigger-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'focus'],
		'trigger-press/closes': ['closing/dismissed', 'leave-tree', 'unlock-scroll'],
		'trigger-press/ignored': ['open/pinned/program/free/immediate'],
		'area-press': ['open/pinned/program/free/immediate'],
		'item-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'focus'],
		'press-released-outside': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'focus'],
		'outside-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'focus'],
		'escape-key': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'focus'],
		'close-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'focus'],
		'focus-out': ['closing/dismissed', 'leave-tree', 'unlock-scroll'],
		'focus-guard': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'focus'],
		scroll: ['open/pinned/program/free/immediate'],
		'trigger-removed': ['open/pinned/program/free/immediate'],
		'trigger-removed/close': ['closing/dismissed', 'leave-tree', 'unlock-scroll'],
		'owner-gone': ['closing/dismissed', 'leave-tree', 'unlock-scroll'],
		'trigger-renamed': ['open/pinned/program/free/immediate'],
		'trigger-recycled': ['open/pinned/program/free/immediate'],
		'program-open': ['open/pinned/program/free/immediate', 'start-positioning'],
		'program-close': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'focus'],
		'open-input': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'focus'],
		'trigger-id-input': ['open/pinned/program/free/immediate', 'start-positioning'],
		hold: ['open/pinned/program/free/immediate'],
		'enter-started': ['open/pinned/program/free/immediate'],
		'enter-finished': ['open/pinned/program/free/immediate', 'emit-change-complete'],
		'exit-finished': ['open/pinned/program/free/immediate'],
		'close-parts-changed': ['open/pinned/program/free/immediate', 'restore-outside'],
		'hover-enter': ['open/pinned/program/free/immediate'],
		'hover-move': ['open/pinned/program/free/immediate'],
		'popup-press': ['open/pinned/program/free/immediate'],
		'hover-leave': ['open/pinned/program/free/immediate', 'cancel-timer'],
		'hover-leave/focus-trigger': [
			'open/hovering/leaving/pinned-by-program',
			'cancel-timer',
			'unlock-scroll',
			'start-timer',
		],
		'hover-leave/focus-elsewhere': [
			'open/hovering/leaving/pinned-by-program',
			'cancel-timer',
			'unlock-scroll',
			'start-timer',
		],
		'hover-leave/focus-trigger/dismisses': [
			'open/hovering/leaving/pinned-by-program',
			'cancel-timer',
			'unlock-scroll',
			'start-timer',
		],
		'hover-leave/focus-disabled-trigger/dismisses': ['closing/dismissed', 'leave-tree', 'unlock-scroll'],
		'hover-leave/focus-elsewhere/dismisses': ['closing/dismissed', 'leave-tree', 'unlock-scroll'],
		'timer-elapsed': ['open/pinned/program/free/immediate'],
		'trigger-disabled': ['closing/dismissed', 'leave-tree', 'unlock-scroll'],
		dismiss: ['closing/dismissed', 'leave-tree', 'unlock-scroll'],
		'dismiss/sibling-opened': ['closing/dismissed', 'leave-tree', 'unlock-scroll'],
		'parent-released': ['closing/dismissed', 'leave-tree', 'unlock-scroll'],
		'parent-released/now': ['closing/dismissed', 'leave-tree', 'unlock-scroll'],
		'program-unmount': ['open/pinned/program/free/immediate'],
		'content-removed': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'focus'],
		'content-replaced': ['open/pinned/program/free/immediate', 'remount-view', 'start-positioning', 'focus'],
		'created-open': ['open/pinned/program/free/immediate'],
		'parts-settled': ['open/pinned/program/free/immediate'],
		'keep-mounted-input': ['open/pinned/program/free/immediate'],
		'keep-mounted-input/off': ['open/pinned/program/free/immediate'],
		destroyed: ['destroyed', 'leave-tree', 'unlock-scroll', 'stop-positioning', 'unmount-view'],
	},
	'open/pinned/program/trapped/immediate': {
		'trigger-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside', 'focus'],
		'trigger-press/closes': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside'],
		'trigger-press/ignored': ['open/pinned/program/trapped/immediate'],
		'area-press': ['open/pinned/program/trapped/immediate'],
		'item-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside', 'focus'],
		'press-released-outside': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside', 'focus'],
		'outside-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside', 'focus'],
		'escape-key': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside', 'focus'],
		'close-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside', 'focus'],
		'focus-out': ['open/pinned/program/trapped/immediate'],
		'focus-guard': ['open/pinned/program/trapped/immediate', 'focus'],
		scroll: ['open/pinned/program/trapped/immediate'],
		'trigger-removed': ['open/pinned/program/trapped/immediate'],
		'trigger-removed/close': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside'],
		'owner-gone': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside'],
		'trigger-renamed': ['open/pinned/program/trapped/immediate'],
		'trigger-recycled': ['open/pinned/program/trapped/immediate'],
		'program-open': ['open/pinned/program/trapped/immediate', 'start-positioning'],
		'program-close': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside', 'focus'],
		'open-input': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside', 'focus'],
		'trigger-id-input': ['open/pinned/program/trapped/immediate', 'start-positioning'],
		hold: ['open/pinned/program/trapped/immediate'],
		'enter-started': ['open/pinned/program/trapped/immediate'],
		'enter-finished': ['open/pinned/program/trapped/immediate', 'emit-change-complete'],
		'exit-finished': ['open/pinned/program/trapped/immediate'],
		'close-parts-changed': ['open/pinned/program/trapped/immediate', 'make-outside-inert'],
		'hover-enter': ['open/pinned/program/trapped/immediate'],
		'hover-move': ['open/pinned/program/trapped/immediate'],
		'popup-press': ['open/pinned/program/trapped/immediate'],
		'hover-leave': ['open/pinned/program/trapped/immediate', 'cancel-timer'],
		'hover-leave/focus-trigger': [
			'open/hovering/leaving/pinned-by-program',
			'cancel-timer',
			'unlock-scroll',
			'restore-outside',
			'start-timer',
		],
		'hover-leave/focus-elsewhere': [
			'open/hovering/leaving/pinned-by-program',
			'cancel-timer',
			'unlock-scroll',
			'restore-outside',
			'start-timer',
		],
		'hover-leave/focus-trigger/dismisses': [
			'open/hovering/leaving/pinned-by-program',
			'cancel-timer',
			'unlock-scroll',
			'restore-outside',
			'start-timer',
		],
		'hover-leave/focus-disabled-trigger/dismisses': [
			'closing/dismissed',
			'leave-tree',
			'unlock-scroll',
			'restore-outside',
		],
		'hover-leave/focus-elsewhere/dismisses': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside'],
		'timer-elapsed': ['open/pinned/program/trapped/immediate'],
		'trigger-disabled': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside'],
		dismiss: ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside'],
		'dismiss/sibling-opened': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside'],
		'parent-released': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside'],
		'parent-released/now': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside'],
		'program-unmount': ['open/pinned/program/trapped/immediate'],
		'content-removed': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'restore-outside', 'focus'],
		'content-replaced': ['open/pinned/program/trapped/immediate', 'remount-view', 'start-positioning', 'focus'],
		'created-open': ['open/pinned/program/trapped/immediate'],
		'parts-settled': ['open/pinned/program/trapped/immediate'],
		'keep-mounted-input': ['open/pinned/program/trapped/immediate'],
		'keep-mounted-input/off': ['open/pinned/program/trapped/immediate'],
		destroyed: ['destroyed', 'leave-tree', 'unlock-scroll', 'restore-outside', 'stop-positioning', 'unmount-view'],
	},
	'open/pinned/program/free/cover-on-touch': {
		'trigger-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'focus'],
		'trigger-press/closes': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop'],
		'trigger-press/ignored': ['open/pinned/program/free/cover-on-touch'],
		'area-press': ['open/pinned/program/free/cover-on-touch'],
		'item-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'focus'],
		'press-released-outside': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'focus'],
		'outside-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'focus'],
		'escape-key': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'focus'],
		'close-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'focus'],
		'focus-out': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop'],
		'focus-guard': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'focus'],
		scroll: ['open/pinned/program/free/cover-on-touch'],
		'trigger-removed': ['open/pinned/program/free/cover-on-touch'],
		'trigger-removed/close': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop'],
		'owner-gone': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop'],
		'trigger-renamed': ['open/pinned/program/free/cover-on-touch'],
		'trigger-recycled': ['open/pinned/program/free/cover-on-touch'],
		'program-open': ['open/pinned/program/free/cover-on-touch', 'start-positioning'],
		'program-close': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'focus'],
		'open-input': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'focus'],
		'trigger-id-input': ['open/pinned/program/free/cover-on-touch', 'start-positioning'],
		hold: ['open/pinned/program/free/cover-on-touch'],
		'enter-started': ['open/pinned/program/free/cover-on-touch'],
		'enter-finished': ['open/pinned/program/free/cover-on-touch', 'emit-change-complete'],
		'exit-finished': ['open/pinned/program/free/cover-on-touch'],
		'close-parts-changed': ['open/pinned/program/free/cover-on-touch', 'restore-outside'],
		'hover-enter': ['open/pinned/program/free/cover-on-touch'],
		'hover-move': ['open/pinned/program/free/cover-on-touch'],
		'popup-press': ['open/pinned/program/free/cover-on-touch'],
		'hover-leave': ['open/pinned/program/free/cover-on-touch', 'cancel-timer'],
		'hover-leave/focus-trigger': [
			'open/hovering/leaving/pinned-by-program',
			'cancel-timer',
			'unlock-scroll',
			'hide-backdrop',
			'start-timer',
		],
		'hover-leave/focus-elsewhere': [
			'open/hovering/leaving/pinned-by-program',
			'cancel-timer',
			'unlock-scroll',
			'hide-backdrop',
			'start-timer',
		],
		'hover-leave/focus-trigger/dismisses': [
			'open/hovering/leaving/pinned-by-program',
			'cancel-timer',
			'unlock-scroll',
			'hide-backdrop',
			'start-timer',
		],
		'hover-leave/focus-disabled-trigger/dismisses': [
			'closing/dismissed',
			'leave-tree',
			'unlock-scroll',
			'hide-backdrop',
		],
		'hover-leave/focus-elsewhere/dismisses': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop'],
		'timer-elapsed': ['open/pinned/program/free/cover-on-touch'],
		'trigger-disabled': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop'],
		dismiss: ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop'],
		'dismiss/sibling-opened': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop'],
		'parent-released': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop'],
		'parent-released/now': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop'],
		'program-unmount': ['open/pinned/program/free/cover-on-touch'],
		'content-removed': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'focus'],
		'content-replaced': ['open/pinned/program/free/cover-on-touch', 'remount-view', 'start-positioning', 'focus'],
		'created-open': ['open/pinned/program/free/cover-on-touch'],
		'parts-settled': ['open/pinned/program/free/cover-on-touch'],
		'keep-mounted-input': ['open/pinned/program/free/cover-on-touch'],
		'keep-mounted-input/off': ['open/pinned/program/free/cover-on-touch'],
		destroyed: ['destroyed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'stop-positioning', 'unmount-view'],
	},
	'open/pinned/program/trapped/cover-on-touch': {
		'trigger-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside', 'focus'],
		'trigger-press/closes': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside'],
		'trigger-press/ignored': ['open/pinned/program/trapped/cover-on-touch'],
		'area-press': ['open/pinned/program/trapped/cover-on-touch'],
		'item-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside', 'focus'],
		'press-released-outside': [
			'closing/dismissed',
			'leave-tree',
			'unlock-scroll',
			'hide-backdrop',
			'restore-outside',
			'focus',
		],
		'outside-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside', 'focus'],
		'escape-key': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside', 'focus'],
		'close-press': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside', 'focus'],
		'focus-out': ['open/pinned/program/trapped/cover-on-touch'],
		'focus-guard': ['open/pinned/program/trapped/cover-on-touch', 'focus'],
		scroll: ['open/pinned/program/trapped/cover-on-touch'],
		'trigger-removed': ['open/pinned/program/trapped/cover-on-touch'],
		'trigger-removed/close': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside'],
		'owner-gone': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside'],
		'trigger-renamed': ['open/pinned/program/trapped/cover-on-touch'],
		'trigger-recycled': ['open/pinned/program/trapped/cover-on-touch'],
		'program-open': ['open/pinned/program/trapped/cover-on-touch', 'start-positioning'],
		'program-close': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside', 'focus'],
		'open-input': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside', 'focus'],
		'trigger-id-input': ['open/pinned/program/trapped/cover-on-touch', 'start-positioning'],
		hold: ['open/pinned/program/trapped/cover-on-touch'],
		'enter-started': ['open/pinned/program/trapped/cover-on-touch'],
		'enter-finished': ['open/pinned/program/trapped/cover-on-touch', 'emit-change-complete'],
		'exit-finished': ['open/pinned/program/trapped/cover-on-touch'],
		'close-parts-changed': ['open/pinned/program/trapped/cover-on-touch', 'make-outside-inert'],
		'hover-enter': ['open/pinned/program/trapped/cover-on-touch'],
		'hover-move': ['open/pinned/program/trapped/cover-on-touch'],
		'popup-press': ['open/pinned/program/trapped/cover-on-touch'],
		'hover-leave': ['open/pinned/program/trapped/cover-on-touch', 'cancel-timer'],
		'hover-leave/focus-trigger': [
			'open/hovering/leaving/pinned-by-program',
			'cancel-timer',
			'unlock-scroll',
			'hide-backdrop',
			'restore-outside',
			'start-timer',
		],
		'hover-leave/focus-elsewhere': [
			'open/hovering/leaving/pinned-by-program',
			'cancel-timer',
			'unlock-scroll',
			'hide-backdrop',
			'restore-outside',
			'start-timer',
		],
		'hover-leave/focus-trigger/dismisses': [
			'open/hovering/leaving/pinned-by-program',
			'cancel-timer',
			'unlock-scroll',
			'hide-backdrop',
			'restore-outside',
			'start-timer',
		],
		'hover-leave/focus-disabled-trigger/dismisses': [
			'closing/dismissed',
			'leave-tree',
			'unlock-scroll',
			'hide-backdrop',
			'restore-outside',
		],
		'hover-leave/focus-elsewhere/dismisses': [
			'closing/dismissed',
			'leave-tree',
			'unlock-scroll',
			'hide-backdrop',
			'restore-outside',
		],
		'timer-elapsed': ['open/pinned/program/trapped/cover-on-touch'],
		'trigger-disabled': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside'],
		dismiss: ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside'],
		'dismiss/sibling-opened': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside'],
		'parent-released': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside'],
		'parent-released/now': ['closing/dismissed', 'leave-tree', 'unlock-scroll', 'hide-backdrop', 'restore-outside'],
		'program-unmount': ['open/pinned/program/trapped/cover-on-touch'],
		'content-removed': [
			'closing/dismissed',
			'leave-tree',
			'unlock-scroll',
			'hide-backdrop',
			'restore-outside',
			'focus',
		],
		'content-replaced': ['open/pinned/program/trapped/cover-on-touch', 'remount-view', 'start-positioning', 'focus'],
		'created-open': ['open/pinned/program/trapped/cover-on-touch'],
		'parts-settled': ['open/pinned/program/trapped/cover-on-touch'],
		'keep-mounted-input': ['open/pinned/program/trapped/cover-on-touch'],
		'keep-mounted-input/off': ['open/pinned/program/trapped/cover-on-touch'],
		destroyed: [
			'destroyed',
			'leave-tree',
			'unlock-scroll',
			'hide-backdrop',
			'restore-outside',
			'stop-positioning',
			'unmount-view',
		],
	},
	'closing/hover-ended': {
		'trigger-press': ['open/pinned/trigger-press/free/none', 'enter-tree', 'focus'],
		'trigger-press/closes': ['closing/hover-ended'],
		'trigger-press/ignored': ['closing/hover-ended'],
		'area-press': ['open/pinned/trigger-press/free/none', 'start-positioning', 'enter-tree', 'focus'],
		'item-press': ['closing/hover-ended'],
		'press-released-outside': ['closing/hover-ended'],
		'outside-press': ['closing/hover-ended'],
		'escape-key': ['closing/hover-ended'],
		'close-press': ['closing/hover-ended'],
		'focus-out': ['closing/hover-ended'],
		'focus-guard': ['closing/hover-ended'],
		scroll: ['closing/hover-ended'],
		'trigger-removed': ['closing/hover-ended'],
		'trigger-removed/close': ['closing/hover-ended'],
		'owner-gone': ['closing/hover-ended'],
		'trigger-renamed': ['closing/hover-ended'],
		'trigger-recycled': ['closing/hover-ended'],
		'program-open': ['open/pinned/program/free/none', 'start-positioning', 'enter-tree', 'focus'],
		'program-close': ['closing/hover-ended'],
		'open-input': ['closing/hover-ended'],
		'trigger-id-input': ['closing/hover-ended'],
		hold: ['closing/hover-ended'],
		'enter-started': ['closing/hover-ended'],
		'enter-finished': ['closing/hover-ended'],
		'exit-finished': ['closed', 'stop-positioning', 'unmount-view', 'emit-change-complete'],
		'close-parts-changed': ['closing/hover-ended'],
		'hover-enter': ['open/hovering/impatient', 'enter-tree', 'start-timer'],
		'hover-move': ['closing/hover-ended'],
		'popup-press': ['closing/hover-ended'],
		'hover-leave': ['closing/hover-ended'],
		'hover-leave/focus-trigger': ['closing/hover-ended'],
		'hover-leave/focus-elsewhere': ['closing/hover-ended'],
		'hover-leave/focus-trigger/dismisses': ['closing/hover-ended'],
		'hover-leave/focus-disabled-trigger/dismisses': ['closing/hover-ended'],
		'hover-leave/focus-elsewhere/dismisses': ['closing/hover-ended'],
		'timer-elapsed': ['closing/hover-ended'],
		'trigger-disabled': ['closing/hover-ended'],
		dismiss: ['closing/hover-ended'],
		'dismiss/sibling-opened': ['closed', 'stop-positioning', 'unmount-view', 'emit-change-complete'],
		'parent-released': ['closing/hover-ended'],
		'parent-released/now': ['closing/hover-ended'],
		'program-unmount': ['closed', 'stop-positioning', 'unmount-view', 'emit-change-complete'],
		'content-removed': ['closed', 'stop-positioning', 'unmount-view', 'emit-change-complete'],
		'content-replaced': ['closed', 'stop-positioning', 'unmount-view', 'emit-change-complete'],
		'created-open': ['closing/hover-ended'],
		'parts-settled': ['closing/hover-ended'],
		'keep-mounted-input': ['closing/hover-ended'],
		'keep-mounted-input/off': ['closing/hover-ended'],
		destroyed: ['destroyed', 'stop-positioning', 'unmount-view'],
	},
	'closing/dismissed': {
		'trigger-press': ['open/pinned/trigger-press/free/none', 'enter-tree', 'focus'],
		'trigger-press/closes': ['closing/dismissed'],
		'trigger-press/ignored': ['closing/dismissed'],
		'area-press': ['open/pinned/trigger-press/free/none', 'start-positioning', 'enter-tree', 'focus'],
		'item-press': ['closing/dismissed'],
		'press-released-outside': ['closing/dismissed'],
		'outside-press': ['closing/dismissed'],
		'escape-key': ['closing/dismissed'],
		'close-press': ['closing/dismissed'],
		'focus-out': ['closing/dismissed'],
		'focus-guard': ['closing/dismissed'],
		scroll: ['closing/dismissed'],
		'trigger-removed': ['closing/dismissed'],
		'trigger-removed/close': ['closing/dismissed'],
		'owner-gone': ['closing/dismissed'],
		'trigger-renamed': ['closing/dismissed'],
		'trigger-recycled': ['closing/dismissed'],
		'program-open': ['open/pinned/program/free/none', 'start-positioning', 'enter-tree', 'focus'],
		'program-close': ['closing/dismissed'],
		'open-input': ['closing/dismissed'],
		'trigger-id-input': ['closing/dismissed'],
		hold: ['closing/dismissed'],
		'enter-started': ['closing/dismissed'],
		'enter-finished': ['closing/dismissed'],
		'exit-finished': ['closed', 'stop-positioning', 'unmount-view', 'emit-change-complete'],
		'close-parts-changed': ['closing/dismissed'],
		'hover-enter': ['closing/dismissed', 'start-timer'],
		'hover-move': ['closing/dismissed'],
		'popup-press': ['closing/dismissed'],
		'hover-leave': ['closing/dismissed'],
		'hover-leave/focus-trigger': ['closing/dismissed'],
		'hover-leave/focus-elsewhere': ['closing/dismissed'],
		'hover-leave/focus-trigger/dismisses': ['closing/dismissed'],
		'hover-leave/focus-disabled-trigger/dismisses': ['closing/dismissed'],
		'hover-leave/focus-elsewhere/dismisses': ['closing/dismissed'],
		'timer-elapsed': ['closing/dismissed'],
		'trigger-disabled': ['closing/dismissed'],
		dismiss: ['closing/dismissed'],
		'dismiss/sibling-opened': ['closed', 'stop-positioning', 'unmount-view', 'emit-change-complete'],
		'parent-released': ['closing/dismissed'],
		'parent-released/now': ['closing/dismissed'],
		'program-unmount': ['closed', 'stop-positioning', 'unmount-view', 'emit-change-complete'],
		'content-removed': ['closed', 'stop-positioning', 'unmount-view', 'emit-change-complete'],
		'content-replaced': ['closed', 'stop-positioning', 'unmount-view', 'emit-change-complete'],
		'created-open': ['closing/dismissed'],
		'parts-settled': ['closing/dismissed'],
		'keep-mounted-input': ['closing/dismissed'],
		'keep-mounted-input/off': ['closing/dismissed'],
		destroyed: ['destroyed', 'stop-positioning', 'unmount-view'],
	},
	destroyed: {
		'trigger-press': ['destroyed'],
		'trigger-press/closes': ['destroyed'],
		'trigger-press/ignored': ['destroyed'],
		'area-press': ['destroyed'],
		'item-press': ['destroyed'],
		'press-released-outside': ['destroyed'],
		'outside-press': ['destroyed'],
		'escape-key': ['destroyed'],
		'close-press': ['destroyed'],
		'focus-out': ['destroyed'],
		'focus-guard': ['destroyed'],
		scroll: ['destroyed'],
		'trigger-removed': ['destroyed'],
		'trigger-removed/close': ['destroyed'],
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
		'hover-leave/focus-trigger': ['destroyed'],
		'hover-leave/focus-elsewhere': ['destroyed'],
		'hover-leave/focus-trigger/dismisses': ['destroyed'],
		'hover-leave/focus-disabled-trigger/dismisses': ['destroyed'],
		'hover-leave/focus-elsewhere/dismisses': ['destroyed'],
		'timer-elapsed': ['destroyed'],
		'trigger-disabled': ['destroyed'],
		dismiss: ['destroyed'],
		'dismiss/sibling-opened': ['destroyed'],
		'parent-released': ['destroyed'],
		'parent-released/now': ['destroyed'],
		'program-unmount': ['destroyed'],
		'content-removed': ['destroyed'],
		'content-replaced': ['destroyed'],
		'created-open': ['destroyed'],
		'parts-settled': ['destroyed'],
		'keep-mounted-input': ['destroyed'],
		'keep-mounted-input/off': ['destroyed'],
		destroyed: ['destroyed'],
	},
};

function outcome(row: Row, column: Column): Outcome {
	const { state, context } = starts[row];
	const sent = columns[column];
	const step = nextBrnPopoverState(state, sent.event, { ...context, ...sent.context });
	return [rowOf(step.state), ...step.commands.map((command) => command.type)];
}

function typeOf(column: string): string {
	return column.split('/')[0] ?? column;
}

function declared(modelSource: string, union: string, discriminant: string): string[] {
	const start = modelSource.indexOf(`export type ${union} =`);
	if (start === -1) throw new Error(`${union} is not declared in brn-popover-model.ts`);
	const end = modelSource.indexOf('\n\n', start);
	const block = modelSource.slice(start, end === -1 ? undefined : end);
	const found = [...block.matchAll(new RegExp(`\\b${discriminant}: '([^']+)'`, 'g'))].map((match) => match[1] ?? '');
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
	let scrollLocks: string[] = [];
	let pinnedSinces: string[] = [];
	let leavingReturns: string[] = [];
	let closeCauses: string[] = [];
	let eventTypes: string[] = [];
	let dismissReasons: string[] = [];
	let triggerPresses: string[] = [];
	let releaseTimings: string[] = [];
	let focusDestinations: string[] = [];
	let focusLeavePolicies: string[] = [];

	beforeAll(async () => {
		const modelSource = await commands.readFile('popover-next/src/lib/model/brn-popover-model.ts');
		stateKinds = declared(modelSource, 'BrnPopoverState', 'kind');
		modeKinds = declared(modelSource, 'BrnPopoverMode', 'kind');
		hoverPhases = literals(modelSource, 'BrnHoverPhase');
		focusScopes = literals(modelSource, 'BrnFocusScope');
		scrollLocks = literals(modelSource, 'BrnScrollLock');
		pinnedSinces = literals(modelSource, 'BrnPinnedSince');
		leavingReturns = literals(modelSource, 'BrnLeavingReturn');
		closeCauses = literals(modelSource, 'BrnCloseCause');
		eventTypes = declared(modelSource, 'BrnPopoverEvent', 'type');
		dismissReasons = literals(modelSource, 'BrnDismissReason');
		triggerPresses = literals(modelSource, 'BrnTriggerPress');
		releaseTimings = declared(modelSource, 'BrnReleaseTiming', 'kind');
		focusDestinations = declared(modelSource, 'BrnFocusDestination', 'kind');
		focusLeavePolicies = literals(modelSource, 'BrnFocusLeaveElsewhere');
	});

	it('has a row for every state kind declared in BrnPopoverState, and no other row', () => {
		expect([...new Set(Object.keys(table).map((row) => row.split('/')[0]))].sort()).toEqual(stateKinds);
	});

	it('has the open rows for every mode kind declared in BrnPopoverMode, and no other', () => {
		const open = Object.keys(table).filter((row) => row.startsWith('open/'));
		expect([...new Set(open.map((row) => row.split('/')[1]))].sort()).toEqual(modeKinds);
		expect(modeKinds).toEqual(['hovering', 'pinned']);
	});

	it('has a hovering row for every BrnHoverPhase (leaving per BrnLeavingReturn) and a pinned row for every BrnPinnedSince, BrnFocusScope and BrnScrollLock', () => {
		const sub = (mode: string): string[] =>
			Object.keys(table)
				.filter((row) => row.startsWith(`open/${mode}/`))
				.map((row) => row.split('/').slice(2).join('/'))
				.sort();
		const leaving = leavingReturns.map((returnsTo) => `leaving/${returnsTo}`);
		expect(sub('hovering')).toEqual([...hoverPhases.filter((phase) => phase !== 'leaving'), ...leaving].sort());
		expect(sub('pinned')).toEqual(
			pinnedSinces
				.flatMap((since) => focusScopes.flatMap((scope) => scrollLocks.map((lock) => `${since}/${scope}/${lock}`)))
				.sort(),
		);
	});

	it('has a closing row for every BrnCloseCause, and no other', () => {
		const closing = Object.keys(table).filter((row) => row.startsWith('closing'));
		expect(closing.map((row) => row.split('/').slice(1).join('/')).sort()).toEqual(closeCauses);
	});

	it('has a representative state of the right kind and mode for every row', () => {
		expect(Object.entries(starts).map(([row, start]) => [row, rowOf(start.state)])).toEqual(
			Object.keys(starts).map((row) => [row, row]),
		);
	});

	it('has a representative event of the right type for every column', () => {
		expect(Object.entries(columns).map(([column, sent]) => [column, sent.event.type])).toEqual(
			Object.keys(columns).map((column) => [column, typeOf(column)]),
		);
		expect([...new Set(Object.keys(columns).map(typeOf))].sort()).toEqual(eventTypes);
	});

	it('has a dismiss column for every BrnDismissReason and a trigger-press column for every BrnTriggerPress', () => {
		const sent = Object.values(columns).map((column) => column.event);
		const reasons = sent.flatMap((event) => (event.type === 'dismiss' ? [event.reason] : []));
		expect(reasons.sort()).toEqual(dismissReasons);
		const presses = Object.values(columns).flatMap((column) =>
			column.event.type === 'trigger-press' ? [column.context.triggerPress?.get(T1) ?? free.unlistedTriggerPress] : [],
		);
		expect(presses.sort()).toEqual(triggerPresses);
	});

	it('has a focus hover-leave column for every BrnFocusDestination under every BrnFocusLeaveElsewhere', () => {
		const pairs = Object.values(columns).flatMap((column) =>
			column.event.type === 'hover-leave' && column.event.via === 'focus'
				? [`${column.event.to.kind}/${column.context.focusLeaveElsewhere ?? free.focusLeaveElsewhere}`]
				: [],
		);
		const expected = focusDestinations.flatMap((kind) => focusLeavePolicies.map((policy) => `${kind}/${policy}`));
		expect([...new Set(pairs)].sort()).toEqual(expected.sort());
	});

	it('has a parent-released column for every BrnReleaseTiming', () => {
		const timings = Object.values(columns).flatMap((column) =>
			column.event.type === 'parent-released' ? [column.event.timing.kind] : [],
		);
		expect(timings.sort()).toEqual(releaseTimings);
	});

	describe.each(Object.keys(starts) as Row[])('from %s', (row) => {
		it('decides every column, and no other', () => {
			expect(Object.keys(table[row]).sort()).toEqual(Object.keys(columns).sort());
		});

		it.each(Object.keys(columns) as Column[])('%s gives the listed state, mode and commands', (column) => {
			expect(outcome(row, column)).toEqual(table[row][column]);
		});
	});
});

type PendingRow = 'closed/pending-T2' | 'closing/dismissed/pending-T2';
type FocusColumn = Extract<Column, `hover-leave/focus-${string}`>;

const enterT2: EventOf<'hover-enter'> = { ...enter, trigger: T2 };
const pendingStarts: { readonly [Key in PendingRow]: Start } = {
	'closed/pending-T2': after(free, enterT2),
	'closing/dismissed/pending-T2': after(free, press, { type: 'escape-key' }, enterT2),
};

const focusColumns: readonly FocusColumn[] = [
	'hover-leave/focus-trigger',
	'hover-leave/focus-elsewhere',
	'hover-leave/focus-trigger/dismisses',
	'hover-leave/focus-disabled-trigger/dismisses',
	'hover-leave/focus-elsewhere/dismisses',
];

const pendingTable: { readonly [Key in PendingRow]: { readonly [Key in FocusColumn]: Outcome } } = {
	'closed/pending-T2': {
		'hover-leave/focus-trigger': ['closed'],
		'hover-leave/focus-elsewhere': ['closed'],
		'hover-leave/focus-trigger/dismisses': ['closed'],
		'hover-leave/focus-disabled-trigger/dismisses': ['closed'],
		'hover-leave/focus-elsewhere/dismisses': ['closed'],
	},
	'closing/dismissed/pending-T2': {
		'hover-leave/focus-trigger': ['closing/dismissed'],
		'hover-leave/focus-elsewhere': ['closing/dismissed'],
		'hover-leave/focus-trigger/dismisses': ['closing/dismissed'],
		'hover-leave/focus-disabled-trigger/dismisses': ['closing/dismissed'],
		'hover-leave/focus-elsewhere/dismisses': ['closing/dismissed'],
	},
};

describe('a focus leave from T1 while an open waits on T2', () => {
	it('starts every row with the open pending on T2', () => {
		for (const start of Object.values(pendingStarts)) {
			expect(start.state).toMatchObject({ pendingOpen: { trigger: T2 } });
		}
	});

	describe.each(Object.keys(pendingStarts) as PendingRow[])('from %s', (row) => {
		it.each(focusColumns)('%s keeps the pending open on T2', (column) => {
			const { state, context } = pendingStarts[row];
			const sent = columns[column];
			const step = nextBrnPopoverState(state, sent.event, { ...context, ...sent.context });
			expect([rowOf(step.state), ...step.commands.map((command) => command.type)]).toEqual(pendingTable[row][column]);
			expect(step.state).toMatchObject({ pendingOpen: { trigger: T2 } });
		});
	});
});

type AreaRow = 'area/open/free' | 'area/open/trapped' | 'area/closing/dismissed';

const areaPress: EventOf<'area-press'> = { type: 'area-press', input: 'mouse' };
const areaStarts: { readonly [Key in AreaRow]: Start } = {
	'area/open/free': after(free, areaPress),
	'area/open/trapped': after(trapping, areaPress),
	'area/closing/dismissed': after(free, areaPress, { type: 'escape-key' }),
};

const areaTable: { readonly [Key in AreaRow]: { readonly [Key in Column]: Outcome } } = {
	'area/open/free': {
		'trigger-press': ['closing/dismissed', 'leave-tree', 'focus'],
		'trigger-press/closes': ['closing/dismissed', 'leave-tree'],
		'trigger-press/ignored': ['open/pinned/trigger-press/free/none'],
		'area-press': ['open/pinned/trigger-press/free/none'],
		'item-press': ['closing/dismissed', 'leave-tree', 'focus'],
		'press-released-outside': ['closing/dismissed', 'leave-tree', 'focus'],
		'outside-press': ['closing/dismissed', 'leave-tree', 'focus'],
		'escape-key': ['closing/dismissed', 'leave-tree', 'focus'],
		'close-press': ['closing/dismissed', 'leave-tree', 'focus'],
		'focus-out': ['closing/dismissed', 'leave-tree'],
		'focus-guard': ['closing/dismissed', 'leave-tree', 'focus'],
		scroll: ['open/pinned/trigger-press/free/none'],
		'trigger-removed': ['open/pinned/trigger-press/free/none'],
		'trigger-removed/close': ['open/pinned/trigger-press/free/none'],
		'owner-gone': ['open/pinned/trigger-press/free/none'],
		'trigger-renamed': ['open/pinned/trigger-press/free/none'],
		'trigger-recycled': ['open/pinned/trigger-press/free/none'],
		'program-open': ['open/pinned/program/free/none', 'start-positioning'],
		'program-close': ['closing/dismissed', 'leave-tree', 'focus'],
		'open-input': ['closing/dismissed', 'leave-tree', 'focus'],
		'trigger-id-input': ['open/pinned/trigger-press/free/none', 'start-positioning'],
		hold: ['open/pinned/trigger-press/free/none'],
		'enter-started': ['open/pinned/trigger-press/free/none'],
		'enter-finished': ['open/pinned/trigger-press/free/none', 'emit-change-complete'],
		'exit-finished': ['open/pinned/trigger-press/free/none'],
		'close-parts-changed': ['open/pinned/trigger-press/free/none', 'restore-outside'],
		'hover-enter': ['open/pinned/trigger-press/free/none'],
		'hover-move': ['open/pinned/trigger-press/free/none'],
		'popup-press': ['open/pinned/trigger-press/free/none'],
		'hover-leave': ['open/pinned/trigger-press/free/none', 'cancel-timer'],
		'hover-leave/focus-trigger': ['open/pinned/trigger-press/free/none', 'cancel-timer'],
		'hover-leave/focus-elsewhere': ['open/pinned/trigger-press/free/none', 'cancel-timer'],
		'hover-leave/focus-trigger/dismisses': ['open/pinned/trigger-press/free/none', 'cancel-timer'],
		'hover-leave/focus-disabled-trigger/dismisses': ['closing/dismissed', 'leave-tree'],
		'hover-leave/focus-elsewhere/dismisses': ['closing/dismissed', 'leave-tree'],
		'timer-elapsed': ['open/pinned/trigger-press/free/none'],
		'trigger-disabled': ['open/pinned/trigger-press/free/none'],
		dismiss: ['closing/dismissed', 'leave-tree'],
		'dismiss/sibling-opened': ['closing/dismissed', 'leave-tree'],
		'parent-released': ['closing/dismissed', 'leave-tree'],
		'parent-released/now': ['closing/dismissed', 'leave-tree'],
		'program-unmount': ['open/pinned/trigger-press/free/none'],
		'content-removed': ['closing/dismissed', 'leave-tree', 'focus'],
		'content-replaced': ['open/pinned/trigger-press/free/none', 'remount-view', 'start-positioning', 'focus'],
		'created-open': ['open/pinned/trigger-press/free/none'],
		'parts-settled': ['open/pinned/trigger-press/free/none'],
		'keep-mounted-input': ['open/pinned/trigger-press/free/none'],
		'keep-mounted-input/off': ['open/pinned/trigger-press/free/none'],
		destroyed: ['destroyed', 'leave-tree', 'stop-positioning', 'unmount-view'],
	},
	'area/open/trapped': {
		'trigger-press': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'trigger-press/closes': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'trigger-press/ignored': ['open/pinned/trigger-press/trapped/none'],
		'area-press': ['open/pinned/trigger-press/trapped/none'],
		'item-press': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'press-released-outside': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'outside-press': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'escape-key': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'close-press': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'focus-out': ['open/pinned/trigger-press/trapped/none'],
		'focus-guard': ['open/pinned/trigger-press/trapped/none', 'focus'],
		scroll: ['open/pinned/trigger-press/trapped/none'],
		'trigger-removed': ['open/pinned/trigger-press/trapped/none'],
		'trigger-removed/close': ['open/pinned/trigger-press/trapped/none'],
		'owner-gone': ['open/pinned/trigger-press/trapped/none'],
		'trigger-renamed': ['open/pinned/trigger-press/trapped/none'],
		'trigger-recycled': ['open/pinned/trigger-press/trapped/none'],
		'program-open': ['open/pinned/program/trapped/none', 'start-positioning'],
		'program-close': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'open-input': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'trigger-id-input': ['open/pinned/trigger-press/trapped/none', 'start-positioning'],
		hold: ['open/pinned/trigger-press/trapped/none'],
		'enter-started': ['open/pinned/trigger-press/trapped/none'],
		'enter-finished': ['open/pinned/trigger-press/trapped/none', 'emit-change-complete'],
		'exit-finished': ['open/pinned/trigger-press/trapped/none'],
		'close-parts-changed': ['open/pinned/trigger-press/trapped/none', 'make-outside-inert'],
		'hover-enter': ['open/pinned/trigger-press/trapped/none'],
		'hover-move': ['open/pinned/trigger-press/trapped/none'],
		'popup-press': ['open/pinned/trigger-press/trapped/none'],
		'hover-leave': ['open/pinned/trigger-press/trapped/none', 'cancel-timer'],
		'hover-leave/focus-trigger': ['open/pinned/trigger-press/trapped/none', 'cancel-timer'],
		'hover-leave/focus-elsewhere': ['open/pinned/trigger-press/trapped/none', 'cancel-timer'],
		'hover-leave/focus-trigger/dismisses': ['open/pinned/trigger-press/trapped/none', 'cancel-timer'],
		'hover-leave/focus-disabled-trigger/dismisses': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'hover-leave/focus-elsewhere/dismisses': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'timer-elapsed': ['open/pinned/trigger-press/trapped/none'],
		'trigger-disabled': ['open/pinned/trigger-press/trapped/none'],
		dismiss: ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'dismiss/sibling-opened': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'parent-released': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'parent-released/now': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'program-unmount': ['open/pinned/trigger-press/trapped/none'],
		'content-removed': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'content-replaced': ['open/pinned/trigger-press/trapped/none', 'remount-view', 'start-positioning', 'focus'],
		'created-open': ['open/pinned/trigger-press/trapped/none'],
		'parts-settled': ['open/pinned/trigger-press/trapped/none'],
		'keep-mounted-input': ['open/pinned/trigger-press/trapped/none'],
		'keep-mounted-input/off': ['open/pinned/trigger-press/trapped/none'],
		destroyed: ['destroyed', 'leave-tree', 'restore-outside', 'stop-positioning', 'unmount-view'],
	},
	'area/closing/dismissed': {
		'trigger-press': ['open/pinned/trigger-press/free/none', 'start-positioning', 'enter-tree', 'focus'],
		'trigger-press/closes': ['closing/dismissed'],
		'trigger-press/ignored': ['closing/dismissed'],
		'area-press': ['open/pinned/trigger-press/free/none', 'enter-tree', 'focus'],
		'item-press': ['closing/dismissed'],
		'press-released-outside': ['closing/dismissed'],
		'outside-press': ['closing/dismissed'],
		'escape-key': ['closing/dismissed'],
		'close-press': ['closing/dismissed'],
		'focus-out': ['closing/dismissed'],
		'focus-guard': ['closing/dismissed'],
		scroll: ['closing/dismissed'],
		'trigger-removed': ['closing/dismissed'],
		'trigger-removed/close': ['closing/dismissed'],
		'owner-gone': ['closing/dismissed'],
		'trigger-renamed': ['closing/dismissed'],
		'trigger-recycled': ['closing/dismissed'],
		'program-open': ['open/pinned/program/free/none', 'start-positioning', 'enter-tree', 'focus'],
		'program-close': ['closing/dismissed'],
		'open-input': ['closing/dismissed'],
		'trigger-id-input': ['closing/dismissed'],
		hold: ['closing/dismissed'],
		'enter-started': ['closing/dismissed'],
		'enter-finished': ['closing/dismissed'],
		'exit-finished': ['closed', 'stop-positioning', 'unmount-view', 'emit-change-complete'],
		'close-parts-changed': ['closing/dismissed'],
		'hover-enter': ['closing/dismissed', 'start-timer'],
		'hover-move': ['closing/dismissed'],
		'popup-press': ['closing/dismissed'],
		'hover-leave': ['closing/dismissed'],
		'hover-leave/focus-trigger': ['closing/dismissed'],
		'hover-leave/focus-elsewhere': ['closing/dismissed'],
		'hover-leave/focus-trigger/dismisses': ['closing/dismissed'],
		'hover-leave/focus-disabled-trigger/dismisses': ['closing/dismissed'],
		'hover-leave/focus-elsewhere/dismisses': ['closing/dismissed'],
		'timer-elapsed': ['closing/dismissed'],
		'trigger-disabled': ['closing/dismissed'],
		dismiss: ['closing/dismissed'],
		'dismiss/sibling-opened': ['closed', 'stop-positioning', 'unmount-view', 'emit-change-complete'],
		'parent-released': ['closing/dismissed'],
		'parent-released/now': ['closing/dismissed'],
		'program-unmount': ['closed', 'stop-positioning', 'unmount-view', 'emit-change-complete'],
		'content-removed': ['closed', 'stop-positioning', 'unmount-view', 'emit-change-complete'],
		'content-replaced': ['closed', 'stop-positioning', 'unmount-view', 'emit-change-complete'],
		'created-open': ['closing/dismissed'],
		'parts-settled': ['closing/dismissed'],
		'keep-mounted-input': ['closing/dismissed'],
		'keep-mounted-input/off': ['closing/dismissed'],
		destroyed: ['destroyed', 'stop-positioning', 'unmount-view'],
	},
};

describe('a popover owned by a pressed area, not a registered trigger', () => {
	it('starts every row owned by the area', () => {
		for (const start of Object.values(areaStarts)) {
			expect(start.state).toMatchObject({ owner: { kind: 'area', trigger: null, input: 'mouse' } });
		}
	});

	describe.each(Object.keys(areaStarts) as AreaRow[])('from %s', (row) => {
		it('decides every column, and no other', () => {
			expect(Object.keys(areaTable[row]).sort()).toEqual(Object.keys(columns).sort());
		});

		it.each(Object.keys(columns) as Column[])('%s gives the listed state, mode and commands', (column) => {
			const { state, context } = areaStarts[row];
			const sent = columns[column];
			const step = nextBrnPopoverState(state, sent.event, { ...context, ...sent.context });
			expect([rowOf(step.state), ...step.commands.map((command) => command.type)]).toEqual(areaTable[row][column]);
		});
	});
});

type RequestRow = 'requested/closed' | 'requested/closing/dismissed' | 'created-open/closed';
type RequestOutcome = readonly [string, ...CommandType[]];

const controlled = brnDefaultContext(true);
const requestStarts: { readonly [Key in RequestRow]: Start } = {
	'requested/closed': after(controlled, press),
	'requested/closing/dismissed': after(
		controlled,
		{ type: 'open-input', open: true },
		{ type: 'escape-key' },
		{ type: 'open-input', open: false },
		press,
	),
	'created-open/closed': after(free, { type: 'created-open' }),
};

function requestRowOf(state: BrnPopoverState): string {
	const asked = (state.kind === 'closed' || state.kind === 'closing') && state.openRequested !== null;
	return asked ? `${rowOf(state)} +requested` : rowOf(state);
}

const requestTable: { readonly [Key in RequestRow]: { readonly [Key in Column]: RequestOutcome } } = {
	'requested/closed': {
		'trigger-press': ['closed +requested'],
		'trigger-press/closes': ['closed +requested'],
		'trigger-press/ignored': ['closed +requested'],
		'area-press': ['closed +requested'],
		'item-press': ['closed +requested'],
		'press-released-outside': ['closed +requested'],
		'outside-press': ['closed +requested'],
		'escape-key': ['closed +requested'],
		'close-press': ['closed +requested'],
		'focus-out': ['closed +requested'],
		'focus-guard': ['closed +requested'],
		scroll: ['closed +requested'],
		'trigger-removed': ['closed'],
		'trigger-removed/close': ['closed'],
		'owner-gone': ['closed +requested'],
		'trigger-renamed': ['closed +requested'],
		'trigger-recycled': ['closed'],
		'program-open': ['closed +requested'],
		'program-close': ['closed'],
		'open-input': ['closed'],
		'trigger-id-input': ['closed +requested'],
		hold: ['closed +requested'],
		'enter-started': ['closed +requested'],
		'enter-finished': ['closed +requested'],
		'exit-finished': ['closed +requested'],
		'close-parts-changed': ['closed +requested'],
		'hover-enter': ['closed +requested', 'start-timer'],
		'hover-move': ['closed +requested'],
		'popup-press': ['closed +requested'],
		'hover-leave': ['closed +requested', 'cancel-timer'],
		'hover-leave/focus-trigger': ['closed +requested', 'cancel-timer'],
		'hover-leave/focus-elsewhere': ['closed +requested', 'cancel-timer'],
		'hover-leave/focus-trigger/dismisses': ['closed +requested', 'cancel-timer'],
		'hover-leave/focus-disabled-trigger/dismisses': ['closed +requested', 'cancel-timer'],
		'hover-leave/focus-elsewhere/dismisses': ['closed +requested', 'cancel-timer'],
		'timer-elapsed': ['closed +requested'],
		'trigger-disabled': ['closed'],
		dismiss: ['closed +requested'],
		'dismiss/sibling-opened': ['closed +requested'],
		'parent-released': ['closed +requested', 'cancel-timer'],
		'parent-released/now': ['closed +requested', 'cancel-timer'],
		'program-unmount': ['closed +requested'],
		'content-removed': ['closed +requested'],
		'content-replaced': ['closed +requested'],
		'created-open': ['closed +requested'],
		'parts-settled': ['closed +requested'],
		'keep-mounted-input': ['closed +requested'],
		'keep-mounted-input/off': ['closed +requested'],
		destroyed: ['destroyed'],
	},
	'requested/closing/dismissed': {
		'trigger-press': ['closing/dismissed +requested'],
		'trigger-press/closes': ['closing/dismissed +requested'],
		'trigger-press/ignored': ['closing/dismissed +requested'],
		'area-press': ['closing/dismissed +requested'],
		'item-press': ['closing/dismissed +requested'],
		'press-released-outside': ['closing/dismissed +requested'],
		'outside-press': ['closing/dismissed +requested'],
		'escape-key': ['closing/dismissed +requested'],
		'close-press': ['closing/dismissed +requested'],
		'focus-out': ['closing/dismissed +requested'],
		'focus-guard': ['closing/dismissed +requested'],
		scroll: ['closing/dismissed +requested'],
		'trigger-removed': ['closing/dismissed'],
		'trigger-removed/close': ['closing/dismissed'],
		'owner-gone': ['closing/dismissed +requested'],
		'trigger-renamed': ['closing/dismissed +requested'],
		'trigger-recycled': ['closing/dismissed'],
		'program-open': ['closing/dismissed +requested'],
		'program-close': ['closing/dismissed'],
		'open-input': ['closing/dismissed'],
		'trigger-id-input': ['closing/dismissed +requested'],
		hold: ['closing/dismissed +requested'],
		'enter-started': ['closing/dismissed +requested'],
		'enter-finished': ['closing/dismissed +requested'],
		'exit-finished': ['closed +requested', 'stop-positioning', 'unmount-view', 'emit-change-complete'],
		'close-parts-changed': ['closing/dismissed +requested'],
		'hover-enter': ['closing/dismissed +requested', 'start-timer'],
		'hover-move': ['closing/dismissed +requested'],
		'popup-press': ['closing/dismissed +requested'],
		'hover-leave': ['closing/dismissed +requested'],
		'hover-leave/focus-trigger': ['closing/dismissed +requested'],
		'hover-leave/focus-elsewhere': ['closing/dismissed +requested'],
		'hover-leave/focus-trigger/dismisses': ['closing/dismissed +requested'],
		'hover-leave/focus-disabled-trigger/dismisses': ['closing/dismissed +requested'],
		'hover-leave/focus-elsewhere/dismisses': ['closing/dismissed +requested'],
		'timer-elapsed': ['closing/dismissed +requested'],
		'trigger-disabled': ['closing/dismissed'],
		dismiss: ['closing/dismissed +requested'],
		'dismiss/sibling-opened': ['closed +requested', 'stop-positioning', 'unmount-view', 'emit-change-complete'],
		'parent-released': ['closing/dismissed +requested'],
		'parent-released/now': ['closing/dismissed +requested'],
		'program-unmount': ['closed +requested', 'stop-positioning', 'unmount-view', 'emit-change-complete'],
		'content-removed': ['closed +requested', 'stop-positioning', 'unmount-view', 'emit-change-complete'],
		'content-replaced': ['closed +requested', 'stop-positioning', 'unmount-view', 'emit-change-complete'],
		'created-open': ['closing/dismissed +requested'],
		'parts-settled': ['closing/dismissed +requested'],
		'keep-mounted-input': ['closing/dismissed +requested'],
		'keep-mounted-input/off': ['closing/dismissed +requested'],
		destroyed: ['destroyed', 'stop-positioning', 'unmount-view'],
	},
	'created-open/closed': {
		'trigger-press': ['open/pinned/trigger-press/free/none', 'mount-view', 'start-positioning', 'enter-tree', 'focus'],
		'trigger-press/closes': ['closed +requested'],
		'trigger-press/ignored': ['closed +requested'],
		'area-press': ['open/pinned/trigger-press/free/none', 'mount-view', 'start-positioning', 'enter-tree', 'focus'],
		'item-press': ['closed +requested'],
		'press-released-outside': ['closed +requested'],
		'outside-press': ['closed +requested'],
		'escape-key': ['closed +requested'],
		'close-press': ['closed +requested'],
		'focus-out': ['closed +requested'],
		'focus-guard': ['closed +requested'],
		scroll: ['closed +requested'],
		'trigger-removed': ['closed +requested'],
		'trigger-removed/close': ['closed +requested'],
		'owner-gone': ['closed +requested'],
		'trigger-renamed': ['closed +requested'],
		'trigger-recycled': ['closed +requested'],
		'program-open': ['open/pinned/program/free/none', 'mount-view', 'start-positioning', 'enter-tree', 'focus'],
		'program-close': ['closed'],
		'open-input': ['closed'],
		'trigger-id-input': ['closed +requested'],
		hold: ['closed +requested'],
		'enter-started': ['closed +requested'],
		'enter-finished': ['closed +requested'],
		'exit-finished': ['closed +requested'],
		'close-parts-changed': ['closed +requested'],
		'hover-enter': ['closed +requested', 'start-timer'],
		'hover-move': ['closed +requested'],
		'popup-press': ['closed +requested'],
		'hover-leave': ['closed +requested', 'cancel-timer'],
		'hover-leave/focus-trigger': ['closed +requested', 'cancel-timer'],
		'hover-leave/focus-elsewhere': ['closed +requested', 'cancel-timer'],
		'hover-leave/focus-trigger/dismisses': ['closed +requested', 'cancel-timer'],
		'hover-leave/focus-disabled-trigger/dismisses': ['closed +requested', 'cancel-timer'],
		'hover-leave/focus-elsewhere/dismisses': ['closed +requested', 'cancel-timer'],
		'timer-elapsed': ['closed +requested'],
		'trigger-disabled': ['closed +requested'],
		dismiss: ['closed +requested'],
		'dismiss/sibling-opened': ['closed +requested'],
		'parent-released': ['closed +requested', 'cancel-timer'],
		'parent-released/now': ['closed +requested', 'cancel-timer'],
		'program-unmount': ['closed +requested'],
		'content-removed': ['closed +requested'],
		'content-replaced': ['closed +requested'],
		'created-open': ['closed +requested'],
		'parts-settled': ['open/pinned/program/free/none', 'mount-view', 'start-positioning', 'enter-tree', 'focus'],
		'keep-mounted-input': ['closed +requested'],
		'keep-mounted-input/off': ['closed +requested'],
		destroyed: ['destroyed'],
	},
};

describe('a request to open that the parent has not answered yet', () => {
	it('starts every row with a request recorded', () => {
		for (const start of Object.values(requestStarts)) {
			expect(start.state).toMatchObject({ openRequested: { kind: expect.any(String) } });
		}
	});

	describe.each(Object.keys(requestStarts) as RequestRow[])('from %s', (row) => {
		it('decides every column, and no other', () => {
			expect(Object.keys(requestTable[row]).sort()).toEqual(Object.keys(columns).sort());
		});

		it.each(Object.keys(columns) as Column[])('%s gives the listed state, request and commands', (column) => {
			const { state, context } = requestStarts[row];
			const sent = columns[column];
			const step = nextBrnPopoverState(state, sent.event, { ...context, ...sent.context });
			const outcome = [requestRowOf(step.state), ...step.commands.map((command) => command.type)];
			expect(outcome).toEqual(requestTable[row][column]);
		});
	});
});

type HeldRow =
	'closing/dismissed/held' | 'closing/hover-ended/held' | 'open/close-requested' | 'open/close-requested/held';
type HeldColumn = 'exit-finished' | 'program-unmount' | 'hold' | 'hold/stale' | 'open-input' | 'open-input/open';

interface FullOutcome {
	readonly state: BrnPopoverState;
	readonly commands: readonly BrnPopoverCommand[];
}

type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;
type ClosingState = Extract<BrnPopoverState, { kind: 'closing' }>;
type ClosedState = Extract<BrnPopoverState, { kind: 'closed' }>;

const holdFirst: BrnPopoverEvent = { type: 'hold', close: 1 };

function fromOpen(context: BrnPopoverContext, ...sent: BrnPopoverEvent[]): Start {
	let state = initialBrnPopoverState(true, context);
	for (const event of sent) state = nextBrnPopoverState(state, event, context).state;
	return { context, state };
}

const PRESS_OWNER: BrnPopoverOwner = { kind: 'trigger', trigger: T1, gesture: { kind: 'press', input: 'mouse' } };
const HOVER_OWNER: BrnPopoverOwner = {
	kind: 'trigger',
	trigger: T1,
	gesture: { kind: 'hover', via: 'hover', warm: false },
};
const NO_OWNER: BrnPopoverOwner = { kind: 'program', trigger: null, fallback: null, removed: null };
const FREE: BrnPopoverModality = { focus: 'free', blocksPage: false, scrollLock: 'none' };
const PROGRAM_PIN: BrnPopoverMode = { kind: 'pinned', since: 'program', pendingOpen: null };
const ESCAPE_REQUEST: BrnCloseRequest = {
	reason: 'escape-key',
	focus: 'final',
	cause: 'dismissed',
	exit: 'unmount',
	allowed: [1],
};

const HELD_DISMISSED: ClosingState = {
	kind: 'closing',
	owner: PRESS_OWNER,
	openRequested: null,
	reason: 'escape-key',
	cause: 'dismissed',
	exit: 'hold',
	closes: 1,
	allowed: [1],
	pendingOpen: null,
};
const HELD_HOVER_ENDED: ClosingState = {
	...HELD_DISMISSED,
	owner: HOVER_OWNER,
	reason: 'trigger-hover',
	cause: 'hover-ended',
};
const CLOSE_REQUESTED: OpenState = {
	kind: 'open',
	owner: NO_OWNER,
	closeRequested: ESCAPE_REQUEST,
	entering: false,
	switchedFrom: null,
	modality: FREE,
	mode: PROGRAM_PIN,
	closes: 1,
};
const CLOSE_REQUESTED_HELD: OpenState = { ...CLOSE_REQUESTED, closeRequested: { ...ESCAPE_REQUEST, exit: 'hold' } };
const REOPENED: OpenState = {
	kind: 'open',
	owner: { kind: 'program', trigger: null, fallback: T1, removed: null },
	closeRequested: null,
	entering: false,
	switchedFrom: null,
	modality: FREE,
	mode: PROGRAM_PIN,
	closes: 1,
};
const REQUESTED_CLOSING: ClosingState = {
	kind: 'closing',
	owner: NO_OWNER,
	openRequested: null,
	reason: 'escape-key',
	cause: 'dismissed',
	exit: 'unmount',
	closes: 1,
	allowed: [1],
	pendingOpen: null,
};

function unmountedAfter(closing: ClosingState): ClosedState {
	return {
		kind: 'closed',
		openRequested: null,
		lastReason: closing.reason,
		lastTrigger: T1,
		kept: false,
		pendingOpen: null,
		closes: closing.closes,
	};
}

const UNMOUNT: readonly BrnPopoverCommand[] = [
	{ type: 'stop-positioning' },
	{ type: 'unmount-view' },
	{ type: 'emit-change-complete', open: false },
];
const REOPEN: readonly BrnPopoverCommand[] = [
	{ type: 'start-positioning', anchor: null },
	{ type: 'enter-tree' },
	{ type: 'focus', target: 'popup-initial', trigger: null, input: null },
];
const LEAVE_TO_BEFORE_OPEN: readonly BrnPopoverCommand[] = [
	{ type: 'leave-tree' },
	{ type: 'focus', target: 'before-open', trigger: null, input: null },
];

function stays(state: BrnPopoverState): FullOutcome {
	return { state, commands: [] };
}

const heldStarts: { readonly [Key in HeldRow]: Start } = {
	'closing/dismissed/held': after(free, press, { type: 'escape-key' }, holdFirst),
	'closing/hover-ended/held': after(
		free,
		enter,
		hoverOpen,
		leave,
		{ type: 'timer-elapsed', timer: 'hover-close', trigger: null },
		holdFirst,
	),
	'open/close-requested': fromOpen(controlled, { type: 'escape-key' }),
	'open/close-requested/held': fromOpen(controlled, { type: 'escape-key' }, holdFirst),
};

const heldStates: { readonly [Key in HeldRow]: BrnPopoverState } = {
	'closing/dismissed/held': HELD_DISMISSED,
	'closing/hover-ended/held': HELD_HOVER_ENDED,
	'open/close-requested': CLOSE_REQUESTED,
	'open/close-requested/held': CLOSE_REQUESTED_HELD,
};

const heldColumns: { readonly [Key in HeldColumn]: BrnPopoverEvent } = {
	'exit-finished': { type: 'exit-finished' },
	'program-unmount': { type: 'program-unmount' },
	hold: holdFirst,
	'hold/stale': { type: 'hold', close: 0 },
	'open-input': { type: 'open-input', open: false },
	'open-input/open': { type: 'open-input', open: true },
};

function heldClosingCells(closing: ClosingState): { readonly [Key in HeldColumn]: FullOutcome } {
	return {
		'exit-finished': stays(closing),
		'program-unmount': { state: unmountedAfter(closing), commands: UNMOUNT },
		hold: stays(closing),
		'hold/stale': stays(closing),
		'open-input': stays(closing),
		'open-input/open': { state: REOPENED, commands: REOPEN },
	};
}

const heldTable: { readonly [Key in HeldRow]: { readonly [Key in HeldColumn]: FullOutcome } } = {
	'closing/dismissed/held': heldClosingCells(HELD_DISMISSED),
	'closing/hover-ended/held': heldClosingCells(HELD_HOVER_ENDED),
	'open/close-requested': {
		'exit-finished': stays(CLOSE_REQUESTED),
		'program-unmount': stays(CLOSE_REQUESTED),
		hold: stays(CLOSE_REQUESTED_HELD),
		'hold/stale': stays(CLOSE_REQUESTED),
		'open-input': { state: REQUESTED_CLOSING, commands: LEAVE_TO_BEFORE_OPEN },
		'open-input/open': stays(CLOSE_REQUESTED),
	},
	'open/close-requested/held': {
		'exit-finished': stays(CLOSE_REQUESTED_HELD),
		'program-unmount': stays(CLOSE_REQUESTED_HELD),
		hold: stays(CLOSE_REQUESTED_HELD),
		'hold/stale': stays(CLOSE_REQUESTED_HELD),
		'open-input': { state: { ...REQUESTED_CLOSING, exit: 'hold' }, commands: LEAVE_TO_BEFORE_OPEN },
		'open-input/open': stays(CLOSE_REQUESTED_HELD),
	},
};

describe('a close that holds its popup mounted, or is asked to', () => {
	describe.each(Object.keys(heldStarts) as HeldRow[])('from %s', (row) => {
		it('starts at the listed state', () => {
			expect(heldStarts[row].state).toEqual(heldStates[row]);
		});

		it.each(Object.keys(heldColumns) as HeldColumn[])('%s gives the listed state and commands', (column) => {
			const { state, context } = heldStarts[row];
			const step = nextBrnPopoverState(state, heldColumns[column], context);
			expect({ state: step.state, commands: step.commands }).toEqual(heldTable[row][column]);
		});
	});
});

function canonical(value: unknown): string {
	return JSON.stringify(value, (_key, inner: unknown) =>
		inner !== null && typeof inner === 'object' && !Array.isArray(inner)
			? Object.fromEntries(Object.entries(inner).sort(([a], [b]) => a.localeCompare(b)))
			: inner,
	);
}

function fullOutcomeFrom(start: Start, column: Column): FullOutcome {
	const sent = columns[column];
	const step = nextBrnPopoverState(start.state, sent.event, { ...start.context, ...sent.context });
	return { state: step.state, commands: step.commands };
}

function differingColumns(start: Start, twin: Start, lift: (state: BrnPopoverState) => BrnPopoverState): Column[] {
	return (Object.keys(columns) as Column[]).filter((column) => {
		const own = fullOutcomeFrom(start, column);
		const twins = fullOutcomeFrom(twin, column);
		return canonical(own) !== canonical({ ...twins, state: lift(twins.state) });
	});
}

function held(state: BrnPopoverState): BrnPopoverState {
	switch (state.kind) {
		case 'closing': {
			return { ...state, exit: 'hold' };
		}
		case 'open': {
			const close = state.closeRequested;
			return close === null ? state : { ...state, closeRequested: { ...close, exit: 'hold' } };
		}
		case 'closed':
		case 'destroyed': {
			return state;
		}
	}
}

type HeldTwin = Exclude<HeldRow, 'open/close-requested'>;

const unheldTwins: { readonly [Key in HeldTwin]: Start } = {
	'closing/dismissed/held': starts['closing/dismissed'],
	'closing/hover-ended/held': starts['closing/hover-ended'],
	'open/close-requested/held': heldStarts['open/close-requested'],
};

const heldDiffers: { readonly [Key in HeldTwin]: readonly Column[] } = {
	'closing/dismissed/held': ['exit-finished'],
	'closing/hover-ended/held': ['exit-finished'],
	'open/close-requested/held': [],
};

describe('a held close against every event of the main table', () => {
	it.each(Object.keys(unheldTwins) as HeldTwin[])('%s is its unheld twin, held', (row) => {
		expect(heldStarts[row].state).toEqual(held(unheldTwins[row].state));
	});

	it.each(Object.keys(unheldTwins) as HeldTwin[])(
		'%s gives what its unheld twin gives, still held, except the listed columns',
		(row) => {
			expect(differingColumns(heldStarts[row], unheldTwins[row], held)).toEqual(heldDiffers[row]);
		},
	);
});

type KeptRow = 'closed' | 'closed/kept';
type KeptColumn = 'parts-settled' | 'keep-mounted-input' | 'keep-mounted-input/off';

const keepMounted: BrnPopoverContext = { ...free, keepMounted: true };
const keptStarts: { readonly [Key in KeptRow]: Start } = {
	closed: after(free),
	'closed/kept': after(keepMounted, { type: 'keep-mounted-input', keep: true }),
};
const keptColumns: { readonly [Key in KeptColumn]: Sent } = {
	'parts-settled': { event: { type: 'parts-settled', trigger: null }, context: {} },
	'keep-mounted-input': { event: { type: 'keep-mounted-input', keep: true }, context: { keepMounted: true } },
	'keep-mounted-input/off': { event: { type: 'keep-mounted-input', keep: false }, context: { keepMounted: false } },
};

const UNMOUNTED: ClosedState = {
	kind: 'closed',
	openRequested: null,
	lastReason: null,
	lastTrigger: null,
	kept: false,
	pendingOpen: null,
	closes: 0,
};
const KEPT: ClosedState = { ...UNMOUNTED, kept: true };

const keptStates: { readonly [Key in KeptRow]: BrnPopoverState } = { closed: UNMOUNTED, 'closed/kept': KEPT };

const keptTable: { readonly [Key in KeptRow]: { readonly [Key in KeptColumn]: FullOutcome } } = {
	closed: {
		'parts-settled': stays(UNMOUNTED),
		'keep-mounted-input': { state: KEPT, commands: [{ type: 'mount-view' }, { type: 'hide-view' }] },
		'keep-mounted-input/off': stays(UNMOUNTED),
	},
	'closed/kept': {
		'parts-settled': stays(KEPT),
		'keep-mounted-input': stays(KEPT),
		'keep-mounted-input/off': { state: UNMOUNTED, commands: [{ type: 'unmount-view' }] },
	},
};

describe('a popover that keeps its popup mounted while closed, as its keepMounted input says', () => {
	describe.each(Object.keys(keptStarts) as KeptRow[])('from %s', (row) => {
		it('starts at the listed state', () => {
			expect(keptStarts[row].state).toEqual(keptStates[row]);
		});

		it.each(Object.keys(keptColumns) as KeptColumn[])('%s gives the listed state and commands', (column) => {
			const { state, context } = keptStarts[row];
			const sent = keptColumns[column];
			const step = nextBrnPopoverState(state, sent.event, { ...context, ...sent.context });
			expect({ state: step.state, commands: step.commands }).toEqual(keptTable[row][column]);
		});
	});
});

function kept(state: BrnPopoverState): BrnPopoverState {
	return state.kind === 'closed' && !state.kept ? { ...state, kept: true } : state;
}

describe('a kept closed popup against every event of the main table', () => {
	it('gives what an unmounted closed popup gives, still kept, except the listed columns', () => {
		expect(differingColumns(keptStarts['closed/kept'], starts.closed, kept)).toEqual([
			'trigger-press',
			'area-press',
			'program-open',
			'content-removed',
			'content-replaced',
			'keep-mounted-input',
			'keep-mounted-input/off',
			'destroyed',
		]);
	});
});

function withAllowed(earlier: readonly number[], allowed: readonly number[]): readonly number[] {
	return [...earlier, ...allowed];
}

function stillAsking(request: BrnCloseRequest): (state: BrnPopoverState) => BrnPopoverState {
	return (state) => {
		switch (state.kind) {
			case 'open': {
				const close = state.closeRequested;
				return {
					...state,
					closeRequested: close === null ? request : { ...close, allowed: withAllowed(request.allowed, close.allowed) },
				};
			}
			case 'closing': {
				return { ...state, allowed: withAllowed(request.allowed, state.allowed) };
			}
			case 'closed':
			case 'destroyed': {
				return state;
			}
		}
	};
}

describe('an unanswered close request against every event of the main table', () => {
	const requested = heldStarts['open/close-requested'];
	const unasked: Start = { context: controlled, state: { ...CLOSE_REQUESTED, closeRequested: null } };

	it('gives what the open popup it asks to close gives, still asking, except the listed columns', () => {
		expect(differingColumns(requested, unasked, stillAsking(ESCAPE_REQUEST))).toEqual(['open-input', 'hold']);
	});
});
