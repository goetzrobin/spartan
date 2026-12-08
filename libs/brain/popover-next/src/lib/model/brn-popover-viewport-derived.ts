import type { BrnTransitionPhase } from '@spartan-ng/brain/core';
import type {
	BrnPopoverViewportDirection,
	BrnPopoverViewportPrevious,
	BrnPopoverViewportState,
} from './brn-popover-viewport';

export function brnPopoverViewportContentKey(state: BrnPopoverViewportState<unknown>): number {
	return state.contentKey;
}

export function brnPopoverViewportTransitioning(state: BrnPopoverViewportState<unknown>): boolean {
	switch (state.morph.kind) {
		case 'still': {
			return false;
		}
		case 'morphing': {
			return true;
		}
	}
}

export function brnPopoverViewportMorphPhase(state: BrnPopoverViewportState<unknown>): BrnTransitionPhase | null {
	switch (state.morph.kind) {
		case 'still': {
			return null;
		}
		case 'morphing': {
			return state.morph.phase;
		}
	}
}

export function brnPopoverViewportPrevious<Snapshot>(
	state: BrnPopoverViewportState<Snapshot>,
): BrnPopoverViewportPrevious<Snapshot> | null {
	switch (state.morph.kind) {
		case 'still': {
			return null;
		}
		case 'morphing': {
			return state.morph.previous;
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
