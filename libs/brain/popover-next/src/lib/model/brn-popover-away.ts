import { brnMs } from '@spartan-ng/brain/core/pure';
import { brnLeaveAway } from './brn-popover-leaving';
import type { BrnAwayMode, BrnNestedClosedBy, BrnNestedHover, BrnNestedId } from './brn-popover-leaving-model';
import type {
	BrnHoverPhase,
	BrnNestedOrigin,
	BrnPopoverCommand,
	BrnPopoverEvent,
	BrnPopoverState,
	BrnPopoverStep,
} from './brn-popover-model';
import { BRN_PATIENT_TIMER } from './brn-popover-patience';
import { brnPopoverReason } from './brn-popover-reason';
import { brnBackToPin } from './brn-popover-sibling';
import { unchanged } from './brn-popover-steps';

type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;

export function brnWaitsFor(state: BrnPopoverState, nested: BrnNestedId): boolean {
	if (state.kind !== 'open' || state.mode.kind === 'pinned' || state.mode.phase !== 'away') return false;
	return state.mode.until.kind === 'nested-closed' && state.mode.until.nested.includes(nested);
}

function onItsWayOut(phase: BrnHoverPhase): boolean {
	switch (phase) {
		case 'crossing':
		case 'nested':
		case 'leaving':
		case 'away': {
			return true;
		}
		case 'impatient':
		case 'held':
		case 'patient':
		case 'interacted': {
			return false;
		}
	}
}

export function brnOuterWaits(state: BrnPopoverState, place: { child: boolean; hover: BrnNestedHover }): boolean {
	if (place.child || place.hover === 'not-waited-for' || state.kind !== 'open') return false;
	const { owner, mode } = state;
	if (mode.kind === 'pinned' || owner.kind !== 'trigger') return false;
	return owner.gesture.kind === 'hover' && owner.gesture.via === 'hover' && onItsWayOut(mode.phase);
}

export function brnNestedClosedBy(state: BrnPopoverState): BrnNestedClosedBy {
	return brnPopoverReason(state) === 'trigger-hover' ? 'pointer' : 'other';
}

export function brnReachNestedAway(state: OpenState, mode: BrnAwayMode, from: BrnNestedOrigin): BrnPopoverStep {
	const track: BrnPopoverCommand = { type: 'track-nested-exit', from };
	switch (mode.returnsTo) {
		case 'following': {
			return {
				state: { ...state, mode: { kind: 'hovering', phase: 'nested', patience: 'impatient' } },
				commands: [BRN_PATIENT_TIMER, track],
				request: null,
			};
		}
		case 'pinned-by-program': {
			const back = brnBackToPin(state, { ...mode, exit: 'tracked' });
			return { ...back, commands: [...back.commands, track] };
		}
	}
}

function lastNestedClosed(state: OpenState, mode: BrnAwayMode, by: BrnNestedClosedBy): BrnPopoverStep {
	switch (by) {
		case 'pointer': {
			return brnLeaveAway(state, mode, brnMs(0), 'trigger-hover');
		}
		case 'other': {
			return {
				state: { ...state, mode: { ...mode, until: { kind: 'pointer-moved' } } },
				commands: [{ type: 'track-nested-exit', from: { kind: 'page' } }],
				request: null,
			};
		}
	}
}

export function brnNestedClosed(
	state: OpenState,
	event: Extract<BrnPopoverEvent, { type: 'nested-closed' }>,
): BrnPopoverStep {
	const mode = state.mode;
	if (mode.kind === 'pinned' || mode.phase !== 'away' || mode.until.kind !== 'nested-closed') return unchanged(state);
	const nested = mode.until.nested.filter((id) => id !== event.nested);
	if (nested.length === mode.until.nested.length) return unchanged(state);
	if (nested.length > 0) return unchanged({ ...state, mode: { ...mode, until: { kind: 'nested-closed', nested } } });
	return lastNestedClosed(state, mode, event.by);
}
