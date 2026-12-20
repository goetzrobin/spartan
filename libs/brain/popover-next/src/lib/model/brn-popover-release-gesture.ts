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

function releaseConsumed(state: OpenState): OpenState {
	const owner = state.owner;
	switch (owner.kind) {
		case 'trigger': {
			return owner.release === 'pending' ? { ...state, owner: { ...owner, release: 'consumed' } } : state;
		}
		case 'program':
		case 'area': {
			return state;
		}
	}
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
