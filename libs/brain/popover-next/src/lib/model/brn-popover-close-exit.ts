import { brnWithoutKeptOwner } from './brn-popover-kept-owner';
import type {
	BrnCloseRequest,
	BrnPopoverCommand,
	BrnPopoverContext,
	BrnPopoverOwner,
	BrnPopoverState,
	BrnPopoverStep,
} from './brn-popover-model';
import { brnLastTrigger } from './brn-popover-owner';

type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;
type ClosingState = Extract<BrnPopoverState, { kind: 'closing' }>;

const BRN_UNASKED_CLOSE: Readonly<Omit<BrnCloseRequest, 'by'>> = {
	reason: 'none',
	focus: 'final',
	cause: 'dismissed',
	exit: 'unmount',
	allowed: [],
};

export function brnUnaskedClose(owner: BrnPopoverOwner): BrnCloseRequest {
	return { ...BRN_UNASKED_CLOSE, by: { kind: 'prop', keeps: owner } };
}

export function brnCloseNumber(state: BrnPopoverState): number | null {
	switch (state.kind) {
		case 'open':
		case 'closing': {
			return state.closes;
		}
		case 'closed':
		case 'suspended':
		case 'destroyed': {
			return null;
		}
	}
}

export function brnHeldRequest(state: OpenState, close: number): OpenState {
	const requested = state.closeRequested;
	if (!requested?.allowed.includes(close) || requested.exit === 'at-once') return state;
	return { ...state, closeRequested: { ...requested, exit: 'hold' } };
}

export function brnHeldClosing(state: ClosingState, close: number): ClosingState {
	return state.allowed.includes(close) ? { ...state, exit: 'hold' } : state;
}

export function brnHeldClose(state: BrnPopoverState, close: number): BrnPopoverState {
	switch (state.kind) {
		case 'open': {
			return brnHeldRequest(state, close);
		}
		case 'closing': {
			return brnHeldClosing(state, close);
		}
		case 'closed':
		case 'suspended':
		case 'destroyed': {
			return state;
		}
	}
}

function endOfClose(state: ClosingState, kept: boolean): BrnPopoverState {
	const lastTrigger = brnLastTrigger(state.owner);
	const lastClose = { reason: state.reason, by: state.by };
	switch (state.end) {
		case 'closed': {
			return {
				kind: 'closed',
				openRequested: state.openRequested,
				lastClose,
				lastTrigger,
				kept,
				pendingOpen: state.pendingOpen,
				pressed: state.pressed,
				closes: state.closes,
			};
		}
		case 'suspended': {
			const pastClose = { reason: state.reason, by: brnWithoutKeptOwner(state.by) };
			return { kind: 'suspended', lastClose: pastClose, lastTrigger, kept, closes: state.closes };
		}
	}
}

function ended(state: ClosingState, keep: boolean, complete: BrnPopoverCommand): BrnPopoverStep {
	return {
		state: endOfClose(state, keep),
		commands: [{ type: 'stop-positioning' }, { type: keep ? 'hide-view' : 'unmount-view' }, complete],
		request: null,
	};
}

export function finishClose(state: ClosingState, context: BrnPopoverContext, force: boolean): BrnPopoverStep {
	if (state.exit === 'hold' && !force) {
		return { state, commands: [], request: null };
	}
	const keep = (context.keepMounted || context.behaviorKeepsMounted) && !force;
	return ended(state, keep, { type: 'emit-change-complete', open: false });
}

export function finishAtOnce(state: ClosingState): BrnPopoverStep {
	return ended(state, false, { type: 'complete-after-render', open: false });
}

export function brnForgetPendingHover(state: ClosingState): BrnPopoverStep {
	if (state.pendingOpen === null) return { state, commands: [], request: null };
	return {
		state: { ...state, pendingOpen: null },
		commands: [{ type: 'cancel-timer', timer: 'hover-open' }],
		request: null,
	};
}
