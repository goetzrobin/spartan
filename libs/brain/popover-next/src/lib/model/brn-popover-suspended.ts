import { brnCloseAnswered } from './brn-popover-close-answer';
import { closeWithoutAsking } from './brn-popover-close-request';
import { brnKeptGets } from './brn-popover-closed-keep';
import type {
	BrnPopoverCommand,
	BrnPopoverContext,
	BrnPopoverEvent,
	BrnPopoverState,
	BrnPopoverStep,
} from './brn-popover-model';
import { brnForgetSuspended, brnWithoutRequest } from './brn-popover-owner';
import { unchanged, type BrnStateEvent } from './brn-popover-steps';

type ClosedState = Extract<BrnPopoverState, { kind: 'closed' }>;
type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;
type ClosingState = Extract<BrnPopoverState, { kind: 'closing' }>;
type SuspendedState = Extract<BrnPopoverState, { kind: 'suspended' }>;

const FORGET_HOVER: BrnPopoverCommand = { type: 'cancel-timer', timer: 'hover-open' };

export function brnSuspendedWhileClosed(state: ClosedState, suspended: boolean): BrnPopoverStep {
	if (!suspended) return unchanged(state);
	return {
		state: {
			kind: 'suspended',
			lastClose: state.lastClose,
			lastTrigger: state.lastTrigger,
			kept: state.kept,
			closes: state.closes,
		},
		commands: state.pendingOpen === null ? [] : [FORGET_HOVER],
		request: null,
	};
}

export function brnSuspendedWhileOpen(
	state: OpenState,
	event: Extract<BrnPopoverEvent, { type: 'suspended-input' }>,
	context: BrnPopoverContext,
): BrnPopoverStep {
	if (!event.suspended) return unchanged(state);
	if (event.open === false) return brnCloseAnswered(state, 'suspended', context);
	return closeWithoutAsking(
		state,
		{
			reason: 'disabled',
			focus: 'final',
			cause: 'dismissed',
			by: { kind: 'suspension', keeps: state.owner },
			end: 'suspended',
		},
		context,
	);
}

export function brnSuspendedWhileClosing(state: ClosingState, suspended: boolean): BrnPopoverStep {
	if (!suspended) return unchanged({ ...state, end: 'closed' });
	return {
		state: { ...state, end: 'suspended', openRequested: null, pressed: null, pendingOpen: null },
		commands: state.pendingOpen === null ? [] : [FORGET_HOVER],
		request: null,
	};
}

function brnAsksToOpen(event: BrnStateEvent): boolean {
	switch (event.type) {
		case 'open-input':
		case 'open-input-initial': {
			return event.open;
		}
		case 'trigger-press':
		case 'area-press':
		case 'swipe-open':
		case 'program-open':
		case 'owner-open':
		case 'hover-enter':
		case 'hover-move':
		case 'timer-elapsed': {
			return true;
		}
		case 'item-press':
		case 'parent-item-press':
		case 'anchor-pressed':
		case 'press-released-outside':
		case 'press-released-inside':
		case 'outside-press':
		case 'escape-key':
		case 'close-requested':
		case 'close-press':
		case 'swipe-dismiss':
		case 'focus-out':
		case 'focus-guard':
		case 'scroll':
		case 'window-resize':
		case 'trigger-focus':
		case 'trigger-removed':
		case 'trigger-disabled':
		case 'owner-gone':
		case 'origin-removed':
		case 'program-close':
		case 'owner-close':
		case 'trigger-id-input':
		case 'trigger-mounted':
		case 'hold':
		case 'enter-started':
		case 'enter-finished':
		case 'exit-finished':
		case 'close-parts-changed':
		case 'popup-press':
		case 'popup-opener-press':
		case 'hover-cross':
		case 'hover-aim':
		case 'hover-leave':
		case 'dismiss':
		case 'parent-released':
		case 'trigger-unhighlighted':
		case 'trigger-abandoned':
		case 'popup-tab':
		case 'program-unmount':
		case 'content-removed':
		case 'content-replaced':
		case 'portal-registered':
		case 'created-open':
		case 'parts-settled':
		case 'parts-settled-entering':
		case 'keep-mounted-input':
		case 'behavior-keep-changed':
		case 'destroyed':
		case 'suspended-input': {
			return false;
		}
	}
}

export function brnClosingRefuses(state: ClosingState, event: BrnStateEvent): boolean {
	switch (state.end) {
		case 'closed': {
			return false;
		}
		case 'suspended': {
			return brnAsksToOpen(event);
		}
	}
}

function brnResumed(state: SuspendedState): ClosedState {
	return {
		kind: 'closed',
		openRequested: null,
		lastClose: state.lastClose,
		lastTrigger: state.lastTrigger,
		kept: state.kept,
		pendingOpen: null,
		pressed: null,
		closes: state.closes,
	};
}

export function brnSuspensionAnswered<S extends ClosedState | SuspendedState>(state: S): S {
	if (state.lastClose === null) return state;
	return { ...state, lastClose: { ...state.lastClose, by: brnForgetSuspended(state.lastClose.by) } };
}

export function brnCloseInputAnswered(state: ClosingState): ClosingState {
	return { ...brnWithoutRequest(state), by: brnForgetSuspended(state.by) };
}

export function fromSuspended(state: SuspendedState, event: BrnStateEvent, context: BrnPopoverContext): BrnPopoverStep {
	switch (event.type) {
		case 'suspended-input': {
			return unchanged(event.suspended ? state : brnResumed(state));
		}
		case 'open-input': {
			return unchanged(event.open ? state : brnSuspensionAnswered(state));
		}
		case 'keep-mounted-input': {
			return brnKeptGets(state, event.keep || context.behaviorKeepsMounted);
		}
		case 'behavior-keep-changed': {
			return brnKeptGets(state, event.keep || context.keepMounted);
		}
		case 'content-removed':
		case 'content-replaced': {
			return brnKeptGets(state, false);
		}
		case 'destroyed': {
			return { state: { kind: 'destroyed' }, commands: brnKeptGets(state, false).commands, request: null };
		}
		case 'trigger-press':
		case 'area-press':
		case 'item-press':
		case 'parent-item-press':
		case 'anchor-pressed':
		case 'press-released-outside':
		case 'press-released-inside':
		case 'outside-press':
		case 'escape-key':
		case 'close-requested':
		case 'close-press':
		case 'swipe-dismiss':
		case 'swipe-open':
		case 'focus-out':
		case 'focus-guard':
		case 'scroll':
		case 'window-resize':
		case 'trigger-focus':
		case 'trigger-removed':
		case 'trigger-disabled':
		case 'owner-gone':
		case 'origin-removed':
		case 'program-open':
		case 'program-close':
		case 'owner-open':
		case 'owner-close':
		case 'open-input-initial':
		case 'trigger-id-input':
		case 'trigger-mounted':
		case 'hold':
		case 'enter-started':
		case 'enter-finished':
		case 'exit-finished':
		case 'close-parts-changed':
		case 'hover-enter':
		case 'hover-move':
		case 'popup-press':
		case 'popup-opener-press':
		case 'hover-cross':
		case 'hover-aim':
		case 'hover-leave':
		case 'timer-elapsed':
		case 'dismiss':
		case 'parent-released':
		case 'trigger-unhighlighted':
		case 'trigger-abandoned':
		case 'popup-tab':
		case 'program-unmount':
		case 'portal-registered':
		case 'created-open':
		case 'parts-settled':
		case 'parts-settled-entering': {
			return unchanged(state);
		}
	}
}
