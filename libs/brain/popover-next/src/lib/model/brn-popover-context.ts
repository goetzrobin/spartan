import type { BrnPopoverContext } from './brn-popover-model';

export function brnDefaultContext(controlled: boolean): BrnPopoverContext {
	return {
		controlled,
		triggerId: null,
		triggerRenamed: 'follow',
		modal: false,
		closePart: false,
		keepMounted: false,
		scrollBehavior: 'reposition',
		disabledTriggers: new Set(),
		triggerPress: new Map(),
		unlistedTriggerPress: 'toggles',
		focusLeaveElsewhere: 'ends-hover',
		ownerRemoved: 'keep',
		announces: false,
		finalFocus: 'trigger',
		finalFocusBlockedBy: [],
		finalFocusWhen: 'always',
		closeOnEscape: true,
		closeOnOutsidePress: true,
		closeOnFocusOut: true,
		programPinReleasedBy: 'owner-leave',
	};
}
