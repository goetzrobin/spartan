import type { BrnMs } from '@spartan-ng/brain/core/pure';
import { requestClose } from './brn-popover-close-request';
import type {
	BrnHoverTimer,
	BrnPopoverCommand,
	BrnPopoverContext,
	BrnPopoverEvent,
	BrnPopoverState,
	BrnPopoverStep,
} from './brn-popover-model';
import { unchanged } from './brn-popover-steps';

/**
 * The first release after an area press, as Base UI's ContextMenuTrigger handles its one `mouseup`:
 * `waiting` until the release delay passes, then `armed`; the first release, wherever it lands, leaves it `consumed`.
 */
export type BrnAreaRelease = 'waiting' | 'armed' | 'consumed';

export interface BrnAreaHold {
	release: BrnAreaRelease;
	releaseDelay: BrnMs;
}

/** A timer the hover steps decide: every popover timer but the area release, which this file decides. */
export type BrnHoverTimerElapsed = Extract<BrnPopoverEvent, { type: 'timer-elapsed' }> & {
	timer: Exclude<BrnHoverTimer, 'area-release'>;
};

type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;
type AreaOwner = Extract<OpenState['owner'], { kind: 'area' }>;

export function brnAreaReleaseTimer(releaseDelay: BrnMs): BrnPopoverCommand {
	return { type: 'start-timer', timer: 'area-release', ms: releaseDelay, trigger: null };
}

function withRelease(state: OpenState, owner: AreaOwner, release: BrnAreaRelease): OpenState {
	return owner.release === release ? state : { ...state, owner: { ...owner, release } };
}

/** The release delay passed: a release outside the popup now closes it. */
export function brnAreaReleaseArmed(state: OpenState): BrnPopoverStep {
	const owner = state.owner;
	if (owner.kind !== 'area' || owner.release !== 'waiting') return unchanged(state);
	return unchanged(withRelease(state, owner, 'armed'));
}

/** A new area press on an open area popover starts its release wait again. */
export function brnAreaPressedAgain(state: OpenState, releaseDelay: BrnMs): BrnPopoverStep {
	const owner = state.owner;
	if (owner.kind !== 'area') return unchanged(state);
	return {
		state: { ...state, owner: { ...owner, release: 'waiting', releaseDelay } },
		commands: [brnAreaReleaseTimer(releaseDelay)],
		request: null,
	};
}

export function brnAreaReleased(
	state: OpenState,
	owner: AreaOwner,
	place: 'press-released-outside' | 'press-released-inside',
	context: BrnPopoverContext,
): BrnPopoverStep {
	switch (owner.release) {
		case 'waiting': {
			return unchanged(withRelease(state, owner, 'consumed'));
		}
		case 'armed': {
			return place === 'press-released-outside'
				? requestClose(withRelease(state, owner, 'consumed'), 'cancel-open', 'final', context)
				: unchanged(withRelease(state, owner, 'consumed'));
		}
		case 'consumed': {
			return unchanged(state);
		}
	}
}
