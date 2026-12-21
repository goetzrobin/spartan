import { brnUnaskedClose, finishAtOnce } from './brn-popover-close-exit';
import type {
	BrnCloseExit,
	BrnCloseRequest,
	BrnPopoverContext,
	BrnPopoverState,
	BrnPopoverStep,
} from './brn-popover-model';
import { closeFrom } from './brn-popover-steps';

type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;

function finishedAtOnce(state: OpenState, requested: BrnCloseRequest, context: BrnPopoverContext): BrnPopoverStep {
	const closing = closeFrom(state, { ...requested, exit: 'unmount', end: 'closed' }, context, null);
	if (closing.state.kind !== 'closing') return closing;
	const finished = finishAtOnce(closing.state);
	return { ...finished, commands: [...closing.commands, ...finished.commands] };
}

export function brnCloseAnswered(state: OpenState, context: BrnPopoverContext): BrnPopoverStep {
	const requested = state.closeRequested ?? brnUnaskedClose(state.owner);
	switch (requested.exit) {
		case 'unmount':
		case 'hold': {
			return closeFrom(state, { ...requested, exit: requested.exit, end: 'closed' }, context, null);
		}
		case 'at-once': {
			return finishedAtOnce(state, requested, context);
		}
	}
}

export function brnRequestReleased(state: OpenState): OpenState {
	const requested = state.closeRequested;
	if (requested === null) return state;
	return { ...state, closeRequested: { ...requested, exit: 'at-once' } };
}

export function brnCarriedExit(requested: BrnCloseRequest | null): BrnCloseExit {
	if (requested === null) return 'unmount';
	switch (requested.exit) {
		case 'unmount':
		case 'hold': {
			return requested.exit;
		}
		case 'at-once': {
			return 'unmount';
		}
	}
}
