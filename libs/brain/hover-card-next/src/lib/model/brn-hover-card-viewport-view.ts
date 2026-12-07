import type { BrnPopoverState, BrnTriggerId } from '@spartan-ng/brain/popover-next';
import type {
	BrnHoverCardMorphPhase,
	BrnHoverCardPrevious,
	BrnHoverCardViewportState,
} from './brn-hover-card-viewport';

export type BrnHoverCardViewportView<Snapshot> =
	| { readonly kind: 'plain' }
	| {
			readonly kind: 'morph';
			readonly previous: BrnHoverCardPrevious<Snapshot>;
			readonly phase: BrnHoverCardMorphPhase;
	  };

export function brnHoverCardAnchorTrigger(state: BrnPopoverState): BrnTriggerId | null {
	switch (state.kind) {
		case 'open':
		case 'closing': {
			return state.owner.trigger ?? (state.owner.kind === 'program' ? state.owner.removed : null);
		}
		case 'closed':
		case 'destroyed': {
			return null;
		}
	}
}

function predictsMorph(shown: BrnTriggerId | null, open: BrnTriggerId | null): boolean {
	return shown !== null && open !== null && shown !== open;
}

export function brnHoverCardViewportDirection(state: BrnHoverCardViewportState<unknown>): string | null {
	switch (state.kind) {
		case 'empty': {
			return null;
		}
		case 'still':
		case 'morphing': {
			return state.direction;
		}
	}
}

export function brnHoverCardViewportView<Snapshot>(
	state: BrnHoverCardViewportState<Snapshot>,
	openTrigger: BrnTriggerId | null,
): BrnHoverCardViewportView<Snapshot> {
	switch (state.kind) {
		case 'empty': {
			return { kind: 'plain' };
		}
		case 'still': {
			if (!predictsMorph(state.shown.trigger, openTrigger)) return { kind: 'plain' };
			return { kind: 'morph', previous: state.shown, phase: 'starting' };
		}
		case 'morphing': {
			if (!predictsMorph(state.shown.trigger, openTrigger)) {
				return { kind: 'morph', previous: state.previous, phase: state.phase };
			}
			return { kind: 'morph', previous: state.shown, phase: 'starting' };
		}
	}
}

export function brnHoverCardContentKey(
	state: BrnHoverCardViewportState<unknown>,
	anchorTrigger: BrnTriggerId | null,
): string {
	return `${anchorTrigger ?? ''}:${state.remounts}`;
}
