import type {
	BrnHoverReason,
	BrnPopoverEvent,
	BrnPopoverMode,
	BrnPopoverState,
	BrnPopoverStep,
} from './brn-popover-model';
import { unchanged } from './brn-popover-steps';

export type BrnPopupPress = 'pins' | 'keeps-hover';

type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;
type HoveringMode = Extract<BrnPopoverMode, { kind: 'hovering' }>;
type PopupPress = Extract<BrnPopoverEvent, { type: 'popup-press' | 'popup-opener-press' }>;

function pressOpener(state: OpenState, mode: HoveringMode): BrnPopoverStep {
	switch (mode.phase) {
		case 'impatient':
		case 'held':
		case 'patient': {
			return unchanged({ ...state, mode: { kind: 'hovering', phase: 'interacted', patience: mode.phase } });
		}
		case 'crossing':
		case 'nested': {
			return unchanged({ ...state, mode: { kind: 'hovering', phase: 'interacted', patience: mode.patience } });
		}
		case 'interacted':
		case 'away':
		case 'leaving': {
			return unchanged(state);
		}
	}
}

function pressElsewhere(state: OpenState, mode: HoveringMode): BrnPopoverStep {
	switch (mode.phase) {
		case 'interacted': {
			return unchanged({ ...state, mode: { kind: 'hovering', phase: mode.patience } });
		}
		case 'impatient':
		case 'held':
		case 'patient':
		case 'crossing':
		case 'nested':
		case 'away':
		case 'leaving': {
			return unchanged(state);
		}
	}
}

export function brnKeepHoverPress(state: OpenState, mode: HoveringMode, event: PopupPress): BrnPopoverStep {
	switch (event.type) {
		case 'popup-opener-press': {
			return pressOpener(state, mode);
		}
		case 'popup-press': {
			return pressElsewhere(state, mode);
		}
	}
}

export function brnLeaveKeepsInteracted(mode: HoveringMode, endReason: BrnHoverReason): boolean {
	if (mode.phase !== 'interacted') return false;
	switch (endReason) {
		case 'trigger-hover': {
			return true;
		}
		case 'trigger-focus': {
			return false;
		}
	}
}
