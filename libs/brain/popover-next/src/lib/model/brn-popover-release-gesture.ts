import { brnAreaReleased } from './brn-popover-area-release';
import { requestClose } from './brn-popover-close-request';
import type { BrnPopoverContext, BrnPopoverOwner, BrnPopoverState, BrnPopoverStep } from './brn-popover-model';
import { unchanged } from './brn-popover-steps';

type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;

function releasePending(owner: BrnPopoverOwner): boolean {
	switch (owner.kind) {
		case 'trigger': {
			return owner.release === 'pending';
		}
		case 'program':
		case 'area': {
			return false;
		}
	}
}

function released(owner: BrnPopoverOwner): BrnPopoverOwner {
	switch (owner.kind) {
		case 'trigger': {
			return owner.release === 'pending' ? { ...owner, release: 'consumed' } : owner;
		}
		case 'program':
		case 'area': {
			return owner;
		}
	}
}

function releaseConsumed(state: OpenState): OpenState {
	const owner = released(state.owner);
	return owner === state.owner ? state : { ...state, owner };
}

export function brnRequestReleased<State extends { readonly openRequested: BrnPopoverOwner | null }>(
	state: State,
): State {
	if (state.openRequested === null) return state;
	const openRequested = released(state.openRequested);
	return openRequested === state.openRequested ? state : { ...state, openRequested };
}

export function brnReleasedWhileOpen(
	state: OpenState,
	place: 'press-released-outside' | 'press-released-inside',
	context: BrnPopoverContext,
): BrnPopoverStep {
	if (state.owner.kind === 'area') return brnAreaReleased(state, state.owner, place, context);
	switch (place) {
		case 'press-released-outside': {
			return releasePending(state.owner) ? requestClose(state, 'cancel-open', 'final', context) : unchanged(state);
		}
		case 'press-released-inside': {
			return unchanged(releaseConsumed(state));
		}
	}
}
