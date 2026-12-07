import { commands } from 'vitest/browser';
import { brnDefaultContext } from './brn-popover-context';
import {
	type BrnCloseCause,
	type BrnFocusDestination,
	type BrnFocusScope,
	type BrnHoverPhase,
	type BrnLeavingReturn,
	type BrnPinnedSince,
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
	| Exclude<StateKind, 'open' | 'closing'>
	| `closing/${BrnCloseCause}`
	| `open/${Extract<BrnPopoverMode, { kind: 'hovering' }>['kind']}/${Exclude<BrnHoverPhase, 'leaving'>}`
	| `open/hovering/leaving/${BrnLeavingReturn}`
	| `open/${Extract<BrnPopoverMode, { kind: 'pinned' }>['kind']}/${BrnPinnedSince}/${BrnFocusScope}`;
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
	| 'parent-released/now';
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

const starts: { readonly [Key in Row]: Start } = {
	closed: after(free),
	'open/hovering/impatient': after(free, enter, hoverOpen),
	'open/hovering/patient': after(free, enter, hoverOpen, {
		type: 'timer-elapsed',
		timer: 'patient-click',
		trigger: null,
	}),
	'open/hovering/leaving/following': after(free, enter, hoverOpen, leave),
	'open/hovering/leaving/pinned-by-program': after(free, programOpen, {
		...leave,
		from: { kind: 'trigger', trigger: T1 },
	}),
	'open/pinned/trigger-press/free': after(free, press),
	'open/pinned/trigger-press/trapped': after(trapping, press),
	'open/pinned/early-click/free': after(free, enter, hoverOpen, press),
	'open/pinned/early-click/trapped': after(trapping, enter, hoverOpen, press),
	'open/pinned/popup-press/free': after(free, enter, hoverOpen, popupPress),
	'open/pinned/popup-press/trapped': after(trapping, enter, hoverOpen, popupPress),
	'open/pinned/program/free': after(free, programOpen),
	'open/pinned/program/trapped': after(trapping, programOpen),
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
	hold: { event: { type: 'hold' }, context: {} },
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
		event: { type: 'parent-released', timing: { kind: 'after-delay', closeDelay: 0 } },
		context: {},
	},
	'parent-released/now': { event: { type: 'parent-released', timing: { kind: 'now' } }, context: {} },
	unmount: { event: { type: 'unmount' }, context: {} },
	'content-removed': { event: { type: 'content-removed' }, context: {} },
	'content-replaced': { event: { type: 'content-replaced' }, context: {} },
	'created-open': { event: { type: 'created-open' }, context: {} },
	'parts-settled': { event: { type: 'parts-settled', trigger: T1 }, context: {} },
	destroyed: { event: { type: 'destroyed' }, context: {} },
};

