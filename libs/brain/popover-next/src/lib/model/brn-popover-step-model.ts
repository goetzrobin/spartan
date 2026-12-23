import type { BrnCloseReaction } from '@spartan-ng/brain/core';
import type { BrnFinalFocusWhen } from './brn-popover-focus-model';
import type { BrnPopupPress } from './brn-popover-interacted';
import type { BrnNestedId } from './brn-popover-leaving-model';
import type {
	BrnBehaviorPlacement,
	BrnFocusLeaveElsewhere,
	BrnFocusRecovery,
	BrnHoverOpenFocus,
	BrnModalScrollLock,
	BrnOwnerRemoved,
	BrnPopoverChangeReason,
	BrnPopoverCommand,
	BrnPopoverState,
	BrnProgramPinRelease,
	BrnScrollBehavior,
	BrnTriggerFocused,
	BrnTriggerId,
	BrnTriggerPress,
} from './brn-popover-model';

export interface BrnPopoverChange {
	open: boolean;
	reason: BrnPopoverChangeReason;
	trigger: BrnTriggerId | null;
}

export type BrnPopoverFinalFocus =
	| { kind: 'none' }
	| { kind: 'custom' }
	| { kind: 'trigger'; when: BrnFinalFocusWhen; blockedBy: readonly BrnPopoverChangeReason[] };

export interface BrnPopoverBubbles {
	escapeKey: boolean;
	itemPress: boolean;
	popupTab: boolean;
}

export interface BrnPopoverContext {
	controlled: boolean;
	triggerId: BrnTriggerId | null;
	triggerRenamed: 'follow' | 'close';
	modal: boolean | 'trap-focus';
	modalScrollLock: BrnModalScrollLock;
	closePart: boolean;
	keepMounted: boolean;
	behaviorKeepsMounted: boolean;
	behaviorOwnsPlacement: BrnBehaviorPlacement;
	scrollBehavior: BrnScrollBehavior;
	disabledTriggers: ReadonlySet<BrnTriggerId>;
	triggerPress: ReadonlyMap<BrnTriggerId, BrnTriggerPress>;
	unlistedTriggerPress: BrnTriggerPress;
	focusLeaveElsewhere: BrnFocusLeaveElsewhere;
	focusRecovery: BrnFocusRecovery;
	hoverOpenFocus: BrnHoverOpenFocus;
	pointerReversal: BrnCloseReaction;
	triggerFocus: BrnTriggerFocused;
	ownerRemoved: BrnOwnerRemoved;
	announces: boolean;
	finalFocus: BrnPopoverFinalFocus;
	closeOnEscape: boolean;
	closeOnOutsidePress: boolean;
	ignoresAdded: boolean;
	closeOnFocusOut: boolean;
	refusesClose: readonly BrnPopoverChangeReason[];
	programPinReleasedBy: BrnProgramPinRelease;
	popupPress: BrnPopupPress;
	hasChildren: boolean;
	nestedOpen: readonly BrnNestedId[];
	bubbles: BrnPopoverBubbles;
}

export type BrnPopoverStep =
	| { state: BrnPopoverState; commands: readonly BrnPopoverCommand[]; request: null }
	| {
			state: BrnPopoverState;
			commands: readonly BrnPopoverCommand[];
			request: BrnPopoverChange;
			refused: BrnPopoverRefusal;
	  };

export type BrnPopoverRefusal =
	| { kind: 'unchanged' }
	| { kind: 'not-cancelable' }
	| { kind: 'step'; state: BrnPopoverState; commands: readonly BrnPopoverCommand[] };

export function isBrnTriggerId(value: string): value is BrnTriggerId {
	return value.length > 0 && !/\s/.test(value);
}

export function toBrnTriggerId(value: string): BrnTriggerId {
	if (!isBrnTriggerId(value)) {
		throw new Error(
			`BrnPopover: trigger id "${value}" must be non-empty and contain no whitespace. ` +
				'The id names the trigger in `open(id)` and in DOM attributes. ' +
				'Fix: give the trigger an `id` without spaces, such as `user-menu`.',
		);
	}
	return value;
}
