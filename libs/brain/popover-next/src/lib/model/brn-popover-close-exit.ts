import type { BrnPopoverContext, BrnPopoverState, BrnPopoverStep } from './brn-popover-model';
import { brnLastTrigger } from './brn-popover-owner';

type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;
type ClosingState = Extract<BrnPopoverState, { kind: 'closing' }>;

export function brnCloseNumber(state: BrnPopoverState): number | null {
	switch (state.kind) {
		case 'open': {
			return state.closes + 1;
		}
		case 'closing': {
			return state.close;
		}
		case 'closed':
		case 'destroyed': {
			return null;
		}
	}
}

export function brnHeldRequest(state: OpenState, close: number): OpenState {
	const requested = state.closeRequested;
	if (requested === null || state.closes + 1 !== close) return state;
	return { ...state, closeRequested: { ...requested, exit: 'hold' } };
}

export function brnHeldClosing(state: ClosingState, close: number): ClosingState {
	return state.close === close ? { ...state, exit: 'hold' } : state;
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
		case 'destroyed': {
			return state;
		}
	}
}

export function finishClose(state: ClosingState, context: BrnPopoverContext, force: boolean): BrnPopoverStep {
	if (state.exit === 'hold' && !force) {
		return { state, commands: [], request: null };
	}
	const keep = context.keepMounted && !force;
	return {
		state: {
			kind: 'closed',
			openRequested: state.openRequested,
			lastReason: state.reason,
			lastTrigger: brnLastTrigger(state.owner),
			kept: keep,
			pendingOpen: state.pendingOpen,
			closes: state.close,
		},
		commands: [
			{ type: 'stop-positioning' },
			{ type: keep ? 'hide-view' : 'unmount-view' },
			{ type: 'emit-change-complete', open: false },
		],
		request: null,
	};
}
