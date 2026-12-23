import type { BrnPopoverContext } from './brn-popover-model';
import type { BrnPopoverBubbles, BrnPopoverFinalFocus } from './brn-popover-step-model';

export const BRN_FINAL_FOCUS_TRIGGER: BrnPopoverFinalFocus = { kind: 'trigger', when: 'always', blockedBy: [] };

export const BRN_NO_BUBBLES: BrnPopoverBubbles = { escapeKey: false, itemPress: false, popupTab: false };

export function brnDefaultContext(controlled: boolean): BrnPopoverContext {
	return {
		controlled,
		triggerId: null,
		triggerRenamed: 'follow',
		modal: false,
		modalScrollLock: 'cover-on-touch',
		closePart: false,
		keepMounted: false,
		behaviorKeepsMounted: false,
		behaviorOwnsPlacement: 'never',
		scrollBehavior: 'reposition',
		disabledTriggers: new Set(),
		triggerPress: new Map(),
		unlistedTriggerPress: 'toggles',
		focusLeaveElsewhere: 'ends-hover',
		focusRecovery: 'popup',
		hoverOpenFocus: 'none',
		pointerReversal: 'ignored',
		triggerFocus: 'ignored',
		ownerRemoved: 'keep',
		announces: false,
		finalFocus: BRN_FINAL_FOCUS_TRIGGER,
		closeOnEscape: true,
		closeOnOutsidePress: true,
		ignoresAdded: false,
		closeOnFocusOut: true,
		refusesClose: [],
		programPinReleasedBy: 'owner-leave',
		popupPress: 'pins',
		hasChildren: false,
		nestedOpen: [],
		bubbles: BRN_NO_BUBBLES,
	};
}
