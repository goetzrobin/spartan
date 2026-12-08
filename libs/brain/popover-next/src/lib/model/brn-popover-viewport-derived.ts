import type {
	BrnPopoverViewportMorphPhase,
	BrnPopoverViewportPrevious,
	BrnPopoverViewportState,
} from './brn-popover-viewport';

export function brnPopoverViewportContentKey(state: BrnPopoverViewportState<unknown>, payload: unknown): string {
	switch (state.payload.kind) {
		case 'settled': {
			return `${state.switches}`;
		}
		case 'pending': {
			return payload === state.payload.stale ? `${state.switches}` : `${state.switches}:late`;
		}
	}
}

export function brnPopoverViewportTransitioning(state: BrnPopoverViewportState<unknown>): boolean {
	return state.morph.kind === 'morphing';
}

export function brnPopoverViewportMorphPhase(
	state: BrnPopoverViewportState<unknown>,
): BrnPopoverViewportMorphPhase | null {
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
): readonly BrnPopoverViewportPrevious<Snapshot>[] {
	switch (state.morph.kind) {
		case 'still': {
			return [];
		}
		case 'morphing': {
			return [state.morph.previous];
		}
	}
}
