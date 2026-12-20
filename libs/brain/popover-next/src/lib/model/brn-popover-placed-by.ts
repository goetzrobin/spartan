import type {
	BrnPopoverContext,
	BrnPopoverEvent,
	BrnPopoverOwner,
	BrnPopoverPlacedBy,
	BrnPopoverState,
	BrnPopoverStep,
} from './brn-popover-model';
import { brnByTouch, ownerSource } from './brn-popover-owner';

export function brnPlacedByAtOpen(owner: BrnPopoverOwner, context: BrnPopoverContext): BrnPopoverPlacedBy {
	switch (context.behaviorOwnsPlacement) {
		case 'never': {
			return 'engine';
		}
		case 'always': {
			return 'behavior';
		}
		case 'unless-opened-by-touch': {
			return brnByTouch(ownerSource(owner)) ? 'engine' : 'behavior';
		}
	}
}

export type BrnPlacementEvent = Extract<BrnPopoverEvent, { type: 'behavior-placement-changed' | 'positioned' }>;

export function brnPopoverPlacedBy(state: BrnPopoverState): BrnPopoverPlacedBy {
	switch (state.kind) {
		case 'open':
		case 'closing': {
			return state.placedBy;
		}
		case 'closed':
		case 'destroyed': {
			return 'engine';
		}
	}
}

export function brnPlacementStep(state: BrnPopoverState, event: BrnPlacementEvent): BrnPopoverStep {
	switch (state.kind) {
		case 'closed':
		case 'destroyed': {
			return { state, commands: [], request: null };
		}
		case 'open':
		case 'closing': {
			switch (event.type) {
				case 'behavior-placement-changed': {
					return { state: { ...state, placedBy: event.owned ? 'behavior' : 'engine' }, commands: [], request: null };
				}
				case 'positioned': {
					switch (state.placedBy) {
						case 'engine': {
							return { state, commands: [], request: null };
						}
						case 'behavior': {
							return { state, commands: [{ type: 'announce-positioned' }], request: null };
						}
					}
				}
			}
		}
	}
}
