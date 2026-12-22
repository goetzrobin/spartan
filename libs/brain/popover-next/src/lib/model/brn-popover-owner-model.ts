import type { BrnAreaHold } from './brn-popover-area-release';
import type {
	BrnGestureRelease,
	BrnPressAction,
	BrnPressInput,
	BrnTriggerGesture,
	BrnTriggerId,
} from './brn-popover-model';

export interface BrnPressOnTrigger {
	trigger: BrnTriggerId;
	input: BrnPressInput;
	action: BrnPressAction;
	release: BrnGestureRelease;
}

export type BrnPopoverOwner =
	| { kind: 'trigger'; trigger: BrnTriggerId; gesture: BrnTriggerGesture; release: BrnGestureRelease }
	| {
			kind: 'program';
			trigger: BrnTriggerId | null;
			fallback: BrnTriggerId | null;
			/** The owning trigger was removed. The popup stays anchored to a new element with this id. */
			removed: BrnTriggerId | null;
	  }
	| ({ kind: 'area'; trigger: null; input: BrnPressInput } & BrnAreaHold);
