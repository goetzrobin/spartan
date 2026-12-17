import type { BrnTransitionPhase } from '@spartan-ng/brain/core';
import type { BrnTriggerId } from './brn-popover-model';
import {
	type BrnPopoverViewportDirection,
	type BrnPopoverViewportPrevious,
	type BrnPopoverViewportState,
	brnPopoverViewportMorph,
} from './brn-popover-viewport';

export function brnPopoverViewportContentKey(state: BrnPopoverViewportState<unknown>): number {
	return state.contentKey;
}

export function brnPopoverViewportTransitioning(state: BrnPopoverViewportState<unknown>): boolean {
	switch (brnPopoverViewportMorph(state).kind) {
		case 'still': {
			return false;
		}
		case 'morphing': {
			return true;
		}
	}
}

export function brnPopoverViewportMorphPhase(state: BrnPopoverViewportState<unknown>): BrnTransitionPhase | null {
	const morph = brnPopoverViewportMorph(state);
	switch (morph.kind) {
		case 'still': {
			return null;
		}
		case 'morphing': {
			return morph.phase;
		}
	}
}

export function brnPopoverViewportPrevious<Snapshot>(
	state: BrnPopoverViewportState<Snapshot>,
): BrnPopoverViewportPrevious<Snapshot> | null {
	const morph = brnPopoverViewportMorph(state);
	switch (morph.kind) {
		case 'still': {
			return null;
		}
		case 'morphing': {
			return morph.previous;
		}
	}
}

export function brnPopoverViewportDirection(
	state: BrnPopoverViewportState<unknown>,
): BrnPopoverViewportDirection | null {
	switch (state.activation.kind) {
		case 'none': {
			return null;
		}
		case 'activated': {
			return state.activation.direction;
		}
	}
}

export function brnPopoverViewportShowing(state: BrnPopoverViewportState<unknown>): BrnTriggerId | null {
	switch (state.shown.kind) {
		case 'never':
		case 'hidden': {
			return null;
		}
		case 'showing': {
			return state.shown.trigger;
		}
	}
}