const table: { readonly [Key in Row]: { readonly [Key in Column]: Outcome } } = {
	closed: {
		'trigger-press': ['open/pinned/trigger-press/free', 'mount-view', 'start-positioning', 'enter-tree', 'focus'],
		'trigger-press/closes': ['closed'],
		'trigger-press/ignored': ['closed'],
		'area-press': ['open/pinned/trigger-press/free', 'mount-view', 'start-positioning', 'enter-tree', 'focus'],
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
		unmount: ['closed'],
		'content-removed': ['closed'],
		'content-replaced': ['closed'],
		'created-open': ['closed'],
		'parts-settled': ['closed'],
		destroyed: ['destroyed'],
	},
	'open/hovering/impatient': {
		'trigger-press': ['open/pinned/early-click/free', 'cancel-timer', 'cancel-timer', 'cancel-timer', 'cancel-timer'],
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
		'program-open': ['open/pinned/program/free', 'start-positioning', 'cancel-timer', 'cancel-timer'],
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
		'popup-press': ['open/pinned/popup-press/free', 'cancel-timer', 'cancel-timer', 'cancel-timer', 'cancel-timer'],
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
		unmount: ['open/hovering/impatient'],
		'content-removed': ['closing/dismissed', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'content-replaced': ['open/hovering/impatient', 'remount-view', 'start-positioning'],
		'created-open': ['open/hovering/impatient'],
		'parts-settled': ['open/hovering/impatient'],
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
		'program-open': ['open/pinned/program/free', 'start-positioning', 'cancel-timer', 'cancel-timer'],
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
		'popup-press': ['open/pinned/popup-press/free', 'cancel-timer', 'cancel-timer', 'cancel-timer', 'cancel-timer'],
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
		unmount: ['open/hovering/patient'],
		'content-removed': ['closing/dismissed', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'content-replaced': ['open/hovering/patient', 'remount-view', 'start-positioning'],
		'created-open': ['open/hovering/patient'],
		'parts-settled': ['open/hovering/patient'],
		destroyed: ['destroyed', 'leave-tree', 'stop-positioning', 'unmount-view', 'cancel-timer', 'cancel-timer'],
	},
	'open/hovering/leaving/following': {
		'trigger-press': ['open/pinned/early-click/free', 'cancel-timer', 'cancel-timer', 'cancel-timer', 'cancel-timer'],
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
		'program-open': ['open/pinned/program/free', 'start-positioning', 'cancel-timer', 'cancel-timer'],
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
		'popup-press': ['open/pinned/popup-press/free', 'cancel-timer', 'cancel-timer', 'cancel-timer', 'cancel-timer'],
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
		unmount: ['open/hovering/leaving/following'],
		'content-removed': ['closing/dismissed', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'content-replaced': ['open/hovering/leaving/following', 'remount-view', 'start-positioning'],
		'created-open': ['open/hovering/leaving/following'],
		'parts-settled': ['open/hovering/leaving/following'],
		destroyed: ['destroyed', 'leave-tree', 'stop-positioning', 'unmount-view', 'cancel-timer', 'cancel-timer'],
	},
	'open/hovering/leaving/pinned-by-program': {
		'trigger-press': ['open/pinned/trigger-press/free', 'cancel-timer', 'cancel-timer', 'cancel-timer', 'cancel-timer'],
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
		'program-open': ['open/pinned/program/free', 'start-positioning', 'cancel-timer', 'cancel-timer'],
		'program-close': ['closing/dismissed', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'open-input': ['closing/dismissed', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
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
		unmount: ['open/hovering/leaving/pinned-by-program'],
		'content-removed': ['closing/dismissed', 'leave-tree', 'focus', 'cancel-timer', 'cancel-timer'],
		'content-replaced': ['open/hovering/leaving/pinned-by-program', 'remount-view', 'start-positioning'],
		'created-open': ['open/hovering/leaving/pinned-by-program'],
		'parts-settled': ['open/hovering/leaving/pinned-by-program'],
		destroyed: ['destroyed', 'leave-tree', 'stop-positioning', 'unmount-view', 'cancel-timer', 'cancel-timer'],
	},
	'open/pinned/trigger-press/free': {
		'trigger-press': ['closing/dismissed', 'leave-tree', 'focus'],
		'trigger-press/closes': ['closing/dismissed', 'leave-tree'],
		'trigger-press/ignored': ['open/pinned/trigger-press/free'],
		'area-press': ['open/pinned/trigger-press/free'],
		'item-press': ['closing/dismissed', 'leave-tree', 'focus'],
		'press-released-outside': ['closing/dismissed', 'leave-tree', 'focus'],
		'outside-press': ['closing/dismissed', 'leave-tree', 'focus'],
		'escape-key': ['closing/dismissed', 'leave-tree', 'focus'],
		'close-press': ['closing/dismissed', 'leave-tree', 'focus'],
		'focus-out': ['closing/dismissed', 'leave-tree'],
		'focus-guard': ['closing/dismissed', 'leave-tree', 'focus'],
		scroll: ['open/pinned/trigger-press/free'],
		'trigger-removed': ['open/pinned/trigger-press/free'],
		'trigger-removed/close': ['closing/dismissed', 'leave-tree'],
		'owner-gone': ['closing/dismissed', 'leave-tree'],
		'trigger-renamed': ['open/pinned/trigger-press/free'],
		'trigger-recycled': ['open/pinned/trigger-press/free'],
		'program-open': ['open/pinned/program/free', 'start-positioning'],
		'program-close': ['closing/dismissed', 'leave-tree', 'focus'],
		'open-input': ['closing/dismissed', 'leave-tree', 'focus'],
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
		'hover-leave/focus-trigger': ['open/pinned/trigger-press/free', 'cancel-timer'],
		'hover-leave/focus-elsewhere': ['open/pinned/trigger-press/free', 'cancel-timer'],
		'hover-leave/focus-trigger/dismisses': ['open/pinned/trigger-press/free', 'cancel-timer'],
		'hover-leave/focus-disabled-trigger/dismisses': ['closing/dismissed', 'leave-tree'],
		'hover-leave/focus-elsewhere/dismisses': ['closing/dismissed', 'leave-tree'],
		'timer-elapsed': ['open/pinned/trigger-press/free'],
		'trigger-disabled': ['closing/dismissed', 'leave-tree'],
		dismiss: ['closing/dismissed', 'leave-tree'],
		'dismiss/sibling-opened': ['closing/dismissed', 'leave-tree'],
		'parent-released': ['closing/dismissed', 'leave-tree'],
		'parent-released/now': ['closing/dismissed', 'leave-tree'],
		unmount: ['open/pinned/trigger-press/free'],
		'content-removed': ['closing/dismissed', 'leave-tree', 'focus'],
		'content-replaced': ['open/pinned/trigger-press/free', 'remount-view', 'start-positioning', 'focus'],
		'created-open': ['open/pinned/trigger-press/free'],
		'parts-settled': ['open/pinned/trigger-press/free'],
		destroyed: ['destroyed', 'leave-tree', 'stop-positioning', 'unmount-view'],
	},
	'open/pinned/trigger-press/trapped': {
		'trigger-press': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'trigger-press/closes': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'trigger-press/ignored': ['open/pinned/trigger-press/trapped'],
		'area-press': ['open/pinned/trigger-press/trapped'],
		'item-press': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'press-released-outside': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'outside-press': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'escape-key': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'close-press': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'focus-out': ['open/pinned/trigger-press/trapped'],
		'focus-guard': ['open/pinned/trigger-press/trapped', 'focus'],
		scroll: ['open/pinned/trigger-press/trapped'],
		'trigger-removed': ['open/pinned/trigger-press/trapped'],
		'trigger-removed/close': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'owner-gone': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'trigger-renamed': ['open/pinned/trigger-press/trapped'],
		'trigger-recycled': ['open/pinned/trigger-press/trapped'],
		'program-open': ['open/pinned/program/trapped', 'start-positioning'],
		'program-close': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'open-input': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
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
		'hover-leave/focus-trigger': ['open/pinned/trigger-press/trapped', 'cancel-timer'],
		'hover-leave/focus-elsewhere': ['open/pinned/trigger-press/trapped', 'cancel-timer'],
		'hover-leave/focus-trigger/dismisses': ['open/pinned/trigger-press/trapped', 'cancel-timer'],
		'hover-leave/focus-disabled-trigger/dismisses': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'hover-leave/focus-elsewhere/dismisses': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'timer-elapsed': ['open/pinned/trigger-press/trapped'],
		'trigger-disabled': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		dismiss: ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'dismiss/sibling-opened': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'parent-released': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'parent-released/now': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		unmount: ['open/pinned/trigger-press/trapped'],
		'content-removed': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'content-replaced': ['open/pinned/trigger-press/trapped', 'remount-view', 'start-positioning', 'focus'],
		'created-open': ['open/pinned/trigger-press/trapped'],
		'parts-settled': ['open/pinned/trigger-press/trapped'],
		destroyed: ['destroyed', 'leave-tree', 'restore-outside', 'stop-positioning', 'unmount-view'],
	},
	'open/pinned/early-click/free': {
		'trigger-press': ['closing/dismissed', 'leave-tree', 'focus'],
		'trigger-press/closes': ['closing/dismissed', 'leave-tree'],
		'trigger-press/ignored': ['open/pinned/early-click/free'],
		'area-press': ['open/pinned/early-click/free'],
		'item-press': ['closing/dismissed', 'leave-tree', 'focus'],
		'press-released-outside': ['closing/dismissed', 'leave-tree', 'focus'],
		'outside-press': ['closing/dismissed', 'leave-tree', 'focus'],
		'escape-key': ['closing/dismissed', 'leave-tree', 'focus'],
		'close-press': ['closing/dismissed', 'leave-tree', 'focus'],
		'focus-out': ['closing/dismissed', 'leave-tree'],
		'focus-guard': ['closing/dismissed', 'leave-tree', 'focus'],
		scroll: ['open/pinned/early-click/free'],
		'trigger-removed': ['open/pinned/early-click/free'],
		'trigger-removed/close': ['closing/dismissed', 'leave-tree'],
		'owner-gone': ['closing/dismissed', 'leave-tree'],
		'trigger-renamed': ['open/pinned/early-click/free'],
		'trigger-recycled': ['open/pinned/early-click/free'],
		'program-open': ['open/pinned/program/free', 'start-positioning'],
		'program-close': ['closing/dismissed', 'leave-tree', 'focus'],
		'open-input': ['closing/dismissed', 'leave-tree', 'focus'],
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
		'hover-leave/focus-trigger': ['open/pinned/early-click/free', 'cancel-timer'],
		'hover-leave/focus-elsewhere': ['open/pinned/early-click/free', 'cancel-timer'],
		'hover-leave/focus-trigger/dismisses': ['open/pinned/early-click/free', 'cancel-timer'],
		'hover-leave/focus-disabled-trigger/dismisses': ['closing/dismissed', 'leave-tree'],
		'hover-leave/focus-elsewhere/dismisses': ['closing/dismissed', 'leave-tree'],
		'timer-elapsed': ['open/pinned/early-click/free'],
		'trigger-disabled': ['closing/dismissed', 'leave-tree'],
		dismiss: ['closing/dismissed', 'leave-tree'],
		'dismiss/sibling-opened': ['closing/dismissed', 'leave-tree'],
		'parent-released': ['closing/dismissed', 'leave-tree'],
		'parent-released/now': ['closing/dismissed', 'leave-tree'],
		unmount: ['open/pinned/early-click/free'],
		'content-removed': ['closing/dismissed', 'leave-tree', 'focus'],
		'content-replaced': ['open/pinned/early-click/free', 'remount-view', 'start-positioning', 'focus'],
		'created-open': ['open/pinned/early-click/free'],
		'parts-settled': ['open/pinned/early-click/free'],
		destroyed: ['destroyed', 'leave-tree', 'stop-positioning', 'unmount-view'],
	},
	'open/pinned/early-click/trapped': {
		'trigger-press': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'trigger-press/closes': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'trigger-press/ignored': ['open/pinned/early-click/trapped'],
		'area-press': ['open/pinned/early-click/trapped'],
		'item-press': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'press-released-outside': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'outside-press': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'escape-key': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'close-press': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'focus-out': ['open/pinned/early-click/trapped'],
		'focus-guard': ['open/pinned/early-click/trapped', 'focus'],
		scroll: ['open/pinned/early-click/trapped'],
		'trigger-removed': ['open/pinned/early-click/trapped'],
		'trigger-removed/close': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'owner-gone': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'trigger-renamed': ['open/pinned/early-click/trapped'],
		'trigger-recycled': ['open/pinned/early-click/trapped'],
		'program-open': ['open/pinned/program/trapped', 'start-positioning'],
		'program-close': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'open-input': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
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
		'hover-leave/focus-trigger': ['open/pinned/early-click/trapped', 'cancel-timer'],
		'hover-leave/focus-elsewhere': ['open/pinned/early-click/trapped', 'cancel-timer'],
		'hover-leave/focus-trigger/dismisses': ['open/pinned/early-click/trapped', 'cancel-timer'],
		'hover-leave/focus-disabled-trigger/dismisses': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'hover-leave/focus-elsewhere/dismisses': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'timer-elapsed': ['open/pinned/early-click/trapped'],
		'trigger-disabled': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		dismiss: ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'dismiss/sibling-opened': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'parent-released': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'parent-released/now': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		unmount: ['open/pinned/early-click/trapped'],
		'content-removed': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'content-replaced': ['open/pinned/early-click/trapped', 'remount-view', 'start-positioning', 'focus'],
		'created-open': ['open/pinned/early-click/trapped'],
		'parts-settled': ['open/pinned/early-click/trapped'],
		destroyed: ['destroyed', 'leave-tree', 'restore-outside', 'stop-positioning', 'unmount-view'],
	},
	'open/pinned/popup-press/free': {
		'trigger-press': ['closing/dismissed', 'leave-tree', 'focus'],
		'trigger-press/closes': ['closing/dismissed', 'leave-tree'],
		'trigger-press/ignored': ['open/pinned/popup-press/free'],
		'area-press': ['open/pinned/popup-press/free'],
		'item-press': ['closing/dismissed', 'leave-tree', 'focus'],
		'press-released-outside': ['closing/dismissed', 'leave-tree', 'focus'],
		'outside-press': ['closing/dismissed', 'leave-tree', 'focus'],
		'escape-key': ['closing/dismissed', 'leave-tree', 'focus'],
		'close-press': ['closing/dismissed', 'leave-tree', 'focus'],
		'focus-out': ['closing/dismissed', 'leave-tree'],
		'focus-guard': ['closing/dismissed', 'leave-tree', 'focus'],
		scroll: ['open/pinned/popup-press/free'],
		'trigger-removed': ['open/pinned/popup-press/free'],
		'trigger-removed/close': ['closing/dismissed', 'leave-tree'],
		'owner-gone': ['closing/dismissed', 'leave-tree'],
		'trigger-renamed': ['open/pinned/popup-press/free'],
		'trigger-recycled': ['open/pinned/popup-press/free'],
		'program-open': ['open/pinned/program/free', 'start-positioning'],
		'program-close': ['closing/dismissed', 'leave-tree', 'focus'],
		'open-input': ['closing/dismissed', 'leave-tree', 'focus'],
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
		'hover-leave/focus-trigger': ['open/pinned/popup-press/free', 'cancel-timer'],
		'hover-leave/focus-elsewhere': ['open/pinned/popup-press/free', 'cancel-timer'],
		'hover-leave/focus-trigger/dismisses': ['open/pinned/popup-press/free', 'cancel-timer'],
		'hover-leave/focus-disabled-trigger/dismisses': ['closing/dismissed', 'leave-tree'],
		'hover-leave/focus-elsewhere/dismisses': ['closing/dismissed', 'leave-tree'],
		'timer-elapsed': ['open/pinned/popup-press/free'],
		'trigger-disabled': ['closing/dismissed', 'leave-tree'],
		dismiss: ['closing/dismissed', 'leave-tree'],
		'dismiss/sibling-opened': ['closing/dismissed', 'leave-tree'],
		'parent-released': ['closing/dismissed', 'leave-tree'],
		'parent-released/now': ['closing/dismissed', 'leave-tree'],
		unmount: ['open/pinned/popup-press/free'],
		'content-removed': ['closing/dismissed', 'leave-tree', 'focus'],
		'content-replaced': ['open/pinned/popup-press/free', 'remount-view', 'start-positioning', 'focus'],
		'created-open': ['open/pinned/popup-press/free'],
		'parts-settled': ['open/pinned/popup-press/free'],
		destroyed: ['destroyed', 'leave-tree', 'stop-positioning', 'unmount-view'],
	},
	'open/pinned/popup-press/trapped': {
		'trigger-press': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'trigger-press/closes': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'trigger-press/ignored': ['open/pinned/popup-press/trapped'],
		'area-press': ['open/pinned/popup-press/trapped'],
		'item-press': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'press-released-outside': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'outside-press': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'escape-key': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'close-press': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'focus-out': ['open/pinned/popup-press/trapped'],
		'focus-guard': ['open/pinned/popup-press/trapped', 'focus'],
		scroll: ['open/pinned/popup-press/trapped'],
		'trigger-removed': ['open/pinned/popup-press/trapped'],
		'trigger-removed/close': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'owner-gone': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'trigger-renamed': ['open/pinned/popup-press/trapped'],
		'trigger-recycled': ['open/pinned/popup-press/trapped'],
		'program-open': ['open/pinned/program/trapped', 'start-positioning'],
		'program-close': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'open-input': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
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
		'hover-leave/focus-trigger': ['open/pinned/popup-press/trapped', 'cancel-timer'],
		'hover-leave/focus-elsewhere': ['open/pinned/popup-press/trapped', 'cancel-timer'],
		'hover-leave/focus-trigger/dismisses': ['open/pinned/popup-press/trapped', 'cancel-timer'],
		'hover-leave/focus-disabled-trigger/dismisses': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'hover-leave/focus-elsewhere/dismisses': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'timer-elapsed': ['open/pinned/popup-press/trapped'],
		'trigger-disabled': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		dismiss: ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'dismiss/sibling-opened': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'parent-released': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'parent-released/now': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		unmount: ['open/pinned/popup-press/trapped'],
		'content-removed': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'content-replaced': ['open/pinned/popup-press/trapped', 'remount-view', 'start-positioning', 'focus'],
		'created-open': ['open/pinned/popup-press/trapped'],
		'parts-settled': ['open/pinned/popup-press/trapped'],
		destroyed: ['destroyed', 'leave-tree', 'restore-outside', 'stop-positioning', 'unmount-view'],
	},
	'open/pinned/program/free': {
		'trigger-press': ['closing/dismissed', 'leave-tree', 'focus'],
		'trigger-press/closes': ['closing/dismissed', 'leave-tree'],
		'trigger-press/ignored': ['open/pinned/program/free'],
		'area-press': ['open/pinned/program/free'],
		'item-press': ['closing/dismissed', 'leave-tree', 'focus'],
		'press-released-outside': ['closing/dismissed', 'leave-tree', 'focus'],
		'outside-press': ['closing/dismissed', 'leave-tree', 'focus'],
		'escape-key': ['closing/dismissed', 'leave-tree', 'focus'],
		'close-press': ['closing/dismissed', 'leave-tree', 'focus'],
		'focus-out': ['closing/dismissed', 'leave-tree'],
		'focus-guard': ['closing/dismissed', 'leave-tree', 'focus'],
		scroll: ['open/pinned/program/free'],
		'trigger-removed': ['open/pinned/program/free'],
		'trigger-removed/close': ['closing/dismissed', 'leave-tree'],
		'owner-gone': ['closing/dismissed', 'leave-tree'],
		'trigger-renamed': ['open/pinned/program/free'],
		'trigger-recycled': ['open/pinned/program/free'],
		'program-open': ['open/pinned/program/free', 'start-positioning'],
		'program-close': ['closing/dismissed', 'leave-tree', 'focus'],
		'open-input': ['closing/dismissed', 'leave-tree', 'focus'],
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
		'hover-leave/focus-trigger': ['open/hovering/leaving/pinned-by-program', 'cancel-timer', 'start-timer'],
		'hover-leave/focus-elsewhere': ['open/hovering/leaving/pinned-by-program', 'cancel-timer', 'start-timer'],
		'hover-leave/focus-trigger/dismisses': ['open/hovering/leaving/pinned-by-program', 'cancel-timer', 'start-timer'],
		'hover-leave/focus-disabled-trigger/dismisses': ['closing/dismissed', 'leave-tree'],
		'hover-leave/focus-elsewhere/dismisses': ['closing/dismissed', 'leave-tree'],
		'timer-elapsed': ['open/pinned/program/free'],
		'trigger-disabled': ['closing/dismissed', 'leave-tree'],
		dismiss: ['closing/dismissed', 'leave-tree'],
		'dismiss/sibling-opened': ['closing/dismissed', 'leave-tree'],
		'parent-released': ['closing/dismissed', 'leave-tree'],
		'parent-released/now': ['closing/dismissed', 'leave-tree'],
		unmount: ['open/pinned/program/free'],
		'content-removed': ['closing/dismissed', 'leave-tree', 'focus'],
		'content-replaced': ['open/pinned/program/free', 'remount-view', 'start-positioning', 'focus'],
		'created-open': ['open/pinned/program/free'],
		'parts-settled': ['open/pinned/program/free'],
		destroyed: ['destroyed', 'leave-tree', 'stop-positioning', 'unmount-view'],
	},
	'open/pinned/program/trapped': {
		'trigger-press': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'trigger-press/closes': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'trigger-press/ignored': ['open/pinned/program/trapped'],
		'area-press': ['open/pinned/program/trapped'],
		'item-press': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'press-released-outside': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'outside-press': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'escape-key': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'close-press': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'focus-out': ['open/pinned/program/trapped'],
		'focus-guard': ['open/pinned/program/trapped', 'focus'],
		scroll: ['open/pinned/program/trapped'],
		'trigger-removed': ['open/pinned/program/trapped'],
		'trigger-removed/close': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'owner-gone': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'trigger-renamed': ['open/pinned/program/trapped'],
		'trigger-recycled': ['open/pinned/program/trapped'],
		'program-open': ['open/pinned/program/trapped', 'start-positioning'],
		'program-close': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'open-input': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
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
		'timer-elapsed': ['open/pinned/program/trapped'],
		'trigger-disabled': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		dismiss: ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'dismiss/sibling-opened': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'parent-released': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'parent-released/now': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		unmount: ['open/pinned/program/trapped'],
		'content-removed': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'content-replaced': ['open/pinned/program/trapped', 'remount-view', 'start-positioning', 'focus'],
		'created-open': ['open/pinned/program/trapped'],
		'parts-settled': ['open/pinned/program/trapped'],
		destroyed: ['destroyed', 'leave-tree', 'restore-outside', 'stop-positioning', 'unmount-view'],
	},
	'closing/hover-ended': {
		'trigger-press': ['open/pinned/trigger-press/free', 'enter-tree', 'focus'],
		'trigger-press/closes': ['closing/hover-ended'],
		'trigger-press/ignored': ['closing/hover-ended'],
		'area-press': ['open/pinned/trigger-press/free', 'start-positioning', 'enter-tree', 'focus'],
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
		'program-open': ['open/pinned/program/free', 'start-positioning', 'enter-tree', 'focus'],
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
		unmount: ['closed', 'stop-positioning', 'unmount-view', 'emit-change-complete'],
		'content-removed': ['closed', 'stop-positioning', 'unmount-view', 'emit-change-complete'],
		'content-replaced': ['closed', 'stop-positioning', 'unmount-view', 'emit-change-complete'],
		'created-open': ['closing/hover-ended'],
		'parts-settled': ['closing/hover-ended'],
		destroyed: ['destroyed', 'stop-positioning', 'unmount-view'],
	},
	'closing/dismissed': {
		'trigger-press': ['open/pinned/trigger-press/free', 'enter-tree', 'focus'],
		'trigger-press/closes': ['closing/dismissed'],
		'trigger-press/ignored': ['closing/dismissed'],
		'area-press': ['open/pinned/trigger-press/free', 'start-positioning', 'enter-tree', 'focus'],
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
		'program-open': ['open/pinned/program/free', 'start-positioning', 'enter-tree', 'focus'],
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
		unmount: ['closed', 'stop-positioning', 'unmount-view', 'emit-change-complete'],
		'content-removed': ['closed', 'stop-positioning', 'unmount-view', 'emit-change-complete'],
		'content-replaced': ['closed', 'stop-positioning', 'unmount-view', 'emit-change-complete'],
		'created-open': ['closing/dismissed'],
		'parts-settled': ['closing/dismissed'],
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
		unmount: ['destroyed'],
		'content-removed': ['destroyed'],
		'content-replaced': ['destroyed'],
		'created-open': ['destroyed'],
		'parts-settled': ['destroyed'],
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
		'trigger-press/ignored': ['open/pinned/trigger-press/free'],
		'area-press': ['open/pinned/trigger-press/free'],
		'item-press': ['closing/dismissed', 'leave-tree', 'focus'],
		'press-released-outside': ['closing/dismissed', 'leave-tree', 'focus'],
		'outside-press': ['closing/dismissed', 'leave-tree', 'focus'],
		'escape-key': ['closing/dismissed', 'leave-tree', 'focus'],
		'close-press': ['closing/dismissed', 'leave-tree', 'focus'],
		'focus-out': ['closing/dismissed', 'leave-tree'],
		'focus-guard': ['closing/dismissed', 'leave-tree', 'focus'],
		scroll: ['open/pinned/trigger-press/free'],
		'trigger-removed': ['open/pinned/trigger-press/free'],
		'trigger-removed/close': ['open/pinned/trigger-press/free'],
		'owner-gone': ['open/pinned/trigger-press/free'],
		'trigger-renamed': ['open/pinned/trigger-press/free'],
		'trigger-recycled': ['open/pinned/trigger-press/free'],
		'program-open': ['open/pinned/program/free', 'start-positioning'],
		'program-close': ['closing/dismissed', 'leave-tree', 'focus'],
		'open-input': ['closing/dismissed', 'leave-tree', 'focus'],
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
		'hover-leave/focus-trigger': ['open/pinned/trigger-press/free', 'cancel-timer'],
		'hover-leave/focus-elsewhere': ['open/pinned/trigger-press/free', 'cancel-timer'],
		'hover-leave/focus-trigger/dismisses': ['open/pinned/trigger-press/free', 'cancel-timer'],
		'hover-leave/focus-disabled-trigger/dismisses': ['closing/dismissed', 'leave-tree'],
		'hover-leave/focus-elsewhere/dismisses': ['closing/dismissed', 'leave-tree'],
		'timer-elapsed': ['open/pinned/trigger-press/free'],
		'trigger-disabled': ['open/pinned/trigger-press/free'],
		dismiss: ['closing/dismissed', 'leave-tree'],
		'dismiss/sibling-opened': ['closing/dismissed', 'leave-tree'],
		'parent-released': ['closing/dismissed', 'leave-tree'],
		'parent-released/now': ['closing/dismissed', 'leave-tree'],
		unmount: ['open/pinned/trigger-press/free'],
		'content-removed': ['closing/dismissed', 'leave-tree', 'focus'],
		'content-replaced': ['open/pinned/trigger-press/free', 'remount-view', 'start-positioning', 'focus'],
		'created-open': ['open/pinned/trigger-press/free'],
		'parts-settled': ['open/pinned/trigger-press/free'],
		destroyed: ['destroyed', 'leave-tree', 'stop-positioning', 'unmount-view'],
	},
	'area/open/trapped': {
		'trigger-press': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'trigger-press/closes': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'trigger-press/ignored': ['open/pinned/trigger-press/trapped'],
		'area-press': ['open/pinned/trigger-press/trapped'],
		'item-press': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'press-released-outside': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'outside-press': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'escape-key': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'close-press': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'focus-out': ['open/pinned/trigger-press/trapped'],
		'focus-guard': ['open/pinned/trigger-press/trapped', 'focus'],
		scroll: ['open/pinned/trigger-press/trapped'],
		'trigger-removed': ['open/pinned/trigger-press/trapped'],
		'trigger-removed/close': ['open/pinned/trigger-press/trapped'],
		'owner-gone': ['open/pinned/trigger-press/trapped'],
		'trigger-renamed': ['open/pinned/trigger-press/trapped'],
		'trigger-recycled': ['open/pinned/trigger-press/trapped'],
		'program-open': ['open/pinned/program/trapped', 'start-positioning'],
		'program-close': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'open-input': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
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
		'hover-leave/focus-trigger': ['open/pinned/trigger-press/trapped', 'cancel-timer'],
		'hover-leave/focus-elsewhere': ['open/pinned/trigger-press/trapped', 'cancel-timer'],
		'hover-leave/focus-trigger/dismisses': ['open/pinned/trigger-press/trapped', 'cancel-timer'],
		'hover-leave/focus-disabled-trigger/dismisses': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'hover-leave/focus-elsewhere/dismisses': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'timer-elapsed': ['open/pinned/trigger-press/trapped'],
		'trigger-disabled': ['open/pinned/trigger-press/trapped'],
		dismiss: ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'dismiss/sibling-opened': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'parent-released': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		'parent-released/now': ['closing/dismissed', 'leave-tree', 'restore-outside'],
		unmount: ['open/pinned/trigger-press/trapped'],
		'content-removed': ['closing/dismissed', 'leave-tree', 'restore-outside', 'focus'],
		'content-replaced': ['open/pinned/trigger-press/trapped', 'remount-view', 'start-positioning', 'focus'],
		'created-open': ['open/pinned/trigger-press/trapped'],
		'parts-settled': ['open/pinned/trigger-press/trapped'],
		destroyed: ['destroyed', 'leave-tree', 'restore-outside', 'stop-positioning', 'unmount-view'],
	},
	'area/closing/dismissed': {
		'trigger-press': ['open/pinned/trigger-press/free', 'start-positioning', 'enter-tree', 'focus'],
		'trigger-press/closes': ['closing/dismissed'],
		'trigger-press/ignored': ['closing/dismissed'],
		'area-press': ['open/pinned/trigger-press/free', 'enter-tree', 'focus'],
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
		'program-open': ['open/pinned/program/free', 'start-positioning', 'enter-tree', 'focus'],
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
		unmount: ['closed', 'stop-positioning', 'unmount-view', 'emit-change-complete'],
		'content-removed': ['closed', 'stop-positioning', 'unmount-view', 'emit-change-complete'],
		'content-replaced': ['closed', 'stop-positioning', 'unmount-view', 'emit-change-complete'],
		'created-open': ['closing/dismissed'],
		'parts-settled': ['closing/dismissed'],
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
		unmount: ['closed +requested'],
		'content-removed': ['closed +requested'],
		'content-replaced': ['closed +requested'],
		'created-open': ['closed +requested'],
		'parts-settled': ['closed +requested'],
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
		unmount: ['closed +requested', 'stop-positioning', 'unmount-view', 'emit-change-complete'],
		'content-removed': ['closed +requested', 'stop-positioning', 'unmount-view', 'emit-change-complete'],
		'content-replaced': ['closed +requested', 'stop-positioning', 'unmount-view', 'emit-change-complete'],
		'created-open': ['closing/dismissed +requested'],
		'parts-settled': ['closing/dismissed +requested'],
		destroyed: ['destroyed', 'stop-positioning', 'unmount-view'],
	},
	'created-open/closed': {
		'trigger-press': ['open/pinned/trigger-press/free', 'mount-view', 'start-positioning', 'enter-tree', 'focus'],
		'trigger-press/closes': ['closed +requested'],
		'trigger-press/ignored': ['closed +requested'],
		'area-press': ['open/pinned/trigger-press/free', 'mount-view', 'start-positioning', 'enter-tree', 'focus'],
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
		'program-open': ['open/pinned/program/free', 'mount-view', 'start-positioning', 'enter-tree', 'focus'],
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
		unmount: ['closed +requested'],
		'content-removed': ['closed +requested'],
		'content-replaced': ['closed +requested'],
		'created-open': ['closed +requested'],
		'parts-settled': ['open/pinned/program/free', 'mount-view', 'start-positioning', 'enter-tree', 'focus'],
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
