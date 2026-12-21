import type { BrnPopoverOwner, BrnPopoverState } from './brn-popover-model';

export function brnOpenedByPointerHover(owner: BrnPopoverOwner): boolean {
	switch (owner.kind) {
		case 'trigger': {
			return owner.gesture.kind === 'hover' && owner.gesture.via === 'hover';
		}
		case 'program':
		case 'area': {
			return false;
		}
	}
}

/** Whether the last open change was `trigger-hover`: an open by pointer hover, or a close by the pointer leaving. */
export function brnPopoverChangedByHover(state: BrnPopoverState): boolean {
	switch (state.kind) {
		case 'open': {
			return brnOpenedByPointerHover(state.owner);
		}
		case 'closing': {
			return state.reason === 'trigger-hover';
		}
		case 'closed':
		case 'suspended':
		case 'destroyed': {
			return false;
		}
	}
}
